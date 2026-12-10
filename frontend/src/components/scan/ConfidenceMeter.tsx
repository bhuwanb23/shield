import { useEffect, useState } from "react";
import { animate, useMotionValue } from "framer-motion";
import { AlertCircle, HelpCircle } from "lucide-react";
import { Card } from "../shared/Card";
import { Tooltip } from "../shared/Tooltip";

/**
 * Confidence arc gauge (Phase 5 §5.5): 180° semicircle, radius 80,
 * gradient fill animated over 800ms, low-confidence caveat, help tooltip.
 */

const ARC_LENGTH = Math.PI * 80; // ≈ 251.33

export interface ConfidenceMeterProps {
  confidence: number;
  isPartial: boolean;
}

export function ConfidenceMeter({ confidence, isPartial }: ConfidenceMeterProps) {
  const motionValue = useMotionValue(0);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    motionValue.set(0);
    const controls = animate(motionValue, confidence, {
      duration: 0.8,
      ease: "easeOut",
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confidence]);

  const dashOffset = ARC_LENGTH * (1 - display / 100);

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 200 110"
        className="w-full max-w-[220px]"
        role="img"
        aria-label={`Confidence ${display} percent`}
      >
        <defs>
          <linearGradient id="conf-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
        </defs>
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={12}
          strokeLinecap="round"
        />
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="url(#conf-gradient)"
          strokeWidth={12}
          strokeLinecap="round"
          strokeDasharray={ARC_LENGTH}
          strokeDashoffset={dashOffset}
        />
        <text
          x={100}
          y={95}
          textAnchor="middle"
          fontSize={28}
          fontWeight={700}
          fill="#F8FAFC"
        >
          {display}%
        </text>
        <text x={100} y={108} textAnchor="middle" fontSize={10} fill="#64748B">
          confidence
        </text>
      </svg>

      <div className="flex items-center gap-1.5 mt-1">
        <Tooltip
          content="Confidence reflects how much our 3 analysis layers agree. High confidence means all layers reached similar conclusions. Low confidence means they disagreed."
          side="bottom"
        >
          <button
            type="button"
            aria-label="What does confidence mean?"
            className="text-shield-muted hover:text-shield-foreground transition-colors"
          >
            <HelpCircle size={14} />
          </button>
        </Tooltip>
        {isPartial && (
          <span className="text-[10px] text-shield-muted">(updating)</span>
        )}
      </div>

      {confidence < 40 && !isPartial && (
        <Card padding="sm" className="mt-3">
          <div className="flex items-start gap-2">
            <AlertCircle
              size={16}
              className="text-shield-warningAmber flex-shrink-0 mt-0.5"
              aria-hidden
            />
            <p className="text-xs text-shield-muted">
              Low confidence — this result should be treated cautiously. Consider
              additional verification.
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}

export default ConfidenceMeter;
