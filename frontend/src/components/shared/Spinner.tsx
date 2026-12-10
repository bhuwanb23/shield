export type SpinnerSize = "xs" | "sm" | "md" | "lg";
export type SpinnerColor = "purple" | "cyan" | "white";

export interface SpinnerProps {
  size?: SpinnerSize;
  color?: SpinnerColor;
  label?: string;
}

const SIZE_PX: Record<SpinnerSize, number> = {
  xs: 12,
  sm: 16,
  md: 24,
  lg: 40,
};

const STROKE_WIDTH: Record<SpinnerSize, number> = {
  xs: 2,
  sm: 2,
  md: 2.5,
  lg: 3,
};

const COLOR_HEX: Record<SpinnerColor, string> = {
  purple: "#4F46E5",
  cyan: "#06B6D4",
  white: "#F8FAFC",
};

/** Circular SVG spinner (not border-based) with an accessible label. */
export function Spinner({
  size = "md",
  color = "purple",
  label = "Loading...",
}: SpinnerProps) {
  const px = SIZE_PX[size];
  return (
    <span role="status" className="inline-flex items-center justify-center">
      <svg
        width={px}
        height={px}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="animate-spin"
      >
        <circle
          cx="12"
          cy="12"
          r="10"
          stroke={COLOR_HEX[color]}
          strokeWidth={STROKE_WIDTH[size]}
          strokeLinecap="round"
          strokeDasharray="16 47"
        />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export default Spinner;
