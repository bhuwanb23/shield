import { useCallback, useRef, useState } from "react";
import { analyzeText } from "../lib/api";
import { useShieldStore } from "../store/shield";
import { useWasmEngine } from "./useWasmEngine";
import type {
  AnalyzeResponse,
  Layer1Result,
  Layer3Result,
  RedFlag,
  ScamCategory,
  ShieldError,
  Verdict,
} from "../types/shield";

/**
 * 3-layer analysis orchestrator (Phase 5 §5.3), adapted to the real backend
 * contract (AGENTS.md: backend is source of truth):
 * - The backend response `score` is ALREADY the final weighted score
 *   (40/30/30 over the layer scores we send it). We trust it verbatim.
 * - `layerScores.llm` is the LLM-only Layer 2 score; used here only for the
 *   spread/uncertainty check and progressive partial display.
 * - Frontend merging (Cases A–E below) applies to the API-failure fallback
 *   and to the provisional partial score shown while the API is in flight —
 *   never double-weights a successful backend response.
 * - The real backend response has no `source_layers`/`edge_cache` field, so
 *   Case E exists in the pure merger (unit-tested) but cannot trigger from
 *   the current API shape.
 */

export type AnalysisPhase =
  | "idle"
  | "stripping"
  | "local_analysis"
  | "api_call"
  | "merging"
  | "complete"
  | "error";

export interface LLMResult {
  score: number;
  explanation: string;
  scam_category: ScamCategory | null;
  red_flags: string[];
  action_steps: string[];
  source: "llm_gpt4o";
}

export interface MergeOutput {
  score: number;
  verdict: Verdict;
  confidence: number;
  uncertain: boolean;
  spread: number;
  sourceLayers: string[];
}

export function verdictForScore(score: number): Verdict {
  if (score >= 70) return "danger";
  if (score >= 35) return "suspicious";
  return "safe";
}

function clampConfidence(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value)));
}

/**
 * Pure score merger implementing Cases A–E from §5.3:
 * A all three (40/30/30, conf 100) · B no L1 (50/50, conf 80) ·
 * C no L3 (57/43, conf 85) · D only L2 (conf 65) · E edge cache (95/95).
 * L1+L3-only and single-local-layer fallbacks renormalize available weights.
 * Uncertainty: spread > 30 across available scores → "uncertain", −15 conf.
 */
export function mergeLayerScores(input: {
  s1: number | null;
  s2: number | null;
  s3: number | null;
  edgeCache?: boolean;
}): MergeOutput {
  const { s1, s2, s3 } = input;
  if (input.edgeCache === true) {
    return {
      score: 95,
      verdict: "danger",
      confidence: 95,
      uncertain: false,
      spread: 0,
      sourceLayers: ["Edge Cache"],
    };
  }

  const available = [s1, s2, s3].filter((v): v is number => v !== null);
  const spread =
    available.length >= 2
      ? Math.max(...available) - Math.min(...available)
      : 0;
  const uncertain = spread > 30;

  let score: number;
  let confidence: number;
  const sourceLayers: string[] = [];
  if (s1 !== null) sourceLayers.push("On-device ML");
  if (s2 !== null) sourceLayers.push("GPT-4o");
  if (s3 !== null) sourceLayers.push("Pattern Match");

  if (s1 !== null && s2 !== null && s3 !== null) {
    score = s1 * 0.4 + s2 * 0.3 + s3 * 0.3;
    confidence = 100;
  } else if (s2 !== null && s3 !== null) {
    score = s2 * 0.5 + s3 * 0.5;
    confidence = 80;
  } else if (s1 !== null && s2 !== null) {
    score = s1 * 0.57 + s2 * 0.43;
    confidence = 85;
  } else if (s2 !== null) {
    score = s2;
    confidence = 65;
  } else if (s1 !== null && s3 !== null) {
    score = (s1 * 0.4 + s3 * 0.3) / 0.7;
    confidence = 50;
  } else if (s1 !== null) {
    score = s1;
    confidence = 50;
  } else if (s3 !== null) {
    score = s3;
    confidence = 50;
  } else {
    score = 50;
    confidence = 0;
  }

  const rounded = Math.round(score);
  return {
    score: rounded,
    verdict: uncertain ? "uncertain" : verdictForScore(rounded),
    confidence: clampConfidence(uncertain ? confidence - 15 : confidence),
    uncertain,
    spread,
    sourceLayers,
  };
}

const FALLBACK_EXPLANATION =
  "The full AI analysis is unavailable right now, so this result is based only on the on-device checks. Treat it as provisional and verify the sender through a separate trusted channel before acting.";

const FALLBACK_STEPS = [
  "Do not click links or reply until the sender is verified independently",
  "Contact the real organization using a number or website you look up yourself",
  "If money was already sent, contact your bank immediately",
];

/** §8.2 — shown in place of the GPT-4o explanation while offline. */
export const OFFLINE_EXPLANATION =
  "You're offline, so this verdict comes from on-device analysis only. The AI explanation needs a connection — reconnect and scan again for the full picture.";

/** §8.2 — offline confidence ceiling: two local layers are weaker evidence. */
export const OFFLINE_CONFIDENCE_CAP = 75;

/**
 * §8.2 offline result: Layers 1 + 3 only, renormalized 57/43 (the same
 * weighting `mergeLayerScores` applies when Layer 2 is missing), with the
 * confidence capped at 75 because no LLM corroboration exists.
 */
export function buildOfflineResult(
  l1: Layer1Result | null,
  l3: Layer3Result | null,
): AnalyzeResponse {
  const merged = mergeLayerScores({
    s1: l1?.score ?? null,
    s2: null,
    s3: l3?.score ?? null,
  });
  const redFlags: RedFlag[] = l3
    ? l3.matchedPatterns.map((p) => ({
        name: p.name,
        severity: p.severity,
        explanation: p.explanation,
      }))
    : [];

  return {
    score: merged.score,
    verdict: merged.verdict,
    confidence: Math.min(merged.confidence, OFFLINE_CONFIDENCE_CAP),
    explanation: OFFLINE_EXPLANATION,
    redFlags,
    actionSteps: FALLBACK_STEPS,
    category: "none",
    layerScores: {
      onDeviceRf: l1?.score ?? null,
      ragMatch: l3?.score ?? null,
      llm: 50,
      finalWeighted: merged.score,
    },
  };
}

function isOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

function asShieldError(err: unknown): ShieldError {
  if (
    typeof err === "object" &&
    err !== null &&
    "message" in err &&
    typeof (err as { message: unknown }).message === "string"
  ) {
    const e = err as { code?: unknown; message: string; retryable?: unknown };
    return {
      code:
        e.code === "RATE_LIMITED" ||
        e.code === "SERVER_ERROR" ||
        e.code === "VALIDATION" ||
        e.code === "NETWORK" ||
        e.code === "WASM_UNAVAILABLE"
          ? e.code
          : "NETWORK",
      message: e.message,
      retryable: e.retryable === true,
    };
  }
  return {
    code: "NETWORK",
    message: "No internet connection detected.",
    retryable: true,
  };
}

export interface UseAnalyzeReturn {
  layer1Result: Layer1Result | null;
  layer3Result: Layer3Result | null;
  layer2Result: LLMResult | null;
  finalResult: AnalyzeResponse | null;
  phase: AnalysisPhase;
  error: ShieldError | null;
  analyze: (text: string) => Promise<void>;
  reset: () => void;
}

export function useAnalyze(): UseAnalyzeReturn {
  const { stripPii, classifyText, matchPatterns } = useWasmEngine();
  const setScanResult = useShieldStore((s) => s.setScanResult);
  const setScanError = useShieldStore((s) => s.setScanError);
  const setScanStatus = useShieldStore((s) => s.setScanStatus);
  const setScanOffline = useShieldStore((s) => s.setScanOffline);
  const clearScan = useShieldStore((s) => s.clearScan);

  const [layer1Result, setLayer1Result] = useState<Layer1Result | null>(null);
  const [layer3Result, setLayer3Result] = useState<Layer3Result | null>(null);
  const [layer2Result, setLayer2Result] = useState<LLMResult | null>(null);
  const [finalResult, setFinalResult] = useState<AnalyzeResponse | null>(null);
  const [phase, setPhase] = useState<AnalysisPhase>("idle");
  const [error, setError] = useState<ShieldError | null>(null);
  const runRef = useRef(0);

  const reset = useCallback(() => {
    runRef.current += 1;
    setLayer1Result(null);
    setLayer3Result(null);
    setLayer2Result(null);
    setFinalResult(null);
    setError(null);
    setPhase("idle");
    clearScan();
  }, [clearScan]);

  const analyze = useCallback(
    async (text: string) => {
      const run = ++runRef.current;
      const isCurrent = () => runRef.current === run;

      setPhase("stripping");
      setLayer1Result(null);
      setLayer3Result(null);
      setLayer2Result(null);
      setFinalResult(null);
      setError(null);
      setScanOffline(false);
      setScanStatus("loading");

      // Step 1 (§5.3, §9.1) — strip PII in the WASM engine *before* anything
      // else touches the text. `strippedText` is the ONLY value that may
      // reach the on-device classifiers or leave the device; every call site
      // below is named accordingly so a mistake is visible in review.
      //
      // If the engine is unavailable the raw text falls through, and the
      // backend's PII guard (Phase 2 §2.3.3) rejects any PII-bearing request
      // with 400 — so no PII can reach OpenAI even on this path.
      const stripped = await stripPii(text);
      if (!isCurrent()) return;
      const strippedText = stripped ?? text;

      // Step 2 — local layers in parallel (never rejects; null = unavailable).
      // DOCUMENTATION GUARD (§9.1): `strippedText` has already been through
      // `stripPii()`. Never pass `text` here — see SECURITY.md.
      setPhase("local_analysis");
      const [l1Settled, l3Settled] = await Promise.allSettled([
        classifyText(strippedText),
        matchPatterns(strippedText),
      ]);
      if (!isCurrent()) return;
      const l1 =
        l1Settled.status === "fulfilled" ? l1Settled.value : null;
      const l3 =
        l3Settled.status === "fulfilled" ? l3Settled.value : null;
      if (l1 !== null) setLayer1Result(l1);
      if (l3 !== null) setLayer3Result(l3);

      // Step 2b (§8.2) — offline: skip the API entirely and answer from the
      // on-device layers. No request is attempted, so nothing hangs.
      if (isOffline()) {
        if (l1 !== null || l3 !== null) {
          const offlineResult = buildOfflineResult(l1, l3);
          setFinalResult(offlineResult);
          setScanResult(offlineResult);
          setScanOffline(true);
          setPhase("complete");
          return;
        }
        const offlineFailure: ShieldError = {
          code: "NETWORK",
          message:
            "You're offline and on-device analysis is unavailable. Reconnect to run a full scan.",
          retryable: true,
        };
        setError(offlineFailure);
        setScanError(offlineFailure);
        setPhase("error");
        return;
      }

      // Step 3 — API call, forwarding local layer scores to the backend.
      setPhase("api_call");
      let response: AnalyzeResponse | null = null;
      let apiError: ShieldError | null = null;
      try {
        // Only the PII-stripped text crosses the network boundary.
        response = await analyzeText(strippedText, {
          ...(l1 !== null ? { layer1Score: l1.score } : {}),
          ...(l3 !== null
            ? {
                layer3Score: l3.score,
                matchedPatterns: l3.matchedPatterns.map((p) => p.name),
              }
            : {}),
        });
      } catch (err) {
        apiError = asShieldError(err);
      }
      if (!isCurrent()) return;

      setPhase("merging");

      if (response !== null) {
        // Backend score is final; only the uncertainty override is ours.
        setLayer2Result({
          score: response.layerScores.llm,
          explanation: response.explanation,
          scam_category:
            response.category === "none" ? null : response.category,
          red_flags: response.redFlags.map((f) => f.name),
          action_steps: response.actionSteps,
          source: "llm_gpt4o",
        });
        const merged = mergeLayerScores({
          s1: l1?.score ?? null,
          s2: response.layerScores.llm,
          s3: l3?.score ?? null,
        });
        const final: AnalyzeResponse = merged.uncertain
          ? {
              ...response,
              verdict: "uncertain",
              confidence: clampConfidence(response.confidence - 15),
            }
          : response;
        setFinalResult(final);
        setScanResult(final);
        setPhase("complete");
        return;
      }

      // API failed: fall back to local layers if we have them.
      const failure = apiError ?? {
        code: "NETWORK" as const,
        message: "Analysis service unavailable.",
        retryable: true,
      };
      setError(failure);
      if (l1 !== null || l3 !== null) {
        const merged = mergeLayerScores({
          s1: l1?.score ?? null,
          s2: null,
          s3: l3?.score ?? null,
        });
        const redFlags: RedFlag[] = l3
          ? l3.matchedPatterns.map((p) => ({
              name: p.name,
              severity: p.severity,
              explanation: p.explanation,
            }))
          : [];
        const final: AnalyzeResponse = {
          score: merged.score,
          verdict: merged.verdict,
          confidence: merged.confidence,
          explanation: FALLBACK_EXPLANATION,
          redFlags,
          actionSteps: FALLBACK_STEPS,
          category: "none",
          layerScores: {
            onDeviceRf: l1?.score ?? null,
            ragMatch: l3?.score ?? null,
            llm: 50,
            finalWeighted: merged.score,
          },
        };
        setFinalResult(final);
        setScanResult(final);
        setPhase("complete");
        return;
      }

      setScanError(failure);
      setPhase("error");
    },
    [
      stripPii,
      classifyText,
      matchPatterns,
      setScanResult,
      setScanError,
      setScanStatus,
      setScanOffline,
    ],
  );

  return {
    layer1Result,
    layer3Result,
    layer2Result,
    finalResult,
    phase,
    error,
    analyze,
    reset,
  };
}
