import * as ProgressPrimitive from "@radix-ui/react-progress";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils";

export type ProgressColorScale = "verdict" | "confidence" | "static";
export type ProgressHeight = "xs" | "sm" | "md";
export type ProgressTone = "shield" | "signal" | "safe" | "amber" | "danger";

export interface ProgressBarProps {
  value: number;
  max?: number;
  colorScale?: ProgressColorScale;
  tone?: ProgressTone;
  showLabel?: boolean;
  showValue?: boolean;
  label?: string;
  animate?: boolean;
  ticks?: boolean;
  height?: ProgressHeight;
  className?: string;
}

const TONE_BG: Record<ProgressTone, string> = { shield: "bg-shield", signal: "bg-signal", safe: "bg-safe", amber: "bg-amber", danger: "bg-danger" };
const TONE_TEXT: Record<ProgressTone, string> = { shield: "text-shield", signal: "text-signal", safe: "text-safe", amber: "text-amber", danger: "text-danger" };

function fillClass(scale: ProgressColorScale, percent: number): string {
  switch (scale) {
    case "confidence": return "bg-gradient-to-r from-shield-lift to-legend";
    case "static": return "bg-shield";
    case "verdict": default:
      if (percent >= 70) return "bg-danger";
      if (percent >= 35) return "bg-amber";
      return "bg-safe";
  }
}

/** Accessible progress bar. Legacy props (colorScale/height/showLabel/max) and prototype props (tone/showValue/ticks) both work. */
export function ProgressBar({ value, max = 100, colorScale = "verdict", tone, showLabel = false, showValue, label, animate = true, ticks, height = "sm", className }: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const percent = Math.max(0, Math.min(100, (Math.max(0, Math.min(safeMax, value)) / safeMax) * 100));
  const v = Math.round(percent);
  const barH = height === "xs" ? "h-1" : height === "md" ? "h-3" : "h-[7px]";
  const showTicks = ticks ?? true;
  const protoMode = tone !== undefined || showValue !== undefined;
  const resolvedShowValue = showValue ?? showLabel;
  const fill = tone ? TONE_BG[tone] : fillClass(colorScale, percent);
  return (
    <div className={cn("w-full", className)}>
      {protoMode && (label || resolvedShowValue) && (
        <div className="mb-2 flex items-baseline justify-between gap-3">
          {label ? <span className="legend">{label}</span> : <span />}
          {resolvedShowValue && <span className={cn("font-mono tnum text-[13px] font-medium leading-none", tone ? TONE_TEXT[tone] : "text-ink")}>{String(v).padStart(3, "0")}<span className="text-legend">%</span></span>}
        </div>
      )}
      <ProgressPrimitive.Root value={v} max={100} aria-label={label ?? "Progress"} className={cn("relative w-full overflow-hidden rounded-full bg-panel-3 border border-hair", barH)}>
        <ProgressPrimitive.Indicator asChild>
          {animate ? <motion.div className={cn("h-full transition-colors duration-500", fill)} initial={{ width: "0%" }} animate={{ width: `${percent}%` }} transition={{ duration: 0.6, ease: "easeOut" }} /> : <div className={cn("h-full transition-colors duration-500", fill)} style={{ width: `${percent}%` }} />}
        </ProgressPrimitive.Indicator>
        {showTicks && <span aria-hidden className="ticks pointer-events-none absolute inset-0 opacity-70" />}
      </ProgressPrimitive.Root>
      {showLabel && !protoMode && <p className="mt-1 text-right text-xs text-legend">{label ?? `${v}%`}</p>}
    </div>
  );
}
export default ProgressBar;
