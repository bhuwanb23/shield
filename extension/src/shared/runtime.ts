import type { BackgroundMessage } from "./messages";

/**
 * Thin, guarded wrapper around `chrome.runtime.sendMessage`.
 *
 * MV3 supports the promise form of `sendMessage`, but the API is absent when
 * the popup is opened as a plain page (e.g. `popup.html?fullscreen=true` in a
 * normal tab, or under jsdom in tests). Callers get `undefined` in that case
 * and fall back to direct behaviour instead of throwing.
 */
export function hasExtensionRuntime(): boolean {
  return typeof chrome !== "undefined" && chrome.runtime?.sendMessage !== undefined;
}

export async function sendRuntimeMessage<T>(message: BackgroundMessage): Promise<T | undefined> {
  if (!hasExtensionRuntime()) return undefined;
  try {
    return (await chrome.runtime.sendMessage(message)) as T | undefined;
  } catch {
    // "Receiving end does not exist" when the worker is asleep/unavailable.
    return undefined;
  }
}

/** Open a URL in a new tab, or a normal window when there is no runtime. */
export function openTab(url: string): void {
  if (typeof chrome !== "undefined" && chrome.tabs?.create !== undefined) {
    void chrome.tabs.create({ url });
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

/** Absolute URL of a packaged extension page, or a relative one outside Chrome. */
export function extensionPageUrl(page: string, query = ""): string {
  const suffix = query.length > 0 ? `?${query}` : "";
  if (typeof chrome !== "undefined" && chrome.runtime?.getURL !== undefined) {
    return `${chrome.runtime.getURL(page)}${suffix}`;
  }
  return `/${page}${suffix}`;
}
