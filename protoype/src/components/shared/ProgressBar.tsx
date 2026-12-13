import * as ProgressPrimitive from "@radix-ui/react-progress";
import { motion } from "framer-motion";
import { cn } from "@/utils/cn";

export type ProgressTone = "shield" | "signal" | "safe" | "amber" | "danger";

const TONES: Record<ProgressTone, string> = {
  shield: "bg-shield ",
  signal: "bg-signal ",
  safe: "bg-safe ",
  amber: "bg-amber ",
  danger: "bg-danger ",
};

const TEXT_TONES: Record<ProgressTone, string> = {
  shield: "text-shield",
  signal: "text-signal",
  safe: "text-safe",
  amber: "text-amber",
  danger: "text-danger",
};

type Props = {
  value: number;
  tone?: ProgressTone;
  label?: string;
  showValue?: boolean;
  /** engraved scale marks every 10% */
  ticks?: boolean;
  className?: string;
};

export function ProgressBar({
  value,
  tone = "shield",
  label,
  showValue = true,
  ticks = true,
  className,
}: Props) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={cn("w-full", className)}>
      {(label || showValue) && (
        <div className="mb-2 flex items-baseline justify-between gap-3">
          {label ? <span className="legend">{label}</span> : <span />}
          {showValue && (
            <span
              className={cn(
                "font-mono tnum text-[13px] font-medium leading-none",
                TEXT_TONES[tone],
              )}
            >
              {String(v).padStart(3, "0")}
              <span className="text-legend">%</span>
            </span>
          )}
        </div>
      )}
      <ProgressPrimitive.Root
        value={v}
        max={100}
        className={cn(
          "relative h-[7px] w-full overflow-hidden rounded-full bg-panel-3",
          "border border-hair",
        )}
      >
        <ProgressPrimitive.Indicator
          className={cn("h-full transition-[width] duration-700 ease-out", TONES[tone])}
          style={{ width: `${v}%` }}
        />
        {ticks && (
          <span
            aria-hidden
            className="ticks pointer-events-none absolute inset-0 opacity-70"
          />
        )}
      </ProgressPrimitive.Root>
      <motion.div
        initial={false}
        animate={{ opacity: [0.35, 1, 0.35] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        className="mt-1.5 h-px w-full bg-gradient-to-r from-transparent via-hair-2 to-transparent"
      />
    </div>
  );
}
