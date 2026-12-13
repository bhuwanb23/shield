import { useCallback, useEffect, useRef, useState } from "react";
import EngineWorker from "@/workers/engine.worker?worker&inline";
import {
  classifyText,
  matchPatterns,
  stripPii,
  type Classification,
  type Match,
} from "@/lib/localEngine";

/* ==========================================================================
   4.7 — WASM loader hook.
   Lazily boots the ml-engine worker on FIRST USE (never at app start), pings
   it to confirm readiness, and falls back to the main-thread implementation
   if the module or the worker fails to load. Callers never see an exception
   for a broken engine — they see `source` change instead.
   ========================================================================== */

export type EngineSource = "idle" | "worker" | "main-thread";

type Pending = {
  resolve: (v: unknown) => void;
  reject: (e: unknown) => void;
};

let worker: Worker | null = null;
let source: EngineSource = "idle";
let bootPromise: Promise<EngineSource> | null = null;
let seq = 0;
const pending = new Map<number, Pending>();

function failAll(reason: string) {
  for (const [, p] of pending) p.reject(new Error(reason));
  pending.clear();
}

function boot(): Promise<EngineSource> {
  if (bootPromise) return bootPromise;

  bootPromise = new Promise<EngineSource>((resolve) => {
    if (typeof Worker === "undefined") {
      source = "main-thread";
      resolve(source);
      return;
    }
    try {
      const w = new EngineWorker();
      w.onmessage = (e: MessageEvent) => {
        const msg = e.data as { id: number; ok: boolean; error?: string };
        const p = pending.get(msg.id);
        if (!p) return;
        pending.delete(msg.id);
        if (msg.ok) p.resolve(msg);
        else p.reject(new Error(msg.error ?? "engine error"));
      };
      w.onerror = () => {
        // WASM/module failed to load → graceful degradation to API-only mode.
        source = "main-thread";
        try {
          w.terminate();
        } catch {
          /* noop */
        }
        if (worker === w) worker = null;
        failAll("worker unavailable");
        resolve(source);
      };
      worker = w;
      source = "worker";
      resolve(source);
    } catch {
      source = "main-thread";
      resolve(source);
    }
  });

  return bootPromise;
}

function request<T>(type: "ping" | "classify" | "strip" | "match", text: string): Promise<T> {
  return boot().then((src) => {
    if (src === "worker" && worker) {
      const id = ++seq;
      return new Promise<T>((resolve, reject) => {
        pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
        try {
          worker!.postMessage({ id, type, text });
        } catch (err) {
          pending.delete(id);
          reject(err);
        }
      })
        .then((msg) => (msg as { data: T }).data)
        .catch(() => runOnMain<T>(type, text));
    }
    return runOnMain<T>(type, text);
  });
}

function runOnMain<T>(type: "ping" | "classify" | "strip" | "match", text: string): T {
  if (type === "ping") return { ready: true } as T;
  if (type === "strip") return stripPii(text) as T;
  if (type === "match") return matchPatterns(text) as T;
  return classifyText(text) as T;
}

export type WasmEngine = {
  isReady: boolean;
  source: EngineSource;
  /** true when the worker/WASM path failed and we are running degraded */
  degraded: boolean;
  warmUp: () => Promise<EngineSource>;
  stripPii: (text: string) => Promise<{ text: string; count: number }>;
  classifyText: (text: string) => Promise<Classification>;
  matchPatterns: (text: string) => Promise<Match[]>;
};

export function useWasmEngine(): WasmEngine {
  const [src, setSrc] = useState<EngineSource>(source);
  const [isReady, setIsReady] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const warmUp = useCallback(async () => {
    const s = await boot();
    try {
      await request("ping", "");
      if (mounted.current) {
        setSrc(s);
        setIsReady(true);
      }
    } catch {
      if (mounted.current) {
        setSrc("main-thread");
        setIsReady(true);
      }
    }
    return s;
  }, []);

  useEffect(() => {
    void warmUp();
  }, [warmUp]);

  const stripPiiFn = useCallback((text: string) => request<{ text: string; count: number }>("strip", text), []);
  const classifyFn = useCallback((text: string) => request<Classification>("classify", text), []);
  const matchFn = useCallback((text: string) => request<Match[]>("match", text), []);

  return {
    isReady,
    source: src,
    degraded: src === "main-thread",
    warmUp,
    stripPii: stripPiiFn,
    classifyText: classifyFn,
    matchPatterns: matchFn,
  };
}
