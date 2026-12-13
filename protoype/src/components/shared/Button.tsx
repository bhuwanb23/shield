import { motion, type HTMLMotionProps } from "framer-motion";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/utils/cn";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  iconRight?: ReactNode;
  block?: boolean;
};

/* Monochrome: primary is simply the surface inverted. No hue anywhere. */
const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-ink text-bg border border-ink hover:opacity-85 shadow-[0_10px_28px_-18px_rgba(0,0,0,0.6)]",
  secondary:
    "bg-panel-3 text-ink border border-hair hover:bg-panel-2 hover:border-hair-2",
  danger:
    "bg-danger text-white border border-danger hover:bg-danger/85 shadow-[0_10px_28px_-18px_rgba(220,38,38,0.6)]",
  ghost:
    "bg-transparent text-body border border-transparent hover:text-ink hover:bg-[var(--c-hover)]",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[10px] gap-1.5",
  md: "h-10 px-4 text-[11px] gap-2",
  lg: "h-12 px-6 text-[12px] gap-2.5",
};

export function Button({
  variant = "primary",
  size = "md",
  icon,
  iconRight,
  block,
  className,
  children,
  ...rest
}: Props) {
  return (
    <motion.button
      type="button"
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.985 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "group relative inline-flex items-center justify-center overflow-hidden rounded-lg",
        "font-mono uppercase tracking-[0.16em] font-medium leading-none",
        "transition-colors duration-200 ease-out",
        "disabled:pointer-events-none disabled:opacity-40",
        "focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-signal",
        VARIANTS[variant],
        SIZES[size],
        block && "w-full",
        className,
      )}
      {...(rest as unknown as HTMLMotionProps<"button">)}
    >
      {/* calibration sweep on hover */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 -left-full w-1/2 skew-x-[-18deg] bg-[var(--c-sweep)] transition-all duration-500 ease-out group-hover:left-[130%]"
      />
      {icon ? <span className="relative shrink-0">{icon}</span> : null}
      <span className="relative">{children}</span>
          {iconRight ? <span className="relative shrink-0">{iconRight}</span> : null}
    </motion.button>
  );
}
