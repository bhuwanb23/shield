import { AnimatePresence, motion } from "framer-motion";
import { WifiOff } from "lucide-react";
import { useNetworkStatus } from "../../hooks/useNetworkStatus";

/**
 * Phase 8 §8.2 — offline banner. Rendered between <Header> and <main> in
 * Layout; slides down when connectivity drops and back up when it returns.
 */
export function OfflineBanner() {
  const { isOnline } = useNetworkStatus();

  return (
    <AnimatePresence initial={false}>
      {!isOnline && (
        <motion.div
          key="offline-banner"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="overflow-hidden"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center justify-between gap-4 border-b border-shield-warningAmber/30 bg-shield-warningAmber/15 px-4 py-2">
            <div className="flex items-center gap-2">
              <WifiOff size={14} className="text-shield-warningAmber" aria-hidden="true" />
              <span className="text-xs font-medium text-shield-warningAmber">
                You&apos;re offline — ML analysis still works. AI explanation unavailable.
              </span>
            </div>
            <span className="hidden shrink-0 text-[10px] text-shield-muted sm:inline">
              Layers 1 &amp; 3 active
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default OfflineBanner;
