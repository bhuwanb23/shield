import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        /* Prototype monochrome tokens, driven by --c-* CSS variables so the
           [data-theme] attribute reskins the whole app with no rebuild.
           The *-rgb channel variables exist so opacity modifiers (/10, /45…)
           work with Tailwind 3. */
        bg: "rgb(var(--c-bg-rgb) / <alpha-value>)",
        panel: {
          DEFAULT: "rgb(var(--c-panel-rgb) / <alpha-value>)",
          "2": "rgb(var(--c-panel-2-rgb) / <alpha-value>)",
          "3": "rgb(var(--c-panel-3-rgb) / <alpha-value>)",
        },
        shield: {
          DEFAULT: "rgb(var(--c-shield-rgb) / <alpha-value>)",
          deepNavy: "#0F0C29",
          shieldPurple: "#4F46E5",
          electricViolet: "#7C3AED",
          cyberCyan: "#06B6D4",
          safeGreen: "#10B981",
          warningAmber: "#F59E0B",
          dangerRed: "#EF4444",
          supportTeal: "#14B8A6",
          surface: "#1A1740",
          border: "#2D2A5E",
          muted: "#64748B",
          foreground: "#F8FAFC",
        },
        violet: "rgb(var(--c-violet-rgb) / <alpha-value>)",
        "shield-lift": "rgb(var(--c-shield-rgb) / <alpha-value>)",
        signal: "rgb(var(--c-signal-rgb) / <alpha-value>)",
        safe: "rgb(var(--c-safe-rgb) / <alpha-value>)",
        amber: "rgb(var(--c-amber-rgb) / <alpha-value>)",
        danger: "rgb(var(--c-danger-rgb) / <alpha-value>)",
        teal: "rgb(var(--c-teal-rgb) / <alpha-value>)",
        ink: "rgb(var(--c-ink-rgb) / <alpha-value>)",
        body: "rgb(var(--c-body-rgb) / <alpha-value>)",
        legend: "rgb(var(--c-legend-rgb) / <alpha-value>)",
        hair: {
          DEFAULT: "var(--c-hair)",
          "2": "var(--c-hair-2)",
        },
        band: {
          DEFAULT: "rgb(var(--c-band-rgb) / <alpha-value>)",
          "2": "var(--c-band-2)",
          ink: "var(--c-band-ink)",
          body: "var(--c-band-body)",
          legend: "var(--c-band-legend)",
          hair: "var(--c-band-hair)",
        },
      },
      fontFamily: {
        sans: ["Poppins", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        display: ["Poppins", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["IBM Plex Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      screens: {
        xs: "320px",
      },
      animation: {
        shimmer: "shimmer 1.5s linear infinite",
        "pulse-glow": "pulse-glow 2.8s ease-in-out infinite",
        "slide-in": "slide-in 0.5s cubic-bezier(0.16, 1, 0.3, 1) both",
        blink: "blink 2.6s steps(1, end) infinite",
        sweep: "sweep 1.25s cubic-bezier(0.4, 0, 0.2, 1) infinite",
      },
      keyframes: {
        shimmer: {
          from: { backgroundPosition: "-200% 0" },
          to: { backgroundPosition: "200% 0" },
        },
        "pulse-glow": {
          "0%, 100%": { opacity: "0.4", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.3)" },
        },
        "slide-in": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        blink: {
          "0%, 62%": { opacity: "1" },
          "63%, 100%": { opacity: "0.25" },
        },
        sweep: {
          "0%": { transform: "translateX(-110%)" },
          "100%": { transform: "translateX(110%)" },
        },
      },
      borderRadius: {
        xs: "8px",
        sm: "12px",
        md: "14px",
        lg: "18px",
        xl: "22px",
        "2xl": "28px",
        "3xl": "34px",
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
} satisfies Config;
