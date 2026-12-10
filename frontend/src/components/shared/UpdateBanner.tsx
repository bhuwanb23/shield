import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/**
 * Phase 8 §8.2 — service-worker update toast.
 *
 * Listens for `controllerchange` on `navigator.serviceWorker`. One guard
 * matters: with `clientsClaim: true` the *first* install also fires
 * `controllerchange` (the new SW claims the page). That is not an update, so
 * the banner only appears when a controller already existed at mount.
 */
export function UpdateBanner() {
  const [visible, setVisible] = useState(false);
  const hadController = useRef(false);

  useEffect(() => {
    if (typeof navigator === "undefined" || navigator.serviceWorker === undefined) return;

    hadController.current = navigator.serviceWorker.controller !== null;

    const handleControllerChange = () => {
      if (!hadController.current) {
        // First install claimed this page — not an update.
        hadController.current = true;
        return;
      }
      setVisible(true);
    };

    navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);
    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    const id = setTimeout(() => setVisible(false), 8000);
    return () => clearTimeout(id);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="update-banner"
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          className="fixed bottom-4 left-4 right-4 z-50 mx-auto flex max-w-sm items-center justify-between gap-4 rounded-2xl bg-shield-shieldPurple/95 px-4 py-3 text-white shadow-lg backdrop-blur-sm"
          role="status"
          aria-live="polite"
        >
          <span className="text-sm font-medium">SHIELD updated with new protections</span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="shrink-0 text-xs font-semibold text-shield-cyberCyan hover:underline"
          >
            Refresh
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default UpdateBanner;
