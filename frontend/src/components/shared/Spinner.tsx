import { cn } from "../../lib/utils";

export type SpinnerSize = "xs" | "sm" | "md" | "lg";
export type SpinnerColor = "purple" | "cyan" | "white";

const SIZE_PX: Record<SpinnerSize, number> = { xs: 12, sm: 16, md: 24, lg: 40 };

export interface SpinnerProps {
  size?: SpinnerSize | number;
  color?: SpinnerColor;
  label?: string;
  className?: string;
}

/** Calibration-arc spinner. Keeps role="status" + sr-only label for tests/a11y. */
export function Spinner({ size = "md", color = "purple", label = "Loading...", className }: SpinnerProps) {
  void color;
  const px = typeof size === "number" ? size : SIZE_PX[size];
  return (
    <span role="status" className={cn("inline-flex items-center gap-2.5", className)}>
      <svg width={px} height={px} viewBox="0 0 40 40" fill="none" aria-hidden className="shrink-0">
        <circle cx="20" cy="20" r="16" stroke="currentColor" strokeOpacity="0.16" strokeWidth="3" />
        <path d="M36 20A16 16 0 0 0 20 4" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
          <animateTransform attributeName="transform" type="rotate" from="0 20 20" to="360 20 20" dur="0.85s" repeatCount="indefinite" />
        </path>
        <circle cx="20" cy="20" r="2.5" fill="currentColor" opacity="0.9" />
      </svg>
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}
export default Spinner;
