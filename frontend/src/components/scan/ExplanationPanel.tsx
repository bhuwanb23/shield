import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, WifiOff } from "lucide-react";
import type { Layer1Result, Layer3Result } from "../../types/shield";
import { Card } from "../shared/Card";
import { Spinner } from "../shared/Spinner";
import { cn } from "../../lib/utils";

/**
 * Explanation panel (Phase 5 §5.7), adapted to real types: Layer1Result has
 * no `label` field, so technical details show flag/pattern counts instead.
 */

export interface ExplanationPanelProps {
  explanation: string | null;
  isLoading: boolean;
  layer1Result: Layer1Result | null;
  layer3Result: Layer3Result | null;
  layer2Score: number | null;
  finalScore: number | null;
  weightsLabel: string;
  /** §8.2 — the result came from on-device layers only. */
  offline?: boolean;
}

const fmt = (v: number | null | undefined) => (v === null || v === undefined ? "N/A" : `${v}`);

export function ExplanationPanel({
  explanation,
  isLoading,
  layer1Result,
  layer3Result,
  layer2Score,
  finalScore,
  weightsLabel,
  offline = false,
}: ExplanationPanelProps) {
  const [showTech, setShowTech] = useState(false);

  if (isLoading) {
    return (
      <Card padding="md">
        <div className="flex items-center gap-2">
          <span className="text-xs text-shield-muted uppercase tracking-wide">
            AI Explanation
          </span>
          <Spinner size="xs" color="cyan" label="Analyzing with GPT-4o" />
          <span className="text-xs text-shield-muted">Analyzing with GPT-4o...</span>
        </div>
        {(layer1Result !== null || layer3Result !== null) && (
          <div className="mt-3 flex flex-col gap-1.5">
            <p className="text-xs text-shield-muted">
              Initial scan complete — waiting for full explanation
            </p>
            <div className="flex flex-wrap gap-1.5">
              {layer1Result !== null && (
                <span className="font-mono text-xs px-2 py-0.5 rounded-full border border-shield-border text-shield-muted">
                  ML Model: {layer1Result.score}/100
                </span>
              )}
              {layer3Result !== null && (
                <span className="font-mono text-xs px-2 py-0.5 rounded-full border border-shield-border text-shield-muted">
                  Pattern Match: {layer3Result.score}/100
                </span>
              )}
            </div>
          </div>
        )}
        <div className="mt-3 flex flex-col gap-2" aria-hidden>
          <div className="h-4 w-full animate-shimmer bg-white/5 rounded" />
          <div className="h-4 w-5/6 animate-shimmer bg-white/5 rounded" />
          <div className="h-4 w-4/5 animate-shimmer bg-white/5 rounded" />
        </div>
      </Card>
    );
  }

  if (explanation === null) {
    return null;
  }

  return (
    <Card padding="md">
      <h3 className="text-sm font-semibold text-shield-foreground">
        What SHIELD Found
      </h3>
      {offline && (
        <div className="mt-2 flex items-start gap-2 rounded-lg border border-shield-warningAmber/30 bg-shield-warningAmber/10 px-3 py-2">
          <WifiOff
            size={14}
            aria-hidden="true"
            className="mt-0.5 flex-shrink-0 text-shield-warningAmber"
          />
          <p className="text-xs text-shield-warningAmber">
            Offline result — on-device analysis only. Confidence is capped at 75%.
          </p>
        </div>
      )}
      <p className="text-sm text-shield-foreground leading-relaxed mt-2">
        {explanation}
      </p>

      <button
        type="button"
        onClick={() => setShowTech((v) => !v)}
        aria-expanded={showTech}
        className="flex items-center gap-1 text-xs text-shield-muted hover:text-shield-foreground mt-3 transition-colors"
      >
        Technical Details
        <ChevronDown
          size={14}
          aria-hidden
          className={cn(
            "transition-transform duration-200",
            showTech && "rotate-180",
          )}
        />
      </button>

      <AnimatePresence initial={false}>
        {showTech && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <dl className="mt-2 flex flex-col gap-1 font-mono text-xs text-shield-muted">
              <div className="flex justify-between gap-4">
                <dt>Layer 1 (ML Model)</dt>
                <dd>
                  {fmt(layer1Result?.score)} / 100
                  {layer1Result !== null &&
                    ` — ${layer1Result.contributingFlags.length} flags`}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Layer 2 (GPT-4o)</dt>
                <dd>{fmt(layer2Score)} / 100</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Layer 3 (Pattern Match)</dt>
                <dd>
                  {fmt(layer3Result?.score)} / 100
                  {layer3Result !== null && ` — ${layer3Result.matchCount} patterns`}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Final Weighted Score</dt>
                <dd>{fmt(finalScore)} / 100</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Weights Used</dt>
                <dd>{weightsLabel}</dd>
              </div>
            </dl>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}

export default ExplanationPanel;
