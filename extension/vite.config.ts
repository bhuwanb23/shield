import path from "node:path";
import { fileURLToPath } from "node:url";
import { crx } from "@crxjs/vite-plugin";
import react from "@vitejs/plugin-react-swc";
import { defineConfig } from "vite";
import manifest from "./manifest.json";

const dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Phase 7 §7.1 — CRXJS resolves every entry point (popup.html, options.html,
 * background.js) directly from manifest.json, so no manual `input` config.
 */
export default defineConfig({
  plugins: [react(), crx({ manifest })],
  resolve: {
    alias: {
      "@ext": path.resolve(dirname, "src"),
      "@shield": path.resolve(dirname, "../frontend/src"),
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "ES2022",
    // §7.1: extension sourcemaps are readable by anyone who loads the
    // unpacked extension, so they are deliberately disabled.
    sourcemap: false,
    chunkSizeWarningLimit: 800,
  },
});
