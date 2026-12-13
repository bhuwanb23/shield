import { useEffect, useRef, useState } from "react";
import { cn } from "@/utils/cn";

export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Values settle into place rather than snapping — cubic ease-out. */
export function useCountUp(target: number, duration = 850, active = true) {
  const [value, setValue] = useState(target);
  const raf = useRef(0);

  useEffect(() => {
    if (!active || prefersReducedMotion()) {
      setValue(target);
      return;
    }
    const start = performance.now();
    const from = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(from + (target - from) * eased);
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration, active]);

  return value;
}

const TONES = {
  safe: "text-safe",
  amber: "text-amber",
  danger: "text-danger",
  signal: "text-signal",
  shield: "text-shield",
  ink: "text-ink",
  legend: "text-legend",
} as const;

export type ReadoutTone = keyof typeof TONES;

type ReadoutProps = {
  label: string;
  value: string | number;
  unit?: string;
  tone?: ReadoutTone;
  size?: "sm" | "md" | "lg";
  className?: string;
};

/** A single engraved instrument readout. Mono, tabular, always labelled. */
export function Readout({
  label,
  value,
  unit,
  tone = "ink",
  size = "md",
  className,
}: ReadoutProps) {
  const sizes = {
    sm: "text-[15px]",
    md: "text-[22px]",
    lg: "text-[34px]",
  } as const;

  return (
    <div className={cn("border-t border-hair pt-2.5", className)}>
      <div className="legend">{label}</div>
      <div
        className={cn(
          "mt-2 flex items-baseline gap-1 font-mono tnum font-medium leading-none",
          sizes[size],
          TONES[tone],
        )}
      >
        <span>{value}</span>
        {unit ? (
          <span className="text-[10px] tracking-[0.14em] text-legend">{unit}</span>
        ) : null}
      </div>
    </div>
  );
}

/** Hairline row used inside instrument panels. */
export function DataRow({
  label,
  value,
  tone = "body",
}: {
  label: string;
  value: React.ReactNode;
  tone?: "body" | "ink" | "safe" | "amber" | "danger" | "signal";
}) {
  const toneClass =
    tone === "ink"
      ? "text-ink"
      : tone === "safe"
        ? "text-safe"
        : tone === "amber"
          ? "text-amber"
          : tone === "danger"
            ? "text-danger"
            : tone === "signal"
              ? "text-signal"
              : "text-body";

  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-hair py-2 last:border-b-0">
      <span className="legend">{label}</span>
      <span
        className={cn(
          "min-w-0 truncate font-mono tnum text-[12px] tracking-[0.04em]",
          toneClass,
        )}
      >
        {value}
      </span>
    </div>
  );
}
