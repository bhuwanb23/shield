import * as Progress from "@radix-ui/react-progress";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils";

export type ProgressColorScale = "verdict" | "confidence" | "static";
export type ProgressHeight = "xs" | "sm" | "md";

export interface ProgressBarProps {
  value: number;
  max?: number;
  colorScale?: ProgressColorScale;
  showLabel?: boolean;
  label?: string;
  animate?: boolean;
  height?: ProgressHeight;
  className?: string;
}

const HEIGHT_CLASS: Record<ProgressHeight, string> = {
  xs: "h-1",
  sm: "h-2",
  md: "h-3",
};

function fillClass(scale: ProgressColorScale, percent: number): string {
  switch (scale) {
    case "confidence":
      return "bg-gradient-to-r from-shield-shieldPurple to-shield-cyberCyan";
    case "static":
      return "bg-shield-shieldPurple";
    case "verdict":
    default:
      if (percent >= 70) return "bg-shield-dangerRed";
      if (percent >= 35) return "bg-shield-warningAmber";
      return "bg-shield-safeGreen";
  }
}

/** Accessible animated progress bar; fill width animates 0 → value on mount. */
export function ProgressBar({
  value,
  max = 100,
  colorScale = "verdict",
  showLabel = false,
  label,
  animate = true,
  height = "sm",
  className,
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(safeMax, Math.max(0, value));
  const percent = (clamped / safeMax) * 100;

  return (
    <div className={cn("w-full", className)}>
      <Progress.Root
        value={percent}
        max={100}
        aria-label={label ?? "Progress"}
        className={cn(
          "relative w-full overflow-hidden rounded-full bg-white/10",
          HEIGHT_CLASS[height],
        )}
      >
        <Progress.Indicator asChild>
          {animate ? (
            <motion.div
              className={cn("h-full transition-colors duration-500", fillClass(colorScale, percent))}
              initial={{ width: "0%" }}
              animate={{ width: `${percent}%` }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            />
          ) : (
            <div
              className={cn("h-full transition-colors duration-500", fillClass(colorScale, percent))}
              style={{ width: `${percent}%` }}
            />
          )}
        </Progress.Indicator>
      </Progress.Root>
      {showLabel && (
        <p className="mt-1 text-right text-xs text-shield-muted">
          {label ?? `${Math.round(percent)}%`}
        </p>
      )}
    </div>
  );
}

export default ProgressBar;
