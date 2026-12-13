import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import wasm from "vite-plugin-wasm";
import topLevelAwait from "vite-plugin-top-level-await";
import { VitePWA } from "vite-plugin-pwa";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DAY = 24 * 60 * 60;

/**
 * §9.1 — Content-Security-Policy, defence in depth.
 *
 * The authoritative policy is the HTTP header set at the Cloudflare edge
 * (Phase 3). A `<meta>` tag cannot carry `frame-ancestors` (header-only per
 * CSP3), so clickjacking protection relies on the edge's
 * `X-Frame-Options: DENY` + `frame-ancestors 'none'`.
 *
 * Injected for production builds only: Vite's dev server needs inline scripts
 * (Fast Refresh preamble) and a `ws://localhost` connection, so a meta CSP in
 * `index.html` would break `pnpm dev` while adding no protection there.
 */
function cspMetaPlugin() {
  const policy = [
    "default-src 'self'",
    "script-src 'self' 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self' https://*.workers.dev https://*.fly.dev",
    "worker-src 'self'",
    "media-src 'none'",
    "object-src 'none'",
    "frame-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "upgrade-insecure-requests",
  ].join("; ");

  return {
    name: "shield-csp-meta",
    apply: "build" as const,
    transformIndexHtml(html: string) {
      return html.replace(
        "<head>",
        `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`,
      );
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    wasm(),
    topLevelAwait(),
    cspMetaPlugin(),
    VitePWA({
      // §8.2 — security-relevant updates must not wait for a manual refresh.
      registerType: "autoUpdate",
      injectRegister: "auto",
      // The manifest is hand-authored at public/manifest.json (§8.1).
      manifest: false,
      manifestFilename: "manifest.json",
      // `globPatterns` below deliberately mirrors §8.2 verbatim and matches
      // no JSON, so the manifest is precached explicitly — otherwise it would
      // only reach the cache on its first runtime fetch. The icons, splash
      // screens and screenshots are already covered by `**/*.png`; listing
      // them here too would precache each file twice.
      includeAssets: ["manifest.json"],
      devOptions: {
        // The SW interferes with HMR; enable only when testing offline.
        enabled: false,
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,jpg,svg,woff2}"],
        navigateFallback: "/index.html",
        // API routes must never fall back to the app shell.
        navigateFallbackDenylist: [/^\/api/],
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        runtimeCaching: [
          // Rule 1 — app shell (HTML, JS chunks, CSS).
          {
            urlPattern: ({ request }) =>
              request.destination === "document" ||
              request.destination === "script" ||
              request.destination === "style",
            handler: "CacheFirst",
            options: {
              cacheName: "shield-app-shell-v1",
              expiration: { maxEntries: 50, maxAgeSeconds: 30 * DAY },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // Rule 2 — WASM binary (largest asset, changes only on retrain).
          {
            urlPattern: ({ url }) => url.pathname.endsWith(".wasm"),
            handler: "CacheFirst",
            options: {
              cacheName: "shield-wasm-v1",
              expiration: { maxEntries: 5, maxAgeSeconds: 90 * DAY },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // Rule 3 — data JSON (manifest.json today; pattern data ships as
          // typed TS modules bundled into JS chunks, so it is covered by
          // Rule 1 rather than a runtime JSON fetch).
          {
            urlPattern: ({ url }) =>
              url.pathname.startsWith("/") &&
              url.pathname.endsWith(".json") &&
              !url.pathname.includes("/api/"),
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "shield-data-v1",
              expiration: { maxEntries: 20, maxAgeSeconds: 7 * DAY },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // Rule 4 — fonts (content-addressed, immutable).
          {
            urlPattern: ({ request }) => request.destination === "font",
            handler: "CacheFirst",
            options: {
              cacheName: "shield-fonts-v1",
              expiration: { maxEntries: 10, maxAgeSeconds: 365 * DAY },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // Rule 5 — API calls. Never cached: a stale verdict would be
          // actively dangerous, and there is no background retry either
          // (§8.2's BackgroundSyncPlugin with maxRetentionTime 0, which is
          // the same as plain NetworkOnly). The 30s abort lives in the ky
          // client (`src/lib/api.ts`), not here.
          {
            urlPattern: ({ url }) => url.pathname.startsWith("/api/"),
            handler: "NetworkOnly",
          },
          // Rule 6 — external origins (crisis lines, FTC, NCMEC). Never
          // cached: a stale crisis resource could be dangerous.
          {
            urlPattern: ({ url }) => url.origin !== self.location.origin,
            handler: "NetworkOnly",
          },
        ],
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
