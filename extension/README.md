# SHIELD extension

Manifest V3 Chrome extension that brings Scan Mode and the crisis gateway to the pages students already use. See the [root README](../README.md) and the [phase 7 specification](../docs/plans/phase_7.md).

**Status:** ✅ Phase 7 implemented. The MV3 manifest, popup, options page, background service worker, shared API/PII helpers, tests, icon generation, and a validated `dist/` build are present.

## Commands

```bash
pnpm --dir extension dev            # Vite build --watch
pnpm --dir extension build          # production build + postbuild validation
pnpm --dir extension test           # Vitest
pnpm --dir extension typecheck      # strict TypeScript check
pnpm --dir extension icons          # regenerate popup/toolbar icons
pnpm --dir extension validate:dist  # verify built extension output
```

## Layout

- `manifest.json` — MV3 permissions, popup, options, background worker
- `src/popup/` — scan input, result, crisis gateway, loading states
- `src/background/` — service worker
- `src/options/` — settings page
- `src/shared/` — API client, PII helpers, scenario mapping, formatting
- `public/icons/` — 16/32/48/128px icons generated from the SHIELD mark
- `scripts/` — icon generation, post-build validation, local dist server

The popup uses API-only mode by default (Layers 2 and 3), keeping WASM out of the service-worker-adjacent context. No message content is persisted.

Diagram: [Scan Mode user journey](../assets/images/scan-mode-flow.png).
