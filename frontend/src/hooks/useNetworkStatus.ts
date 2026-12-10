import { useEffect, useState } from "react";

/**
 * Phase 8 §8.2 — tracks connectivity via `navigator.onLine` plus the window
 * `online`/`offline` events. Deliberately tiny: the offline UI only needs a
 * boolean, and every consumer re-renders from this single source.
 */
export function useNetworkStatus(): { isOnline: boolean } {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return { isOnline };
}

export default useNetworkStatus;
