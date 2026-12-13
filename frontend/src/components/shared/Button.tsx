import { motion, type HTMLMotionProps } from "framer-motion";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/utils";
import { Spinner } from "./Spinner";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  /** Prototype aliases for leftIcon/rightIcon */
  icon?: ReactNode;
  iconRight?: ReactNode;
  block?: boolean;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-ink text-bg border border-ink hover:opacity-85 shadow-[0_10px_28px_-18px_rgba(0,0,0,0.6)]",
  secondary: "bg-panel-3 text-ink border border-hair hover:bg-panel-2 hover:border-hair-2",
  danger: "bg-danger text-white border border-danger hover:bg-danger/85 shadow-[0_10px_28px_-18px_rgba(220,38,38,0.6)]",
  ghost: "bg-transparent text-body border border-transparent hover:text-ink hover:bg-[var(--c-hover)]",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[10px] gap-1.5 rounded-lg",
  md: "h-10 px-4 text-[11px] gap-2 rounded-lg",
  lg: "h-12 px-6 text-[12px] gap-2.5 rounded-xl",
};

export function Button({ variant = "primary", size = "md", isLoading = false, leftIcon, rightIcon, icon, iconRight, block, disabled, className, children, onClick, type = "button", ...rest }: ButtonProps) {
  const left = leftIcon ?? icon;
  const right = rightIcon ?? iconRight;
  return (
    <motion.button type={type} disabled={disabled || isLoading} onClick={isLoading ? undefined : onClick} aria-busy={isLoading || undefined} whileHover={{ y: -1 }} whileTap={{ scale: 0.985 }} transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }} className={cn("group relative inline-flex items-center justify-center overflow-hidden font-mono uppercase tracking-[0.16em] font-medium leading-none transition-colors duration-200 ease-out disabled:pointer-events-none disabled:opacity-40 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-signal", VARIANTS[variant], SIZES[size], block && "w-full", className)} {...(rest as unknown as HTMLMotionProps<"button">)}>
      <span aria-hidden className="pointer-events-none absolute inset-y-0 -left-full w-1/2 skew-x-[-18deg] bg-[var(--c-sweep)] transition-all duration-500 ease-out group-hover:left-[130%]" />
      {isLoading ? <span className="relative shrink-0"><Spinner size="sm" label="Loading..." /></span> : left ? <span className="relative shrink-0">{left}</span> : null}
      <span className="relative">{children}</span>
      {right ? <span className="relative shrink-0">{right}</span> : null}
    </motion.button>
  );
}
export default Button;
