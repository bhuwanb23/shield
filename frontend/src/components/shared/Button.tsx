import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/utils";
import { Spinner } from "./Spinner";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-shield-shieldPurple text-white hover:bg-shield-electricViolet hover:glow-purple active:scale-95 shadow-lg",
  secondary:
    "bg-transparent border border-shield-shieldPurple text-shield-shieldPurple hover:bg-shield-shieldPurple/10",
  danger:
    "bg-shield-dangerRed text-white hover:bg-red-700 active:scale-95",
  ghost: "bg-transparent text-shield-foreground hover:bg-white/5",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-sm rounded-lg",
  md: "px-5 py-2.5 text-base rounded-xl",
  lg: "px-7 py-3.5 text-lg rounded-2xl",
};

const SHARED_CLASSES =
  "inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-shield-cyberCyan focus-visible:ring-offset-2 focus-visible:ring-offset-shield-deepNavy disabled:opacity-50 disabled:cursor-not-allowed";

export function Button({
  variant,
  size = "md",
  isLoading = false,
  leftIcon,
  rightIcon,
  disabled,
  className,
  children,
  onClick,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      onClick={isLoading ? undefined : onClick}
      aria-busy={isLoading || undefined}
      className={cn(SHARED_CLASSES, VARIANT_CLASSES[variant], SIZE_CLASSES[size], className)}
      {...rest}
    >
      {isLoading ? <Spinner size="sm" color="white" /> : leftIcon}
      {children}
      {rightIcon}
    </button>
  );
}

export default Button;
