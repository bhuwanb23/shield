import { cn } from "@/utils/cn";

type Props = {
  size?: number;
  label?: string;
  className?: string;
};

/** Animated loading state — a calibration arc, not a generic spinner. */
export function Spinner({ size = 20, label, className }: Props) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden
        className="shrink-0"
      >
        <circle
          cx="20"
          cy="20"
          r="16"
          stroke="currentColor"
          strokeOpacity="0.16"
          strokeWidth="3"
        />
        <path
          d="M36 20A16 16 0 0 0 20 4"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        >
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 20 20"
            to="360 20 20"
            dur="0.85s"
            repeatCount="indefinite"
          />
        </path>
        <circle cx="20" cy="20" r="2.5" fill="currentColor" opacity="0.9" />
      </svg>
      {label ? (
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-legend">
          {label}
        </span>
      ) : null}
    </span>
  );
}
