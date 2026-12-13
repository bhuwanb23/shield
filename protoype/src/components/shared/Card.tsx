import { motion, type HTMLMotionProps } from "framer-motion";
import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/utils/cn";

export type Glow = "none" | "shield" | "signal" | "safe" | "amber" | "danger";

/* Elevation is neutral; the STATE is carried by the coloured hairline edge,
   which reads correctly on both the dark and the light theme. */
const ELEV = "shadow-[0_22px_50px_-34px_rgba(18,16,38,0.6)]";

const GLOWS: Record<Glow, string> = {
  none: "shadow-[0_1px_2px_rgba(18,16,38,0.14)]",
  shield: ELEV,
  signal: ELEV,
  safe: ELEV,
  amber: ELEV,
  danger: ELEV,
};

const EDGE: Record<Glow, string> = {
  none: "border-hair",
  shield: "border-shield/45",
  signal: "border-signal/45",
  safe: "border-safe/45",
  amber: "border-amber/50",
  danger: "border-danger/50",
};

const TINT: Record<Glow, string> = {
  none: "",
  signal: "hover:bg-signal/[0.04]",
  shield: "hover:bg-shield/[0.04]",
  safe: "hover:bg-safe/[0.04]",
  amber: "hover:bg-amber/[0.05]",
  danger: "hover:bg-danger/[0.05]",
};

type Props = Omit<HTMLAttributes<HTMLDivElement>, "onDrag"> & {
  glow?: Glow;
  pad?: boolean;
  grain?: boolean;
  children?: ReactNode;
};

/** Instrument face: a tinted surface on a hairline grid, state shown as an edge. */
export function Card({
  glow = "none",
  pad = true,
  grain = false,
  className,
  children,
  ...rest
}: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "relative rounded-2xl border backdrop-blur-[2px]",
        "bg-gradient-to-b from-[var(--c-card-from)] to-[var(--c-card-to)]",
        EDGE[glow],
        GLOWS[glow],
        TINT[glow],
        pad && "p-5 sm:p-6",
        grain && "grain",
        className,
      )}
      {...(rest as unknown as HTMLMotionProps<"div">)}
    >
      {children}
    </motion.div>
  );
}
