import type { AnalyzeResponse, ShieldError } from "@shield/types/shield";

/**
 * Phase 7 §7.3 — the service worker talks to the backend with plain `fetch`
 * (no `ky` in the background bundle) and normalizes every failure into the
 * shared `ShieldError` shape so the popup renders one error contract.
 */

/** §7.3 fallback when `VITE_API_BASE_URL` is not injected at build time. */
export const DEFAULT_API_BASE = "https://shield-edge.workers.dev";

/** §7.3 request timeout. */
export const ANALYZE_TIMEOUT_MS = 30_000;

/**
 * Resolve the API base URL from build-time env, tolerating a trailing slash
 * and an already-suffixed `/api`.
 */
export function resolveApiBase(env: Record<string, string | undefined>): string {
  const raw = env["VITE_API_BASE_URL"];
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  const base = trimmed.length > 0 ? trimmed : DEFAULT_API_BASE;
  return base.replace(/\/+$/, "");
}

/** Build the analyze endpoint, avoiding a duplicated `/api` segment. */
export function buildAnalyzeUrl(base: string): string {
  const normalized = base.replace(/\/+$/, "");
  return normalized.endsWith("/api") ? `${normalized}/analyze` : `${normalized}/api/analyze`;
}

function error(code: ShieldError["code"], message: string, retryable: boolean): ShieldError {
  return { code, message, retryable };
}

/**
 * Map a thrown fetch error and/or HTTP status onto `ShieldError`.
 * `ShieldErrorCode` has no TIMEOUT member, so aborts surface as `NETWORK`
 * (retryable) — the popup copy still distinguishes them via `message`.
 */
export function mapFetchError(err: unknown, status?: number): ShieldError {
  if (typeof status === "number") {
    if (status === 429) {
      return error("RATE_LIMITED", "Too many scans in a row. Wait a moment and try again.", true);
    }
    if (status === 400 || status === 422) {
      return error("VALIDATION", "That message could not be analyzed. Try shortening it.", false);
    }
    if (status >= 500) {
      return error("SERVER_ERROR", "SHIELD's analysis service is unavailable right now.", true);
    }
  }

  if (err instanceof Error && err.name === "AbortError") {
    return error("NETWORK", "The analysis timed out. Please try again.", true);
  }
  if (err instanceof TypeError) {
    return error("NETWORK", "You appear to be offline. Check your connection.", true);
  }
  return error("SERVER_ERROR", "Something went wrong while analyzing. Please try again.", true);
}

export interface AnalyzeDeps {
  fetchImpl: typeof fetch;
  apiBase: string;
  timeoutMs?: number;
}

/**
 * POST /api/analyze from the service worker. Returns the parsed response or
 * throws a `ShieldError`-shaped object (callers send it straight back).
 */
export async function requestAnalysis(
  text: string,
  deps: AnalyzeDeps,
): Promise<AnalyzeResponse> {
  const controller = new AbortController();
  const timeoutMs = deps.timeoutMs ?? ANALYZE_TIMEOUT_MS;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await deps.fetchImpl(buildAnalyzeUrl(deps.apiBase), {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ text }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw mapFetchError(undefined, response.status);
    }
    return (await response.json()) as AnalyzeResponse;
  } catch (err) {
    // Already-normalized ShieldError objects are re-thrown untouched.
    if (typeof err === "object" && err !== null && "code" in err && "retryable" in err) {
      throw err;
    }
    throw mapFetchError(err);
  } finally {
    clearTimeout(timeoutId);
  }
}
