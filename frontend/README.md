# SHIELD frontend

React + Vite PWA for SHIELD's Scan Mode and Crisis Mode. See the [root README](../README.md) and the [master build plan](../docs/03-master-build-plan.md).

**Status:** ✅ Phases 4–6 complete; Phase 8 (PWA & offline) complete.

## Commands

```bash
pnpm --dir frontend dev         # Vite dev server
pnpm --dir frontend build       # typecheck + production build
pnpm --dir frontend test        # Vitest
pnpm --dir frontend lint        # ESLint
pnpm --dir frontend typecheck   # strict TypeScript check
pnpm --dir frontend icons       # regenerate PWA icons + iOS splash screens
pnpm --dir frontend screenshots # recapture manifest screenshots (needs a served build)
```

## PWA & offline (Phase 8)

- Installable via `http://localhost:4173` (or any HTTPS origin): 10 icons (8 `any` + 2 `maskable`), 6 iOS splash screens, 2 store screenshots, Scan and Crisis shortcuts.
- `vite-plugin-pwa` generates `sw.js` with 6 runtime caching rules: app shell `CacheFirst`, WASM `CacheFirst`, data JSON `StaleWhileRevalidate`, fonts `CacheFirst`, `/api/*` `NetworkOnly`, external origins `NetworkOnly`. API responses are never cached — a stale verdict would be dangerous.
- Offline: Layers 1 and 3 still run on device (57/43, confidence capped at 75) and Crisis Mode falls back to the bundled plan templates. A banner reports the degraded mode.
- Updates apply silently (`autoUpdate`); a toast offers a refresh once a new worker takes control.

`scripts/generate-icons.mjs` rasterizes the logo geometry directly (no `sharp`/ImageMagick dependency); `scripts/capture-screenshots.mjs` drives Chrome DevTools Protocol for a true 390 px mobile viewport.

## Structure

- `src/components/{scan,crisis,shared}/` — feature and shared UI
- `src/pages/` — Home, Scan, Crisis gateway, Triage, Action plan, 404
- `src/hooks/` — `useWasmEngine`, `useAnalyze`, triage flow and install/network hooks
- `src/lib/` — typed API client (camelCase, mirroring the Phase 2 backend), schemas, utilities
- `src/store/` — Zustand store and tests
- `src/workers/` — WASM worker glue
- `src/wasm/` — generated `wasm-bindgen` bindings and the ML engine `.wasm` artifact
- `public/` — manifest, icons, splash screens (Phase 8)

Keep all personal information client-side: the WASM engine strips PII before any API call.

Diagrams: [Scan Mode journey](../assets/images/scan-mode-flow.png) · [Crisis Mode journey](../assets/images/crisis-mode-flow.png) · [system architecture](../assets/images/architecture.png).
