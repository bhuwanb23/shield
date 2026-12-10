import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Download, Plus, Share } from "lucide-react";
import { useInstallPrompt } from "../../hooks/useInstallPrompt";
import { useShieldStore } from "../../store/shield";
import { Button } from "./Button";
import { Card } from "./Card";

/**
 * Phase 8 §8.3 — install prompt.
 *
 * Renders only when all four conditions hold: not installed, not permanently
 * dismissed, installable (or iOS Safari), and the user has completed at least
 * one successful scan. Showing it earlier would be presumptuous.
 */

/** The exact iOS Share glyph (box with an upward arrow) — Lucide's Share2
 *  does not match what users look for on the Safari toolbar. */
function IOSShareIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v12" />
      <path d="M8 7l4-4 4 4" />
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </svg>
  );
}

const IOS_STEPS = [
  { icon: <IOSShareIcon />, title: "Tap the Share button", detail: "at the bottom of Safari" },
  { icon: <Share size={18} aria-hidden="true" />, title: "Scroll down in the menu", detail: "" },
  { icon: <Plus size={18} aria-hidden="true" />, title: "Tap 'Add to Home Screen'", detail: "" },
  { icon: <Check size={18} aria-hidden="true" />, title: "Tap 'Add' in the top right", detail: "" },
];

export function InstallPrompt() {
  const { isInstallable, isIOS, isInstalled, triggerInstall, dismissForever, hasBeenDismissed } =
    useInstallPrompt();
  const hasCompletedFirstScan = useShieldStore((s) => s.hasCompletedFirstScan);

  const [visible, setVisible] = useState(true);
  const [installedToast, setInstalledToast] = useState(false);

  useEffect(() => {
    if (!installedToast) return;
    const id = setTimeout(() => setInstalledToast(false), 3000);
    return () => clearTimeout(id);
  }, [installedToast]);

  const shouldRender =
    !isInstalled && !hasBeenDismissed && (isInstallable || isIOS) && hasCompletedFirstScan;

  const handleInstall = async () => {
    const outcome = await triggerInstall();
    if (outcome === "accepted") {
      setVisible(false);
      setInstalledToast(true);
      return;
    }
    if (outcome === "dismissed") setVisible(false);
  };

  const handleDismissTemporary = () => setVisible(false);

  return (
    <>
      <AnimatePresence>
        {shouldRender && visible && (
          <motion.div
            key="install-prompt"
            initial={{ y: 100, opacity: 0 }}
            animate={{
              y: 0,
              opacity: 1,
              // Delay only on entry: an exit that inherits it would leave a
              // dismissed prompt on screen for 1.5s.
              transition: { type: "spring", stiffness: 260, damping: 20, delay: 1.5 },
            }}
            exit={{ y: 100, opacity: 0, transition: { duration: 0.2, ease: "easeIn" } }}
            className="fixed bottom-20 left-4 right-4 z-40 mx-auto max-w-sm"
          >
            <Card padding="md" glow="purple">
              <div className="flex items-start gap-3">
                <img
                  src="/icons/icon-72.png"
                  alt="SHIELD icon"
                  width={48}
                  height={48}
                  className="h-12 w-12 flex-shrink-0 rounded-2xl"
                />
                <div>
                  <p className="text-sm font-semibold text-shield-foreground">
                    {isIOS ? "Install SHIELD on iPhone" : "Add SHIELD to your home screen"}
                  </p>
                  <p className="mt-0.5 text-xs text-shield-muted">
                    {isIOS
                      ? "Save to your home screen for quick access anytime."
                      : "Get instant access — no App Store required. Works offline for ML analysis."}
                  </p>
                </div>
              </div>

              {isIOS ? (
                <ol className="mt-3 flex flex-col gap-2">
                  {IOS_STEPS.map((step, index) => (
                    <li key={step.title} className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-shield-shieldPurple/20 text-shield-cyberCyan">
                        {step.icon}
                      </span>
                      <span className="text-xs text-shield-foreground">
                        <span className="font-medium">
                          {index + 1}. {step.title}
                        </span>
                        {step.detail.length > 0 && (
                          <span className="text-shield-muted"> {step.detail}</span>
                        )}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : null}

              <div className="mt-3 flex gap-2">
                {isIOS ? (
                  <Button variant="primary" size="sm" onClick={handleDismissTemporary}>
                    Got it
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Download size={14} />}
                    onClick={() => void handleInstall()}
                  >
                    Install
                  </Button>
                )}
                {!isIOS && (
                  <Button variant="ghost" size="sm" onClick={handleDismissTemporary}>
                    Not now
                  </Button>
                )}
              </div>

              <div className="mt-1 text-right">
                <button
                  type="button"
                  onClick={dismissForever}
                  className="text-[10px] text-shield-muted hover:text-shield-foreground hover:underline"
                >
                  Don&apos;t show again
                </button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {installedToast && (
          <motion.div
            key="installed-toast"
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-sm rounded-2xl bg-shield-safeGreen/95 px-4 py-3 text-center text-sm font-medium text-shield-deepNavy shadow-lg"
            role="status"
            aria-live="polite"
          >
            SHIELD installed! 🎉 Find it on your home screen.
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default InstallPrompt;
