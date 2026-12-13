import type { AnalyzeResponse, ShieldError } from "@shield/types/shield";
import { mapFetchError, requestAnalysis, resolveApiBase } from "../shared/api";
import {
  SESSION_KEYS,
  isBackgroundMessage,
  isScannableUrl,
  type BackgroundMessage,
} from "../shared/messages";

/**
 * Phase 7 §7.3 — MV3 background service worker.
 *
 * Responsibilities: message routing between popup and backend, install/update
 * events, `chrome.storage.session` management, and active-tab URL retrieval.
 * MV3 workers are terminated when idle, so this file holds no module-level
 * mutable state — everything lives in session storage or the message payload.
 *
 * chrome.storage.session schema (cleared on browser restart):
 *
 * "last_result": AnalyzeResponse | undefined
 *   The most recent scan result. Restored when popup reopens within same session.
 *   Contains: score, verdict, explanation, red_flags, action_steps, source_layers.
 *   Does NOT contain: original user text, stripped text, PII.
 *
 * "last_text": string | undefined
 *   The analyzed text (PII-stripped). Used to pre-fill textarea on reopen.
 *   This is the stripped version — original user text is NEVER stored.
 *
 * No other keys are written. No data persists beyond the browser session.
 */

const API_BASE = resolveApiBase(import.meta.env as Record<string, string | undefined>);

// ── lifecycle ─────────────────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    // TODO: replace with deployed welcome URL before submission
    void chrome.tabs.create({ url: "https://shield-safety.app/welcome" });
  }
  // "update": silent — preserve the user's existing session.
});

chrome.runtime.onStartup.addListener(() => {
  // §7.3: no session state may bleed across browser restarts.
  void chrome.storage.session.clear();
});

// ── message router ────────────────────────────────────────────────────────

type SendResponse = (response: unknown) => void;

async function handleAnalyze(text: string): Promise<unknown> {
  try {
    const result = await requestAnalysis(text, { fetchImpl: fetch, apiBase: API_BASE });
    await chrome.storage.session.set({
      [SESSION_KEYS.lastResult]: result,
      [SESSION_KEYS.lastText]: text,
    });
    return { success: true, data: result };
  } catch (err) {
    const shieldError: ShieldError =
      typeof err === "object" && err !== null && "code" in err && "retryable" in err
        ? (err as ShieldError)
        : mapFetchError(err);
    return { success: false, error: shieldError };
  }
}

async function handleGetTabUrl(): Promise<unknown> {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = tabs[0]?.url;
  return { url: isScannableUrl(url) ? (url as string) : "" };
}

async function handleGetResult(): Promise<unknown> {
  const items = await chrome.storage.session.get(SESSION_KEYS.lastResult);
  const result = items[SESSION_KEYS.lastResult] as AnalyzeResponse | undefined;
  return { result: result ?? null };
}

async function route(message: BackgroundMessage): Promise<unknown> {
  switch (message.type) {
    case "ANALYZE_TEXT":
      return handleAnalyze(message.payload.text);
    case "GET_TAB_URL":
      return handleGetTabUrl();
    case "SAVE_RESULT":
      await chrome.storage.session.set({ [SESSION_KEYS.lastResult]: message.payload.result });
      return { success: true };
    case "GET_RESULT":
      return handleGetResult();
    case "CLEAR_SESSION":
      await chrome.storage.session.remove([SESSION_KEYS.lastResult, SESSION_KEYS.lastText]);
      return { success: true };
  }
}

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse: SendResponse) => {
  if (!isBackgroundMessage(message)) return false;

  void route(message)
    .then(sendResponse)
    .catch((err: unknown) => {
      sendResponse({ success: false, error: mapFetchError(err) });
    });

  // §7.3: returning true keeps the channel open for the async sendResponse.
  return true;
});
