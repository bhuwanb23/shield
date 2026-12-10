import { useCallback, useEffect, useRef, useState } from "react";
import type { AnalyzeResponse, ShieldError } from "@shield/types/shield";
import { sendRuntimeMessage } from "../shared/runtime";

/**
 * Phase 7 §7.3 — popup orchestration hook.
 *
 * Simpler than the PWA's `useAnalyze`: no WASM, no progressive rendering, one
 * background round-trip. The service worker owns the network call and session
 * persistence; this hook only tracks view state.
 */

export type PopupAnalyzeStatus = "idle" | "loading" | "success" | "error";

export interface UsePopupAnalyzeResult {
  analyze: (text: string) => Promise<void>;
  result: AnalyzeResponse | null;
  status: PopupAnalyzeStatus;
  error: ShieldError | null;
  reset: () => void;
}

type AnalyzeReply =
  | { success: true; data: AnalyzeResponse }
  | { success: false; error: ShieldError };

export function usePopupAnalyze(): UsePopupAnalyzeResult {
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [status, setStatus] = useState<PopupAnalyzeStatus>("idle");
  const [error, setError] = useState<ShieldError | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Restore the previous result if the popup was reopened in this session.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const reply = await sendRuntimeMessage<{ result: AnalyzeResponse | null }>({
        type: "GET_RESULT",
      });
      if (cancelled || reply?.result === null || reply?.result === undefined) return;
      setResult(reply.result);
      setStatus("success");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const analyze = useCallback(async (text: string) => {
    setStatus("loading");
    setError(null);

    const reply = await sendRuntimeMessage<AnalyzeReply>({
      type: "ANALYZE_TEXT",
      payload: { text },
    });

    if (!mounted.current) return;

    if (reply === undefined) {
      setStatus("error");
      setError({
        code: "NETWORK",
        message: "SHIELD could not reach its background service. Reopen the popup and try again.",
        retryable: true,
      });
      return;
    }

    if (reply.success) {
      setResult(reply.data);
      setStatus("success");
      void sendRuntimeMessage({ type: "SAVE_RESULT", payload: { result: reply.data } });
      return;
    }

    setError(reply.error);
    setStatus("error");
  }, []);

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
    setStatus("idle");
    void sendRuntimeMessage({ type: "CLEAR_SESSION" });
  }, []);

  return { analyze, result, status, error, reset };
}
