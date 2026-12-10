# 🎨 PHASE 4 — FRONTEND CORE: Complete Specification

---

## 4.1 — Vite + React Project Init

**Input:** Empty `frontend/` directory inside `shield/`.

**Process:**

Run `pnpm create vite frontend --template react-ts` from the `shield/` root. This scaffolds the project with TypeScript, React 18, and a Vite config stub. After scaffolding, delete `src/App.css`, `src/assets/react.svg`, `public/vite.svg`, and clear `src/App.tsx` and `src/main.tsx` to blank shells — all will be replaced in subsequent sub-phases.

**tsconfig.json — full compiler options block:**

Inside `compilerOptions`, set `target` to `ES2022`, `lib` to `["ES2022", "DOM", "DOM.Iterable"]`, `module` to `ESNext`, `moduleResolution` to `bundler`, `jsx` to `react-jsx`. Enable all strict flags: `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`, `noImplicitReturns: true`, `noFallthroughCasesInSwitch: true`, `noUnusedLocals: true`, `noUnusedParameters: true`. Set `baseUrl` to `"."` and `paths` to `{ "@/*": ["src/*"] }`. Set `resolveJsonModule: true` and `isolatedModules: true`. Exclude `node_modules` and `dist`.

**vite.config.ts — full plugin and option specification:**

Plugins array must contain, in order: `@vitejs/plugin-react-swc` (SWC replaces Babel for transforms), `vite-plugin-wasm` (enables `.wasm` asset imports and proper `Content-Type` serving in dev), `vite-plugin-top-level-await` (required companion to wasm plugin for async WASM init), `@vite-pwa/vite-plugin` (Workbox-backed service worker — config detailed in Phase 8).

Resolve aliases: `"@"` maps to `path.resolve(__dirname, "./src")`.

Server proxy: all requests matching `/api` forward to `http://localhost:3000`, with `changeOrigin: true` and `secure: false`. This routes dev API calls to the local Axum backend without CORS issues.

Worker config: set `format: "es"` inside `worker` key to enable ES module Web Workers (required for the WASM loader hook in 4.7).

Build config: `target: "ES2022"`, `sourcemap: true` for staging, `sourcemap: false` for production, `chunkSizeWarningLimit: 600`.

**Output:** `frontend/` with working `pnpm dev` and `pnpm build` without errors. TypeScript strict mode active. WASM and PWA plugins registered. Path alias `@/` resolves.

---

## 4.2 — Dependency Installation

**Process — install order and grouping:**

**Runtime dependencies (pnpm add):**

Install `react-router-dom@6` for declarative client-side routing. Install `framer-motion@11` for all animation primitives. Install `lucide-react` for icon set. Install `zustand@4` for client state management. Install `@tanstack/react-query@5` for server state, caching, and background refresh. Install `zod@3` for all runtime schema validation. Install `ky` as the HTTP client (fetch-based, TypeScript-native, interceptor support). Install `tailwind-merge` and `clsx` together — these are always used in tandem inside a `cn()` utility. Install `@radix-ui/react-dialog`, `@radix-ui/react-tooltip`, and `@radix-ui/react-progress` as headless accessible UI primitives. Install `@fontsource-variable/inter` (the variable font package, not the static weight package — this provides `font-display: swap` and all optical sizes in one import).

**Dev dependencies (pnpm add -D):**

Install `tailwindcss`, `postcss`, `autoprefixer` together. Install `vitest`, `@vitest/ui`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, and `@testing-library/jest-dom`. Install `vite-plugin-wasm`, `vite-plugin-top-level-await`, `@vite-pwa/vite-plugin`, `@vitejs/plugin-react-swc`. Install `@types/node` for path resolution in `vite.config.ts`.

**Post-install step:** Run `pnpm dlx tailwindcss init -p` to generate `tailwind.config.ts` and `postcss.config.cjs` stubs. Then run `pnpm dlx shadcn-ui@latest init` and select manual mode — this establishes the `components.json` file with `tailwind.config.ts` path and `@/components/ui` as the component destination.

**Output:** `node_modules/` fully populated. `package.json` has all dependencies pinned. No peer dependency warnings. `pnpm dev` still starts cleanly.

---

## 4.3 — Tailwind Design System

**File:** `tailwind.config.ts`

**Content (top-level):**

`content` array: `["./index.html", "./src/**/*.{ts,tsx}"]`.

`darkMode`: set to `"class"` — dark mode via class toggling on `<html>`, not OS preference (SHIELD is always dark-themed by default, but the toggle is available for accessibility).

**theme.extend — colors:**

Define a `shield` color namespace with the following exact hex values and semantic names:

- `deepNavy`: `#0F0C29`
- `shieldPurple`: `#4F46E5`
- `electricViolet`: `#7C3AED`
- `cyberCyan`: `#06B6D4`
- `safeGreen`: `#10B981`
- `warningAmber`: `#F59E0B`
- `dangerRed`: `#EF4444`
- `supportTeal`: `#14B8A6`
- `surface`: `#1A1740` (card/surface layer, 10% lighter than deepNavy)
- `border`: `#2D2A5E` (subtle border, used for card outlines)
- `muted`: `#64748B` (secondary text)
- `foreground`: `#F8FAFC` (primary text on dark background)

**theme.extend — fontFamily:**

`sans`: `["Inter Variable", "Inter", "ui-sans-serif", "system-ui", "sans-serif"]`

**theme.extend — screens:**

Add `xs: "320px"` as the smallest breakpoint. This is required for Chrome Extension popup (320×600 px viewport). Keep all Tailwind defaults (`sm`, `md`, `lg`, `xl`, `2xl`) unchanged.

**theme.extend — animation and keyframes:**

Define three animations:

`shimmer`: keyframes from `backgroundPosition: "-200% 0"` to `"200% 0"`, animation duration `1.5s` linear infinite. Used on skeleton loaders.

`pulse-glow`: keyframes `0%, 100%` at `boxShadow: "0 0 0px rgba(79,70,229,0)"`, `50%` at `boxShadow: "0 0 20px rgba(79,70,229,0.6)"`, duration `2s` ease-in-out infinite. Used on the scan button when processing.

`slide-in`: keyframes from `transform: "translateY(8px)", opacity: "0"` to `transform: "translateY(0)", opacity: "1"`, duration `200ms` ease-out. Used on result cards appearing.

**theme.extend — borderRadius:**

`xl`: `0.75rem`, `2xl`: `1rem`, `3xl`: `1.5rem` — glass-morphism cards use 2xl.

**theme.extend — backdropBlur:**

Add `xs: "2px"` for subtle glass on card surfaces.

**File:** `src/styles/globals.css`

This file is the single source of CSS truth imported once in `src/main.tsx`.

Layer order: `@tailwind base`, `@tailwind components`, `@tailwind utilities`.

Inside `@layer base`: import `@fontsource-variable/inter/index.css`. Set `html` to `font-family: "Inter Variable", sans-serif; background-color: #0F0C29; color: #F8FAFC; -webkit-font-smoothing: antialiased`. Set `* { box-sizing: border-box }`. Set `::selection` to `background: rgba(79,70,229,0.4); color: #F8FAFC`.

Define CSS custom properties on `:root`: all 10 SHIELD colors as `--shield-*` variables (duplicates the Tailwind values for use in inline styles and CSS-only contexts). Also define `--radius: 1rem` as the global border radius token.

Inside `@layer components`: define `.glass-card` as `background: rgba(26,23,64,0.6); backdrop-filter: blur(12px); border: 1px solid rgba(45,42,94,0.8); border-radius: var(--radius)`. Define `.glow-purple` as `box-shadow: 0 0 20px rgba(79,70,229,0.4)`. Define `.glow-cyan` as `box-shadow: 0 0 20px rgba(6,182,212,0.4)`. Define `.text-gradient` as `background: linear-gradient(135deg, #4F46E5, #06B6D4); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text`.

**Output:** Tailwind compiles with all custom tokens. `cn()` utility (created in 4.5) uses `tailwind-merge` and `clsx` to safely combine these classes. No CSS conflicts. All color names accessible via `text-shield-shieldPurple`, `bg-shield-deepNavy`, etc.

---

## 4.4 — Routing Setup

**File:** `src/App.tsx`

**Structure specification:**

Wrap the entire tree in `<QueryClientProvider>` (TanStack Query) with a `QueryClient` configured as: `defaultOptions.queries.staleTime = 30_000`, `defaultOptions.queries.retry = 1`, `defaultOptions.queries.refetchOnWindowFocus = false`.

Inside that, wrap in `<BrowserRouter>`.

Inside that, a single `<Routes>` block. All routes render their page component wrapped inside `<Layout>`. Wrap each page import with `React.lazy()` — all pages are code-split. Wrap the entire `<Routes>` block in a single `<Suspense fallback={<PageSkeleton />}>` where `PageSkeleton` is a full-page shimmer loader (defined in shared components).

Route table (path → component → file):

| Path | Component | File |
|---|---|---|
| `/` | `HomePage` | `src/pages/HomePage.tsx` |
| `/scan` | `ScanPage` | `src/pages/ScanPage.tsx` |
| `/crisis` | `CrisisGatewayPage` | `src/pages/CrisisGatewayPage.tsx` |
| `/crisis/:scenario` | `TriagePage` | `src/pages/TriagePage.tsx` |
| `/crisis/:scenario/plan` | `ActionPlanPage` | `src/pages/ActionPlanPage.tsx` |
| `*` | `NotFoundPage` | `src/pages/NotFoundPage.tsx` |

**File:** `src/main.tsx`

Import order: `globals.css` first, then `React`, `ReactDOM`, `App`. Mount to `document.getElementById("root")!`. Wrap in `React.StrictMode`. No other wrappers here — all providers live in `App.tsx`.

**Output:** Navigating to each route renders the correct shell. Hot reload works. Code splitting confirmed by distinct chunk files in `dist/`.

---

## 4.5 — Shared Component Library

**Utility function first — `src/lib/utils.ts`:**

Export a single `cn(...inputs: ClassValue[]): string` function that calls `clsx(inputs)` piped through `twMerge()`. This is the only place `clsx` and `tailwind-merge` are called — all components import `cn` from here. Also export `formatConfidence(score: number): string` that returns `"${score}%"` with zero decimal places clamped between 0–100.

---

**`src/components/shared/Button.tsx`**

**Props interface:**

- `variant`: `"primary" | "secondary" | "danger" | "ghost"` — required
- `size`: `"sm" | "md" | "lg"` — optional, default `"md"`
- `isLoading`: `boolean` — optional, default `false`
- `disabled`: `boolean` — optional
- `leftIcon`: `React.ReactNode` — optional
- `rightIcon`: `React.ReactNode` — optional
- All native `<button>` HTML attributes via `React.ButtonHTMLAttributes<HTMLButtonElement>`

**Validation:** When `isLoading` is `true`, the button must be rendered as `disabled` and show `<Spinner size="sm" />` in place of `leftIcon`. The button must never fire `onClick` while `isLoading` is `true`.

**Visual specification per variant:**

`primary`: `bg-shield-shieldPurple text-white hover:bg-shield-electricViolet active:scale-95 shadow-lg`. On hover, add `glow-purple` class.

`secondary`: `bg-transparent border border-shield-shieldPurple text-shield-shieldPurple hover:bg-shield-shieldPurple/10`.

`danger`: `bg-shield-dangerRed text-white hover:bg-red-700 active:scale-95`.

`ghost`: `bg-transparent text-shield-foreground hover:bg-white/5`.

**Size specification:**

`sm`: `px-3 py-1.5 text-sm rounded-lg`. `md`: `px-5 py-2.5 text-base rounded-xl`. `lg`: `px-7 py-3.5 text-lg rounded-2xl`.

**Shared classes on all variants:** `inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-shield-cyberCyan focus-visible:ring-offset-2 focus-visible:ring-offset-shield-deepNavy disabled:opacity-50 disabled:cursor-not-allowed`.

**Output:** Button renders correctly across all 4 variants × 3 sizes. Focus ring meets WCAG 2.1 AA contrast. Loading spinner shows and blocks interaction.

---

**`src/components/shared/Badge.tsx`**

**Props interface:**

- `variant`: `"safe" | "suspicious" | "danger" | "uncertain"` — required
- `label`: `string` — optional override (defaults to capitalized variant name)
- `showDot`: `boolean` — optional, default `true`
- `size`: `"sm" | "md"` — optional, default `"md"`

**Visual specification per variant:**

`safe`: background `rgba(16,185,129,0.15)`, border `rgba(16,185,129,0.4)`, text `#10B981`, dot solid `#10B981`.

`suspicious`: background `rgba(245,158,11,0.15)`, border `rgba(245,158,11,0.4)`, text `#F59E0B`, dot solid `#F59E0B`.

`danger`: background `rgba(239,68,68,0.15)`, border `rgba(239,68,68,0.4)`, text `#EF4444`, dot solid `#EF4444` with `animate-pulse`.

`uncertain`: background `rgba(100,116,139,0.15)`, border `rgba(100,116,139,0.4)`, text `#94A3B8`, dot solid `#94A3B8`.

**Shared classes:** `inline-flex items-center gap-1.5 font-semibold uppercase tracking-wide border rounded-full`. `sm`: `px-2 py-0.5 text-[10px]`. `md`: `px-3 py-1 text-xs`.

**Output:** Badge renders with correct color semantics. `danger` dot pulses. Labels readable at 10px minimum size.

---

**`src/components/shared/Card.tsx`**

**Props interface:**

- `glow`: `"none" | "purple" | "cyan" | "green" | "red"` — optional, default `"none"`
- `padding`: `"none" | "sm" | "md" | "lg"` — optional, default `"md"`
- `children`: `React.ReactNode`
- `className`: `string` — optional (merged via `cn()`)
- `as`: `"div" | "section" | "article"` — optional, default `"div"`
- `onClick`: optional click handler (renders `role="button"` and `tabIndex={0}` when provided)

**Base classes:** `glass-card transition-all duration-200`.

**Glow map:** `purple → glow-purple`, `cyan → glow-cyan`, `green → box-shadow: 0 0 20px rgba(16,185,129,0.4)`, `red → box-shadow: 0 0 20px rgba(239,68,68,0.4)`, `none → no shadow`.

**Padding map:** `none → p-0`, `sm → p-3`, `md → p-5`, `lg → p-8`.

When `onClick` is provided: add `cursor-pointer hover:border-shield-shieldPurple/60 hover:translate-y-[-1px]`.

**Output:** Cards render as glass surfaces with correct glow tints. Clickable cards have hover elevation. Polymorphic `as` prop works for semantic HTML.

---

**`src/components/shared/Modal.tsx`**

**Props interface:**

- `isOpen`: `boolean`
- `onClose`: `() => void`
- `title`: `string`
- `description`: `string` — optional (renders as Radix `DialogDescription` for screen readers)
- `children`: `React.ReactNode`
- `size`: `"sm" | "md" | "lg" | "full"` — optional, default `"md"`
- `showCloseButton`: `boolean` — optional, default `true`

**Implementation notes:** Wrap Radix `Dialog.Root`, `Dialog.Portal`, `Dialog.Overlay`, `Dialog.Content`. The overlay must be `bg-black/60 backdrop-blur-sm`. The content panel uses `glass-card` base with `animate-slide-in`. Size map: `sm → max-w-sm`, `md → max-w-lg`, `lg → max-w-2xl`, `full → max-w-full mx-4`.

Close triggers: Radix default (Esc key, overlay click), plus optional close button (X icon, top-right, `ghost` Button variant).

The `title` renders as `Dialog.Title` (accessible heading). Never render a modal without a title.

**Output:** Modal opens/closes with animation. Accessible: focus trapped inside, Esc closes, screen reader announces title and description.

---

**`src/components/shared/Spinner.tsx`**

**Props interface:**

- `size`: `"xs" | "sm" | "md" | "lg"` — optional, default `"md"`
- `color`: `"purple" | "cyan" | "white"` — optional, default `"purple"`
- `label`: `string` — optional, default `"Loading..."` (screen-reader only via `sr-only`)

**Implementation:** SVG circle with `stroke-dasharray` and `stroke-dashoffset` animation (CSS `@keyframes spin` on the SVG element). Not a border-based spinner — SVG gives more control over stroke cap and color.

**Size map:** `xs: 12px`, `sm: 16px`, `md: 24px`, `lg: 40px`. Stroke width scales: xs/sm → `2px`, md → `2.5px`, lg → `3px`.

**Color map:** `purple → #4F46E5`, `cyan → #06B6D4`, `white → #F8FAFC`.

**Output:** Smooth circular spinner. Contains accessible label. Usable inline (inside Button) and standalone (page-level loading).

---

**`src/components/shared/ProgressBar.tsx`**

**Props interface:**

- `value`: `number` — 0–100, required
- `max`: `number` — optional, default `100`
- `colorScale`: `"verdict" | "confidence" | "static"` — optional, default `"verdict"`
- `showLabel`: `boolean` — optional, default `false`
- `label`: `string` — optional override label
- `animate`: `boolean` — optional, default `true`
- `height`: `"xs" | "sm" | "md"` — optional, default `"sm"`

**Color scale logic:**

`verdict` mode: 0–34 renders `bg-shield-safeGreen`, 35–69 renders `bg-shield-warningAmber`, 70–100 renders `bg-shield-dangerRed`. Colors transition smoothly via CSS `transition-colors duration-500`.

`confidence` mode: always `bg-gradient-to-r from-shield-shieldPurple to-shield-cyberCyan`.

`static` mode: always `bg-shield-shieldPurple`.

**Track:** `bg-white/10 rounded-full overflow-hidden`. Height map: `xs → h-1`, `sm → h-2`, `md → h-3`.

**Animation:** When `animate` is true, the bar width transitions from 0% to `value%` on mount via Framer Motion `initial={{ width: 0 }}` → `animate={{ width: "${value}%" }}` with `duration: 0.6, ease: "easeOut"`.

Wraps Radix `Progress.Root` and `Progress.Indicator` for accessibility (`role="progressbar"`, `aria-valuenow`, `aria-valuemin`, `aria-valuemax`).

**Output:** Animated, accessible progress bar. Color changes reflect threat level in verdict mode. Used in scan results and triage progress.

---

**`src/components/shared/Tooltip.tsx`**

**Props interface:**

- `content`: `string | React.ReactNode` — tooltip body, required
- `children`: `React.ReactElement` — trigger element, required
- `side`: `"top" | "bottom" | "left" | "right"` — optional, default `"top"`
- `delayDuration`: `number` — optional, default `400`

**Implementation:** Wraps Radix `Tooltip.Provider`, `Tooltip.Root`, `Tooltip.Trigger`, `Tooltip.Content`. Content panel styled as `glass-card px-3 py-1.5 text-xs text-shield-foreground max-w-xs`. Add `Tooltip.Arrow` with `fill-shield-border`. Animate with Radix's built-in `data-[state=delayed-open]` and `data-[state=closed]` attributes via Tailwind's `data-[]` variant: `data-[state=delayed-open]:animate-slide-in`.

**Output:** Tooltip appears after delay. Accessible via keyboard focus. Styled consistently with SHIELD dark theme.

---

**`src/components/shared/Layout.tsx`**

**Structure:** Returns a `<div>` with class `min-h-screen flex flex-col bg-shield-deepNavy text-shield-foreground`. Children: `<Header />` at top, `<main className="flex-1 container mx-auto px-4 py-8 max-w-4xl">` in middle wrapping `{children}`, `<Footer />` at bottom.

The layout prop interface accepts only `children: React.ReactNode`. No other configuration — `Header` and `Footer` are self-contained.

**Output:** Every page has consistent shell: fixed header, scrollable main content, persistent footer.

---

**`src/components/shared/Header.tsx`**

**Structure:** `<header className="sticky top-0 z-50 glass-card border-b border-shield-border">`. Inner container: `max-w-4xl mx-auto px-4 h-16 flex items-center justify-between`.

**Left section:** SHIELD text logo — `<span className="text-gradient font-bold text-xl tracking-tight">SHIELD</span>` with the shield SVG icon (20×20, `text-shield-shieldPurple`) to the left.

**Center section:** Navigation links — `<nav>` with two `<Link>` elements: "Scan" linking to `/scan` and "Crisis Help" linking to `/crisis`. Active link (detected via `useLocation`) renders with `text-shield-shieldPurple border-b-2 border-shield-shieldPurple`. Inactive: `text-shield-muted hover:text-shield-foreground`. Both have `transition-colors duration-200`.

**Right section:** Mode indicator pill — a small `<Badge>` that reads "BETA" in `uncertain` variant. This communicates the prototype status honestly per the hackathon honesty requirement.

**Responsive behavior:** On `xs` (320px, extension popup), center nav collapses — only the logo and beta badge show. Nav links are accessible via the page content instead.

**Output:** Header sticks to viewport top. Active route highlighted. Readable at 320px extension popup width.

---

**`src/components/shared/Footer.tsx`**

**Purpose:** Crisis lines must always be visible per the SHIELD safety commitment. The footer is never hidden, collapsed, or lazy-loaded.

**Structure:** `<footer className="border-t border-shield-border bg-shield-surface/50 py-4">`. Inner: `max-w-4xl mx-auto px-4`.

**Content — two rows:**

Row 1: `<p className="text-xs text-shield-muted text-center">Crisis help is always free.</p>`

Row 2: Horizontal flex (wraps on small screens) of two crisis line chips:

Chip 1: Phone icon (Lucide) + "988 Lifeline" linking to `https://988lifeline.org` — `text-shield-supportTeal`.

Chip 2: Message icon + "Text HOME to 741741" linking to `https://crisistextline.org` — `text-shield-supportTeal`.

Both chips: `text-xs font-medium hover:underline focus-visible:ring-2 focus-visible:ring-shield-cyberCyan`. Both open in `target="_blank" rel="noopener noreferrer"`.

**Row 3 (below the chips):** `<p className="text-[10px] text-shield-muted text-center mt-2">SHIELD does not replace emergency services or professional counseling.</p>` — this is the limitation disclosure, always visible.

**Output:** Footer always present. Crisis lines clickable on every page. Limitation notice visible at all times.

---

## 4.6 — Zustand Store

**File:** `src/store/shield.ts`

**Type definitions (defined in `src/types/shield.ts`, imported by the store):**

Define `CrisisScenario` as a union literal type: `"sextortion" | "deepfake" | "money_sent" | "account_hacked" | "impersonation" | "not_sure"`.

Define `ScanStatus` as `"idle" | "loading" | "success" | "error"`.

Define `ActiveMode` as `"scan" | "crisis"`.

Define `AnalyzeResponse` as an object type with: `score: number`, `verdict: "safe" | "suspicious" | "danger" | "uncertain"`, `confidence: number`, `scam_category: string | null`, `explanation: string`, `red_flags: string[]`, `action_steps: string[]`, `source_layers: string[]`, `request_id: string`.

Define `TriageResponse` as: `is_complete: boolean`, `next_question: string | null`, `question_index: number`, `total_questions: number`.

Define `PlanResponse` as: `scenario: CrisisScenario`, `action_steps: string[]`, `resources: ResourceLink[]`, `evidence_guide: string[]`, `request_id: string`.

Define `ResourceLink` as: `name: string`, `url: string`, `description: string`, `is_primary: boolean`.

Define `ShieldError` as: `code: "NETWORK" | "RATE_LIMITED" | "SERVER_ERROR" | "VALIDATION" | "WASM_UNAVAILABLE"`, `message: string`, `retryable: boolean`.

**Store shape (Zustand `create<ShieldStore>()`):**

State fields:

- `inputText: string` — current textarea value, defaults `""`
- `scanResult: AnalyzeResponse | null` — last successful scan, defaults `null`
- `scanStatus: ScanStatus` — defaults `"idle"`
- `scanError: ShieldError | null` — defaults `null`
- `activeScenario: CrisisScenario | null` — defaults `null`
- `triageAnswers: boolean[]` — defaults `[]`
- `triagePage: number` — 0-indexed current triage question, defaults `0`
- `triageResult: TriageResponse | null` — defaults `null`
- `actionPlan: PlanResponse | null` — defaults `null`
- `activeMode: ActiveMode` — defaults `"scan"`
- `wasmReady: boolean` — defaults `false`

Action definitions (all typed, no `any`):

- `setInputText(text: string): void` — updates `inputText`
- `setScanStatus(status: ScanStatus): void`
- `setScanResult(result: AnalyzeResponse): void` — also sets `scanStatus: "success"`, `scanError: null`
- `setScanError(error: ShieldError): void` — also sets `scanStatus: "error"`
- `clearScan(): void` — resets `inputText`, `scanResult`, `scanStatus`, `scanError` to defaults
- `setScenario(scenario: CrisisScenario): void` — sets `activeScenario`, resets triage fields
- `addTriageAnswer(answer: boolean): void` — appends to `triageAnswers`, increments `triagePage`
- `setTriageResult(result: TriageResponse): void`
- `setActionPlan(plan: PlanResponse): void`
- `resetCrisis(): void` — resets all crisis fields to defaults
- `setActiveMode(mode: ActiveMode): void`
- `setWasmReady(ready: boolean): void`

**Persistence:** No `persist` middleware. Store is session-only. On page refresh, state resets to defaults. This is intentional — SHIELD stores zero data between sessions per the privacy-first requirement.

**DevTools:** Wrap the store with Zustand `devtools` middleware in development builds only (`import.meta.env.DEV`). Name the store `"SHIELD"` in devtools.

**Output:** Store exports `useShieldStore` hook. All state fields and actions are strictly typed. Zustand devtools accessible in development.

---

## 4.7 — WASM Loader Hook

**File:** `src/hooks/useWasmEngine.ts`

**Purpose:** Lazily loads the Rust-compiled `ml-engine` WASM module inside a Web Worker on first use. Exposes typed wrappers. Falls back gracefully to API-only mode if WASM fails.

**Exported interface:**

```
{
  stripPii: (text: string) => string | null
  classifyText: (text: string) => Layer1Result | null
  matchPatterns: (text: string) => Layer3Result | null
  isReady: boolean
  error: string | null
}
```

Where `Layer1Result` is `{ score: number; label: string; confidence: number; source: "on_device_rf" }` and `Layer3Result` is `{ score: number; matched_patterns: string[]; source: "rag_pattern_match" }`.

When `isReady` is `false` or the functions return `null`, the calling component must proceed with API-only analysis (Layers 2 and 3 only via backend, no Layer 1 score, final weighted formula adjusts: LLM 0.50, RAG 0.50).

**Load sequence:**

1. Hook mounts → check `useShieldStore.getState().wasmReady` — if already true, skip load.
2. If not ready, spawn a `new Worker(new URL('../workers/wasm.worker.ts', import.meta.url), { type: 'module' })`. Note: Vite handles this URL pattern automatically with the `vite-plugin-wasm` + `vite-plugin-top-level-await` combo.
3. Worker posts a `LOAD` message to itself on creation. Worker imports the WASM module via `import init, { strip_pii, classify_text, match_patterns } from '../../ml-engine/pkg/ml_engine.js'` and calls `await init()`.
4. On success, worker posts `{ type: "READY" }` to main thread.
5. On failure, worker posts `{ type: "ERROR", message: string }` to main thread.
6. Main thread receives `READY` → calls `setWasmReady(true)` on the store.
7. Main thread receives `ERROR` → sets local `error` state, leaves `wasmReady: false`. All WASM functions return `null`.

**Function invocation pattern:** Each exported function (`stripPii`, `classifyText`, `matchPatterns`) sends a typed message to the worker (`{ type: "CALL", fn: "strip_pii", args: [text] }`) and awaits a response message. Use a `MessageChannel` per call (not a shared response queue) to avoid message ordering issues.

**Timeout:** Each worker call times out after 5 seconds. If timeout fires before response, return `null` and log a console warning `"[SHIELD] WASM call timeout — falling back to API-only mode"`.

**Output:** Hook is callable from any component. First call triggers lazy load. Subsequent calls use the already-loaded module. WASM errors are silent to users (graceful fallback), logged to console in dev.

---

## 4.8 — API Client Layer

**File:** `src/lib/api.ts`

**HTTP client configuration:**

Create a named `ky` instance: `const shieldApi = ky.create({ prefixUrl: '/api', timeout: 30_000, headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, retry: { limit: 1, statusCodes: [429, 503], backoffLimit: 3000 } })`.

The `prefixUrl` resolves to the Vite dev proxy (`/api → localhost:3000`) in development and to the Cloudflare Worker URL in production. The production base URL is injected via `import.meta.env.VITE_API_BASE_URL` at build time — if not set, default to `/api`.

**Zod schemas (defined in `src/lib/schemas.ts`, imported by `api.ts`):**

Define `AnalyzeResponseSchema` using `z.object()` mirroring the `AnalyzeResponse` type exactly. Add refinements: `score` must be `z.number().min(0).max(100)`, `verdict` must be `z.enum(["safe","suspicious","danger","uncertain"])`, `confidence` must be `z.number().min(0).max(100)`, `red_flags` must be `z.array(z.string()).max(10)`, `action_steps` must be `z.array(z.string()).max(8)`.

Define `TriageResponseSchema` and `PlanResponseSchema` similarly.

**Function specifications:**

`analyzeText(text: string): Promise<AnalyzeResponse>`

Input validation (before any network call): run `text.trim()` — if empty string, throw `ShieldError { code: "VALIDATION", message: "Input text is required.", retryable: false }`. If `text.length > 2000`, throw `ShieldError { code: "VALIDATION", message: "Text exceeds 2000 character limit.", retryable: false }`.

Process: POST to `analyze` (ky appends to prefixUrl) with body `{ text: text.trim() }`. Await response JSON. Validate against `AnalyzeResponseSchema.parse()`. If Zod parse fails, throw `ShieldError { code: "SERVER_ERROR", message: "Unexpected response format from server.", retryable: true }`. Return typed `AnalyzeResponse`.

`submitTriage(scenario: CrisisScenario, answers: boolean[], currentStep: number): Promise<TriageResponse>`

Input validation: `scenario` must be one of the 6 valid values, `answers` must be `boolean[]`, `currentStep` must be `number >= 0`. POST to `triage` with body `{ scenario, answers, step: currentStep }`. Parse with `TriageResponseSchema`. Return `TriageResponse`.

`generatePlan(scenario: CrisisScenario, triageAnswers: boolean[], isMinor: boolean): Promise<PlanResponse>`

Note: `isMinor` is passed explicitly and drives age-gating on the backend. POST to `plan` with body `{ scenario, triage_answers: triageAnswers, is_minor: isMinor }`. Parse with `PlanResponseSchema`. Return `PlanResponse`.

**Error handler (wraps all three functions):**

Catch `HTTPError` from ky: if `response.status === 429` → `ShieldError { code: "RATE_LIMITED", message: "Too many requests. Please wait a moment.", retryable: true }`. If `response.status >= 500` → `ShieldError { code: "SERVER_ERROR", message: "SHIELD servers are temporarily unavailable.", retryable: true }`. Catch `TimeoutError` → `ShieldError { code: "NETWORK", message: "Request timed out. Check your connection.", retryable: true }`. Catch generic `Error` (network offline) → `ShieldError { code: "NETWORK", message: "No internet connection detected.", retryable: false }`.

**Output:** Three typed async functions. All responses Zod-validated before returning. All errors normalize to `ShieldError`. Components never receive raw ky errors.

---

## 4.9 — Page Shells

All pages are React functional components. All are `export default` for lazy import in `App.tsx`. All receive no props — they read state from `useShieldStore` directly. All page files import `useShieldStore` even if the store is not yet used — this ensures the import is correct before feature logic is added in later phases.

---

**`src/pages/HomePage.tsx`**

Renders a full-height hero section with two primary elements:

Element 1: Headline block. `<h1>` with class `text-gradient text-4xl sm:text-5xl font-bold tracking-tight text-center` containing the text "Your safety shield online." Below it, `<p className="text-shield-muted text-lg text-center max-w-xl mx-auto mt-4">` with the text "Real-time scam detection and crisis guidance, built for students."

Element 2: Mode selector. Two large `Card` components side by side (stacked on `xs`). Card 1: shield icon + "Scan a Message or Link" label + "Paste anything suspicious" subtext + primary Button "Start Scanning" linking to `/scan`. Card 2: warning icon + "I Need Crisis Help" label + "Guided step-by-step support" subtext + danger Button "Get Help Now" linking to `/crisis`.

Both cards use `glow="purple"` and `onClick` navigates via `useNavigate()`.

One `<section>` below the hero with `id="stats"` and placeholder text `{/* Stats section — populated in Phase 5 */}`.

**Output:** Renders without errors. Hero text visible. Both cards navigate to correct routes.

---

**`src/pages/ScanPage.tsx`**

Three-section layout stacked vertically:

Section 1: Page heading `<h1>Scan for Scams</h1>` with subheading `<p>Paste any message, link, or QR code text below.</p>`. Both styled with SHIELD typography.

Section 2: Placeholder `<Card>` with text `{/* TextInput component — Phase 5 */}` and a disabled primary Button "Analyze" with `isLoading={false}`.

Section 3: Placeholder `<Card>` with text `{/* ScanResult component — Phase 5 */}` conditionally rendered only when `scanResult !== null` from the store.

Import and call `useShieldStore` — destructure `scanResult` and `scanStatus`. No scan logic yet.

**Output:** Page renders shell. Placeholder sections visible. No errors from missing feature components.

---

**`src/pages/CrisisGatewayPage.tsx`**

One section with heading `<h1>Get Crisis Help</h1>` and subheading `<p>Choose what's happening. Everything here is private and confidential.</p>`.

A grid of 6 `Card` components (2-column on `sm`+, 1-column on `xs`), one per crisis scenario. Each card: relevant Lucide icon (60% opacity), scenario display name, one-line description. Display names and descriptions:

- `sextortion` → "Sextortion" / "Someone is threatening to share intimate images"
- `deepfake` → "Deepfake / AI Images" / "Fake images or videos made to look like you"
- `money_sent` → "I Sent Money" / "You were tricked into sending money or gift cards"
- `account_hacked` → "Account Hacked" / "Someone got access to your accounts"
- `impersonation` → "Impersonation" / "Someone is pretending to be you or someone you trust"
- `not_sure` → "Not Sure" / "Something feels wrong but I'm not certain what"

Each card `onClick` calls `setScenario(scenario)` on the store then navigates to `/crisis/${scenario}`.

**Output:** 6 scenario cards render. Click sets store scenario and navigates correctly.

---

**`src/pages/TriagePage.tsx`**

Reads `activeScenario` and `triagePage` from store. If `activeScenario` is `null`, redirect to `/crisis` via `useNavigate()` on mount (use `useEffect`).

Renders a `ProgressBar` at top showing `triagePage / 5 * 100` (approximate — final question count known in Phase 6). Below it, a `Card` with placeholder `{/* TriageQuestion component — Phase 6 */}`. Below that, two `Button` components: "Yes" (primary) and "No" (secondary) — both disabled with `onClick={() => {}}` for now.

Reads `:scenario` from `useParams()` and validates it matches a valid `CrisisScenario`. If invalid, redirect to `/crisis`.

**Output:** Page renders with progress bar and disabled buttons. Invalid scenario redirects. Store scenario drives page.

---

**`src/pages/ActionPlanPage.tsx`**

Reads `actionPlan` and `activeScenario` from store. If either is `null`, redirect to `/crisis` on mount.

Renders heading `<h1>Your Action Plan</h1>` and subheading `<p>Follow these steps at your own pace. You are not alone.</p>`. Below, a placeholder `<Card>` with `{/* ActionPlanSteps component — Phase 6 */}`.

At the bottom: a `Button` variant `ghost` labeled "Start Over" that calls `resetCrisis()` on the store and navigates to `/crisis`.

**Output:** Page renders shell. Redirect guards work. Reset button clears crisis state.

---

**`src/pages/NotFoundPage.tsx`**

Centered layout. Large `404` number rendered as `text-gradient text-8xl font-bold`. Below: `<h1>Page not found</h1>`. Below: `<p>That route doesn't exist.</p>`. Below: primary `Button` labeled "Go Home" linking to `/` via `useNavigate()`.

No store access needed.

**Output:** 404 page renders. Home button navigates correctly.

---

## Phase 4 — Validation Checklist

Before proceeding to Phase 5, all of the following must pass:

- `pnpm dev` starts with zero console errors
- `pnpm build` produces a `dist/` with no TypeScript errors
- Navigating to `/`, `/scan`, `/crisis`, `/crisis/sextortion`, `/crisis/sextortion/plan`, `/missing` all render correct shells
- Footer crisis lines are visible on all pages
- Header nav active state highlights correctly on route change
- `useShieldStore` exports `useShieldStore` hook with all defined fields and actions
- `analyzeText("")` throws a `ShieldError` with `code: "VALIDATION"` before making any network call
- `Badge` renders all 4 variants with correct colors
- `Button` with `isLoading={true}` shows spinner and cannot be clicked
- Tailwind custom colors (`text-shield-shieldPurple`, `bg-shield-deepNavy`, etc.) compile without warnings
- `cn()` utility correctly merges conflicting Tailwind classes
- Chrome DevTools shows no WASM load errors (hook fails gracefully if ml-engine not yet compiled)
- Lighthouse accessibility score on HomePage ≥ 90

---

**Phase 4 is fully specified. Say "go" or "Phase 5" when ready to proceed to Scan Mode feature implementation.**