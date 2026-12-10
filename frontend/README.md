# SHIELD frontend

React + Vite PWA for SHIELD's Scan Mode and Crisis Mode. See the [root README](../README.md) and [master build plan](../docs/03-master-build-plan.md).

**Status:** ⏳ Phase 4 scaffold. Generated WASM bindings are present in `src/wasm/`; no application code imports them yet.

## Planned stack

TypeScript 5 (strict), React 18, Vite 6, Tailwind 3.4, shadcn/ui, Framer Motion, Lucide, Zustand, TanStack Query, Zod, ky, and Vite PWA/Workbox.

## Current contents

- [`package.json`](package.json) — placeholder scripts; real `dev`/`build`/`test` commands arrive in Phase 4 / Phase 10
- [`tsconfig.json`](tsconfig.json) — extends the strict [`tsconfig.base.json`](../tsconfig.base.json)
- [`src/wasm/`](src/wasm/) — generated `wasm-bindgen` ESM glue and the ML engine `.wasm` artifact

## Upcoming structure

```
src/
  components/{scan,crisis,shared}/
  data/
  hooks/
  lib/
  pages/
  store/
  styles/
  wasm/
```

The app will load the WASM module, strip PII locally, call the backend API, and render the explainable verdict / triage flows described in [assets/](../assets/README.md). Keep all personal information client-side.

Diagrams: [Scan Mode journey](../assets/images/scan-mode-flow.png) · [Crisis Mode journey](../assets/images/crisis-mode-flow.png) · [system architecture](../assets/images/architecture.png).
