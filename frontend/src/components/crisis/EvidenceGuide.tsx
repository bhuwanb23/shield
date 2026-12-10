import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ChevronDown } from "lucide-react";
import { cn } from "../../lib/utils";
import type { CrisisScenario } from "../../types/shield";

/**
 * Evidence preservation guide (Phase 6 §6.7). The DO NOT DELETE warning
 * is always visible; the 10 steps collapse, auto-expanded for
 * sextortion/deepfake. iOS/Android tips in a tab switcher.
 */

export interface EvidenceGuideProps {
  scenario: CrisisScenario;
  defaultExpanded?: boolean;
}

const STEPS: readonly string[] = [
  "Before taking screenshots, make sure your device has enough storage. Clear space if needed — you may need to capture many screens.",
  "On iPhone: press the Side Button + Volume Up simultaneously. The screenshot appears in the bottom-left corner — tap it to annotate. Find it in Photos → Recents.",
  "On Android: press the Power Button + Volume Down simultaneously. Screenshot saves to Gallery or Photos.",
  "Screenshot the sender's full profile: their username, display name, profile picture, bio, and follower count.",
  "Screenshot every message in the conversation — scroll to the top first, then capture downward. Make sure timestamps are visible in each screenshot.",
  "Screenshot the content itself — the images, videos, posts, or demands — before reporting. Platforms may remove content after a report.",
  "Screenshot any payment receipts, transaction IDs, or confirmation numbers if money was involved.",
  "Back up all screenshots to a cloud service or email them to yourself immediately — do not rely only on your phone.",
  "Write down the date, time, platform, and a brief description of what happened — your own notes can support a report.",
  "Save the screenshots in a folder named with the date — this makes them easier to submit to law enforcement or platforms.",
];

const IOS_TIPS: readonly string[] = [
  "iCloud Photos backs up screenshots automatically if iCloud Photos is on — check Photos → Recents, or open the Files app to find saved screenshots.",
  "AirDrop screenshots to a Mac you trust for a second copy that is not on the phone.",
  "Long screenshots: in the screenshot editor, tap Full Page (for webpages/PDFs) to capture more than one screen at once.",
];

const ANDROID_TIPS: readonly string[] = [
  "Google Photos backs up screenshots automatically if Backup is on — open Photos and check the Screenshots folder.",
  "Find screenshots in Gallery or Files → Pictures → Screenshots, and select them all at once to share or back up.",
  "Share screenshots via Google Drive (Upload) to keep a copy that survives a lost or wiped phone.",
];

type PlatformTab = "ios" | "android";

export function EvidenceGuide({ scenario, defaultExpanded = false }: EvidenceGuideProps) {
  const autoExpanded = defaultExpanded || scenario === "sextortion" || scenario === "deepfake";
  const [expanded, setExpanded] = useState(autoExpanded);
  const [tab, setTab] = useState<PlatformTab>("ios");

  const tips = tab === "ios" ? IOS_TIPS : ANDROID_TIPS;

  return (
    <section aria-label="Evidence preservation" className="mt-8">
      <div className="flex items-center gap-3 bg-shield-dangerRed/10 border border-shield-dangerRed/30 rounded-2xl px-4 py-3">
        <AlertTriangle size={18} className="text-shield-dangerRed flex-shrink-0" aria-hidden="true" />
        <p className="text-sm font-semibold text-shield-foreground">
          Do NOT delete the messages or content yet — screenshots and evidence
          are critical for reports and legal action.
        </p>
      </div>

      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center justify-between w-full mt-4 px-4 py-3 rounded-xl border border-shield-border hover:border-shield-shieldPurple/40 transition-colors no-print"
        aria-expanded={expanded}
      >
        <span className="text-sm font-semibold text-shield-foreground">
          How to Preserve Evidence
        </span>
        <ChevronDown
          size={18}
          aria-hidden="true"
          style={{
            transform: `rotate(${expanded ? 180 : 0}deg)`,
            transition: "transform 200ms",
          }}
        />
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <ol className="flex flex-col gap-3 mt-4">
              {STEPS.map((text, i) => (
                <li
                  key={i}
                  className="flex gap-2 items-start text-sm text-shield-foreground"
                >
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-shield-shieldPurple/20 border border-shield-shieldPurple/40 flex items-center justify-center text-[11px] font-bold text-shield-shieldPurple mt-0.5">
                    {i + 1}
                  </span>
                  <span className="leading-relaxed">{text}</span>
                </li>
              ))}
            </ol>

            <div className="mt-6">
              <div className="flex gap-4 border-b border-shield-border" role="tablist" aria-label="Platform tips">
                {(
                  [
                    { id: "ios" as const, label: "iPhone / iOS" },
                    { id: "android" as const, label: "Android" },
                  ]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => setTab(t.id)}
                    className={cn(
                      "pb-2 text-sm font-medium border-b-2 -mb-px transition-colors no-print",
                      tab === t.id
                        ? "border-shield-shieldPurple text-shield-foreground"
                        : "border-transparent text-shield-muted hover:text-shield-foreground",
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.ul
                  key={tab}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  className="flex flex-col gap-2 mt-3"
                >
                  {tips.map((tip) => (
                    <li key={tip} className="text-sm text-shield-muted leading-relaxed">
                      {tip}
                    </li>
                  ))}
                </motion.ul>
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default EvidenceGuide;
