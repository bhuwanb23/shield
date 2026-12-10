# SHIELD extension

Manifest V3 Chrome extension that brings Scan Mode to the pages students already use. See the [root README](../README.md) and the [Phase 7 specification](../docs/plans/phase_7.md).

**Status:** ✅ Implemented (Phase 7). Popup, options page, background service worker, icon set, and CRXJS build are in place.

## Surface

- **Popup (400×600)** — paste a message, link, or QR text; get verdict, confidence, red flags, and action steps. Compact crisis gateway with all six scenarios.
- **Background service worker** — owns the `POST /api/analyze` call (30s timeout), maps failures to the shared `ShieldError` shape, and manages `chrome.storage.session`.
- **Options page** — "Open SHIELD in full tab" plus the version string.
- **Privacy** — PII is stripped in the popup before anything leaves the browser; only `last_result` and `last_text` are ever stored, and only for the browser session.

## Commands

```bash
pnpm install
pnpm icons          # regenerate public/icons/*.png from the SHIELD logo geometry
pnpm typecheck
pnpm test           # vitest — shared helpers, popup components, manifest contract
pnpm build          # CRXJS build → dist/, then postbuild renames the SW to background.js
pnpm validate:dist  # structural checks on dist/ (25 assertions)
```

## Loading it

1. `pnpm build`
2. Open `chrome://extensions` and enable **Developer mode**
3. **Load unpacked** → select `extension/dist/`

## Configuration

Copy `.env.example` to `.env.local`:

- `VITE_API_BASE_URL` — edge origin used by the service worker (defaults to `https://shield-edge.workers.dev`)
- `VITE_PWA_URL` — deployed PWA origin; when set, crisis scenarios open `${VITE_PWA_URL}/crisis/<scenario>` in a full tab

## Notes

- The popup runs **API-only** (no WASM): the on-device classifier is omitted, so scoring uses the backend's Layers 2+3.
- `dist/background.js` is the CRXJS service-worker loader; the worker chunk lives in `dist/assets/`.
- No sourcemaps are emitted — extension sourcemaps are readable by anyone who loads the unpacked build.
