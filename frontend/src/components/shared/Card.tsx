import { motion, type HTMLMotionProps, type MotionStyle } from "framer-motion";
import type { CSSProperties, HTMLAttributes, MouseEventHandler, ReactNode } from "react";
import { cn } from "../../lib/utils";

export type CardGlow = "none" | "purple" | "cyan" | "green" | "red" | "shield" | "signal" | "safe" | "amber" | "danger";
export type Glow = CardGlow;
export type CardPadding = "none" | "sm" | "md" | "lg";
export type CardAs = "div" | "section" | "article";

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, "onDrag"> {
  glow?: CardGlow;
  padding?: CardPadding;
  /** Prototype alias: pad=false → no padding */
  pad?: boolean;
  grain?: boolean;
  children?: ReactNode;
  as?: CardAs;
  onClick?: MouseEventHandler<HTMLElement>;
  style?: CSSProperties | undefined;
}

const ELEV = "shadow-[0_22px_50px_-34px_rgba(18,16,38,0.6)]";
const EDGE: Record<CardGlow, string> = { none: "border-hair-2", purple: "border-signal/45", cyan: "border-signal/45", green: "border-safe/45", red: "border-danger/50", shield: "border-shield/45", signal: "border-signal/45", safe: "border-safe/45", amber: "border-amber/50", danger: "border-danger/50" };
const TINT: Record<CardGlow, string> = { none: "", purple: "hover:bg-signal/[0.04]", cyan: "hover:bg-signal/[0.04]", green: "hover:bg-safe/[0.04]", red: "hover:bg-danger/[0.05]", shield: "hover:bg-shield/[0.04]", signal: "hover:bg-signal/[0.04]", safe: "hover:bg-safe/[0.04]", amber: "hover:bg-amber/[0.05]", danger: "hover:bg-danger/[0.05]" };
const GLOW_STYLE: Record<CardGlow, CSSProperties> = { none: {}, purple: { boxShadow: "0 0 20px rgba(79,70,229,0.25)" }, cyan: { boxShadow: "0 0 20px rgba(6,182,212,0.25)" }, green: { boxShadow: "0 0 20px rgba(16,185,129,0.3)" }, red: { boxShadow: "0 0 20px rgba(239,68,68,0.3)" }, shield: {}, signal: {}, safe: {}, amber: {}, danger: {} };
const PADDING_CLASS: Record<CardPadding, string> = { none: "p-0", sm: "p-3", md: "p-5 sm:p-6", lg: "p-8" };

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function Card({ glow = "none", padding, pad, grain = false, children, className, as = "div", onClick, style, ...rest }: CardProps) {
  const padClass = pad === false ? "p-0" : padding ? PADDING_CLASS[padding] : "p-5 sm:p-6";
  const clickable = onClick !== undefined;
  const MotionTag = as === "section" ? motion.section : as === "article" ? motion.article : motion.div;
  const mergedStyle = { ...GLOW_STYLE[glow], ...(style ?? {}) } as MotionStyle;
  const handleKeyDown = clickable
    ? (event: { key: string; preventDefault: () => void }) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick(event as unknown as Parameters<NonNullable<CardProps["onClick"]>>[0]);
        }
      }
    : undefined;
  return (
    <MotionTag
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.4, ease: EASE }}
      onClick={onClick}
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={handleKeyDown}
      style={mergedStyle}
      className={cn("relative rounded-2xl border backdrop-blur-[2px] bg-gradient-to-b from-[var(--c-card-from)] to-[var(--c-card-to)]", EDGE[glow], glow === "none" ? "shadow-[0_1px_2px_rgba(18,16,38,0.12)]" : ELEV, TINT[glow], padClass, grain && "grain", clickable && "cursor-pointer hover:border-hair-2 hover:-translate-y-px transition-transform", className)}
      {...(rest as unknown as HTMLMotionProps<"div">)}
    >
      {children}
    </MotionTag>
  );
}
export default Card;
