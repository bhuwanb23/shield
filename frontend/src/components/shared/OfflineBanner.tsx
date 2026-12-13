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
          <div className="flex items-center justify-between gap-4 border-b border-amber/30 bg-amber/10 px-4 py-2 sm:px-6">
            <div className="flex items-center gap-2">
              <WifiOff size={14} className="text-amber" aria-hidden="true" />
              <span className="text-xs font-medium text-amber">
                You&apos;re offline — ML analysis still works. AI explanation unavailable.
              </span>
            </div>
            <span className="hidden shrink-0 text-[10px] text-legend sm:inline">
              Layers 1 &amp; 3 active
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default OfflineBanner;
