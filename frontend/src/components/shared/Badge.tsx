import { cn } from "../../lib/utils";

export type BadgeVariant = "safe" | "suspicious" | "danger" | "uncertain";
export type BadgeSize = "sm" | "md";

export interface BadgeProps {
  variant: BadgeVariant;
  /** Explicit text. Default keeps the legacy lowercase variant name (safe/suspicious/…) which tests and pages rely on. */
  label?: string;
  showDot?: boolean;
  size?: BadgeSize;
  /** Prototype aliases */
  showLabel?: boolean;
  pulse?: boolean;
  className?: string;
}

const MAP: Record<BadgeVariant, { fg: string; bg: string; bd: string; led: string; upper: string }> = {
  safe: { fg: "text-safe", bg: "bg-safe/10", bd: "border-safe/40", led: "bg-safe", upper: "CLEAR" },
  suspicious: { fg: "text-amber", bg: "bg-amber/10", bd: "border-amber/40", led: "bg-amber", upper: "SUSPICIOUS" },
  danger: { fg: "text-danger", bg: "bg-danger/10", bd: "border-danger/45", led: "bg-danger", upper: "DANGER" },
  uncertain: { fg: "text-signal", bg: "bg-signal/10", bd: "border-signal/40", led: "bg-signal", upper: "UNCERTAIN" },
};

export function Badge({ variant, label, showDot = true, size = "md", showLabel, pulse = false, className }: BadgeProps) {
  const c = MAP[variant];
  const text = label ?? variant;
  const hideText = showLabel === false && label === undefined;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md border font-mono uppercase tracking-[0.16em] leading-none", size === "sm" ? "px-2 py-1 text-[9px]" : "px-2.5 py-1.5 text-[10px]", c.fg, c.bg, c.bd, className)}>
      {showDot && <span aria-hidden className={cn("block h-1.5 w-1.5 shrink-0 rounded-full", c.led, pulse && "animate-pulse-glow")} />}
      {!hideText && <span>{text}</span>}
    </span>
  );
}
export function verdictToBadge(v: BadgeVariant): BadgeVariant { return v; }
export default Badge;
