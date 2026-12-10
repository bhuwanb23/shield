import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        shield: {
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
      },
      fontFamily: {
        sans: [
          "Inter Variable",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
      },
      screens: {
        xs: "320px",
      },
      animation: {
        shimmer: "shimmer 1.5s linear infinite",
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
        "slide-in": "slide-in 200ms ease-out",
      },
      keyframes: {
        shimmer: {
          from: { backgroundPosition: "-200% 0" },
          to: { backgroundPosition: "200% 0" },
        },
        "pulse-glow": {
          "0%, 100%": { boxShadow: "0 0 0px rgba(79,70,229,0)" },
          "50%": { boxShadow: "0 0 20px rgba(79,70,229,0.6)" },
        },
        "slide-in": {
          from: { transform: "translateY(8px)", opacity: "0" },
          to: { transform: "translateY(0)", opacity: "1" },
        },
      },
      borderRadius: {
        xl: "0.75rem",
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
} satisfies Config;
