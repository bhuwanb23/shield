import type { CSSProperties, MouseEventHandler, ReactNode } from "react";
import { cn } from "../../lib/utils";

export type CardGlow = "none" | "purple" | "cyan" | "green" | "red";
export type CardPadding = "none" | "sm" | "md" | "lg";
export type CardAs = "div" | "section" | "article";

export interface CardProps {
  glow?: CardGlow;
  padding?: CardPadding;
  children: ReactNode;
  className?: string;
  as?: CardAs;
  onClick?: MouseEventHandler<HTMLElement>;
}

const GLOW_CLASS: Record<CardGlow, string> = {
  none: "",
  purple: "glow-purple",
  cyan: "glow-cyan",
  green: "",
  red: "",
};

const GLOW_STYLE: Record<CardGlow, CSSProperties | undefined> = {
  none: undefined,
  purple: undefined,
  cyan: undefined,
  green: { boxShadow: "0 0 20px rgba(16,185,129,0.4)" },
  red: { boxShadow: "0 0 20px rgba(239,68,68,0.4)" },
};

const PADDING_CLASS: Record<CardPadding, string> = {
  none: "p-0",
  sm: "p-3",
  md: "p-5",
  lg: "p-8",
};

export function Card({
  glow = "none",
  padding = "md",
  children,
  className,
  as = "div",
  onClick,
}: CardProps) {
  const Component = as;
  const clickable = onClick !== undefined;
  return (
    <Component
      onClick={onClick}
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={
        clickable
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onClick(
                  event as unknown as Parameters<
                    NonNullable<CardProps["onClick"]>
                  >[0],
                );
              }
            }
          : undefined
      }
      style={GLOW_STYLE[glow]}
      className={cn(
        "glass-card transition-all duration-200",
        GLOW_CLASS[glow],
        PADDING_CLASS[padding],
        clickable &&
          "cursor-pointer hover:border-shield-shieldPurple/60 hover:translate-y-[-1px]",
        className,
      )}
    >
      {children}
    </Component>
  );
}

export default Card;
