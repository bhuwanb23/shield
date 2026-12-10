import type { Config } from "tailwindcss";

/**
 * Phase 7 §7.1 — extension Tailwind config. Same SHIELD palette/animations as
 * the frontend, plus the compressed `popup-*` type scale (§7.2) and a system
 * font stack (no @fontsource bundle inside the extension).
 *
 * `content` also scans the shared frontend components that the popup imports
 * through the `@shield/*` alias — without this their utility classes would be
 * purged out of the extension CSS.
 */
export default {
  content: [
    "./src/**/*.{ts,tsx}",
    "./popup.html",
    "./options.html",
    "../frontend/src/components/shared/**/*.{ts,tsx}",
  ],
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
        sans: ["system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      fontSize: {
        "popup-xs": ["10px", { lineHeight: "14px" }],
        "popup-sm": ["11px", { lineHeight: "16px" }],
        "popup-base": ["12px", { lineHeight: "18px" }],
        "popup-lg": ["14px", { lineHeight: "20px" }],
        "popup-xl": ["16px", { lineHeight: "22px" }],
      },
      screens: {
        xs: "320px",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "pulse-glow": {
          "0%, 100%": { opacity: "0.6" },
          "50%": { opacity: "1" },
        },
        "slide-in": {
          "0%": { transform: "translateX(8px)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        "dot-fade": {
          "0%, 100%": { opacity: "0.15" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        shimmer: "shimmer 1.5s linear infinite",
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
        "slide-in": "slide-in 200ms ease-out",
        "dot-fade": "dot-fade 1.2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
