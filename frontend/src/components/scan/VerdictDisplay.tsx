import { useEffect, useState } from "react";
import { animate, motion, useMotionValue } from "framer-motion";
import { ShieldAlert, ShieldCheck, ShieldQuestion, ShieldX } from "lucide-react";
import type { ScamCategory, Verdict } from "../../types/shield";
import { Badge } from "../shared/Badge";
import { Card, type CardGlow } from "../shared/Card";
import { Spinner } from "../shared/Spinner";
import { cn } from "../../lib/utils";

/**
 * Verdict card (Phase 5 §5.4): slide-up entry, score count-up over 600ms,
 * verdict-coded colors/icons, danger pulse ring, partial-state spinner.
 */

export interface VerdictDisplayProps {
  verdict: Verdict;
  score: number;
  scamCategory: ScamCategory | null;
  sourceLayers: string[];
  isPartial: boolean;
}

const CATEGORY_LABELS: Partial<Record<ScamCategory, string>> = {
  phishing: "Phishing",
  task_job: "Task / Job Scam",
  impersonation: "Impersonation",
  qr_quishing: "QR Code Scam",
  investment_crypto: "Investment / Crypto",
  romance_social: "Romance Scam",
};

const CONFIG: Record<
  Verdict,
  {
    label: string;
    tagline: string;
    glow: CardGlow;
    tintClass: string;
    textClass: string;
    badgeLabel: string;
  }
> = {
  safe: {
    label: "SAFE",
    tagline: "No significant threats detected",
    glow: "green",
    tintClass: "bg-shield-safeGreen/5",
    textClass: "text-shield-safeGreen",
    badgeLabel: "Safe",
  },
  suspicious: {
    label: "SUSPICIOUS",
    tagline: "Proceed with caution",
    glow: "none",
    tintClass: "bg-shield-warningAmber/5 border-shield-warningAmber/50",
    textClass: "text-shield-warningAmber",
    badgeLabel: "Suspicious",
  },
  danger: {
    label: "DANGER",
    tagline: "High risk — take action",
    glow: "red",
    tintClass: "bg-shield-dangerRed/5",
    textClass: "text-shield-dangerRed",
    badgeLabel: "Danger",
  },
  uncertain: {
    label: "UNCERTAIN",
    tagline: "Analysis layers disagree — treat as suspicious",
    glow: "purple",
    tintClass: "bg-shield-electricViolet/5",
    textClass: "text-shield-electricViolet",
    badgeLabel: "Uncertain",
  },
};

function VerdictIcon({ verdict }: { verdict: Verdict }) {
  switch (verdict) {
    case "safe":
      return <ShieldCheck size={48} className="text-shield-safeGreen" aria-hidden />;
    case "suspicious":
      return (
        <ShieldAlert size={48} className="text-shield-warningAmber" aria-hidden />
      );
    case "danger":
      return (
        <span className="animate-pulse inline-flex">
          <ShieldX size={48} className="text-shield-dangerRed" aria-hidden />
        </span>
      );
    case "uncertain":
      return (
        <ShieldQuestion size={48} className="text-shield-electricViolet" aria-hidden />
      );
  }
}

export function VerdictDisplay({
  verdict,
  score,
  scamCategory,
  sourceLayers,
  isPartial,
}: VerdictDisplayProps) {
  const config = CONFIG[verdict];
  // §5.4: partial spinner fades out over 200ms when analysis completes.
  const [showSpinner, setShowSpinner] = useState(isPartial);
  useEffect(() => {
    if (isPartial) {
      setShowSpinner(true);
      return;
    }
    const id = window.setTimeout(() => setShowSpinner(false), 200);
    return () => window.clearTimeout(id);
  }, [isPartial]);
  const motionScore = useMotionValue(0);
  const [displayScore, setDisplayScore] = useState(0);

  // Count-up 0 → score over 600ms (also on score change from partial→final).
  useEffect(() => {
    motionScore.set(0);
    const controls = animate(motionScore, score, {
      duration: 0.6,
      ease: "easeOut",
      onUpdate: (v) => setDisplayScore(Math.round(v)),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [score, verdict]);

  const categoryLabel =
    scamCategory !== null && scamCategory !== "none"
      ? (CATEGORY_LABELS[scamCategory] ?? scamCategory)
      : null;

  const scoreClass =
    verdict === "uncertain" ? "text-shield-muted" : config.textClass;

  return (
    <motion.div
      key={verdict}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="relative"
    >
      <Card glow={config.glow} padding="lg" className={config.tintClass}>
        {verdict === "danger" && (
          <div
            aria-hidden
            className="absolute inset-0 rounded-2xl border-2 border-shield-dangerRed/40 animate-ping pointer-events-none"
          />
        )}
        <div className="flex flex-col items-center text-center gap-2">
          <VerdictIcon verdict={verdict} />
          <div className="flex items-center gap-2">
            <h2
              className={`${config.textClass} font-black text-2xl tracking-widest uppercase`}
            >
              {config.label}
            </h2>
            <Badge variant={verdict} label={config.badgeLabel} />
            {showSpinner && (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 transition-opacity duration-200",
                  !isPartial && "opacity-0",
                )}
              >
                <Spinner size="xs" color="cyan" label="Updating analysis" />
                <span className="text-xs text-shield-muted">(updating...)</span>
              </span>
            )}
          </div>
          <p className="text-shield-muted text-sm">{config.tagline}</p>
          {verdict === "uncertain" && (
            <p className="text-xs text-shield-muted">
              Treat this with caution while we determine the risk level.
            </p>
          )}
          <div className="flex items-baseline gap-2 mt-1">
            <span
              className={`text-6xl font-bold tabular-nums ${scoreClass}`}
              aria-label={`Risk score ${displayScore} out of 100`}
            >
              {displayScore}
            </span>
            <span className="text-shield-muted text-lg">/ 100</span>
          </div>
          {categoryLabel !== null && (
            <span className="bg-shield-border text-shield-foreground text-xs px-3 py-1 rounded-full border border-shield-border">
              {categoryLabel}
            </span>
          )}
          {sourceLayers.length > 0 && (
            <p className="text-[10px] text-shield-muted mt-2">
              Analysis by: {sourceLayers.join(" · ")}
            </p>
          )}
        </div>
      </Card>
    </motion.div>
  );
}

export default VerdictDisplay;
