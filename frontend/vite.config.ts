import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import wasm from "vite-plugin-wasm";
import topLevelAwait from "vite-plugin-top-level-await";
import { VitePWA } from "vite-plugin-pwa";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    wasm(),
    topLevelAwait(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico"],
      manifest: {
        name: "SHIELD — Student Help for Intercepting Exploitation, Links & Deception",
        short_name: "SHIELD",
        description: "Real-time scam detection and crisis guidance, built for students.",
        theme_color: "#0F0C29",
        background_color: "#0F0C29",
        display: "standalone",
        start_url: "/",
        scope: "/",
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
        secure: false,
      },
    },
  },
  worker: {
    format: "es",
  },
  build: {
    target: "ES2022",
    sourcemap: mode !== "production",
    chunkSizeWarningLimit: 600,
  },
}));
