import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../../lib/utils";

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useCountUp(target: number, duration = 850, active = true) {
  const [value, setValue] = useState(target);
  const raf = useRef(0);
  useEffect(() => {
    if (!active || prefersReducedMotion()) { setValue(target); return; }
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      setValue(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration, active]);
  return value;
}

const TONES = { safe: "text-safe", amber: "text-amber", danger: "text-danger", signal: "text-signal", shield: "text-shield", ink: "text-ink", legend: "text-legend" } as const;
export type ReadoutTone = keyof typeof TONES;

export function Readout({ label, value, unit, tone = "ink", size = "md", className }: { label: string; value: string | number; unit?: string; tone?: ReadoutTone; size?: "sm" | "md" | "lg"; className?: string }) {
  const sizes = { sm: "text-[15px]", md: "text-[22px]", lg: "text-[34px]" } as const;
  return (
    <div className={cn("border-t border-hair pt-2.5", className)}>
      <div className="legend">{label}</div>
      <div className={cn("mt-2 flex items-baseline gap-1 font-mono tnum font-medium leading-none", sizes[size], TONES[tone])}>
        <span>{value}</span>{unit ? <span className="text-[10px] tracking-[0.14em] text-legend">{unit}</span> : null}
      </div>
    </div>
  );
}

export function DataRow({ label, value, tone = "body" }: { label: string; value: ReactNode; tone?: "body" | "ink" | "safe" | "amber" | "danger" | "signal" }) {
  const toneClass = tone === "ink" ? "text-ink" : tone === "safe" ? "text-safe" : tone === "amber" ? "text-amber" : tone === "danger" ? "text-danger" : tone === "signal" ? "text-signal" : "text-body";
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-hair py-2 last:border-b-0">
      <span className="legend">{label}</span>
      <span className={cn("min-w-0 truncate font-mono tnum text-[12px] tracking-[0.04em]", toneClass)}>{value}</span>
    </div>
  );
}
export default Readout;
