type Props = { size?: number; className?: string };

/**
 * SHIELD mark — a segmented instrument shield with a hairline cross-rule and
 * a centre indicator. Single-colour capable, legible down to 16px.
 */
export function ShieldMark({ size = 26, className }: Props) {
  return (
    <svg
      width={size}
      height={(size * 36) / 32}
      viewBox="0 0 32 36"
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id="shield-edge"
          x1="16"
          y1="1"
          x2="16"
          y2="35"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="currentColor" />
          <stop offset="1" stopColor="currentColor" />
        </linearGradient>
      </defs>

      {/* outer shell */}
      <path
        d="M16 1.6 29.6 6.2V18.7C29.6 26.7 23.8 32.4 16 34.4 8.2 32.4 2.4 26.7 2.4 18.7V6.2Z"
        stroke="url(#shield-edge)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* inner hairline */}
      <path
        d="M16 6.6 25.1 9.7V18.6C25.1 23.9 21.2 27.9 16 29.4 10.8 27.9 6.9 23.9 6.9 18.6V9.7Z"
        stroke="currentColor"
        strokeOpacity="0.34"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      {/* cross rule */}
      <path d="M6.9 18.6h18.2" stroke="currentColor" strokeOpacity="0.5" strokeWidth="0.9" />
      <path d="M16 6.6v22.8" stroke="currentColor" strokeOpacity="0.22" strokeWidth="0.9" />
      {/* centre indicator */}
      <rect x="13.5" y="16.1" width="5" height="5" fill="currentColor" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={`font-display text-[15px] font-bold uppercase leading-none tracking-[0.34em] ${className ?? ""}`}
    >
      Shield
    </span>
  );
}
