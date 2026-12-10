import type { AnalyzeResponse, ShieldError } from "@shield/types/shield";

/**
 * Phase 7 §7.3 — typed message contract between the popup and the background
 * service worker. Kept in `shared/` so both sides import the same union and
 * the pure helpers here can be unit-tested without a Chrome runtime.
 */

export type BackgroundMessage =
  | { type: "ANALYZE_TEXT"; payload: { text: string } }
  | { type: "GET_TAB_URL" }
  | { type: "SAVE_RESULT"; payload: { result: AnalyzeResponse } }
  | { type: "GET_RESULT" }
  | { type: "CLEAR_SESSION" };

export type BackgroundResponse =
  | { success: true; data: AnalyzeResponse }
  | { success: false; error: ShieldError }
  | { url: string }
  | { result: AnalyzeResponse | null }
  | { success: true };

/** Session-storage keys (§7.3). Nothing else is ever persisted. */
export const SESSION_KEYS = {
  lastResult: "last_result",
  lastText: "last_text",
} as const;

/** Chrome-internal pages cannot be scanned, so their URL is withheld. */
const BLOCKED_PREFIXES = ["chrome://", "chrome-extension://", "edge://", "about:"];

export function isScannableUrl(url: string | undefined): boolean {
  if (url === undefined || url.length === 0) return false;
  const lower = url.toLowerCase();
  return !BLOCKED_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

/** Narrow an unknown runtime message to the discriminated union. */
export function isBackgroundMessage(value: unknown): value is BackgroundMessage {
  if (typeof value !== "object" || value === null) return false;
  const type = (value as { type?: unknown }).type;
  return (
    type === "ANALYZE_TEXT" ||
    type === "GET_TAB_URL" ||
    type === "SAVE_RESULT" ||
    type === "GET_RESULT" ||
    type === "CLEAR_SESSION"
  );
}

/** Type guard for the analyze reply so the popup never trusts raw JSON. */
export function isAnalyzeReply(
  value: unknown,
): value is { success: true; data: AnalyzeResponse } | { success: false; error: ShieldError } {
  if (typeof value !== "object" || value === null) return false;
  return typeof (value as { success?: unknown }).success === "boolean";
}
