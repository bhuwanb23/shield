import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Phase 8 §8.3 — captures `beforeinstallprompt`, exposes the install trigger,
 * and tracks the permanent "don't show again" preference.
 *
 * `localStorage["shield-install-dismissed"]` is the only localStorage use in
 * SHIELD; it stores a bare boolean flag with no PII.
 */

export const INSTALL_DISMISSED_KEY = "shield-install-dismissed";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type InstallOutcome = "accepted" | "dismissed" | "unavailable";

export interface UseInstallPromptResult {
  isInstallable: boolean;
  isIOS: boolean;
  isInstalled: boolean;
  triggerInstall: () => Promise<InstallOutcome>;
  dismissForever: () => void;
  hasBeenDismissed: boolean;
}

function detectIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  if (ua.includes("iPhone") || ua.includes("iPad")) return true;
  // iPadOS 13+ reports MacIntel but is a touch device.
  return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
}

function detectInstalled(): boolean {
  if (typeof window === "undefined") return false;
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches ?? false;
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return standalone || iosStandalone;
}

function readDismissed(): boolean {
  try {
    return localStorage.getItem(INSTALL_DISMISSED_KEY) === "true";
  } catch {
    // Storage can throw in private modes; treat as not dismissed.
    return false;
  }
}

export function useInstallPrompt(): UseInstallPromptResult {
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectInstalled());
  const [hasBeenDismissed, setHasBeenDismissed] = useState<boolean>(() => readDismissed());
  const [isIOS] = useState<boolean>(() => detectIOS());
  const promptRef = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (hasBeenDismissed) return;

    const handleBeforeInstallPrompt = (event: Event) => {
      // Suppress Chrome's default mini-infobar so SHIELD controls timing.
      event.preventDefault();
      promptRef.current = event as BeforeInstallPromptEvent;
      setIsInstallable(true);
    };

    const handleAppInstalled = () => {
      promptRef.current = null;
      setIsInstallable(false);
      setIsInstalled(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, [hasBeenDismissed]);

  const triggerInstall = useCallback(async (): Promise<InstallOutcome> => {
    const prompt = promptRef.current;
    if (prompt === null) return "unavailable";

    await prompt.prompt();
    const choice = await prompt.userChoice;

    // A captured prompt can only be shown once, whatever the outcome.
    promptRef.current = null;
    setIsInstallable(false);

    return choice.outcome === "accepted" ? "accepted" : "dismissed";
  }, []);

  const dismissForever = useCallback(() => {
    try {
      localStorage.setItem(INSTALL_DISMISSED_KEY, "true");
    } catch {
      // Ignore storage failures — the in-memory flag still hides the prompt.
    }
    setHasBeenDismissed(true);
    setIsInstallable(false);
  }, []);

  return {
    isInstallable,
    isIOS,
    isInstalled,
    triggerInstall,
    dismissForever,
    hasBeenDismissed,
  };
}

export default useInstallPrompt;
