# SHIELD extension

Manifest V3 Chrome extension that brings Scan Mode to the pages students already use. See the [root README](../README.md) and [phase 7 specification](../docs/03-master-build-plan.md).

**Status:** ⏳ Scaffold. `package.json` and strict `tsconfig.json` exist; the manifest, popup, service worker, and build configuration arrive in Phase 7.

## Planned surface

- Popup: paste a suspicious message or URL, show verdict, confidence, red flags, and action steps
- Service worker: API calls and short-lived session state using `chrome.storage.session`
- Minimal permissions; no persistent storage of messages
- Shared UI components with the PWA frontend

## Build (planned)

```bash
pnpm install
pnpm --dir extension build
```

Diagram: [Scan Mode user journey](../assets/images/scan-mode-flow.png).
