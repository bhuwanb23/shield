# 🔌 PHASE 7 — CHROME EXTENSION (MV3): Complete Specification

---

## 7.1 — Extension Project Setup

### Workspace Registration

**File:** `shield/pnpm-workspace.yaml`

If this file does not already exist, create it at the monorepo root. It must list all workspace members:

```
packages:
  - frontend
  - extension
  - backend
  - ml-engine
  - edge
```

If it already exists from earlier phases, add `extension` to the packages array. This registers `extension/` as a pnpm workspace member, enabling shared dependency hoisting and cross-workspace `pnpm` commands from the root.

**Directory creation:** Create `extension/` at the monorepo root (sibling to `frontend/`, `backend/`, `ml-engine/`, `edge/`). Inside it, create `src/popup/`, `src/background/`, `src/content/`, and `src/shared/` as empty directories.

---

### `extension/package.json`

**Fields specification:**

- `name`: `"shield-extension"`
- `private`: `true`
- `version`: `"1.0.0"`
- `type`: `"module"`
- `scripts`:
  - `dev`: `"vite build --watch"` — watch mode for development; CRXJS does not use `vite dev` for extensions (no dev server in MV3)
  - `build`: `"vite build"`
  - `typecheck`: `"tsc --noEmit"`
- `dependencies`: list only extension-specific runtime deps not already in the workspace root. At minimum: `"react"`, `"react-dom"` (versions matching frontend), `"zustand"`, `"ky"`, `"zod"`, `"lucide-react"`, `"framer-motion"`, `"clsx"`, `"tailwind-merge"`
- `devDependencies`:
  - `"@crxjs/vite-plugin"`: `"^2.0.0-beta.23"` — the CRXJS Vite plugin for MV3; use the beta channel, as v2 is required for MV3 support
  - `"vite"`: same version as frontend workspace
  - `"@vitejs/plugin-react-swc"`: same as frontend
  - `"typescript"`: same as frontend
  - `"tailwindcss"`, `"postcss"`, `"autoprefixer"`: same versions as frontend
  - `"@types/chrome"`: `"^0.0.260"` — Chrome extension API type definitions; no runtime weight, dev only

**Important:** Do not declare `"@tanstack/react-query"` as a dependency. The extension popup makes direct API calls via `ky` and manages state through `chrome.storage.session` and a lightweight Zustand slice — TanStack Query adds unnecessary weight to the extension bundle.

---

### `extension/tsconfig.json`

**Fields specification:**

- `compilerOptions`:
  - `target`: `"ES2022"`
  - `lib`: `["ES2022", "DOM", "DOM.Iterable"]`
  - `module`: `"ESNext"`
  - `moduleResolution`: `"bundler"`
  - `jsx`: `"react-jsx"`
  - `strict`: `true`
  - `noUncheckedIndexedAccess`: `true`
  - `exactOptionalPropertyTypes`: `true`
  - `noImplicitReturns`: `true`
  - `baseUrl`: `"."`
  - `paths`: `{ "@ext/*": ["src/*"], "@shield/*": ["../frontend/src/*"] }` — the `@shield/*` alias enables importing shared components and utilities from the frontend workspace without duplication
  - `resolveJsonModule`: `true`
  - `isolatedModules`: `true`
- `include`: `["src/**/*.ts", "src/**/*.tsx", "manifest.json"]`
- `exclude`: `["node_modules", "dist"]`

**Note on `@shield/*` alias:** This alias is a TypeScript resolution path only. The actual module sharing at build time is handled via the pnpm workspace symlink. The frontend must export its shared components, hooks, and utilities — ensure `frontend/src/components/shared/`, `frontend/src/lib/`, `frontend/src/types/`, and `frontend/src/hooks/` are all accessible via this alias.

---

### `extension/manifest.json`

**Complete manifest specification:**

- `manifest_version`: `3` — MV3 is mandatory; MV2 is deprecated and will be removed from Chrome
- `name`: `"SHIELD — Student Safety Companion"`
- `short_name`: `"SHIELD"`
- `version`: `"1.0.0"`
- `description`: `"Real-time scam detection and crisis guidance for students. Paste any suspicious message, link, or QR code text — get an instant verdict."`
- `icons`:
  - `"16"`: `"icons/icon-16.png"`
  - `"32"`: `"icons/icon-32.png"`
  - `"48"`: `"icons/icon-48.png"`
  - `"128"`: `"icons/icon-128.png"`
- `action`:
  - `default_popup`: `"popup.html"`
  - `default_icon`: `{ "16": "icons/icon-16.png", "32": "icons/icon-32.png", "48": "icons/icon-48.png" }`
  - `default_title`: `"SHIELD — Scan for Scams"`
- `background`:
  - `service_worker`: `"background.js"`
  - `type`: `"module"` — required for ES module service workers in MV3
- `permissions`: `["activeTab", "scripting", "storage"]`
  - `activeTab`: allows reading the current tab's URL and title for context injection (Phase 7.2)
  - `scripting`: allows executing scripts in the active tab (used for tab URL extraction)
  - `storage`: allows `chrome.storage.session` and `chrome.storage.local` access
- `host_permissions`: `[]` — intentionally empty. The extension does not inject into arbitrary pages. All API calls go through the background service worker. No `<all_urls>` permission — this is a privacy commitment and reduces the Chrome Web Store review friction.
- `content_security_policy`:
  - `extension_pages`: `"script-src 'self' 'wasm-unsafe-eval'; object-src 'self'; connect-src 'self' https://*.workers.dev https://*.fly.dev;"` — `wasm-unsafe-eval` is required for WASM execution inside the extension popup. `connect-src` allows the popup to call the Cloudflare Worker edge URL and Fly.io backend. No `unsafe-inline`. No `unsafe-eval` beyond WASM.
- `web_accessible_resources`: one entry — `{ "resources": ["icons/*"], "matches": ["<all_urls>"] }` — only icons are web-accessible
- `options_page`: `"options.html"` — a minimal options page (created in Section 7.1 below) containing only the "Open in full tab" link and the SHIELD version number

**Icon production specification:**

Place PNG icon files in `extension/public/icons/`. For the hackathon prototype, generate all four sizes (16, 32, 48, 128) from the SHIELD shield SVG logo delivered in Phase 3. The 128px icon is used in the Chrome Web Store listing. Minimum requirement: all four sizes present before `pnpm build` is run, or Chrome will reject the extension load.

---

### `extension/vite.config.ts`

**Plugin configuration:**

Import `crx` from `@crxjs/vite-plugin` and `manifest` from `./manifest.json`. Import `react` from `@vitejs/plugin-react-swc`.

**Plugins array:** `[react(), crx({ manifest })]`. CRXJS handles all entry point resolution automatically from `manifest.json` — it discovers `popup.html`, `background.js`, and content scripts from the manifest and builds them as separate chunks. No manual `input` configuration is required.

**Resolve aliases:**

```
"@ext": path.resolve(__dirname, "src"),
"@shield": path.resolve(__dirname, "../frontend/src")
```

Both aliases must be present to match `tsconfig.json` paths.

**Build configuration:**

- `outDir`: `"dist"` — CRXJS outputs the entire packed extension here
- `emptyOutDir`: `true`
- `target`: `"ES2022"`
- `sourcemap`: `false` — do not emit sourcemaps in the extension build; Chrome extension sourcemaps are visible to anyone who loads the unpacked extension, which reveals internal code structure
- `chunkSizeWarningLimit`: `800` — extension popup bundles tend to be larger due to React; suppress false-positive warnings below 800KB

**CSS configuration:** Add `postcss.config.cjs` in `extension/` identical to `frontend/` — Tailwind must be configured separately for the extension workspace. Create `extension/tailwind.config.ts` with the same SHIELD color palette, fonts, animations, and breakpoints as `frontend/tailwind.config.ts`. The `content` array must point to `["./src/**/*.{ts,tsx}", "./popup.html", "./options.html"]`.

**`extension/popup.html`:**

A minimal HTML entrypoint. `<!DOCTYPE html>`, `<html lang="en">`, `<head>` with `charset="UTF-8"`, `name="viewport" content="width=device-width, initial-scale=1.0"`, `<title>SHIELD</title>`, `<link rel="stylesheet" href="/src/popup/index.css" />`. Body: `<div id="popup-root"></div>`, `<script type="module" src="/src/popup/main.tsx"></script>`. CRXJS resolves these paths and rewrites them into the final built `popup.html`. Do not use absolute `/` paths — CRXJS handles path rewriting automatically.

**`extension/options.html`:**

Identical structure to `popup.html` but `id="options-root"` and script points to `/src/options/main.tsx`. The options page is minimal — it only requires a single React mount with two elements: a "Open SHIELD in full tab" link and the version string. Create `extension/src/options/main.tsx` and `extension/src/options/OptionsPage.tsx` as simple shells.

**Output:** `pnpm build` from `extension/` produces a `dist/` folder containing `manifest.json`, `popup.html`, `background.js`, all icon files, and chunked JS/CSS assets. The dist folder is loadable as an unpacked extension in Chrome.

---

## 7.2 — Popup UI

### Popup Dimensions and Layout Constraint

The Chrome extension popup renders inside a browser-managed iframe-like container. Chrome enforces a maximum width of 800px and maximum height of 600px for extension popups, but sets the actual width to match `popup.html`'s body or root element width. SHIELD targets **400px wide × 600px tall** as the fixed popup viewport.

**Enforce dimensions in `extension/src/popup/PopupApp.tsx`:**

Wrap the entire popup in `<div style={{ width: "400px", minHeight: "400px", maxHeight: "600px", overflowY: "auto", backgroundColor: "#0F0C29" }}>`. The `minHeight` allows the popup to grow naturally up to 600px before scrolling. Do not use `height: "600px"` fixed — if content is shorter (e.g., idle state), the popup should not show empty space below.

The 400px width is set via inline style (not Tailwind) because Chrome reads the rendered DOM width of the popup body to determine the popup frame width. Tailwind's fixed-width classes are reliable here, but inline style is more explicit and avoids any JIT compilation timing issues.

---

### `extension/src/popup/main.tsx`

**Structure:** Import `globals.css` (a copy or symlink of the frontend's global CSS file — created at `extension/src/popup/globals.css`). Import `React`, `ReactDOM`, `PopupApp`. Mount `<PopupApp />` to `document.getElementById("popup-root")`. Wrap in `React.StrictMode`. No router — the popup is a single-page UI with no URL-based routing.

---

### `extension/src/popup/globals.css`

Do not import from `@fontsource-variable/inter` inside the extension. The font file would be bundled into the extension, adding ~100KB to the package size. Instead, use the system font stack: in `extension/tailwind.config.ts`, set `fontFamily.sans` to `["system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"]`. The popup's compact design reads cleanly at system font sizes. Keep all other SHIELD CSS variables and utility classes identical to the frontend.

---

### `extension/src/popup/PopupApp.tsx`

**Purpose:** The root component of the popup. Manages view state (which panel is showing) entirely in local React state — no React Router, no URL navigation.

**View state:**

Define `PopupView` as `"scan" | "result" | "crisis_gateway" | "scanning"` using `useState<PopupView>` with default `"scan"`.

The popup is a linear single-flow experience:
- `"scan"` → user sees `<PopupScanInput>` and the mode switcher
- `"scanning"` → analysis in progress, shows `<PopupLoadingState>`
- `"result"` → shows `<PopupResult>` with verdict, confidence, red flags, action steps
- `"crisis_gateway"` → shows `<PopupCrisisGateway>` with 6 scenario cards

**Root layout:**

`<div>` constrained to 400×600 (spec above). Three vertical sections:

1. **Popup Header** (always visible, `h-12`, never scrolls): `<PopupHeader onOpenFullTab={handleOpenFullTab} currentView={view} onBack={handleBack} />`.

2. **Popup Body** (`flex-1`, `overflow-y-auto`, `max-h-[516px]` — 600 total minus 12px header minus 36px footer): renders the active view component via a simple conditional render block. No `AnimatePresence` between top-level views to keep the bundle lean — transitions are handled within individual view components.

3. **Popup Footer** (always visible, `h-9`): contains crisis line quick links in minimal form. `<PopupFooter />`.

**Back navigation logic:**

`handleBack()`: when `view === "result"` → set to `"scan"`. When `view === "crisis_gateway"` → set to `"scan"`. When `view === "scanning"` → cannot go back (analysis in progress; ignore). This covers all non-root views.

**`handleOpenFullTab()`:** Calls `chrome.tabs.create({ url: chrome.runtime.getURL("popup.html") + "?fullscreen=true" })`. The `fullscreen=true` query param is detected in the popup's `main.tsx` — if present, it renders a full-page version of the popup UI without the 400px width constraint. This is a lightweight way to offer an expanded experience without maintaining a separate full-page HTML entry point.

---

### `extension/src/popup/PopupHeader.tsx`

**Props interface:**

- `onOpenFullTab: () => void`
- `currentView: PopupView`
- `onBack: () => void`

**Structure:** `<header className="flex items-center justify-between px-3 h-12 border-b border-shield-border bg-shield-deepNavy sticky top-0 z-10">`.

Left section: when `currentView !== "scan"` → ghost back button with `ChevronLeft` icon (size 16) `onClick={onBack}`. When `currentView === "scan"` → `<span className="text-gradient font-bold text-sm tracking-tight">SHIELD</span>` with the small shield icon.

Center section: a small status pill showing the current view context — `"Scan"` when on scan, `"Results"` when on result, `"Crisis Help"` when on crisis_gateway. Text: `text-xs text-shield-muted`.

Right section: `<button onClick={onOpenFullTab} className="text-shield-muted hover:text-shield-foreground transition-colors p-1.5 rounded-lg hover:bg-white/5" title="Open in full tab"><ExternalLink size={14} /></button>`.

The "Open in full tab" affordance is visible on every view — users should always be able to escape the constrained popup into the full PWA experience.

---

### `extension/src/popup/PopupFooter.tsx`

**Structure:** `<footer className="flex items-center justify-center gap-4 h-9 border-t border-shield-border bg-shield-deepNavy px-3">`.

Two anchor links side by side:

`<a href="https://988lifeline.org" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[10px] text-shield-supportTeal hover:underline"><Phone size={10} />988 Lifeline</a>`.

`<a href="https://crisistextline.org" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[10px] text-shield-supportTeal hover:underline"><MessageSquare size={10} />741741</a>`.

A `|` separator in `text-shield-border text-[10px]` between them.

This footer is the minimum-footprint version of the persistent crisis line requirement. Even in a 400px popup, crisis lines must always be reachable.

---

### Popup Typography Scale

The popup uses a compressed typography scale relative to the full PWA. Define extension-specific size overrides inside `extension/tailwind.config.ts` under `theme.extend.fontSize`:

- `popup-xs`: `["10px", { lineHeight: "14px" }]`
- `popup-sm`: `["11px", { lineHeight: "16px" }]`
- `popup-base`: `["12px", { lineHeight: "18px" }]`
- `popup-lg`: `["14px", { lineHeight: "20px" }]`
- `popup-xl`: `["16px", { lineHeight: "22px" }]`

These custom sizes are used only in extension-specific components (the `Popup*` components). Shared components from the frontend workspace use the standard Tailwind size scale — however, within the popup's 400px container, Tailwind's default `text-sm` (14px) and `text-xs` (12px) are still appropriate for inline text. The `popup-*` scale is for elements where additional compression is needed, such as the footer and header.

---

### `extension/src/popup/PopupScanInput.tsx`

**Purpose:** A compressed version of the full `ScanInput` from Phase 5. Shares the same logic but adapts the visual layout for 400px width. Does not import the full `ScanInput` directly — creates a new component because the layout differs enough that adapting via props would create excessive conditional logic.

**Props interface:**

- `onSubmit: (text: string) => void`
- `onSwitchToCrisis: () => void`
- `isAnalyzing: boolean`
- `initialText?: string` — pre-fills the textarea when the popup opens (from `chrome.storage.session`, see Section 7.3)

**Structure (top-to-bottom):**

**Tab switcher** (compact, renders at top of popup body):

`<div className="flex border-b border-shield-border">`. Two tab buttons: `"Scan"` and `"Crisis Help"`. Active tab: `border-b-2 border-shield-shieldPurple text-shield-foreground font-medium`. Inactive: `text-shield-muted hover:text-shield-foreground`. Height: `h-9`. Click on "Crisis Help" tab calls `onSwitchToCrisis()`.

**Textarea:**

Same auto-resize logic as the full `ScanInput` (Phase 5.2). `maxHeight: 160px` (smaller cap than the PWA's 256px). Placeholder text: single static string `"Paste any suspicious message, link, or QR code text here..."` — no cycling placeholders in the popup (reduces JS overhead for a constrained environment). `font-mono text-popup-base`. On focus, textarea border transitions to `border-shield-shieldPurple`.

**Character counter:** Same logic as full `ScanInput`. Rendered as `text-popup-xs` at right edge below textarea.

**PII strip preview:** When stripped text differs from raw text, show a compact single-line notice: `"🔒 Privacy: [N] token(s) anonymized before analysis"` in `text-popup-xs text-shield-cyberCyan`. This is a simplified version of the full preview — it shows the count only, not each individual replacement, because space is too constrained to show side-by-side before/after.

**Paste from clipboard button:** Renders as a small chip above the textarea: `<button className="text-popup-xs text-shield-muted hover:text-shield-foreground flex items-center gap-1"><ClipboardPaste size={10} />Paste from clipboard</button>`. Same `navigator.clipboard.readText()` logic as the full component.

**Current page context button:**

A unique extension-only affordance. Renders as a small chip beside the paste button: `"📋 Grab page URL"`. On click: sends a `chrome.runtime.sendMessage({ type: "GET_TAB_URL" })` message to the background service worker, which responds with the active tab's URL. The URL is inserted into the textarea as the initial content, allowing the user to scan the current page's URL without manually copying it.

Message format to background: `{ type: "GET_TAB_URL" }`. Expected response: `{ url: string }`. If the response is an empty string or an error, show inline notice `"Could not read the current page URL."` for 2 seconds.

**Analyze button:**

Full-width, `size="lg"` → compressed to `py-2.5 text-popup-lg` via className override. Label: `"Analyze"`. `leftIcon={<Shield size={16} />}`. Disabled below 20 characters. `isLoading={isAnalyzing}` shows spinner.

**WASM status indicator:** If WASM is not available, skip the status indicator entirely in the popup (do not render it). The popup operates in API-only mode by default because WASM loading in a service-worker-adjacent context is unreliable. The 3-layer flow in the popup uses only Layers 2 and 3 (via backend API). Layer 1 (WASM RF classifier) is omitted in the extension. The weighted score adjusts accordingly: Layer 2: 50%, Layer 3: 50% (the Case B fallback from Phase 5.3).

**Output:** Compact scan input renders in 400px. Paste works. URL grab sends message to background. No WASM dependency. Textarea resizes up to 160px. PII preview shows token count. Analyze disabled until 20 chars.

---

### `extension/src/popup/PopupLoadingState.tsx`

**Props interface:** None — purely presentational.

**Structure:** Full-height flex center in the popup body area. `<div className="flex flex-col items-center justify-center gap-4 py-12">`. Contents:

`<Spinner size="lg" color="cyan" />`.

`<div className="text-center">`. Heading: `<p className="text-popup-lg font-semibold text-shield-foreground">Analyzing...</p>`. Subtext: `<p className="text-popup-sm text-shield-muted mt-1">This takes a few seconds</p>`.

A subtle animated ellipsis progression: three dots that fade in and out sequentially. Implemented via CSS animation on three `<span>` elements with `animation-delay` of `0ms`, `200ms`, `400ms` respectively, each with `animate-pulse` and `opacity-0` default, `opacity-100` peak — a visual progress cue that the analysis is running.

**Output:** Centered spinner with animated dots. Renders during `"scanning"` view state.

---

### `extension/src/popup/PopupResult.tsx`

**Purpose:** A vertically compressed layout of the scan result, designed to present the most critical information first within the 400px × ~540px available result area (600 total minus header minus footer).

**Props interface:**

- `result: AnalyzeResponse`
- `onCrisisClick: (scenario: CrisisScenario | null) => void`
- `onRescan: () => void`

**Layout (top to bottom, all within scrollable body):**

**Section 1 — Verdict strip (always at top, compact):**

A full-width strip (not a card) with verdict color background tint. `<div className={cn("px-4 py-3 flex items-center justify-between", verdictBgMap[verdict])}>`.

Left: verdict icon (Lucide `Shield`, `ShieldAlert`, or `ShieldX`, size 20) + verdict label (`"SAFE"`, `"SUSPICIOUS"`, `"DANGER"`, `"UNCERTAIN"`) in `text-popup-xl font-black` + `Badge` variant matching verdict.

Right: score displayed as `"${score}/100"` in `text-popup-lg font-bold` + confidence as `"${confidence}% confident"` in `text-popup-xs text-shield-muted`.

Verdict background tints (subtle, not full-saturation): `safe → bg-shield-safeGreen/10`, `suspicious → bg-shield-warningAmber/10`, `danger → bg-shield-dangerRed/10`, `uncertain → bg-shield-electricViolet/10`.

**Section 2 — Explanation (prose, truncated with expand):**

`<div className="px-4 py-3 border-b border-shield-border">`. Label: `<p className="text-popup-xs text-shield-muted uppercase tracking-wide mb-1">What SHIELD Found</p>`. Explanation text: `<p className="text-popup-base text-shield-foreground leading-relaxed">`. If `explanation.length > 200`, show only the first 200 characters followed by `"..."` and an inline `<button className="text-shield-cyberCyan text-popup-xs hover:underline">more</button>`. On click, `useState<boolean>` toggles full text visible.

**Section 3 — Red flags (compact list):**

`<div className="px-4 py-3 border-b border-shield-border">`. Label: `<p className="text-popup-xs text-shield-muted uppercase tracking-wide mb-2">Red Flags ({redFlags.length})</p>`.

If `redFlags.length === 0`: `<p className="text-popup-sm text-shield-safeGreen flex items-center gap-1"><CheckCircle size={12} />None detected</p>`.

If 1–3 flags: render each as a single-line `<div className="flex items-center gap-1.5 mb-1">` with severity icon (size 12) and flag text in `text-popup-sm text-shield-foreground`.

If more than 3 flags: render the first 3, then `<button className="text-popup-xs text-shield-muted hover:text-shield-foreground mt-1">+{count - 3} more</button>` that expands to show all flags.

No `user_explanation` text in the popup — space is too constrained. The full explanations are available in the PWA via the "Open in full tab" affordance.

**Section 4 — Action steps (numbered, compact):**

`<div className="px-4 py-3 border-b border-shield-border">`. Label: `<p className="text-popup-xs text-shield-muted uppercase tracking-wide mb-2">Action Steps ({steps.length})</p>`.

Render first 3 steps only as `<ol>`. Each: `<li className="flex gap-2 items-start mb-2">`. Number badge (same circle style, 20px, compressed). Step text: `text-popup-sm text-shield-foreground`. If more than 3 steps, `<button className="text-popup-xs text-shield-muted">+{count - 3} more steps</button>` that expands to show all.

**Section 5 — Crisis bridge (danger/uncertain only):**

Same conditional logic as `CrisisBridge` from Phase 5.9, but visually compressed. A `<div className="mx-4 my-3 p-3 rounded-xl bg-shield-dangerRed/10 border border-shield-dangerRed/30">`. Left: `<p className="text-popup-sm font-semibold text-shield-dangerRed">This looks serious</p>` and `<p className="text-popup-xs text-shield-muted">Get step-by-step crisis support</p>`. Right: danger Button size `sm` label `"Help →"` `onClick={() => onCrisisClick(mappedScenario)}`.

**Section 6 — Footer actions:**

`<div className="px-4 py-3 flex gap-2">`. Two buttons:

`"Open Full Results"` — secondary Button `size="sm"` `leftIcon={<ExternalLink size={12} />}` → calls `chrome.tabs.create({ url: chrome.runtime.getURL("popup.html") + "?fullscreen=true&result=true" })`. The `result=true` param signals the full tab popup to restore the last result from `chrome.storage.session`.

`"Scan Again"` — ghost Button `size="sm"` `leftIcon={<RotateCcw size={12} />}` → calls `onRescan()` which sets view back to `"scan"`.

**Output:** Full result displayed in compact 400px format. Explanation truncates with expand. Red flags collapse beyond 3. Steps collapse beyond 3. Crisis bridge renders for danger/uncertain. Two footer actions always visible.

---

### `extension/src/popup/PopupCrisisGateway.tsx`

**Purpose:** A compressed version of the crisis gateway for the popup. All 6 scenarios visible via a vertical scrollable list (not a grid — 400px is too narrow for a 2-column grid of full cards).

**Props interface:**

- `onSelectScenario: (scenario: CrisisScenario) => void`
- `onOpenFullTab: () => void`

**Header banner (non-scrolling, fixed at top of this view):**

`<div className="px-4 py-2 bg-shield-supportTeal/10 border-b border-shield-supportTeal/20 flex items-center justify-between">`. Left: `<span className="text-popup-xs text-shield-supportTeal">In danger right now?</span>`. Right: `<a href="tel:988" className="text-popup-sm font-bold text-shield-supportTeal flex items-center gap-1"><Phone size={12} />Call 988</a>`.

**Scenario list:**

`<div className="flex flex-col divide-y divide-shield-border">`. Each scenario is a `<button onClick={() => onSelectScenario(scenario)} className="flex items-center gap-3 px-4 py-3 text-left hover:bg-white/5 transition-colors w-full">`.

Left: icon in a `<div className="w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center">` with scenario-specific background tint (same as full CrisisGateway spec). Icon size 16.

Center: `<div className="flex-1 min-w-0">`. Primary: `<p className="text-popup-base font-semibold text-shield-foreground">{display_name}</p>`. Secondary: `<p className="text-popup-xs text-shield-muted truncate">{description}</p>`.

Right: `<ChevronRight size={14} className="text-shield-muted flex-shrink-0" />`.

**Full tab promotion banner:**

After the last scenario, render: `<div className="px-4 py-3 border-t border-shield-border bg-shield-surface/30">`. `<p className="text-popup-xs text-shield-muted text-center">For the full crisis guidance experience</p>`. `<button onClick={onOpenFullTab} className="w-full mt-1 text-popup-xs text-shield-cyberCyan hover:underline text-center flex items-center justify-center gap-1"><ExternalLink size={10} />Open SHIELD in full tab</button>`.

**Output:** 6 scenarios as a vertical list. Emergency banner at top. Each scenario is a large tap target. Full tab promotion at bottom. No grid — single column.

---

## 7.3 — Background Service Worker

**File:** `extension/src/background/service-worker.ts`

**Purpose:** The MV3 background service worker handles: (1) message routing between popup and backend, (2) extension install/update events, (3) `chrome.storage.session` management, and (4) active tab URL retrieval. It does not hold persistent state — MV3 service workers are terminated when idle and must be stateless.

---

### Service Worker Lifecycle

**Install event handler:**

Listen on `chrome.runtime.onInstalled`. When `details.reason === "install"` (first install, not update or browser restart): call `chrome.tabs.create({ url: "https://shield-safety.app/welcome" })`. For the hackathon prototype, this URL can be a static page on the Cloudflare Workers static site. The purpose is to show an onboarding page. Add a comment in the code: `// TODO: replace with deployed welcome URL before submission`.

When `details.reason === "update"`: do nothing — silent updates preserve the user's existing session.

**Startup event handler:**

Listen on `chrome.runtime.onStartup`. Clear `chrome.storage.session` on browser startup: `chrome.storage.session.clear()`. This ensures no session state bleeds across browser restarts, consistent with the privacy-first no-persistence requirement.

---

### Message Router

**Listen on `chrome.runtime.onMessage`:**

The popup communicates with the background via typed message objects. Define a discriminated union type `BackgroundMessage`:

```
type BackgroundMessage =
  | { type: "ANALYZE_TEXT"; payload: { text: string } }
  | { type: "GET_TAB_URL" }
  | { type: "SAVE_RESULT"; payload: { result: AnalyzeResponse } }
  | { type: "GET_RESULT" }
  | { type: "CLEAR_SESSION" }
```

**Handler: `ANALYZE_TEXT`**

Receives `payload.text`. Calls the backend API endpoint `POST /api/analyze` using the `fetch()` API (available in service workers natively — no `ky` dependency needed in the background script, reducing bundle size). The URL is constructed from the environment variable `VITE_API_BASE_URL` injected at build time, or falls back to the hardcoded Cloudflare Worker URL: `https://shield-edge.workers.dev/api/analyze`.

Request: `fetch(apiUrl, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify({ text: payload.text }) })`.

Timeout: Use `AbortController` with a 30-second timeout: `const controller = new AbortController(); const timeoutId = setTimeout(() => controller.abort(), 30_000);` — pass `signal: controller.signal` to `fetch`. Clear the timeout with `clearTimeout(timeoutId)` after the response resolves or rejects.

On success: parse JSON response. Send back to popup via `sendResponse({ success: true, data: result })`. Also call `chrome.storage.session.set({ "last_result": result })` so the popup can retrieve the result after a view change or if the popup closes and reopens.

On failure: determine error type (AbortError → timeout, 429 → rate limited, 5xx → server error, TypeError → network offline). Send back `{ success: false, error: { code, message, retryable } }` matching the `ShieldError` shape.

**Important:** Return `true` from the message listener function when the response is asynchronous. In MV3 service workers, returning `true` from `chrome.runtime.onMessage` listener keeps the message channel open for async `sendResponse`. Failure to return `true` causes the popup to receive `undefined` instead of the response.

**Handler: `GET_TAB_URL`**

Query the active tab: `chrome.tabs.query({ active: true, currentWindow: true })`. Extract `tabs[0]?.url ?? ""`. Call `sendResponse({ url: tabUrl })`. Filter out Chrome internal URLs (`chrome://`, `chrome-extension://`) — if the URL starts with either prefix, return `{ url: "" }` and the popup shows the "Could not read" notice. Return `true` (async response).

**Handler: `SAVE_RESULT`**

Call `chrome.storage.session.set({ "last_result": payload.result })`. Call `sendResponse({ success: true })`. This is called by the popup when it receives a result — saves it to session storage so it survives popup close/reopen within the same browser session.

**Handler: `GET_RESULT`**

Call `chrome.storage.session.get("last_result")`. Call `sendResponse({ result: items["last_result"] ?? null })`. The popup calls this on mount to restore the previous result if one exists in session.

**Handler: `CLEAR_SESSION`**

Call `chrome.storage.session.remove("last_result")`. Call `sendResponse({ success: true })`. Called when the popup's "Scan Again" button resets the view.

---

### Session Storage Schema

`chrome.storage.session` stores at most two keys:

| Key | Type | Purpose |
|---|---|---|
| `"last_result"` | `AnalyzeResponse \| undefined` | Last successful scan result — restored on popup reopen |
| `"last_text"` | `string \| undefined` | Last analyzed text — used to pre-fill textarea on popup reopen |

**Storage limits:** `chrome.storage.session` has a quota of 1MB per extension. An `AnalyzeResponse` object is approximately 2–4KB as JSON. The two keys together will never exceed this quota.

**No other data is stored.** Crisis triage answers, action plans, and triage severity are not stored in extension session storage. These exist only in the popup's React state for the duration of the popup session. If the popup is closed during triage, the triage progress is lost — this is intentional. The user restarts from the crisis gateway.

---

### Error Handling and Retry Logic in Background

The background service worker does not implement exponential backoff for retries — that complexity belongs in the popup's UI layer where the user can see feedback. The background simply forwards errors back to the popup via `sendResponse`. The popup's `usePopupAnalyze` hook (described below) manages retry behavior.

---

### `extension/src/popup/usePopupAnalyze.ts`

**Purpose:** The popup-specific orchestration hook, replacing `useAnalyze` from Phase 5. Simpler — no WASM, no progressive rendering, single API call.

**Returns:**

```
{
  analyze: (text: string) => Promise<void>
  result: AnalyzeResponse | null
  status: "idle" | "loading" | "success" | "error"
  error: ShieldError | null
  reset: () => void
}
```

**`analyze(text: string)`:**

1. Set `status` to `"loading"`.
2. Send `{ type: "ANALYZE_TEXT", payload: { text } }` via `chrome.runtime.sendMessage()`.
3. Await the response from the background service worker.
4. If `response.success`: set `result` to `response.data`, set `status` to `"success"`. Send `{ type: "SAVE_RESULT", payload: { result: response.data } }` to persist to session.
5. If `!response.success`: set `error` to `response.error`, set `status` to `"error"`.

**`reset()`:** Set `status` to `"idle"`, `result` to `null`, `error` to `null`. Send `{ type: "CLEAR_SESSION" }` to background.

**On mount:** Send `{ type: "GET_RESULT" }` to background. If `response.result` is non-null, set `result` to it and `status` to `"success"`. This restores the previous result if the popup was reopened within the same browser session.

---

### `extension/src/popup/PopupApp.tsx` — Full View Orchestration

Update `PopupApp.tsx` to wire all hooks and components:

**On mount:** Call `usePopupAnalyze().result` restoration (via the `GET_RESULT` message on mount). If a result is restored, set `view` to `"result"` immediately.

**`handleSubmit(text: string)`:** Set `view` to `"scanning"`. Call `analyze(text)`. On `status === "success"`, set `view` to `"result"`. On `status === "error"`, set `view` to `"scan"` and render error banner inside `PopupScanInput`.

**`handleSwitchToCrisis()`:** Set `view` to `"crisis_gateway"`.

**`handleScenarioSelect(scenario: CrisisScenario)`:** Call `chrome.tabs.create({ url: chrome.runtime.getURL("popup.html") + "?fullscreen=true&crisis=" + scenario })`. Open the full-tab popup with the crisis scenario pre-selected. The popup's crisis triage flow requires too much vertical space for the 400px constraint — it always routes to the full-tab experience. Add a visual notice: `"Crisis guidance opens in a full tab"` shown for 500ms before the tab opens.

**Output:** View state machine drives the popup. Scan → Loading → Result flow. Crisis always routes to full tab. Session restoration on reopen.

---

## 7.4 — Extension Build & Test

### Pre-Build Checklist

Before running `pnpm build` in the `extension/` workspace, verify all of the following are in place:

- `extension/public/icons/` contains `icon-16.png`, `icon-32.png`, `icon-48.png`, `icon-128.png` — if any are missing, `vite build` will succeed but Chrome will refuse to load the extension with a manifest validation error
- `extension/manifest.json` version matches `extension/package.json` version
- `VITE_API_BASE_URL` environment variable is set in `extension/.env.local` to the Cloudflare Worker URL — format: `VITE_API_BASE_URL=https://shield-edge.workers.dev`
- `extension/tailwind.config.ts` `content` array includes `popup.html` and `options.html`
- The `@shield/*` alias in `extension/tsconfig.json` resolves to a valid path (`../frontend/src/`) — verify `frontend/src/` exists before building extension

---

### Build Command Sequence

From the `extension/` directory: `pnpm build`.

CRXJS outputs to `extension/dist/`. The dist directory structure will contain:

```
extension/dist/
├── manifest.json          (rewritten by CRXJS with hashed asset references)
├── popup.html             (entry point for popup)
├── options.html           (entry point for options page)
├── background.js          (service worker, ES module format)
├── icons/
│   ├── icon-16.png
│   ├── icon-32.png
│   ├── icon-48.png
│   └── icon-128.png
└── assets/
    ├── popup-[hash].js    (React app chunk)
    ├── popup-[hash].css   (Tailwind output)
    └── [vendor chunks]
```

**Bundle size targets:**

The total uncompressed extension size should stay under 5MB to remain comfortably within Chrome Web Store limits (100MB max, but smaller extensions install faster and face less scrutiny). Expected sizes:

- `popup-[hash].js`: ~180–280KB (React + shared components)
- `background.js`: ~8–15KB (service worker, no React)
- `popup-[hash].css`: ~20–40KB (Tailwind purged)
- `assets/vendor-[hash].js`: ~80–120KB (Lucide, Zustand, Zod, ky)

If any chunk exceeds 500KB, investigate with `npx vite-bundle-visualizer` run from the extension directory. Common culprits: `framer-motion` (tree-shake by importing only used hooks), Lucide (import individual icons rather than the full package), `zod` (acceptable if all schemas are used).

---

### Loading the Extension in Chrome

**Step-by-step:**

1. Open Chrome and navigate to `chrome://extensions`.
2. Enable "Developer mode" toggle (top right corner).
3. Click "Load unpacked".
4. Select the `extension/dist/` folder.
5. The SHIELD extension appears in the list with the name "SHIELD — Student Safety Companion" and the shield icon.
6. Click the puzzle piece icon in the Chrome toolbar, then pin SHIELD so it appears in the toolbar.
7. Click the SHIELD icon — the popup opens at 400×600.

**Common load errors and resolutions:**

Error: `"Could not load icon 'icons/icon-16.png' specified in 'action.default_icon'"` → PNG files are missing from `extension/dist/icons/`. Run `pnpm build` again after adding icon files to `extension/public/icons/`.

Error: `"'background.service_worker' is required"` → `background.js` was not emitted. Verify `extension/manifest.json` has `"type": "module"` in the background object and that CRXJS version is `^2.0.0-beta.23` or higher.

Error: `"Refused to load script from 'self'"` → CSP in `manifest.json` is blocking a script. Verify `content_security_policy.extension_pages` includes `'wasm-unsafe-eval'` and no inline scripts are used.

---

### Full Test Protocol

**Test 1 — Popup renders:**

Click the SHIELD toolbar icon. Verify the popup opens at approximately 400×600. Verify the header shows "SHIELD" on the left and the external link icon on the right. Verify the footer shows "988 Lifeline" and "741741" links. Verify the tab switcher shows "Scan" (active) and "Crisis Help".

**Test 2 — Paste and analyze:**

In the popup textarea, type or paste a minimum 20-character suspicious message, e.g. `"You have won a $500 Amazon gift card. Click to claim now before it expires!"`. Verify the character counter updates. Verify the Analyze button enables. Click Analyze (or Ctrl+Enter). Verify the view transitions to `PopupLoadingState` with spinner and animated dots. Wait for response (expect 1–3 seconds). Verify the view transitions to `PopupResult` with a verdict strip, explanation preview, red flags, and action steps.

**Test 3 — Verdict accuracy:**

Paste the SHIELD safer outcome example: `"Hiring task workers! Earn $45/hour from home — no experience needed. Send a $50 registration deposit via Venmo to start immediately."`. Expected: `verdict === "danger"` or `"suspicious"`, `scam_category === "task_job"`, red flags include deposit/upfront payment signal. Verify crisis bridge renders if danger verdict returned.

**Test 4 — Grab page URL:**

Navigate to any non-Chrome URL (e.g., a sample phishing demo page or any external site). Open the popup. Click "Grab page URL". Verify the textarea populates with the page's URL. Click Analyze. Verify the analysis runs against the URL string.

**Test 5 — Session persistence:**

Complete a scan and get a result. Close the popup (click elsewhere to dismiss). Reopen the popup by clicking the toolbar icon. Verify the result is restored — the popup opens directly to `PopupResult` without re-running the analysis.

**Test 6 — Scan Again:**

From the result view, click "Scan Again". Verify the view returns to `"scan"`, the textarea is empty, and `chrome.storage.session` has `last_result` cleared (inspect via `chrome.storage.session.get(null, console.log)` in the extension's background service worker DevTools).

**Test 7 — Crisis routing:**

Click the "Crisis Help" tab in the popup. Verify `PopupCrisisGateway` renders with 6 scenario rows and the 988 banner. Click any scenario. Verify a new Chrome tab opens with the full-tab popup URL containing the `crisis=` query parameter. Verify the full-tab popup handles the `crisis` param and navigates to the correct crisis path.

**Test 8 — Open in full tab:**

From any popup view, click the external link icon in the header. Verify a new tab opens with `popup.html?fullscreen=true`. Verify the full-tab popup renders without the 400px width constraint.

**Test 9 — State clears on browser restart:**

Close Chrome completely and reopen. Click the SHIELD popup. Verify no previous result is shown — the popup opens to the `"scan"` view with an empty textarea. This confirms `chrome.storage.session.clear()` on `chrome.runtime.onStartup` works correctly.

**Test 10 — CSP enforcement:**

Open Chrome DevTools for the popup (right-click inside the popup → Inspect). Check the Console for any CSP violation errors. There should be zero CSP errors during normal operation. Any violation indicates a script source that needs to be added to the `content_security_policy` in `manifest.json`.

---

## Phase 7 — Validation Checklist

Before proceeding to Phase 8, all of the following must pass:

- `pnpm build` in `extension/` completes without TypeScript errors
- `extension/dist/` contains `manifest.json`, `popup.html`, `background.js`, all 4 icon files
- Extension loads in Chrome via "Load unpacked" without any manifest validation errors
- Popup opens at 400px width (measure with Chrome DevTools → device toolbar)
- Header, footer, and tab switcher render correctly at 400px
- Full scan flow: paste text → Analyze → loading state → result — all transitions render correctly
- Result shows verdict strip, explanation (truncated if >200 chars), red flags (collapsed if >3), action steps (collapsed if >3)
- Crisis bridge renders for danger/uncertain verdict; absent for safe/suspicious
- "Grab page URL" populates textarea with the active tab's URL; Chrome internal URLs return empty
- Session restored on popup reopen: result persists within browser session
- "Scan Again" clears session and resets to scan view
- Crisis scenario click opens full-tab popup with correct `crisis=` param
- "Open in full tab" opens `popup.html?fullscreen=true` in new tab
- Browser restart clears `chrome.storage.session` — popup opens empty
- Zero CSP violations in extension DevTools console
- `background.js` bundle size under 20KB
- Total `extension/dist/` size under 2MB

---

**Phase 7 is fully specified. Say "go" or "Phase 8" when ready to proceed to PWA and Offline implementation.**