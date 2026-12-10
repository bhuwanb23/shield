# SHIELD frontend

React + Vite PWA for SHIELD's Scan Mode and Crisis Mode. See the [root README](../README.md) and the [master build plan](../docs/03-master-build-plan.md).

**Status:** ✅ Phase 4 core complete; Scan Mode and Crisis Mode feature work (Phases 5–6) is in progress; Phase 8 PWA assets are being added.

## Commands

```bash
pnpm --dir frontend dev         # Vite dev server
pnpm --dir frontend build       # typecheck + production build
pnpm --dir frontend test        # Vitest
pnpm --dir frontend lint        # ESLint
pnpm --dir frontend typecheck   # strict TypeScript check
```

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
