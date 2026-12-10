import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle,
  ExternalLink,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShieldX,
} from "lucide-react";
import type { AnalyzeResponse, CrisisScenario, Verdict } from "@shield/types/shield";
import { Badge } from "@shield/components/shared/Badge";
import { Button } from "@shield/components/shared/Button";
import { cn } from "@shield/lib/utils";
import { collapseItems, truncateExplanation } from "../shared/format";
import { mapCategoryToScenario } from "../shared/scenarios";

export interface PopupResultProps {
  result: AnalyzeResponse;
  onCrisisClick: (scenario: CrisisScenario | null) => void;
  onRescan: () => void;
  onOpenFullResults: () => void;
}

const VERDICT_META: Record<
  Verdict,
  { label: string; icon: typeof Shield; bg: string; text: string; badge: "safe" | "suspicious" | "danger" | "uncertain" }
> = {
  safe: {
    label: "SAFE",
    icon: Shield,
    bg: "bg-shield-safeGreen/10",
    text: "text-shield-safeGreen",
    badge: "safe",
  },
  suspicious: {
    label: "SUSPICIOUS",
    icon: ShieldAlert,
    bg: "bg-shield-warningAmber/10",
    text: "text-shield-warningAmber",
    badge: "suspicious",
  },
  danger: {
    label: "DANGER",
    icon: ShieldX,
    bg: "bg-shield-dangerRed/10",
    text: "text-shield-dangerRed",
    badge: "danger",
  },
  uncertain: {
    label: "UNCERTAIN",
    icon: ShieldAlert,
    bg: "bg-shield-electricViolet/10",
    text: "text-shield-electricViolet",
    badge: "uncertain",
  },
};

export function PopupResult({
  result,
  onCrisisClick,
  onRescan,
  onOpenFullResults,
}: PopupResultProps) {
  const [showFullExplanation, setShowFullExplanation] = useState(false);
  const [showAllFlags, setShowAllFlags] = useState(false);
  const [showAllSteps, setShowAllSteps] = useState(false);

  const meta = VERDICT_META[result.verdict];
  const VerdictIcon = meta.icon;
  const explanation = truncateExplanation(result.explanation);
  const flags = collapseItems(result.redFlags);
  const steps = collapseItems(result.actionSteps);
  const showCrisisBridge = result.verdict === "danger" || result.verdict === "uncertain";

  return (
    <div className="flex flex-col">
      {/* 1 — verdict strip */}
      <div className={cn("flex items-center justify-between px-4 py-3", meta.bg)}>
        <div className="flex items-center gap-2">
          <VerdictIcon size={20} className={meta.text} aria-hidden="true" />
          <span className={cn("text-popup-xl font-black tracking-tight", meta.text)}>
            {meta.label}
          </span>
          <Badge variant={meta.badge} size="sm" />
        </div>
        <div className="text-right">
          <p className="text-popup-lg font-bold text-shield-foreground">{result.score}/100</p>
          <p className="text-popup-xs text-shield-muted">{result.confidence}% confident</p>
        </div>
      </div>

      {/* 2 — explanation */}
      <div className="border-b border-shield-border px-4 py-3">
        <p className="mb-1 text-popup-xs uppercase tracking-wide text-shield-muted">
          What SHIELD Found
        </p>
        <p className="text-popup-base leading-relaxed text-shield-foreground">
          {showFullExplanation ? result.explanation : explanation.text}
          {explanation.truncated && !showFullExplanation ? (
            <button
              type="button"
              onClick={() => setShowFullExplanation(true)}
              className="ml-1 text-popup-xs text-shield-cyberCyan hover:underline"
            >
              more
            </button>
          ) : null}
        </p>
      </div>

      {/* 3 — red flags */}
      <div className="border-b border-shield-border px-4 py-3">
        <p className="mb-2 text-popup-xs uppercase tracking-wide text-shield-muted">
          Red Flags ({result.redFlags.length})
        </p>
        {result.redFlags.length === 0 ? (
          <p className="flex items-center gap-1 text-popup-sm text-shield-safeGreen">
            <CheckCircle size={12} aria-hidden="true" />
            None detected
          </p>
        ) : (
          <>
            {(showAllFlags ? result.redFlags : flags.visible).map((flag) => (
              <div key={flag.name} className="mb-1 flex items-center gap-1.5">
                <AlertTriangle
                  size={12}
                  className={
                    flag.severity === "high" ? "text-shield-dangerRed" : "text-shield-warningAmber"
                  }
                  aria-hidden="true"
                />
                <span className="text-popup-sm text-shield-foreground">{flag.name}</span>
              </div>
            ))}
            {!showAllFlags && flags.hiddenCount > 0 ? (
              <button
                type="button"
                onClick={() => setShowAllFlags(true)}
                className="mt-1 text-popup-xs text-shield-muted hover:text-shield-foreground"
              >
                +{flags.hiddenCount} more
              </button>
            ) : null}
          </>
        )}
      </div>

      {/* 4 — action steps */}
      <div className="border-b border-shield-border px-4 py-3">
        <p className="mb-2 text-popup-xs uppercase tracking-wide text-shield-muted">
          Action Steps ({result.actionSteps.length})
        </p>
        <ol>
          {(showAllSteps ? result.actionSteps : steps.visible).map((step, index) => (
            <li key={`${index}-${step}`} className="mb-2 flex items-start gap-2">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-shield-shieldPurple/20 text-popup-xs font-semibold text-shield-shieldPurple">
                {index + 1}
              </span>
              <span className="text-popup-sm text-shield-foreground">{step}</span>
            </li>
          ))}
        </ol>
        {!showAllSteps && steps.hiddenCount > 0 ? (
          <button
            type="button"
            onClick={() => setShowAllSteps(true)}
            className="text-popup-xs text-shield-muted hover:text-shield-foreground"
          >
            +{steps.hiddenCount} more steps
          </button>
        ) : null}
      </div>

      {/* 5 — crisis bridge */}
      {showCrisisBridge ? (
        <div className="mx-4 my-3 flex items-center justify-between gap-2 rounded-xl border border-shield-dangerRed/30 bg-shield-dangerRed/10 p-3">
          <div>
            <p className="text-popup-sm font-semibold text-shield-dangerRed">This looks serious</p>
            <p className="text-popup-xs text-shield-muted">Get step-by-step crisis support</p>
          </div>
          <Button
            variant="danger"
            size="sm"
            onClick={() => onCrisisClick(mapCategoryToScenario(result.category))}
          >
            Help →
          </Button>
        </div>
      ) : null}

      {/* 6 — footer actions */}
      <div className="flex gap-2 px-4 py-3">
        <Button
          variant="secondary"
          size="sm"
          className="flex-1"
          leftIcon={<ExternalLink size={12} />}
          onClick={onOpenFullResults}
        >
          Open Full Results
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="flex-1"
          leftIcon={<RotateCcw size={12} />}
          onClick={onRescan}
        >
          Scan Again
        </Button>
      </div>
    </div>
  );
}
