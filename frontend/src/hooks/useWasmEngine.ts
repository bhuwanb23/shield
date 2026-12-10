import { useCallback, useEffect, useRef, useState } from "react";
import { useShieldStore } from "../store/shield";
import type { Layer1Result, Layer3Result, MatchedPattern } from "../types/shield";

/**
 * WASM loader hook (Phase 4 §4.7). Lazily spawns the ml-engine Web Worker
 * on first mount, and exposes typed wrappers. Every failure path is
 * silent to users: functions return `null` and callers fall back to
 * API-only analysis.
 */

export interface WasmEngine {
  stripPii: (text: string) => Promise<string | null>;
  classifyText: (text: string) => Promise<Layer1Result | null>;
  matchPatterns: (text: string) => Promise<Layer3Result | null>;
  isReady: boolean;
  error: string | null;
}

const CALL_TIMEOUT_MS = 5_000;

type WorkerReply =
  | { ok: true; result: unknown }
  | { ok: false; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function toLayer1Result(raw: unknown): Layer1Result | null {
  if (!isRecord(raw) || typeof raw["score"] !== "number") return null;
  const flags = raw["contributing_flags"];
  const layer = raw["layer"];
  const processingMs = raw["processing_ms"];
  return {
    score: raw["score"],
    contributingFlags: Array.isArray(flags)
      ? flags.filter((f): f is string => typeof f === "string")
      : [],
    layer: typeof layer === "number" ? layer : 1,
    processingMs: typeof processingMs === "number" ? processingMs : 0,
    source: "on_device_rf",
  };
}

function toLayer3Result(raw: unknown): Layer3Result | null {
  if (!isRecord(raw) || typeof raw["score"] !== "number") return null;
  const rawPatterns = raw["matched_patterns"];
  const patterns: MatchedPattern[] = Array.isArray(rawPatterns)
    ? rawPatterns.filter(isRecord).map((m) => {
        const name = m["name"];
        const category = m["category"];
        const severity = m["severity"];
        const explanation = m["explanation"];
        const weight = m["weight"];
        return {
          name: typeof name === "string" ? name : "Unknown pattern",
          category: typeof category === "string" ? category : "",
          severity: typeof severity === "string" ? severity : "",
          explanation: typeof explanation === "string" ? explanation : "",
          weight: typeof weight === "number" ? weight : 0,
        };
      })
    : [];
  const matchCount = raw["match_count"];
  const layer = raw["layer"];
  return {
    score: raw["score"],
    matchedPatterns: patterns,
    matchCount: typeof matchCount === "number" ? matchCount : patterns.length,
    layer: typeof layer === "number" ? layer : 3,
    source: "rag_pattern_match",
  };
}

export function useWasmEngine(): WasmEngine {
  const workerRef = useRef<Worker | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setWasmReady = useShieldStore((s) => s.setWasmReady);

  useEffect(() => {
    if (useShieldStore.getState().wasmReady) {
      setIsReady(true);
      return;
    }
    if (workerRef.current) return;

    let worker: Worker;
    try {
      worker = new Worker(new URL("../workers/wasm.worker.ts", import.meta.url), {
        type: "module",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Worker unavailable";
      if (import.meta.env.DEV) {
        console.warn(`[SHIELD] WASM worker spawn failed — ${message}`);
      }
      setError(message);
      return;
    }
    workerRef.current = worker;

    const onMessage = (event: MessageEvent) => {
      const data: unknown = event.data;
      if (!isRecord(data)) return;
      if (data["type"] === "READY") {
        setIsReady(true);
        setWasmReady(true);
      } else if (data["type"] === "ERROR") {
        const message =
          typeof data["message"] === "string" ? data["message"] : "WASM failed to load";
        if (import.meta.env.DEV) {
          console.warn(`[SHIELD] WASM load failed — ${message}`);
        }
        setError(message);
      }
    };
    worker.addEventListener("message", onMessage);
    // Worker errors (e.g. pkg missing) must never surface as page errors.
    worker.addEventListener("error", (event) => {
      const message = event.message || "WASM worker error";
      if (import.meta.env.DEV) {
        console.warn(`[SHIELD] WASM worker error — ${message}`);
      }
      setError(message);
    });

    return () => {
      worker.removeEventListener("message", onMessage);
      worker.terminate();
      workerRef.current = null;
    };
  }, [setWasmReady]);

  const callWorker = useCallback(
    async (
      fn: "strip_pii" | "classify_text" | "match_patterns",
      text: string,
    ): Promise<unknown> => {
      const worker = workerRef.current;
      if (!worker || !isReady) return null;
      return new Promise<unknown>((resolve) => {
        const channel = new MessageChannel();
        const timer = setTimeout(() => {
          channel.port1.close();
          console.warn(
            "[SHIELD] WASM call timeout — falling back to API-only mode",
          );
          resolve(null);
        }, CALL_TIMEOUT_MS);
        channel.port1.onmessage = (event: MessageEvent<WorkerReply>) => {
          clearTimeout(timer);
          channel.port1.close();
          resolve(event.data.ok ? event.data.result : null);
        };
        worker.postMessage({ type: "CALL", fn, args: [text] }, [channel.port2]);
      });
    },
    [isReady],
  );

  const stripPii = useCallback(
    async (text: string): Promise<string | null> => {
      if (!text) return null;
      const result = await callWorker("strip_pii", text);
      return typeof result === "string" ? result : null;
    },
    [callWorker],
  );

  const classifyText = useCallback(
    async (text: string): Promise<Layer1Result | null> => {
      if (!text) return null;
      return toLayer1Result(await callWorker("classify_text", text));
    },
    [callWorker],
  );

  const matchPatterns = useCallback(
    async (text: string): Promise<Layer3Result | null> => {
      if (!text) return null;
      return toLayer3Result(await callWorker("match_patterns", text));
    },
    [callWorker],
  );

  return { stripPii, classifyText, matchPatterns, isReady, error };
}
