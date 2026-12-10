# 📱 PHASE 8 — PWA & OFFLINE: Complete Specification

---

## 8.1 — PWA Manifest

### `frontend/public/manifest.json`

**Purpose:** The Web App Manifest is the browser's source of truth for how SHIELD behaves when installed as a PWA. It controls the app name, icons, display mode, theme color, and URL scope. Chrome, Safari, Edge, and Firefox all read this file to determine installability eligibility.

**Complete manifest specification:**

- `name`: `"SHIELD — Student Safety Companion"` — full name shown on the home screen label and in the OS app switcher after installation
- `short_name`: `"SHIELD"` — displayed when space is constrained (e.g., home screen icon label on Android; keep under 12 characters)
- `description`: `"Real-time scam detection and step-by-step crisis guidance for students. Paste any suspicious message or link for an instant verdict."` — shown in browser install dialogs and app store listings
- `theme_color`: `"#0F0C29"` — controls the browser chrome color (address bar, status bar on Android) when the PWA is open. Must match the `<meta name="theme-color">` tag in `index.html`
- `background_color`: `"#0F0C29"` — the splash screen background color shown while the app is loading after tap-to-open from the home screen. Should match the app's background so there is no color flash on launch
- `display`: `"standalone"` — hides browser UI (address bar, back button) so the installed PWA feels native. The correct choice for SHIELD — `"fullscreen"` would be too aggressive, `"minimal-ui"` leaves a residual browser bar
- `display_override`: `["window-controls-overlay", "standalone"]` — progressive enhancement for Chromium desktop. When supported, `window-controls-overlay` lets SHIELD render into the title bar area, making the desktop installed app feel more native. Falls back to `"standalone"` on unsupported browsers
- `start_url`: `"/?source=pwa"` — the URL opened when the user taps the installed icon. The `?source=pwa` query parameter allows analytics to distinguish PWA installs from browser visits without storing any identifying data
- `scope`: `"/"` — all URLs under the root are within the PWA scope. Navigation outside this scope (e.g., clicking a resource link to `ftc.gov`) opens in the system browser, not the standalone PWA window
- `lang`: `"en-US"`
- `dir`: `"ltr"`
- `orientation`: `"any"` — do not lock orientation; students use phones in both portrait and landscape
- `categories`: `["education", "utilities", "security"]` — used by app stores and browser install UIs for categorization
- `iarc_rating_id`: omit for prototype — only required for app store submission
- `prefer_related_applications`: `false` — do not defer to a native app; SHIELD is the app

**`icons` array — full specification:**

The icons array must contain 8 entries covering all required sizes and purposes. All icons are generated from the SHIELD shield SVG logo delivered in Phase 3.

Each icon entry shape: `{ "src": string, "sizes": string, "type": "image/png", "purpose": string }`.

| src | sizes | purpose |
|---|---|---|
| `"icons/icon-72.png"` | `"72x72"` | `"any"` |
| `"icons/icon-96.png"` | `"96x96"` | `"any"` |
| `"icons/icon-128.png"` | `"128x128"` | `"any"` |
| `"icons/icon-144.png"` | `"144x144"` | `"any"` |
| `"icons/icon-152.png"` | `"152x152"` | `"any"` |
| `"icons/icon-192.png"` | `"192x192"` | `"any"` |
| `"icons/icon-384.png"` | `"384x384"` | `"any"` |
| `"icons/icon-512.png"` | `"512x512"` | `"any"` |
| `"icons/icon-192-maskable.png"` | `"192x192"` | `"maskable"` |
| `"icons/icon-512-maskable.png"` | `"512x512"` | `"maskable"` |

**Maskable icon specification:** Maskable icons follow the W3C safe zone requirement — all meaningful visual content must be contained within the central 80% of the canvas (the "safe zone"). The outer 10% on each side is a bleed area that OS icon masks may crop. For SHIELD's maskable icons: center the shield logo at 60% of the canvas size, surrounded by a solid `#0F0C29` background that fills the full canvas including the bleed area. This ensures the shield is never cropped regardless of the device's icon mask shape (circle, squircle, teardrop, etc.).

**Icon generation process:**

Place the original SHIELD shield SVG at `frontend/public/icons/shield-source.svg`. Use the `sharp` npm package (installed as a dev dependency: `pnpm add -D sharp`) in a one-time generation script at `frontend/scripts/generate-icons.ts`. The script opens the SVG, resizes to each required dimension via `sharp().resize(size, size).png().toFile()`, and writes each PNG to `frontend/public/icons/`. Add a `generate-icons` script to `frontend/package.json`: `"generate-icons": "tsx scripts/generate-icons.ts"`. Run once during setup. Output files are committed to git — do not regenerate on every build.

**`shortcuts` array:**

Add two app shortcuts for quick access from the home screen long-press menu (supported on Android Chrome):

```json
"shortcuts": [
  {
    "name": "Scan a Message",
    "short_name": "Scan",
    "description": "Paste and analyze a suspicious message or link",
    "url": "/scan?source=shortcut",
    "icons": [{ "src": "icons/icon-96.png", "sizes": "96x96" }]
  },
  {
    "name": "Crisis Help",
    "short_name": "Crisis Help",
    "description": "Get step-by-step guidance for a crisis situation",
    "url": "/crisis?source=shortcut",
    "icons": [{ "src": "icons/icon-96.png", "sizes": "96x96" }]
  }
]
```

**`screenshots` array:**

Add two screenshot entries for the browser install dialog's preview carousel (supported in Chrome 111+ and Edge). These are static PNG images placed in `frontend/public/screenshots/`:

```json
"screenshots": [
  {
    "src": "screenshots/scan-mode.png",
    "sizes": "1280x800",
    "type": "image/png",
    "form_factor": "wide",
    "label": "Scan Mode — Paste any suspicious message for an instant verdict"
  },
  {
    "src": "screenshots/crisis-mode.png",
    "sizes": "390x844",
    "type": "image/png",
    "form_factor": "narrow",
    "label": "Crisis Mode — Step-by-step guidance for 6 crisis scenarios"
  }
]
```

For the hackathon prototype, these screenshots can be browser captures of the finished UI. Place them in `frontend/public/screenshots/` before the submission build.

---

### `frontend/index.html` — PWA Meta Tags

Add the following `<meta>` and `<link>` tags inside `<head>`, in addition to any existing tags from prior phases:

**Theme color:** `<meta name="theme-color" content="#0F0C29" media="(prefers-color-scheme: dark)">` and `<meta name="theme-color" content="#0F0C29">` — both entries ensure the dark navy is applied regardless of OS color scheme preference.

**Apple-specific PWA tags (required for iOS Safari installability):**

- `<meta name="apple-mobile-web-app-capable" content="yes">` — enables standalone mode on iOS
- `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">` — dark translucent status bar on iOS, visually consistent with deep navy background
- `<meta name="apple-mobile-web-app-title" content="SHIELD">` — home screen label on iOS
- `<link rel="apple-touch-icon" href="/icons/icon-192.png">` — home screen icon for iOS (must be non-maskable, plain PNG)
- Apple splash screen links: add `<link rel="apple-touch-startup-image">` entries for the 6 most common iOS screen dimensions. Sizes: 2048×2732 (12.9" iPad), 1668×2388 (11" iPad), 1536×2048 (9.7" iPad), 1125×2436 (iPhone X/XS), 828×1792 (iPhone XR), 750×1334 (iPhone 8). Each is a PNG with the SHIELD logo centered on a `#0F0C29` background. Place in `frontend/public/splashscreens/` and add to git.

**Microsoft tile (optional but complete):** `<meta name="msapplication-TileColor" content="#0F0C29">` and `<meta name="msapplication-TileImage" content="/icons/icon-144.png">`.

**Web manifest link:** `<link rel="manifest" href="/manifest.json">`.

**Output:** `manifest.json` is valid JSON (validate at web.dev/measure or pwabuilder.com). Chrome DevTools Application → Manifest shows all fields populated, all icons loadable, and no warnings. Lighthouse PWA audit passes all installability criteria.

---

## 8.2 — Service Worker (Workbox)

### Vite PWA Plugin Configuration

**File:** `frontend/vite.config.ts` — extend the existing config from Phase 4.1 with the full `VitePWA` plugin options.

The `VitePWA` plugin from `@vite-pwa/vite-plugin` wraps Workbox and handles service worker generation, manifest injection, and asset precaching. The configuration object passed to `VitePWA({...})` controls all caching behavior.

**Top-level plugin options:**

- `registerType`: `"autoUpdate"` — when a new service worker is available (new SHIELD build deployed), it activates automatically without requiring the user to manually refresh. This is correct for SHIELD because waiting for the user to close all tabs is too slow for a safety tool that may have security-relevant updates
- `injectRegister`: `"auto"` — CRXJS injects the service worker registration script into `index.html` automatically
- `manifest`: `false` — do not auto-generate a manifest; we provide `frontend/public/manifest.json` manually
- `manifestFilename`: `"manifest.json"` — consistent with the manual manifest path
- `includeAssets`: `["icons/**", "screenshots/**", "splashscreens/**", "fonts/**"]` — these static assets are added to the Workbox precache manifest in addition to build output chunks
- `devOptions`: `{ enabled: false }` — do not run the service worker in development; it interferes with Vite's HMR. Set `enabled: true` only when explicitly testing offline behavior

---

### Workbox Strategies Configuration

**`workbox` key inside `VitePWA` options — full specification:**

**`globPatterns`:** `["**/*.{js,css,html,ico,png,svg,woff2}"]` — the files matched by this glob are added to the Workbox precache manifest at build time. Workbox generates a unique hash for each file and stores the full list in the service worker. On install, all matched files are fetched and cached. On subsequent loads, they are served from cache first.

Do not include `.wasm` files in `globPatterns` — WASM files are handled by a separate `runtimeCaching` rule (see below) because they may be loaded on-demand rather than at install time.

**`navigateFallback`:** `"/index.html"` — when the user navigates to any URL within the PWA scope and the network is unavailable, serve `index.html` from cache. This enables offline navigation between routes in the SPA.

**`navigateFallbackDenylist`:** `[/^\/api/]` — API routes must never fall back to `index.html`. If `/api/analyze` is unreachable, the service worker must let the network request fail (and the app handles it gracefully in the UI) rather than silently returning the app shell HTML.

**`cleanupOutdatedCaches`:** `true` — when a new service worker activates, old caches from previous versions are automatically deleted. Without this, caches accumulate indefinitely.

**`skipWaiting`:** `true` — combined with `registerType: "autoUpdate"`, causes the new service worker to activate immediately without waiting for the page to close. This ensures security-relevant updates to SHIELD's pattern cache and ML model are applied promptly.

**`clientsClaim`:** `true` — after `skipWaiting`, the new service worker immediately takes control of all open tabs. Without this, existing tabs continue using the old service worker until a reload.

---

### `runtimeCaching` Rules — Complete Specification

Workbox runtime caching intercepts network requests matching each rule's `urlPattern` and applies the specified strategy. Rules are evaluated in order — the first matching rule wins.

**Rule 1 — App Shell (HTML, CSS, JS)**

```
urlPattern: ({ request }) => request.destination === "document"
             || request.destination === "script"
             || request.destination === "style"
handler: "CacheFirst"
options:
  cacheName: "shield-app-shell-v1"
  expiration:
    maxEntries: 50
    maxAgeSeconds: 30 * 24 * 60 * 60  (30 days)
  cacheableResponse:
    statuses: [0, 200]
```

**Strategy rationale:** App shell assets (HTML, JS chunks, CSS) are versioned by Vite's content hashing. A `CacheFirst` strategy serves them instantly from cache. When a new deploy happens, the new service worker fetches and caches new hashed filenames — the old cached files remain but are never requested (old file hashes are no longer referenced). The `maxEntries: 50` limit prevents unbounded cache growth if many chunk versions accumulate. `statuses: [0, 200]` caches opaque responses (from CDN with CORS) as well as standard 200 responses.

**Rule 2 — WASM Binary**

```
urlPattern: ({ url }) => url.pathname.endsWith(".wasm")
handler: "CacheFirst"
options:
  cacheName: "shield-wasm-v1"
  expiration:
    maxEntries: 5
    maxAgeSeconds: 90 * 24 * 60 * 60  (90 days)
  cacheableResponse:
    statuses: [0, 200]
  rangeRequests: true
```

**Strategy rationale:** The WASM binary compiled from the `ml-engine` Rust crate is the largest single asset in the SHIELD bundle (target <400KB per Phase 1 specification). It changes only when the ML model is retrained or the Rust code is updated — which will not happen during the hackathon window. `CacheFirst` with a 90-day expiration means users who have SHIELD installed never re-download the WASM binary. `rangeRequests: true` enables Workbox's `RangeRequestsPlugin`, which correctly handles HTTP range requests that some browsers issue for large binary files. `maxEntries: 5` allows for a small number of version coexistence without cache bloat.

**Rule 3 — Data JSON Files**

```
urlPattern: ({ url }) => url.pathname.startsWith("/")
             && url.pathname.endsWith(".json")
             && !url.pathname.includes("/api/")
handler: "StaleWhileRevalidate"
options:
  cacheName: "shield-data-v1"
  expiration:
    maxEntries: 20
    maxAgeSeconds: 7 * 24 * 60 * 60  (7 days)
  cacheableResponse:
    statuses: [0, 200]
```

**Strategy rationale:** Data files (`scamPatterns.json`, `redFlagPhrases.json`, `resourceLinks.json`, `triageFlows.json`, `actionPlanTemplates.json`) are served from the Cloudflare static site. `StaleWhileRevalidate` serves the cached version immediately (fast) while simultaneously fetching a fresh copy in the background and updating the cache. This means users always see data instantly, and the cache is kept fresh for the next visit. The 7-day TTL ensures stale data is eventually replaced even if the background fetch fails repeatedly.

**Rule 4 — Font Files**

```
urlPattern: ({ request }) => request.destination === "font"
handler: "CacheFirst"
options:
  cacheName: "shield-fonts-v1"
  expiration:
    maxEntries: 10
    maxAgeSeconds: 365 * 24 * 60 * 60  (1 year)
  cacheableResponse:
    statuses: [0, 200]
```

**Strategy rationale:** Fonts are immutable after the first download (content-addressed URLs from `@fontsource-variable/inter`). `CacheFirst` with a 1-year TTL means the font is downloaded once per device and never re-fetched. This eliminates the font-loading flash (FOUT) that commonly degrades PWA UX on subsequent visits.

**Rule 5 — API Calls**

```
urlPattern: ({ url }) => url.pathname.startsWith("/api/")
handler: "NetworkOnly"
options:
  networkTimeoutSeconds: 30
  plugins:
    - BackgroundSyncPlugin:
        queueName: "shield-api-queue"
        options:
          maxRetentionTime: 0
```

**Strategy rationale:** API calls to `/api/analyze`, `/api/triage`, and `/api/plan` must NEVER be served from cache. These calls contain user-submitted text and return analysis results — serving a cached response would give the user false safety information. `NetworkOnly` ensures every API call goes to the network. If the network is unavailable, the request fails immediately and the app handles it in the UI (offline fallback described below). `networkTimeoutSeconds: 30` matches the ky timeout in `src/lib/api.ts`. The `BackgroundSyncPlugin` with `maxRetentionTime: 0` disables background sync retry — SHIELD must not silently retry analysis calls in the background while the user is not watching.

**Rule 6 — External Resource URLs (crisis lines, FTC, etc.)**

```
urlPattern: ({ url }) => url.origin !== self.location.origin
handler: "NetworkOnly"
```

**Strategy rationale:** External URLs (crisis line sites, FTC, NCMEC, etc.) must never be served from cache — they may change their content (phone numbers, service status) and serving a stale cached version of a crisis resource could be dangerous. `NetworkOnly` with no fallback is correct. If the user is offline and taps a resource link, the browser shows its standard "no internet" page — SHIELD does not intercept this.

---

### Offline Behavior Specification

**What works offline:**

- Complete app shell navigation (all routes load from cache)
- WASM ML engine loads from cache → Layer 1 (RF classifier) and Layer 3 (RAG pattern match) run fully offline
- All data files load from cache (`scamPatterns.json`, `triageFlows.json`, `actionPlanTemplates.json`, `resourceLinks.json`, `redFlagPhrases.json`)
- Crisis Mode complete: all 6 triage flows work offline (they read from cached `triageFlows.json` and render entirely client-side); action plan falls back to `actionPlanTemplates.json` for the matched scenario and severity without any API call
- Save plan download works offline (client-side Blob generation, no network required)
- Crisis line phone links (`tel:988`) work offline (routed to the phone dialer, not the browser)

**What does NOT work offline:**

- Layer 2 (GPT-4o LLM analysis via `/api/analyze`) — requires network
- `/api/triage` and `/api/plan` endpoints — require network
- External resource links (FTC, NCMEC, StopNCII, etc.) — require network

**Offline detection and UI specification:**

**`src/hooks/useNetworkStatus.ts`:**

A lightweight hook that tracks online/offline state using the browser's `navigator.onLine` property and the `window` `online` and `offline` events.

Returns: `{ isOnline: boolean }`.

On mount: set initial value from `navigator.onLine`. Add event listeners for `window.addEventListener("online", ...)` and `window.addEventListener("offline", ...)` that update the state. Remove listeners on unmount.

**Offline banner (`src/components/shared/OfflineBanner.tsx`):**

Conditionally rendered in `Layout.tsx` between `<Header>` and `<main>`. Renders only when `!isOnline`.

Structure: `<div className="bg-shield-warningAmber/15 border-b border-shield-warningAmber/30 px-4 py-2 flex items-center justify-between gap-4">`.

Left: `<div className="flex items-center gap-2"><WifiOff size={14} className="text-shield-warningAmber" /><span className="text-xs text-shield-warningAmber font-medium">You're offline — ML analysis still works. AI explanation unavailable.</span></div>`.

Right: `<span className="text-[10px] text-shield-muted">Layers 1 & 3 active</span>`.

The banner uses Framer Motion `AnimatePresence` for a smooth height animation: when transitioning from online to offline, it slides down from height 0. When transitioning back to online, it slides back up and disappears.

**Offline behavior in `useAnalyze` hook (Phase 5.3 modification):**

Extend the `analyze()` function in `src/hooks/useAnalyze.ts` to check `navigator.onLine` before attempting the Layer 2 API call.

In Step 3 (`"api_call"` phase): before calling `analyzeText(text)`, check `navigator.onLine`. If `false`:
- Skip the API call entirely.
- Set `layer2Result` to: `{ score: 50, explanation: "AI explanation is not available offline. The result below is based on on-device ML analysis only.", scam_category: null, red_flags: [], action_steps: [], source: "offline_fallback" }`.
- Proceed immediately to Step 4 (merging) with the offline fallback Layer 2 score.
- Apply Case B weighting (Layer 1 and Layer 3 available, Layer 2 fallback): `final_score = (s1 * 0.57) + (s3 * 0.43)` with confidence capped at `75`.
- Add `"offline_fallback"` to `source_layers`.

In `ExplanationPanel.tsx`: when `source_layers` contains `"offline_fallback"`, replace the skeleton with: `<div className="flex items-center gap-2 text-shield-warningAmber"><WifiOff size={14} /><p className="text-sm">AI explanation unavailable offline. Result is based on on-device ML analysis.</p></div>`.

**Offline behavior in Crisis Mode (`TriagePage.tsx` modification):**

Before calling `generatePlan()`: check `navigator.onLine`. If offline:
- Skip the API call.
- Load `actionPlanTemplates.json` for the current `scenario` and computed `severity`.
- Construct a `PlanResponse` from the template data: map each template action step to the `PlanResponse` shape, populate `resources` from `resourceLinks.json` filtered to `applicable_scenarios` containing the current scenario.
- Call `setActionPlan(offlinePlan)` and navigate to the action plan page.
- The loading overlay shows `"Building your plan from local data..."` instead of `"Building your action plan..."`.
- The `ActionPlanPage` renders a subtle offline notice at the top: `"Personalized AI plan unavailable offline — showing our best-match guidance."` in `text-xs text-shield-muted`.

**Output:** App shell, WASM, and all data files load from cache. Offline banner appears when network unavailable. Layer 2 gracefully degrades to offline fallback. Crisis mode uses template fallback offline. External resource URLs never cached.

---

### Workbox Precache Manifest Verification

After running `pnpm build` in `frontend/`, the generated service worker (`dist/sw.js`) contains a `precacheAndRoute()` call with the full asset manifest. Verify the manifest includes:

- `index.html`
- All JS chunks (hashed filenames)
- All CSS chunks
- All PNG icons
- All data JSON files from `public/`
- WASM binary (if emitted to `dist/`)

Verify the manifest does NOT include:
- Any file from `src/` (source files, not build output)
- Screenshots or splash screens exceeding 1MB each (would bloat the install-time precache)
- Any `.map` files (sourcemaps should be excluded from production build per Phase 5 spec)

---

### Service Worker Update Flow

**When SHIELD is updated (new build deployed):**

1. User visits SHIELD → browser fetches the new `sw.js`
2. Workbox detects the new service worker version (the precache manifest hash has changed)
3. `skipWaiting: true` causes the new service worker to activate immediately
4. `clientsClaim: true` causes it to take control of the current page
5. `cleanupOutdatedCaches: true` removes old cache entries
6. The page receives a `controllerchange` event from the service worker

**Update notification component (`src/components/shared/UpdateBanner.tsx`):**

Listen for the `controllerchange` event on `navigator.serviceWorker`. When fired, render a non-blocking toast at the bottom of the screen: `<div className="fixed bottom-4 left-4 right-4 max-w-sm mx-auto bg-shield-shieldPurple/95 backdrop-blur-sm text-white px-4 py-3 rounded-2xl flex items-center justify-between gap-4 shadow-lg z-50">`. Left: `<span className="text-sm font-medium">SHIELD updated with new protections</span>`. Right: `<button onClick={() => window.location.reload()} className="text-xs font-semibold text-shield-cyberCyan hover:underline">Refresh</button>`.

Auto-dismiss after 8 seconds if the user does not interact. Use Framer Motion `AnimatePresence` for a slide-up-from-bottom entrance animation.

Mount `<UpdateBanner>` in `src/App.tsx` at the same level as `<BrowserRouter>`, outside the route tree, so it renders regardless of the current page.

**Output:** Service worker installs, activates, and updates without user intervention. Update banner informs user non-intrusively. No manual cache clearing required.

---

## 8.3 — Install Prompt

### Install Prompt Architecture

Chrome and Edge fire the `beforeinstallprompt` event on the `window` when the browser determines the PWA meets installability criteria. This event must be intercepted and stored before it fires naturally — if not intercepted, the browser shows its own default mini-infobar, which SHIELD cannot control the timing or styling of.

Safari on iOS does not fire `beforeinstallprompt` — iOS users install via the Share → "Add to Home Screen" flow. SHIELD handles this separately with an iOS-specific instruction modal.

---

### `src/hooks/useInstallPrompt.ts`

**Purpose:** Captures and manages the `beforeinstallprompt` event, provides the install trigger function, and tracks whether the prompt has been permanently dismissed.

**Returns:**

```typescript
{
  isInstallable: boolean        // true when beforeinstallprompt has fired and not yet triggered
  isIOS: boolean                // true on Safari iOS (which doesn't support beforeinstallprompt)
  isInstalled: boolean          // true when running in standalone mode (already installed)
  triggerInstall: () => Promise<"accepted" | "dismissed" | "unavailable">
  dismissForever: () => void    // stores permanent dismiss preference
  hasBeenDismissed: boolean     // true if user dismissed with "don't show again"
}
```

**Implementation specification:**

**`isInstalled` detection:** `window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true`. The second condition covers iOS Safari's proprietary standalone detection. When `isInstalled` is `true`, the install prompt must never render.

**`isIOS` detection:** `navigator.userAgent.includes("iPhone") || navigator.userAgent.includes("iPad") || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)`. The third condition covers iPad on iPadOS 13+ where `navigator.platform` reports MacIntel despite being a touch device.

**`beforeinstallprompt` capture:** Inside a `useEffect` on mount, add: `window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt)`. The handler: sets `isInstallable` to `true` and stores the event in a `useRef<BeforeInstallPromptEvent | null>`. Calls `event.preventDefault()` to suppress the browser's default mini-infobar. Remove the event listener on unmount.

Type `BeforeInstallPromptEvent` as: `interface BeforeInstallPromptEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }>; }`. Cast `event` to this type before calling `.preventDefault()`.

**`triggerInstall()` function:**

If `promptRef.current` is null, return `"unavailable"`. Call `promptRef.current.prompt()`. Await `promptRef.current.userChoice`. If `outcome === "accepted"`: set `isInstallable` to `false`, clear `promptRef.current`, return `"accepted"`. If `outcome === "dismissed"`: return `"dismissed"`. After the prompt is shown once, it cannot be shown again — set `isInstallable` to `false` regardless of outcome.

**`dismissForever()` function:**

Write `localStorage.setItem("shield-install-dismissed", "true")`. Set `hasBeenDismissed` to `true` via `useState`. The key `"shield-install-dismissed"` uses `localStorage` (not `sessionStorage`) because this preference must survive browser restarts. This is the only use of `localStorage` in SHIELD — all other data storage is session-only. The stored value is a boolean flag with no PII.

**`hasBeenDismissed` initialization:** On hook mount, read `localStorage.getItem("shield-install-dismissed") === "true"` and set initial state accordingly. If `true`, the install prompt component never renders — no event listener is attached.

**`appinstalled` event listener:** Add `window.addEventListener("appinstalled", ...)` in the same `useEffect`. When fired, set `isInstallable` to `false` and `isInstalled` to `true`. This handles the case where the user installs via the browser's address bar button rather than SHIELD's custom prompt.

---

### `src/components/shared/InstallPrompt.tsx`

**Render conditions (all must be true to render):**

1. `!isInstalled` — not already installed
2. `!hasBeenDismissed` — user has not permanently dismissed
3. `isInstallable || isIOS` — either the standard prompt is available, OR it is iOS Safari
4. `hasCompletedFirstScan` — user has completed at least one successful scan (driven by Zustand store: `scanStatus === "success"`)

The fourth condition is critical — showing the install prompt before the user has experienced SHIELD's value is presumptuous. Waiting for the first successful scan gives the user a concrete reason to install.

**`hasCompletedFirstScan` state:** Add a new field `hasCompletedFirstScan: boolean` (default `false`) and action `setCompletedFirstScan(): void` to the Zustand store in `src/store/shield.ts`. Call `setCompletedFirstScan()` inside `setScanResult()` — after the first successful scan, this flag is set for the session. Because the store is session-only (no `persist` middleware), this flag resets on page refresh, which is acceptable.

---

**Component structure — two variants:**

**Variant A: Standard browser prompt (Chrome, Edge, Android)**

Renders when `isInstallable && !isIOS`.

A floating card anchored to the bottom of the viewport with Framer Motion entrance animation: `initial={{ y: 100, opacity: 0 }}` → `animate={{ y: 0, opacity: 1 }}` → `transition={{ type: "spring", stiffness: 260, damping: 20, delay: 1.5 }}`. The 1.5 second delay prevents the prompt from appearing simultaneously with the scan result — it arrives after the user has had a moment to see the result.

Structure: `<div className="fixed bottom-20 left-4 right-4 max-w-sm mx-auto z-40">` (bottom-20 leaves space above the footer). Inside, a `<Card padding="md" glow="purple">`:

Row 1: `<div className="flex items-start gap-3">`. Left: `<img src="/icons/icon-72.png" alt="SHIELD icon" className="w-12 h-12 rounded-2xl flex-shrink-0" />`. Right: `<div>`. Heading: `<p className="text-sm font-semibold text-shield-foreground">Add SHIELD to your home screen</p>`. Subtext: `<p className="text-xs text-shield-muted mt-0.5">Get instant access — no App Store required. Works offline for ML analysis.</p>`.

Row 2: `<div className="flex gap-2 mt-3">`. Two buttons:

`"Install"` — primary Button size `sm` `leftIcon={<Download size={14} />}` `onClick={handleInstall}`.

`"Not now"` — ghost Button size `sm` `onClick={handleDismissTemporary}`.

Row 3 (below buttons, right-aligned): `<button onClick={dismissForever} className="text-[10px] text-shield-muted hover:text-shield-foreground hover:underline mt-1 float-right">Don't show again</button>`. This is the permanent dismiss option — clearly labeled "Don't show again" so the user knows this choice persists.

**`handleInstall()` function:**

Call `triggerInstall()`. Await the result. If `"accepted"`: dismiss the component (Framer Motion exit animation: `exit={{ y: 100, opacity: 0 }}`), and render a brief success toast: `"SHIELD installed! 🎉 Find it on your home screen."` via `UpdateBanner`-style bottom toast, auto-dismisses after 3 seconds. If `"dismissed"`: call `handleDismissTemporary()`.

**`handleDismissTemporary()` function:**

Hide the component for the current session by setting local `useState<boolean>` `visible` to `false`. Does NOT call `dismissForever()` — the prompt will reappear on the next page load (a new session). This follows the respectful pattern used by Google's install prompt guidance: temporary dismissal resets; permanent dismissal requires explicit intent.

---

**Variant B: iOS Safari instructions**

Renders when `isIOS && !isInstalled && !hasBeenDismissed && hasCompletedFirstScan`.

iOS Safari does not support the `beforeinstallprompt` event. The user must manually use the Share sheet. SHIELD shows a contextual instruction modal with a step-by-step visual guide.

A floating card with the same bottom-anchored positioning as Variant A. Inside:

Heading: `<p className="text-sm font-semibold text-shield-foreground">Install SHIELD on iPhone</p>`. Subtext: `<p className="text-xs text-shield-muted mt-0.5">Save to your home screen for quick access anytime.</p>`.

Steps list (numbered, visual icons):

Step 1: Share icon (square with arrow pointing up — matches iOS Share button exactly) + `"Tap the Share button"` + subtext `"at the bottom of Safari"`.

Step 2: Scroll icon or down arrow + `"Scroll down in the menu"`.

Step 3: Plus icon + `"Tap 'Add to Home Screen'"`.

Step 4: Checkmark icon + `"Tap 'Add' in the top right"`.

The Share icon in Step 1 is critical — it must be the exact iOS Share symbol. Use an inline SVG of the iOS share icon (box with upward arrow) rather than a Lucide icon, because Lucide's `Share2` icon does not match the iOS symbol that users will look for. The SVG path for the iOS share symbol: a rectangle outline with an upward arrow emerging from the top center.

Dismiss row: same as Variant A — `"Got it"` button (primary, sm) that dismisses temporarily, and `"Don't show again"` text button for permanent dismissal.

---

**Mounting `InstallPrompt` in the component tree:**

Add `<InstallPrompt />` to `src/components/shared/Layout.tsx`, placed after `<main>` and before `<Footer>`. It renders in the `fixed` position layer, so its DOM position does not affect layout. Mount it unconditionally — the component internally handles all show/hide logic.

**`src/pages/ScanPage.tsx` modification:**

After `setScanResult()` is called successfully in `useAnalyze`, the store's `hasCompletedFirstScan` flag becomes `true`. Since `InstallPrompt` reads this from the Zustand store reactively, it will begin rendering (with the 1.5s animation delay) automatically after the first successful scan completes — no additional wiring needed in `ScanPage`.

---

## Phase 8 — Validation Checklist

Before proceeding to Phase 9, all of the following must pass:

**PWA Manifest:**
- Chrome DevTools → Application → Manifest: no warnings, all icons show loaded thumbnails, all fields populated
- Lighthouse PWA audit → "Installable" section: all checks green
- `manifest.json` validates without errors at web.dev/measure
- 10 icon PNG files present in `frontend/public/icons/`: 8 `any` purpose sizes + 2 maskable variants
- Maskable icons contain no meaningful content in the outer 10% bleed zone
- iOS meta tags present in `index.html`: `apple-mobile-web-app-capable`, `apple-mobile-web-app-title`, `apple-touch-icon`
- `theme-color` meta tag matches `#0F0C29`

**Service Worker:**
- `pnpm build` generates `dist/sw.js` and `dist/registerSW.js`
- Chrome DevTools → Application → Service Workers: service worker shows "activated and running"
- Workbox precache manifest in `sw.js` includes `index.html`, all JS/CSS chunks, all icon PNGs, all data JSONs
- Workbox precache manifest does NOT include any `.map` files or API route responses
- API routes (`/api/*`) match the `NetworkOnly` rule — confirm in DevTools Network tab: API calls do not show "(ServiceWorker)" in the initiator column
- WASM file matches the `CacheFirst` WASM rule — confirm in Cache Storage panel: `shield-wasm-v1` cache contains the `.wasm` file after first load
- Data JSON files match `StaleWhileRevalidate` — `shield-data-v1` cache populated after first load

**Offline behavior:**
- Chrome DevTools → Network → check "Offline" → reload SHIELD → app shell loads from cache (no "no internet" error page)
- In offline mode: navigate to `/scan` → paste text → click Analyze → Layer 1 and Layer 3 results appear → offline banner shows → explanation panel shows "AI explanation unavailable offline"
- In offline mode: `OfflineBanner` renders with WifiOff icon and "Layers 1 & 3 active" indicator
- In offline mode: navigate to `/crisis` → select Sextortion → complete all 5 questions → action plan loads from `actionPlanTemplates.json` without API call
- In offline mode: "Save as Text" download works (Blob download is network-independent)
- Go back online: `OfflineBanner` disappears with slide-up animation; full scan flow resumes normally

**Update flow:**
- Simulate a new service worker by modifying `sw.js` manually in DevTools and clicking "Skip waiting" → page receives `controllerchange` event → `UpdateBanner` toast appears at bottom of screen with "Refresh" button

**Install prompt — standard (Chrome/Android):**
- Complete a scan successfully → after 1.5 seconds, the install prompt card slides up from the bottom
- Prompt does NOT appear before the first scan completes
- Prompt does NOT appear when already running in standalone mode
- Clicking "Install" triggers the browser's native install dialog
- Accepting the install: prompt disappears, success toast appears "SHIELD installed! 🎉"
- Clicking "Not now": prompt disappears for the session; reappears after the next page load on subsequent scan completion
- Clicking "Don't show again": sets `localStorage["shield-install-dismissed"] = "true"`; prompt never appears again (verify by clearing cache and reloading — prompt should remain hidden)

**Install prompt — iOS Safari:**
- Load SHIELD on an iPhone in Safari → complete a scan → iOS variant card shows with 4-step instructions including the iOS Share icon (upward arrow from box)
- Instructions are readable and accurately describe the iOS Add to Home Screen flow
- "Got it" dismisses temporarily; "Don't show again" sets localStorage flag

**Installed PWA behavior:**
- After installation on Chrome/Android: launching from home screen icon shows splash screen with `#0F0C29` background → app opens in standalone mode (no browser chrome visible)
- `window.matchMedia("(display-mode: standalone)").matches` returns `true` → install prompt does not render
- Home screen long-press on Android shows "Scan a Message" and "Crisis Help" shortcuts (from `manifest.json` `shortcuts` array)
- `/?source=pwa` appears in the URL on first launch (confirms `start_url` is correct)

---

**Phase 8 is fully specified. Say "go" or "Phase 9" when ready to proceed to Security Hardening.**