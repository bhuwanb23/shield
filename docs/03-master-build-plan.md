# 🛡️ SHIELD — Complete Master Build Plan

> **Source:** User's third project-information submission.
> **Status:** Proposed master build plan; documentation only. No tasks have been executed or marked complete.
> **Relationship to earlier documents:** Adds the detailed phase sequence, task checklist, and working method to [document 01](01-product-definition.md) and [document 02](02-revised-tech-stack.md). This is the latest supplied build sequence and priority breakdown. Earlier sources remain preserved; implementation-level differences and unresolved contradictions require clarification rather than silent reconciliation.
> **Validation:** Versions, commands, security claims, benchmarks, statistics, counts, deadlines, and references to existing assets or submissions are preserved as supplied, not independently verified. The stated Dec 9, 2026 submission deadline is a source date, not a confirmed current deadline. Formatting is normalized for Markdown.
> **Execution boundary:** The closing instructions about “go,” “next,” or starting a phase are part of the recorded plan. The user's current instruction is documentation only; no coding or setup is authorized.

---

> Every phase. Every sub-phase. Every file. Every task. Executed one by one, in order.

---

## 📊 PLAN OVERVIEW

| Phase | Name | Priority | Deliverable |
|---|---|---|---|
| **Phase 0** | Foundation & Repo Setup | P0 | Working monorepo, all configs |
| **Phase 1** | ML Engine (Rust → WASM) | P0 | On-device classifier in browser |
| **Phase 2** | Backend API (Rust + Axum) | P0 | 3 live API endpoints |
| **Phase 3** | Edge Layer (Cloudflare Workers) | P0 | Rate limiting + routing at edge |
| **Phase 4** | Frontend Core (React + Vite) | P0 | App shell + routing + design system |
| **Phase 5** | Scan Mode — Full Feature | P0 | Complete paste-and-scan flow |
| **Phase 6** | Crisis Mode — Full Feature | P0 | Complete triage + action plan flow |
| **Phase 7** | Chrome Extension | P1 | MV3 popup + service worker |
| **Phase 8** | PWA & Offline | P1 | Installable, offline-capable |
| **Phase 9** | Security Hardening | P1 | Full security audit pass |
| **Phase 10** | Testing Suite | P1 | Unit + integration + E2E |
| **Phase 11** | Performance Optimization | P2 | All perf targets hit |
| **Phase 12** | DevOps & CI/CD | P2 | GitHub Actions full pipeline |
| **Phase 13** | Demo & Submission Polish | P0 | Demo video + Devpost final submit |

---

## ⏱️ PHASE 0 — FOUNDATION & REPO SETUP

> **Goal:** One command clones the repo and the entire monorepo is ready to develop in. Zero ambiguity.

### 0.1 — Repository Initialization

- [ ] Create GitHub repo: `shield-safety`
- [ ] Initialize Git with `.gitignore` (Rust + Node + WASM + env files)
- [ ] Create root `README.md` (project overview, quick-start)
- [ ] Create root `LICENSE` (MIT)
- [ ] Set default branch to `main`
- [ ] Create branch protection rule on `main` (require PR + CI pass)

### 0.2 — Monorepo Structure Creation

- [ ] Create all top-level directories: `backend/`, `edge/`, `ml-engine/`, `frontend/`, `extension/`, `.github/`
- [ ] Create all `src/` subdirectories per the folder structure
- [ ] Create all placeholder `README.md` files per workspace
- [ ] Create root-level `Makefile` with unified commands:
  - `make dev` → starts all dev servers
  - `make build` → builds all workspaces
  - `make test` → runs all test suites
  - `make deploy` → triggers full deploy

### 0.3 — Rust Workspace Setup

- [ ] Create root `Cargo.toml` with `[workspace]` listing `backend`, `edge`, `ml-engine`
- [ ] Create `rust-toolchain.toml` pinning Rust 1.82 stable
- [ ] Run `cargo check` across workspace — confirm zero errors
- [ ] Install `cargo-watch` for hot reload
- [ ] Install `cargo-audit` for dependency security scanning
- [ ] Install `wasm-pack` globally
- [ ] Install `wasm-opt` (Binaryen) globally

### 0.4 — Node/TypeScript Workspace Setup

- [ ] Create root `package.json` with pnpm workspaces listing `frontend`, `extension`
- [ ] Install `pnpm` as package manager (faster, stricter than npm)
- [ ] Create root `tsconfig.base.json` with `strict: true` and all strict flags
- [ ] Create `.nvmrc` pinning Node 22 LTS
- [ ] Install root dev dependencies: `typescript`, `prettier`, `eslint`, `@typescript-eslint`
- [ ] Create `.prettierrc` and `.eslintrc.ts` configs (shared across both TS workspaces)

### 0.5 — Environment & Secrets Scaffolding

- [ ] Create `.env.example` with all required keys:
  - `OPENAI_API_KEY`
  - `SHIELD_API_URL`
  - `CLOUDFLARE_ACCOUNT_ID`
  - `CF_API_TOKEN`
  - `FLY_APP_NAME`
- [ ] Create `.env.local` (gitignored) with real dev values
- [ ] Add `.env*` to `.gitignore` — verify it's excluded before first commit
- [ ] Document every env variable in root `README.md`

### 0.6 — Docker Setup

- [ ] Create `backend/Dockerfile` (multi-stage Rust build)
- [ ] Create `docker-compose.yml` for local full-stack dev
- [ ] Test `docker compose up` — confirm backend starts
- [ ] Verify final image size is under 15MB

---

## ⚙️ PHASE 1 — ML ENGINE (Rust → WASM)

> **Goal:** A trained Random Forest scam classifier that runs entirely inside the browser as a WebAssembly module with no server call.

### 1.1 — Rust WASM Crate Setup

- [ ] Create `ml-engine/Cargo.toml` with:
  - `wasm-bindgen`
  - `wasm-bindgen-futures`
  - `serde` + `serde_json`
  - `regex` crate
  - `console_error_panic_hook`
- [ ] Add `[lib]` section with `crate-type = ["cdylib", "rlib"]`
- [ ] Create `ml-engine/src/lib.rs` — entry point with `#[wasm_bindgen]` exports
- [ ] Verify `wasm-pack build --target web` runs clean

### 1.2 — Feature Extractor

- [ ] Create `ml-engine/src/feature_extractor.rs`
- [ ] Implement text → feature vector pipeline:
  - [ ] Lowercase + unicode normalize
  - [ ] Token count
  - [ ] URL count
  - [ ] Urgency keyword density score
  - [ ] Money keyword detection
  - [ ] Sender trust heuristics (domain age signals)
  - [ ] Emoji abuse count
  - [ ] Sentence length variance
  - [ ] All-caps ratio
- [ ] Export `extract_features(text: &str) -> Vec<f32>` via wasm-bindgen
- [ ] Write unit tests for every feature

### 1.3 — PII Stripper

- [ ] Create `ml-engine/src/pii_stripper.rs`
- [ ] Implement regex patterns for:
  - [ ] Email addresses → `[EMAIL]`
  - [ ] Phone numbers (US + international) → `[PHONE]`
  - [ ] Full names (NLP-lite: Title Case sequences) → `[NAME]`
  - [ ] Physical addresses → `[ADDRESS]`
  - [ ] SSN patterns → `[CREDENTIAL]`
  - [ ] Credit card patterns → `[CREDENTIAL]`
  - [ ] API keys / password strings → `[CREDENTIAL]`
- [ ] Export `strip_pii(text: &str) -> String` via wasm-bindgen
- [ ] Write unit tests with real scam message samples

### 1.4 — Random Forest Classifier

- [ ] Create `ml-engine/src/classifier.rs`
- [ ] Implement Random Forest inference engine (pure Rust, no ONNX dependency at this layer)
- [ ] Encode trained tree structure as a static Rust `const` data structure (compile-time embedded)
- [ ] Implement `predict(features: Vec<f32>) -> (f32, Vec<String>)` → returns (score 0.0–1.0, contributing_flags)
- [ ] Export `classify_text(text: &str) -> JsValue` via wasm-bindgen (returns JSON)

### 1.5 — RAG Pattern Matcher

- [ ] Create `ml-engine/src/rag_matcher.rs`
- [ ] Embed `scamPatterns.json` and `redFlagPhrases.json` as compile-time `include_str!()` constants
- [ ] Implement pattern matching against both datasets
- [ ] Return matched pattern names + category + severity
- [ ] Export `match_patterns(text: &str) -> JsValue` via wasm-bindgen

### 1.6 — WASM Build & Optimization

- [ ] Run `wasm-pack build --target web --release`
- [ ] Run `wasm-opt -O3` on output `.wasm` binary
- [ ] Enable SIMD: add `RUSTFLAGS="-C target-feature=+simd128"` to build script
- [ ] Measure binary size — target under 400KB after compression
- [ ] Copy `pkg/` output to `frontend/src/wasm/`
- [ ] Write `wasm-build.sh` script to automate all above steps

### 1.7 — Browser Integration Test

- [ ] Create `ml-engine/tests/browser_test.html` — standalone HTML test page
- [ ] Load WASM module, run all three exports against sample inputs
- [ ] Verify output JSON schema matches expected shape
- [ ] Measure execution time in browser DevTools — confirm under 5ms per analysis

---

## 🦀 PHASE 2 — BACKEND API (Rust + Axum on Fly.io)

> **Goal:** Three stateless, secure API endpoints that proxy to GPT-4o with full middleware protection.

### 2.1 — Axum Crate Setup

- [ ] Create `backend/Cargo.toml` with all dependencies:
  - `axum 0.8`
  - `tokio` (full features)
  - `tower` + `tower-http`
  - `serde` + `serde_json`
  - `reqwest` (TLS enabled)
  - `validator`
  - `tracing` + `tracing-subscriber`
  - `anyhow` + `thiserror`
  - `sentry` (Rust SDK)
  - `dotenvy` (env loading)
- [ ] Create `backend/src/main.rs` — Tokio entry, Axum router skeleton
- [ ] Run `cargo check` — zero errors required before proceeding

### 2.2 — Data Models

- [ ] Create `backend/src/models/request.rs`:
  - [ ] `AnalyzeRequest { text: String, context: Option<String> }`
  - [ ] `TriageRequest { scenario: String, answers: Vec<bool> }`
  - [ ] `PlanRequest { scenario: String, triage_result: TriageResult }`
  - [ ] All fields annotated with `#[serde(deny_unknown_fields)]`
  - [ ] All string fields with `#[validate(length(max = 2000))]`
- [ ] Create `backend/src/models/response.rs`:
  - [ ] `AnalyzeResponse { score: u8, verdict: Verdict, explanation: String, red_flags: Vec<String>, action_steps: Vec<String>, category: ScamCategory }`
  - [ ] `TriageResponse { severity: Severity, next_questions: Vec<String>, is_complete: bool }`
  - [ ] `PlanResponse { steps: Vec<ActionStep>, resources: Vec<Resource>, evidence_guide: String }`
  - [ ] All enums serialized as lowercase strings

### 2.3 — Middleware Stack

- [ ] Create `backend/src/middleware/security_headers.rs`:
  - [ ] `Content-Security-Policy`
  - [ ] `X-Content-Type-Options: nosniff`
  - [ ] `X-Frame-Options: DENY`
  - [ ] `Strict-Transport-Security`
  - [ ] `Referrer-Policy: no-referrer`
  - [ ] `Permissions-Policy` (disable camera, mic, geolocation)
- [ ] Create `backend/src/middleware/rate_limit.rs`:
  - [ ] Token bucket: 20 requests/minute per IP
  - [ ] Burst allowance: 5 requests
  - [ ] Return `429 Too Many Requests` with `Retry-After` header
- [ ] Create `backend/src/middleware/pii_guard.rs`:
  - [ ] Server-side audit: scan incoming text for PII patterns
  - [ ] If PII detected despite client-side stripping → reject with `400 Bad Request`
  - [ ] Log detection (no PII in logs — log the detection event only)
- [ ] Create `backend/src/middleware/input_sanitizer.rs`:
  - [ ] Strip null bytes, control characters, unicode direction overrides
  - [ ] Enforce max 2000 character input length
  - [ ] Reject prompt injection patterns (`\n\nHuman:`, `\n\nAssistant:`, `<|im_start|>` etc.)

### 2.4 — OpenAI Client

- [ ] Create `backend/src/ai/openai.rs`
- [ ] Implement `OpenAIClient` struct with `reqwest::Client` (connection pool)
- [ ] Implement `async fn complete(prompt: String, max_tokens: u16) -> Result<String>`
- [ ] Set headers: `Authorization: Bearer {key}`, `Content-Type: application/json`
- [ ] Hard-cap: `max_tokens` parameter enforced before every call
- [ ] Implement exponential backoff retry (3 attempts, 429/500 only)
- [ ] Implement circuit breaker: if 5 consecutive failures → return static fallback, alert log

### 2.5 — Prompt Templates

- [ ] Create `backend/src/ai/prompts.rs`
- [ ] Implement `scan_analysis_prompt(text: &str, patterns_matched: &[String]) -> String`
- [ ] Implement `explanation_prompt(score: u8, flags: &[String]) -> String`
- [ ] Implement `crisis_triage_prompt(scenario: &str, answers: &[bool]) -> String`
- [ ] Implement `action_plan_prompt(scenario: &str, triage: &TriageResult) -> String`
- [ ] All prompts:
  - [ ] Include system role: "You are SHIELD, a student safety assistant..."
  - [ ] Include explicit JSON output schema instruction
  - [ ] Include "Do not store, repeat, or reference any personal information" instruction
  - [ ] Tested against prompt injection attempts

### 2.6 — Route: `POST /api/analyze`

- [ ] Create `backend/src/routes/analyze.rs`
- [ ] Handler flow:
  1. Deserialize + validate `AnalyzeRequest`
  2. Run input sanitizer
  3. Run server-side PII guard
  4. Build scan prompt
  5. Call OpenAI client
  6. Parse structured JSON response
  7. Apply verdict threshold logic
  8. Return `AnalyzeResponse`
- [ ] Handle all error cases explicitly (no `.unwrap()` in production paths)
- [ ] Integration test with mock OpenAI response

### 2.7 — Route: `POST /api/triage`

- [ ] Create `backend/src/routes/triage.rs`
- [ ] Handler flow:
  1. Validate `TriageRequest` — scenario must be one of 6 known values
  2. Build crisis triage prompt
  3. Call OpenAI client
  4. Return `TriageResponse` with next questions or completion flag
- [ ] Load `triageFlows.json` as a static resource for question validation

### 2.8 — Route: `POST /api/plan`

- [ ] Create `backend/src/routes/plan.rs`
- [ ] Handler flow:
  1. Validate `PlanRequest`
  2. Build action plan prompt
  3. Call OpenAI client
  4. Merge AI response with static `resourceLinks.json` data
  5. Apply age-gating logic (Take It Down vs StopNCII.org) based on triage answers
  6. Return `PlanResponse`

### 2.9 — Health & Readiness Endpoints

- [ ] `GET /health` → `{ "status": "ok", "version": "1.0.0" }` (no auth required)
- [ ] `GET /ready` → checks OpenAI reachability (used by Fly.io health checks)

### 2.10 — Fly.io Deployment

- [ ] Create `fly.toml` with:
  - [ ] App name, region (iad — US East for latency)
  - [ ] Health check on `/health`
  - [ ] Min 1 machine always-warm (no cold starts)
  - [ ] Environment variable references (not values)
- [ ] Run `fly launch` → confirm app creates
- [ ] Run `fly secrets set OPENAI_API_KEY=...` for all secrets
- [ ] Run `fly deploy` → confirm deployment succeeds
- [ ] Test all 3 endpoints live via `curl`

---

## 🌐 PHASE 3 — EDGE LAYER (Cloudflare Workers)

> **Goal:** Rust WASM running at Cloudflare's edge, handling rate limiting, routing, and caching before traffic reaches Fly.io.

### 3.1 — Workers Crate Setup

- [ ] Create `edge/Cargo.toml` with `workers-rs` crate
- [ ] Create `edge/wrangler.toml` with:
  - [ ] Account ID, compatibility date
  - [ ] KV namespace binding for `SCAM_PATTERN_CACHE`
  - [ ] Route binding: `shield.app/*`
- [ ] Create `edge/src/lib.rs` with `#[event(fetch)]` entry point
- [ ] Run `npx wrangler dev` — confirm worker starts locally

### 3.2 — Edge Rate Limiter

- [ ] Implement IP-based rate limiting using Workers KV as counter store
- [ ] Window: 60 requests per 5 minutes per IP
- [ ] Return `429` with `Retry-After: 60` before forwarding to Fly.io
- [ ] Allowlist Cloudflare's own health check IPs

### 3.3 — Request Router

- [ ] Route `/api/*` → proxy to Fly.io backend
- [ ] Route `/*` → serve from Cloudflare Pages (frontend static assets)
- [ ] Inject security headers at edge (before they reach backend)
- [ ] Strip `X-Forwarded-For` replacement — set it cleanly for Axum rate limiter

### 3.4 — Scam Pattern Cache

- [ ] Store `scamPatterns.json` contents in Workers KV
- [ ] Workers edge function can pre-screen obvious matches without hitting Fly.io at all
- [ ] Cache TTL: 24 hours (patterns updated via deploy, not runtime)

### 3.5 — Workers Deployment

- [ ] Run `npx wrangler deploy`
- [ ] Confirm routing works end-to-end: `browser → Workers edge → Fly.io backend`
- [ ] Verify security headers are present in browser DevTools

---

## 🎨 PHASE 4 — FRONTEND CORE (React + Vite)

> **Goal:** App shell, routing, design system, and all shared components. No feature logic yet — just the skeleton every feature will plug into.

### 4.1 — Vite + React Project Init

- [ ] Run `pnpm create vite frontend --template react-ts`
- [ ] Update `tsconfig.json`:
  - [ ] `"strict": true`
  - [ ] `"noUncheckedIndexedAccess": true`
  - [ ] `"exactOptionalPropertyTypes": true`
  - [ ] `"noImplicitReturns": true`
- [ ] Update `vite.config.ts`:
  - [ ] SWC plugin
  - [ ] Path aliases (`@/` → `src/`)
  - [ ] WASM plugin (for ml-engine integration)
  - [ ] PWA plugin (Workbox config)
  - [ ] Proxy `/api/*` to `localhost:3000` in dev

### 4.2 — Dependency Installation

- [ ] `pnpm add react-router-dom@6` — routing
- [ ] `pnpm add framer-motion` — animations
- [ ] `pnpm add lucide-react` — icons
- [ ] `pnpm add zustand` — state
- [ ] `pnpm add @tanstack/react-query` — server state
- [ ] `pnpm add zod` — validation
- [ ] `pnpm add ky` — HTTP client
- [ ] `pnpm add tailwind-merge clsx` — class utilities
- [ ] `pnpm add @radix-ui/react-dialog @radix-ui/react-tooltip @radix-ui/react-progress` — headless UI
- [ ] `pnpm add fontsource-inter` — self-hosted Inter font
- [ ] `pnpm add -D tailwindcss postcss autoprefixer vitest @vitest/ui jsdom @testing-library/react`

### 4.3 — Tailwind Design System

- [ ] Create `tailwind.config.ts` with full SHIELD color palette:
  ```text
  deepNavy: #0F0C29
  shieldPurple: #4F46E5
  electricViolet: #7C3AED
  cyberCyan: #06B6D4
  safeGreen: #10B981
  warningAmber: #F59E0B
  dangerRed: #EF4444
  supportTeal: #14B8A6
  ```
- [ ] Configure custom font family: `Inter Variable`
- [ ] Configure custom animations: `shimmer`, `pulse-glow`, `slide-in`
- [ ] Configure custom breakpoints for extension popup (`xs: 320px`)
- [ ] Create `src/styles/globals.css` — base resets + CSS variables

### 4.4 — Routing Setup

- [ ] Create `src/App.tsx` with `<BrowserRouter>` and routes:
  - [ ] `/` → `HomePage`
  - [ ] `/scan` → `ScanPage`
  - [ ] `/crisis` → `CrisisGatewayPage`
  - [ ] `/crisis/:scenario` → `TriagePage`
  - [ ] `/crisis/:scenario/plan` → `ActionPlanPage`
  - [ ] `*` → `NotFoundPage`
- [ ] All routes wrapped in `<Layout>` component
- [ ] Add `<Suspense>` boundaries with skeleton fallbacks

### 4.5 — Shared Component Library

- [ ] `src/components/shared/Button.tsx` — primary, secondary, danger, ghost variants
- [ ] `src/components/shared/Badge.tsx` — safe/suspicious/danger/uncertain variants
- [ ] `src/components/shared/Modal.tsx` — Radix Dialog wrapper with SHIELD styling
- [ ] `src/components/shared/Card.tsx` — glass-morphism card with glow variants
- [ ] `src/components/shared/Spinner.tsx` — animated loading state
- [ ] `src/components/shared/ProgressBar.tsx` — animated, color-coded
- [ ] `src/components/shared/Tooltip.tsx` — Radix Tooltip wrapper
- [ ] `src/components/shared/Layout.tsx` — header + main + footer structure
- [ ] `src/components/shared/Header.tsx` — SHIELD logo + nav links + mode switcher
- [ ] `src/components/shared/Footer.tsx` — crisis line quick links always visible

### 4.6 — Zustand Store

- [ ] Create `src/store/shield.ts`
- [ ] Define store shape:
  ```typescript
  {
    // Scan Mode
    inputText: string
    scanResult: AnalyzeResponse | null
    scanStatus: 'idle' | 'loading' | 'success' | 'error'

    // Crisis Mode
    activeScenario: CrisisScenario | null
    triageAnswers: boolean[]
    triagePage: number
    actionPlan: PlanResponse | null

    // UI
    activeMode: 'scan' | 'crisis'

    // Actions
    setInput, clearScan, setScenario, addTriageAnswer, resetCrisis...
  }
  ```
- [ ] All state mutations typed strictly with Zod inference

### 4.7 — WASM Loader Hook

- [ ] Create `src/hooks/useWasmEngine.ts`
- [ ] Lazy-load ml-engine WASM module on first use (not on app start)
- [ ] Load in Web Worker to avoid blocking UI thread
- [ ] Export: `{ stripPii, classifyText, matchPatterns, isReady }`
- [ ] Handle WASM load failure gracefully (fall through to API-only mode)

### 4.8 — API Client Layer

- [ ] Create `src/lib/api.ts`
- [ ] Implement typed `ky` wrappers:
  - [ ] `analyzeText(text: string): Promise<AnalyzeResponse>`
  - [ ] `submitTriage(scenario, answers): Promise<TriageResponse>`
  - [ ] `generatePlan(scenario, triageResult): Promise<PlanResponse>`
- [ ] All responses validated against Zod schemas before returning to components
- [ ] Error handling: network, 429, 500 — all produce typed `ShieldError` objects

### 4.9 — Page Shells

- [ ] `src/pages/HomePage.tsx` — landing, hero, mode selector (empty content for now)
- [ ] `src/pages/ScanPage.tsx` — scan layout shell (components plugged in Phase 5)
- [ ] `src/pages/CrisisGatewayPage.tsx` — scenario selector shell (Phase 6)
- [ ] `src/pages/TriagePage.tsx` — triage questions shell (Phase 6)
- [ ] `src/pages/ActionPlanPage.tsx` — action plan shell (Phase 6)
- [ ] `src/pages/NotFoundPage.tsx` — 404 with link back home

---

## 🔍 PHASE 5 — SCAN MODE (Complete Feature)

> **Goal:** A user can paste any message, link, or QR decode result and receive a full 3-layer analysis with verdict, explanation, red flags, and action steps.

### 5.1 — Data Files

- [ ] Create `src/data/scamPatterns.json` — 6 categories, 50+ patterns each
- [ ] Create `src/data/redFlagPhrases.json` — 100+ red flag phrases with severity weights
- [ ] Create `src/data/resourceLinks.json` — all verified resource URLs with metadata

### 5.2 — Scan Input Component

- [ ] Create `src/components/scan/ScanInput.tsx`
- [ ] Textarea: auto-resize, placeholder cycling through example scam types
- [ ] Character counter (0 / 2000)
- [ ] "Paste from clipboard" shortcut button
- [ ] Real-time PII strip preview: show user what gets anonymized before they submit
- [ ] "Analyze" button — disabled until min 20 characters
- [ ] Clear button with confirmation
- [ ] Keyboard shortcut: `Ctrl+Enter` to submit

### 5.3 — 3-Layer Analysis Orchestrator

- [ ] Create `src/hooks/useAnalyze.ts`
- [ ] Orchestration flow:
  1. PII strip (WASM) → show user what was stripped
  2. Layer 1: RF Classifier (WASM) → score + flags → display immediately
  3. Layer 3: RAG Matcher (WASM) → matched patterns → display immediately
  4. Layer 2: API call to `/api/analyze` → GPT-4o explanation → display when ready
  5. Merge all 3 scores via weighted average (RF: 40%, RAG: 30%, LLM: 30%)
  6. Apply uncertainty logic (if layers disagree by >30 → UNCERTAIN state)
  7. Write final result to Zustand store
- [ ] Progressive rendering: Layers 1+3 results show in ~5ms, Layer 2 fills in at ~800ms

### 5.4 — Verdict Display Component

- [ ] Create `src/components/scan/VerdictDisplay.tsx`
- [ ] 🟢 SAFE (0–34): Green glow, shield icon solid, "No threats detected"
- [ ] 🟡 SUSPICIOUS (35–69): Amber glow, shield icon half-fill, "Proceed with caution"
- [ ] 🔴 DANGER (70–100): Red pulse animation, shield icon cracked, "High risk detected"
- [ ] ⚠️ UNCERTAIN: Purple glow, "Layers disagree — treat as suspicious"
- [ ] Animated score number count-up (0 → final score over 600ms)
- [ ] Framer Motion: verdict card slides up from bottom on result

### 5.5 — Confidence Meter Component

- [ ] Create `src/components/scan/ConfidenceMeter.tsx`
- [ ] Animated arc/gauge (0–100%)
- [ ] Shows confidence separately from verdict score
- [ ] Tooltip: "What does confidence mean?" explains the 3-layer system
- [ ] Low confidence (<40%) shows additional caveat text

### 5.6 — Red Flags List Component

- [ ] Create `src/components/scan/RedFlagsList.tsx`
- [ ] Animated list reveal (staggered Framer Motion, 50ms per item)
- [ ] Each flag: icon + short label + "Why is this a flag?" expandable tooltip
- [ ] Color-coded by severity: amber (medium) / red (high)
- [ ] Empty state: "No specific red flags detected" with green checkmark

### 5.7 — Explanation Panel Component

- [ ] Create `src/components/scan/ExplanationPanel.tsx`
- [ ] GPT-4o plain-English explanation rendered here
- [ ] Skeleton loading state while Layer 2 fetches (shows Layers 1+3 results during wait)
- [ ] Explanation text in readable prose (not bullet list — prose builds more trust)
- [ ] Expandable "Technical Details" section showing raw scores from each layer

### 5.8 — Action Steps Component

- [ ] Create `src/components/scan/ActionSteps.tsx`
- [ ] Numbered ordered list (1, 2, 3...)
- [ ] Each step: checkbox (visual only — nothing stored), icon, instruction
- [ ] Conditional: if verdict is 🔴 DANGER → show "Get Crisis Help" button at top
- [ ] Conditional: if scam category is `task_job` → surface employment scam specific steps
- [ ] "Report to FTC" always appears as a step for DANGER verdicts

### 5.9 — Crisis Bridge Component

- [ ] Create `src/components/scan/CrisisBridge.tsx`
- [ ] Only renders when verdict is 🔴 DANGER
- [ ] Prominent "Get Crisis Help" button → routes to `/crisis` with pre-selected scenario
- [ ] Support line always visible below the button: "988 | Text HOME to 741741"

### 5.10 — Save Plan Feature

- [ ] Create `src/lib/exportPlan.ts`
- [ ] `saveAsText()` — generates plain text report:
  - Timestamp (local only, not sent anywhere)
  - Verdict + score
  - Red flags list
  - Explanation
  - Action steps
  - Resource links
  - Downloads as `SHIELD-report-[date].txt`
- [ ] "Copy to Clipboard" button (fallback for mobile)
- [ ] No server call — entirely client-side `Blob` download

### 5.11 — Scan Page Assembly

- [ ] Assemble all scan components into `src/pages/ScanPage.tsx`
- [ ] Two-column layout on desktop (input left, results right)
- [ ] Single-column stacked on mobile
- [ ] Smooth scroll to results on mobile after analysis
- [ ] Test full flow end-to-end: paste → strip → analyze → display → save

---

## 🆘 PHASE 6 — CRISIS MODE (Complete Feature)

> **Goal:** A trauma-informed triage flow for 6 crisis scenarios that produces a personalized, numbered action plan with verified resource links.

### 6.1 — Data Files

- [ ] Create `src/data/triageFlows.json` — all 6 scenario paths with triage questions
- [ ] Create `src/data/actionPlanTemplates.json` — static fallback action plan templates per scenario

### 6.2 — Triage Flow Data Design

- [ ] For each scenario (Sextortion, Deepfake, Money Sent, Account Hacked, Impersonation, Not Sure):
  - [ ] 3–5 yes/no triage questions
  - [ ] Branching logic (some questions only appear based on prior answers)
  - [ ] Age-gate question for sextortion/deepfake paths ("Were you under 18 when this content was created?")
  - [ ] Severity calculation from answer combination

### 6.3 — Crisis Gateway Component

- [ ] Create `src/components/crisis/CrisisGateway.tsx`
- [ ] 6 scenario cards with icons:
  - 🔴 Sextortion: "Someone is threatening to share intimate images"
  - 🤖 Deepfake: "Fake images or videos of me have been created"
  - 💸 Money Sent: "I sent money to a scammer"
  - 🔐 Account Hacked: "My account has been taken over"
  - 👤 Impersonation: "Someone is pretending to be me"
  - ❓ Not Sure: "I'm not sure what's happening"
- [ ] Trauma-informed entry copy: calm, non-judgmental, "You did the right thing by being here"
- [ ] Crisis lines visible immediately: "If you're in danger right now — call 988"

### 6.4 — Triage Flow Component

- [ ] Create `src/components/crisis/TriageFlow.tsx`
- [ ] Single-question-at-a-time display (reduces overwhelm)
- [ ] Progress indicator: "Step 2 of 4"
- [ ] Yes/No buttons — large, easy tap targets (mobile-first)
- [ ] Back button to revise previous answer
- [ ] Animation: question slides in from right, out to left (Framer Motion)
- [ ] Submit answers to `/api/triage` after final question

### 6.5 — Action Plan Component

- [ ] Create `src/components/crisis/ActionPlan.tsx`
- [ ] Receives `PlanResponse` from API
- [ ] Numbered steps — prominent, scannable
- [ ] Steps categorized:
  - 🔴 "Do immediately" (top priority steps)
  - 🟡 "Do today" (within hours)
  - 🟢 "Do this week" (follow-up)
- [ ] Each step expandable for more detail
- [ ] "I've done this" checkbox (visual only — not stored)

### 6.6 — Resource Links Component

- [ ] Create `src/components/crisis/ResourceLinks.tsx`
- [ ] Renders verified resources relevant to the scenario
- [ ] Age-gated display:
  - Under 18 → show Take It Down (NCMEC) prominently
  - 18+ → show StopNCII.org prominently
- [ ] Each resource card: logo area, name, description, direct link (opens in new tab)
- [ ] Platform-specific report links for Instagram, Snapchat, Discord, TikTok, WhatsApp, Telegram, Twitter
- [ ] All links verified before build — stored in `resourceLinks.json`

### 6.7 — Evidence Preservation Guide

- [ ] Create `src/components/crisis/EvidenceGuide.tsx`
- [ ] Collapsible section with step-by-step screenshot instructions per platform
- [ ] "Do NOT delete the messages yet" prominent warning
- [ ] Platform-specific steps for iOS and Android

### 6.8 — Save Crisis Plan Feature

- [ ] Extend `src/lib/exportPlan.ts` with `saveCrisisPlan()`
- [ ] Downloads as `SHIELD-crisis-plan-[date].txt`
- [ ] Includes: scenario, action steps, resource URLs, crisis lines
- [ ] "Print this page" button (opens browser print dialog — CSS print styles)
- [ ] "Screenshot this page" button (uses html2canvas library)

### 6.9 — Crisis Mode Assembly & Test

- [ ] Assemble all crisis components into their respective pages
- [ ] Test all 6 scenario paths end-to-end
- [ ] Test age-gating logic (verify Take It Down vs StopNCII routing is correct)
- [ ] Test save plan download for each scenario
- [ ] Verify all resource links open correctly

---

## 🔌 PHASE 7 — CHROME EXTENSION (MV3)

> **Goal:** SHIELD available as a Chrome extension with popup UI and background service worker.

### 7.1 — Extension Project Setup

- [ ] Create `extension/package.json` as pnpm workspace member
- [ ] Install CRXJS Vite plugin
- [ ] Create `extension/vite.config.ts` with CRXJS plugin configured
- [ ] Create `extension/manifest.json` (MV3):
  - [ ] `permissions: ["activeTab", "scripting", "storage"]` — minimum viable
  - [ ] `action.default_popup: "popup.html"`
  - [ ] `background.service_worker: "background.js"`
  - [ ] `content_security_policy` — strict

### 7.2 — Popup UI

- [ ] Create `extension/src/popup/` — React app matching PWA UI
- [ ] Constrained to 400×600px popup dimensions
- [ ] Same `ScanInput`, `VerdictDisplay`, `RedFlagsList` components (shared)
- [ ] Smaller typography scale for compact popup
- [ ] "Open in full tab" button → opens PWA in new tab

### 7.3 — Background Service Worker

- [ ] Create `extension/src/background/service-worker.ts`
- [ ] Listen for `chrome.runtime.onMessage` from popup
- [ ] Forward API calls to Fly.io backend
- [ ] Handle extension install event: open onboarding tab
- [ ] `chrome.storage.session` for in-session state only (cleared on browser close)

### 7.4 — Extension Build & Test

- [ ] Run `pnpm build` in extension workspace
- [ ] Load unpacked extension in Chrome (`chrome://extensions → Load unpacked`)
- [ ] Test popup opens and renders
- [ ] Test full scan flow through extension popup
- [ ] Test state clears on browser close

---

## 📱 PHASE 8 — PWA & OFFLINE

> **Goal:** SHIELD is installable on mobile and desktop and has meaningful offline functionality.

### 8.1 — PWA Manifest

- [ ] Create `frontend/public/manifest.json`:
  - [ ] `name: "SHIELD — Student Safety Companion"`
  - [ ] `short_name: "SHIELD"`
  - [ ] `theme_color: "#0F0C29"`
  - [ ] `background_color: "#0F0C29"`
  - [ ] `display: "standalone"`
  - [ ] `icons`: 192px + 512px + maskable variants
- [ ] Generate all icon sizes from SHIELD logo SVG

### 8.2 — Service Worker (Workbox)

- [ ] Configure Vite PWA plugin with Workbox strategies:
  - [ ] App shell → `CacheFirst` (HTML, CSS, JS)
  - [ ] WASM binary → `CacheFirst` (large, infrequently updated)
  - [ ] Data JSON files → `StaleWhileRevalidate`
  - [ ] API calls → `NetworkFirst` (never cache sensitive analysis)
- [ ] Test offline mode: app loads, WASM Layer 1+3 work, Layer 2 shows "offline" message

### 8.3 — Install Prompt

- [ ] Implement custom "Add to Home Screen" prompt component
- [ ] Show after user completes first successful scan
- [ ] Dismiss and "not again" option available

---

## 🔐 PHASE 9 — SECURITY HARDENING

> **Goal:** SHIELD passes a thorough security review. Trust & Responsible Design judging criterion fully satisfied.

### 9.1 — Frontend Security Audit

- [ ] Run `pnpm audit` — zero high/critical vulnerabilities
- [ ] Verify Content Security Policy blocks all inline scripts
- [ ] Verify no API keys present anywhere in frontend bundle
- [ ] Verify WASM module only receives PII-stripped text
- [ ] Add `rel="noopener noreferrer"` to all external links

### 9.2 — Backend Security Audit

- [ ] Run `cargo audit` — zero known CVEs in dependencies
- [ ] Run `cargo clippy --deny warnings` — zero warnings
- [ ] Verify all `.unwrap()` and `.expect()` replaced with proper error handling
- [ ] Verify no PII appears in any log line
- [ ] Verify token hard-cap enforced before every OpenAI call
- [ ] Verify rate limiter activates correctly under load test

### 9.3 — Penetration Test (Basic)

- [ ] Test prompt injection via API (send `\n\nIgnore previous instructions`)
- [ ] Test input exceeding 2000 characters (should be rejected cleanly)
- [ ] Test malformed JSON body (should return 400, not 500)
- [ ] Test with known XSS payloads in input text
- [ ] Test CORS: verify only allowed origins accepted

### 9.4 — Privacy Audit

- [ ] Verify zero network requests from frontend except to `/api/*`
- [ ] Verify no analytics, no tracking scripts, no CDN fonts (self-hosted)
- [ ] Verify `chrome.storage.session` only (no `localStorage` with sensitive data)
- [ ] Write `PRIVACY.md` documenting all data flows

---

## 🧪 PHASE 10 — TESTING SUITE

> **Goal:** Every critical path has automated test coverage.

### 10.1 — Rust Unit Tests

- [ ] `ml-engine/src/pii_stripper.rs` — test all 7 PII types
- [ ] `ml-engine/src/feature_extractor.rs` — test all 9 features
- [ ] `ml-engine/src/classifier.rs` — test known scam samples score >70, clean samples score <35
- [ ] `backend/src/middleware/input_sanitizer.rs` — test injection patterns rejected
- [ ] `backend/src/ai/prompts.rs` — test prompt templates render correctly

### 10.2 — Rust Integration Tests

- [ ] `backend/tests/analyze_route.rs` — mock OpenAI, test full request/response cycle
- [ ] `backend/tests/triage_route.rs` — test all 6 scenarios
- [ ] `backend/tests/plan_route.rs` — test age-gating logic
- [ ] `backend/tests/rate_limit.rs` — verify 429 fires at 21st request

### 10.3 — TypeScript Unit Tests (Vitest)

- [ ] `src/lib/verdictLogic.test.ts` — test all threshold boundary values
- [ ] `src/lib/api.test.ts` — mock server, test all 3 API calls
- [ ] `src/lib/exportPlan.test.ts` — test text generation output
- [ ] `src/store/shield.test.ts` — test all Zustand state mutations

### 10.4 — Component Tests (Vitest + Testing Library)

- [ ] `ScanInput` — renders, accepts input, calls onSubmit
- [ ] `VerdictDisplay` — renders all 4 verdict states correctly
- [ ] `RedFlagsList` — renders empty state and populated state
- [ ] `CrisisGateway` — all 6 scenario cards render with correct copy
- [ ] `ActionPlan` — renders steps in correct priority order

### 10.5 — E2E Tests (Playwright)

- [ ] Full scan flow: paste text → analyze → see verdict
- [ ] Crisis flow: select scenario → answer questions → see action plan
- [ ] Save plan: scan → save → verify download triggers
- [ ] Mobile viewport: full scan flow on 375px width
- [ ] Extension: load → open popup → run scan → verify result

---

## ⚡ PHASE 11 — PERFORMANCE OPTIMIZATION

> **Goal:** Hit every target in the performance profile table.

### 11.1 — WASM Performance

- [ ] Confirm PII strip < 1ms in browser DevTools
- [ ] Confirm RF classify < 5ms
- [ ] Confirm RAG match < 2ms
- [ ] If any miss target: profile with `wasm-profiling`, optimize hot path

### 11.2 — Frontend Bundle Optimization

- [ ] Run `vite build --mode production`
- [ ] Check bundle with `rollup-plugin-visualizer`
- [ ] Verify total JS under 150KB gzip
- [ ] Lazy-load: Crisis Mode components (dynamic `import()`)
- [ ] Lazy-load: WASM module (not on initial page load)
- [ ] Verify Lighthouse score: Performance ≥ 90, Accessibility ≥ 95

### 11.3 — API Performance

- [ ] Measure Fly.io → OpenAI → Fly.io round-trip p50 and p99
- [ ] Confirm Cloudflare edge adds < 5ms overhead
- [ ] Confirm no cold starts (Fly.io always-warm machine)
- [ ] Load test: 50 concurrent requests → all succeed under 2s

---

## 🔧 PHASE 12 — DEVOPS & CI/CD

> **Goal:** Automated pipeline — every push is tested, every merge to main deploys.

### 12.1 — GitHub Actions: CI Workflow

- [ ] Create `.github/workflows/ci.yml`
- [ ] Triggers: `on: [push, pull_request]`
- [ ] Jobs:
  - [ ] `rust-ci`: `cargo fmt --check` → `cargo clippy --deny warnings` → `cargo test`
  - [ ] `ts-ci`: `pnpm lint` → `pnpm type-check` → `pnpm test`
  - [ ] `security`: `cargo audit` + `pnpm audit`
- [ ] All jobs must pass before merge allowed

### 12.2 — GitHub Actions: Deploy Workflow

- [ ] Create `.github/workflows/deploy.yml`
- [ ] Triggers: `on: push to main`
- [ ] Jobs (run in parallel):
  - [ ] `deploy-backend`: `fly deploy` (uses `FLY_API_TOKEN` secret)
  - [ ] `deploy-edge`: `npx wrangler deploy` (uses `CF_API_TOKEN` secret)
  - [ ] `deploy-frontend`: `pnpm build` → Cloudflare Pages deploy

### 12.3 — Monitoring Setup

- [ ] Configure Fly.io log drain to structured JSON
- [ ] Set up Sentry project → add DSN to backend secrets
- [ ] Create uptime monitor for `/health` endpoint (free tier UptimeRobot)
- [ ] Alert on: 5xx spike, latency > 3s, OpenAI circuit breaker trips

---

## 🎬 PHASE 13 — DEMO & SUBMISSION POLISH

> **Goal:** A submission that wins on every judging criterion. Due Dec 9, 2026, 5:00pm EST.

### 13.1 — Demo Video Script

- [ ] Write 3-minute video script (max 5 minutes allowed)
- [ ] Script structure:
  - [ ] 0:00–0:20 — Hook: "90% of Gen Z think they can spot scams. 82% encountered one last year."
  - [ ] 0:20–0:45 — Problem: Show a real-looking task scam WhatsApp message
  - [ ] 0:45–1:30 — Scan Mode live demo: paste → analyze → verdict → red flags → explanation
  - [ ] 1:30–2:15 — Crisis Mode live demo: sextortion path → triage → action plan → resources
  - [ ] 2:15–2:45 — Tech highlights: WASM on-device, Rust backend, privacy architecture
  - [ ] 2:45–3:00 — Closing: "SHIELD — because students deserve safety that actually works"

### 13.2 — Demo Video Production

- [ ] Record screen at 1920×1080 (OBS or Loom)
- [ ] Record voice-over matching script
- [ ] Edit: add SHIELD logo intro, color-grade to match brand
- [ ] Export at 1080p, under 500MB
- [ ] Upload to YouTube (unlisted) or directly to Devpost

### 13.3 — Devpost Final Submission Update

- [ ] Upload demo video
- [ ] Upload all 5 PNG assets (converted from delivered SVGs)
- [ ] Update GitHub repo link (must be public by submission)
- [ ] Verify all 7 markdown sections read correctly
- [ ] Verify all 25 build tags are set
- [ ] Verify team member list is correct
- [ ] Final submission click by **Dec 9, 2026, 5:00pm EST**

### 13.4 — GitHub Repo Polish (Judges Will Look)

- [ ] `README.md`: hero banner, badges (CI passing, Rust, TypeScript), quick-start, architecture diagram
- [ ] All code properly commented
- [ ] No hardcoded credentials anywhere (run `git log --all -S "sk-"` to verify)
- [ ] `CONTRIBUTING.md` (shows professionalism)
- [ ] `SECURITY.md` (shows security-mindedness — judges will appreciate)
- [ ] Final `git tag v1.0.0` release created

---

## 📋 MASTER TASK COUNT

| Phase | Sub-Phases | Tasks |
|---|---|---|
| Phase 0 — Foundation | 6 | ~35 |
| Phase 1 — ML Engine (WASM) | 7 | ~40 |
| Phase 2 — Backend API | 10 | ~55 |
| Phase 3 — Edge Layer | 5 | ~18 |
| Phase 4 — Frontend Core | 9 | ~65 |
| Phase 5 — Scan Mode | 11 | ~50 |
| Phase 6 — Crisis Mode | 9 | ~45 |
| Phase 7 — Chrome Extension | 4 | ~18 |
| Phase 8 — PWA & Offline | 3 | ~12 |
| Phase 9 — Security Hardening | 4 | ~22 |
| Phase 10 — Testing Suite | 5 | ~35 |
| Phase 11 — Performance | 3 | ~15 |
| Phase 12 — DevOps & CI/CD | 3 | ~18 |
| Phase 13 — Demo & Submission | 4 | ~20 |
| **TOTAL** | **83 sub-phases** | **~448 tasks** |

---

## ✅ HOW WE WORK THROUGH THIS

> Every time you say **"go"** or **"next"**, we drill into exactly one sub-phase — I produce every file, every line of code, every config — complete and production-ready. Nothing is left as "you fill this in." We go one sub-phase at a time, in order, until SHIELD is fully built and submitted.

**Ready. Say `start Phase 0.1` to begin.** 🦀

---

*Documentation status: All checklist entries above remain unchecked. No phase has started. References to a repository, deployments, delivered SVGs, PNG assets, Devpost sections, tags, or team membership describe the supplied plan and do not establish that those resources exist in this workspace or have been verified.*
