import type { Verdict } from "@/lib/schemas";
import { cn } from "@/utils/cn";

export type BadgeVariant = "safe" | "suspicious" | "danger" | "uncertain";

const MAP: Record<
  BadgeVariant,
  { fg: string; bg: string; bd: string; led: string; label: string }
> = {
  safe: {
    fg: "text-safe",
    bg: "bg-safe/10",
    bd: "border-safe/40",
    led: "bg-safe ",
    label: "CLEAR",
  },
  suspicious: {
    fg: "text-amber",
    bg: "bg-amber/10",
    bd: "border-amber/40",
    led: "bg-amber ",
    label: "SUSPICIOUS",
  },
  danger: {
    fg: "text-danger",
    bg: "bg-danger/10",
    bd: "border-danger/45",
    led: "bg-danger ",
    label: "DANGER",
  },
  uncertain: {
    fg: "text-signal",
    bg: "bg-signal/10",
    bd: "border-signal/40",
    led: "bg-signal ",
    label: "UNCERTAIN",
  },
};

type Props = {
  variant: BadgeVariant;
  value?: Verdict;
  showLabel?: boolean;
  className?: string;
  pulse?: boolean;
};

export function Badge({
  variant,
  showLabel = true,
  className,
  pulse = false,
}: Props) {
  const c = MAP[variant];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5",
        "font-mono text-[10px] uppercase tracking-[0.18em] leading-none",
        c.fg,
        c.bg,
        c.bd,
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "block h-1.5 w-1.5 shrink-0 rounded-full",
          c.led,
          pulse && "animate-pulse-glow",
        )}
      />
      {showLabel ? <span>{c.label}</span> : null}
    </span>
  );
}

export function verdictToBadge(v: Verdict): BadgeVariant {
  return v;
}
