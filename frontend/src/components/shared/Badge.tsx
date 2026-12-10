import { cn } from "../../lib/utils";

export type BadgeVariant = "safe" | "suspicious" | "danger" | "uncertain";
export type BadgeSize = "sm" | "md";

export interface BadgeProps {
  variant: BadgeVariant;
  label?: string;
  showDot?: boolean;
  size?: BadgeSize;
  className?: string;
}

interface VariantStyle {
  background: string;
  borderColor: string;
  color: string;
}

const VARIANT_STYLE: Record<BadgeVariant, VariantStyle> = {
  safe: {
    background: "rgba(16,185,129,0.15)",
    borderColor: "rgba(16,185,129,0.4)",
    color: "#10B981",
  },
  suspicious: {
    background: "rgba(245,158,11,0.15)",
    borderColor: "rgba(245,158,11,0.4)",
    color: "#F59E0B",
  },
  danger: {
    background: "rgba(239,68,68,0.15)",
    borderColor: "rgba(239,68,68,0.4)",
    color: "#EF4444",
  },
  uncertain: {
    background: "rgba(100,116,139,0.15)",
    borderColor: "rgba(100,116,139,0.4)",
    color: "#94A3B8",
  },
};

const SIZE_CLASSES: Record<BadgeSize, string> = {
  sm: "px-2 py-0.5 text-[10px]",
  md: "px-3 py-1 text-xs",
};

export function Badge({
  variant,
  label,
  showDot = true,
  size = "md",
  className,
}: BadgeProps) {
  const style = VARIANT_STYLE[variant];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-semibold uppercase tracking-wide border rounded-full",
        SIZE_CLASSES[size],
        className,
      )}
      style={style}
    >
      {showDot && (
        <span
          aria-hidden="true"
          className={cn("h-1.5 w-1.5 rounded-full", variant === "danger" && "animate-pulse")}
          style={{ backgroundColor: style.color }}
        />
      )}
      {label ?? variant}
    </span>
  );
}

export default Badge;
