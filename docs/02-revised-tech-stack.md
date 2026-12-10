# SHIELD — Complete High-End Tech Stack (2026)

> **Source:** User's second project-information submission.
> **Status:** Latest user-supplied proposed technical direction. No implementation authorized.
> **Relationship to document 01:** Supersedes the earlier proposed technology stack and implementation folder structure where they conflict. The original product definition remains preserved as historical source material; unrelated product requirements remain in place unless explicitly revised.
> **Validation:** Claims, benchmarks, versions, security guarantees, costs, deployment comparisons, and performance figures below are preserved as supplied, not independently verified or established results. Formatting is normalized for Markdown. References to research or session memory are part of the supplied text, not evidence of completed research or authorization to code.

---

Excellent research. Here is the **complete, properly revised, high-end tech stack** for SHIELD — every layer justified with real 2026 data.

> **Core philosophy:** Rust wherever compute matters. TypeScript for everything the browser touches. Zero PHP, zero legacy, zero compromise.

---

## Layer 0 — Language Philosophy

| Layer | Language | Why |
|---|---|---|
| Backend API | **Rust** (Axum) | Memory-safe, zero-cost abstractions, no GC pauses |
| Edge Workers | **Rust → WASM** (workers-rs) | Compiles to WebAssembly, runs at Cloudflare's edge |
| On-Device ML | **Rust → WASM** (wasm-pack) | Near-native inference speed inside the browser sandbox |
| Frontend | **TypeScript 5.x strict** | Full type safety, catches bugs at compile time |
| Extension | **TypeScript + MV3** | Same type safety in the Chrome extension context |

> **Why not Node.js for backend?** Node.js is single-threaded, GC-paused, and vulnerable to entire classes of memory bugs that Rust eliminates at compile time. Rust web frameworks genuinely deliver — handling tens of thousands of requests per second on modest hardware. When a Node.js server starts struggling under load, a Rust server is barely breaking a sweat.

> **Why not PHP?** PHP has no memory safety guarantees, no native async, weak typing by default, and decades of CVEs. It's not in the same conversation.

---

## Layer 1 — Backend (Rust + Axum on Fly.io)

### Framework: Axum 0.8

Starting a new project in 2026 with no prior code? Choose Axum. Here's why it beats the alternatives for SHIELD specifically:

- Axum's Tower/tower-http middleware ecosystem is richer in 2026. Both Axum and Actix-web hit TechEmpower's top 10 globally — the performance difference is under 5% in real-world JSON API workloads.
- If you're building something that doesn't live in the 5% of services that need Actix-web's determinism, build it in Axum.
- Axum leads significantly in adoption at 4.9M weekly downloads, roughly 7× Actix-web's 730.1k — suggesting broader industry adoption.

### Full Backend Stack

```text
Backend Runtime:   Rust 1.82+ (2024 edition)
Web Framework:     Axum 0.8          → ergonomic, Tower-native routing
Async Runtime:     Tokio 1.x         → industry-standard async runtime
Middleware:        tower-http         → CORS, rate-limit, timeout, CSP headers
Serialization:     Serde + serde_json → zero-copy JSON, compile-time guarantees
HTTP Client:       Reqwest 0.12      → async OpenAI API calls
Validation:        Validator crate   → input sanitization before ANY processing
Logging:           Tracing + tracing-subscriber → structured JSON logs
Error Handling:    anyhow + thiserror → typed errors, no panics in prod
Build:             cargo + Docker multi-stage → ~8MB final binary image
Deployment:        Fly.io            → native Rust binary deployment, global regions
```

### Why Fly.io over Vercel?

| | Vercel | Fly.io |
|---|---|---|
| Rust support | ❌ No native Rust binary | ✅ Runs compiled Rust binaries |
| Cold start | ~200–400ms | ~0ms (always-warm machines) |
| Pricing | Function-call billing | Resource billing |
| Docker | Limited | Full Docker support |
| Websockets | ❌ | ✅ |

---

## Layer 2 — Edge Layer (Rust → WASM on Cloudflare Workers)

This sits **in front** of the Fly.io backend — handling rate limiting, geo-routing, DDoS protection, and static caching at the edge.

Cloudflare Workers supports Rust as a first-class language via WebAssembly. Developers write Rust, compile to Wasm, and deploy to Workers at Cloudflare's 300+ global data centers.

Cloudflare Workers provides support for Rust via the `workers-rs` crate, which makes Runtime APIs and bindings to developer platform products — such as Workers KV, R2, and Queues — available directly from Rust code.

```text
Edge Runtime:      Cloudflare Workers (workers-rs crate)
Language:          Rust → wasm32-unknown-unknown target
Build Tool:        worker-build + wasm-pack
Deploy Tool:       Wrangler CLI
Edge Functions:    Rate limiting, IP reputation, CSP injection, cache headers
KV Storage:        Cloudflare Workers KV (scam pattern cache — read-only, no PII)
```

> **Key constraint to know:** Every dependency has to compile to `wasm32-unknown-unknown`, and Tokio's threaded runtime does not run there. This is why we keep Tokio+Axum on Fly.io and use workers-rs only at the edge layer for lightweight functions.

---

## Layer 3 — On-Device ML Engine (Rust → WASM in Browser)

This is the crown jewel for the hackathon judges — **ML that runs entirely inside the user's browser tab, never touching a server.**

Rust WASM executes near native hardware performance inside sandboxed browser tabs, shifting vector search, tokenization, and model inference entirely to client devices.

Benchmarks from 2026 show that WebAssembly modules compiled from Rust can outperform equivalent JavaScript implementations by up to six times in computationally intensive tasks such as machine learning inference.

ONNX Runtime ships a WASM backend so ONNX models run in the browser unchanged.

```text
Compile Target:    wasm32-unknown-unknown (browser) / wasm32-wasip1 (Node testing)
Build Tool:        wasm-pack --target web --release
JS Bridge:         wasm-bindgen + wasm-bindgen-futures (async Rust ↔ JS Promises)
ML Runtime:        ONNX Runtime Web (WASM backend) — runs the Random Forest model
Model Format:      .onnx (Random Forest serialized, ~400KB quantized)
Optimization:      wasm-opt (Binaryen) — shrinks binary, increases speed
SIMD:              RUSTFLAGS="-C target-feature=+simd128" for 6× faster inference
Threading:         Web Workers (offloads WASM from UI thread entirely)
```

**What runs in WASM on-device:**

- Random Forest scam classifier (Layer 1 of the 3-layer analysis)
- PII stripper (regex engine compiled to WASM — fastest possible, never leaves device)
- RAG pattern matcher against `scamPatterns.json` and `redFlagPhrases.json`
- Text tokenizer / feature extractor

---

## Layer 4 — Frontend (TypeScript + React + Vite)

```text
Language:          TypeScript 5.x (strict: true, noUncheckedIndexedAccess: true)
Framework:         React 18 (Concurrent Features, Suspense, useTransition)
Build Tool:        Vite 6 + @vitejs/plugin-react (SWC)   ← SWC is written in Rust!
Styling:           Tailwind CSS v3.4 + tailwind-merge + clsx
Component Library: shadcn/ui (Radix UI primitives, fully headless + accessible)
Animations:        Framer Motion 11 (GPU-accelerated, layout animations)
Icons:             Lucide React
State (local):     Zustand 4 (tiny, TypeScript-first, no boilerplate)
State (server):    TanStack Query v5 (caching, background refetch, optimistic UI)
Validation:        Zod 3 (runtime schema validation — same schemas as backend)
HTTP Client:       ky (tiny fetch wrapper with TypeScript generics)
PWA:               Vite PWA plugin (Workbox) → offline-capable service worker
Fonts:             Inter Variable (via Fontsource, self-hosted, no Google tracking)
```

> **SWC note:** Vite 6 uses SWC as its TypeScript/JSX transformer — SWC is built in Rust, making your frontend build pipeline itself Rust-powered. TypeScript compiles 20× faster than with tsc alone.

---

## Layer 5 — Chrome Extension (MV3 + TypeScript)

```text
Manifest:          Manifest V3 (required by Chrome Web Store 2024+)
Build Plugin:      CRXJS Vite Plugin (hot reload in extension dev mode)
Background:        Service Worker (MV3 requirement — replaces background pages)
Content Script:    TypeScript → injected into pages for right-click analysis (P1)
Popup UI:          React 18 (same components as PWA — shared component library)
Messaging:         chrome.runtime.sendMessage (typed with generic wrappers)
Storage:           chrome.storage.session ONLY (cleared on browser close, no persist)
Permissions:       activeTab, scripting, storage — MINIMUM viable permission set
```

---

## Layer 6 — AI / LLM Engine

```text
Primary Model:     OpenAI GPT-4o (gpt-4o-2024-11-20)
Temperature:       0.1 (highly deterministic, consistent verdicts)
Max Tokens:        500 (explanation) / 300 (crisis triage) / 150 (action step)
Output Format:     Structured Outputs (JSON Schema enforced — no hallucinated keys)
Prompt Files:      scanAnalysisPrompt.ts, explanationPrompt.ts, crisisTriagePrompt.ts
Fallback:          If GPT-4o unavailable → WASM RF model only + static explanations
Rate Limiting:     Token bucket in Axum middleware (20 req/min per IP)
Cost Guard:        Max 800 tokens per request hard-capped in Axum before API call
```

---

## Layer 7 — Security Architecture

This is where Rust pays dividends that no other language can match out of the box:

| Threat | Mitigation | How |
|---|---|---|
| Buffer overflow | ✅ Impossible | Rust ownership model — compile-time enforced |
| Use-after-free | ✅ Impossible | Rust borrow checker |
| Data races | ✅ Impossible | Rust's `Send` + `Sync` traits |
| SQL injection | N/A | No database at all |
| Prompt injection | ✅ Sanitized | Axum middleware strips `\n`, `\r`, control chars before API call |
| PII leakage | ✅ Client-side only | WASM PII stripper runs before data ever leaves the browser |
| XSS | ✅ React default | JSX escapes all interpolations by default |
| CSRF | ✅ N/A | Stateless API, no cookies, Bearer token only |
| DDoS | ✅ Cloudflare edge | Workers layer absorbs before reaching Fly.io |
| Dependency confusion | ✅ Cargo.lock | Rust uses content-addressed lock files |

---

## Layer 8 — DevOps & Tooling

```text
Version Control:   Git + GitHub
CI/CD:             GitHub Actions
  → on push: cargo test, cargo clippy --deny warnings, cargo fmt --check
  → on merge to main: Docker build → Fly.io deploy + Cloudflare Workers deploy
Containers:        Docker multi-stage build
  → Stage 1: rust:1.82-slim (build) → cargo build --release
  → Stage 2: debian:bookworm-slim (run) → copies ~8MB binary only
  → Final image: ~12MB total (vs 300MB+ Node.js equivalent)
Secrets:           GitHub Actions Secrets → injected as env vars (never in code)
Monitoring:        Tracing → structured JSON logs → Fly.io log drain
Error Tracking:    Sentry Rust SDK (Axum integration)
Local Dev:         cargo watch -x run (hot reload Rust) + Vite dev server (HMR)
Testing:
  → Rust: cargo test (unit + integration)
  → TS: Vitest (same config as Vite, 10× faster than Jest)
  → E2E: Playwright (headless Chrome, tests the actual extension)
```

---

## Revised Folder Structure

> The tree below is a supplied implementation plan, not the current workspace. None of these application directories or files have been scaffolded.

```text
shield/
├── backend/                      ← Rust (Axum on Fly.io)
│   ├── Cargo.toml
│   ├── Cargo.lock
│   ├── Dockerfile
│   ├── fly.toml
│   └── src/
│       ├── main.rs               ← Tokio entry, Axum router
│       ├── routes/
│       │   ├── analyze.rs        ← POST /api/analyze
│       │   ├── triage.rs         ← POST /api/triage
│       │   └── plan.rs           ← POST /api/plan
│       ├── middleware/
│       │   ├── rate_limit.rs     ← Tower rate limiter
│       │   ├── pii_guard.rs      ← Server-side PII audit
│       │   └── security_headers.rs
│       ├── ai/
│       │   ├── openai.rs         ← GPT-4o client (reqwest)
│       │   └── prompts.rs        ← Prompt templates
│       └── models/
│           ├── request.rs       ← Serde request types
│           └── response.rs      ← Serde response types
│
├── edge/                         ← Rust → WASM (Cloudflare Workers)
│   ├── Cargo.toml
│   ├── wrangler.toml
│   └── src/
│       └── lib.rs               ← workers-rs entry point
│
├── ml-engine/                    ← Rust → WASM (Browser ML)
│   ├── Cargo.toml
│   └── src/
│       ├── lib.rs               ← wasm-bindgen exports
│       ├── classifier.rs        ← Random Forest inference
│       ├── pii_stripper.rs      ← Regex PII removal
│       └── feature_extractor.rs ← Text → feature vector
│
├── frontend/                     ← TypeScript + React + Vite
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json             ← strict: true
│   ├── tailwind.config.ts
│   ├── public/
│   │   └── manifest.json         ← PWA manifest
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── components/
│       │   ├── scan/
│       │   │   ├── ScanInput.tsx
│       │   │   ├── VerdictDisplay.tsx
│       │   │   ├── RedFlagsList.tsx
│       │   │   ├── ConfidenceMeter.tsx
│       │   │   └── ActionSteps.tsx
│       │   ├── crisis/
│       │   │   ├── CrisisGateway.tsx
│       │   │   ├── TriageFlow.tsx
│       │   │   ├── ActionPlan.tsx
│       │   │   └── ResourceLinks.tsx
│       │   └── shared/
│       │       ├── Button.tsx
│       │       ├── Badge.tsx
│       │       ├── Modal.tsx
│       │       └── Layout.tsx
│       ├── hooks/
│       │   ├── useAnalyze.ts     ← TanStack Query mutation
│       │   ├── useWasmEngine.ts  ← loads ml-engine WASM
│       │   └── useCrisis.ts
│       ├── store/
│       │   └── shield.ts         ← Zustand store
│       ├── lib/
│       │   ├── api.ts            ← ky HTTP client wrappers
│       │   ├── zod-schemas.ts    ← shared Zod types
│       │   └── verdictLogic.ts   ← threshold scoring
│       └── data/
│           ├── scamPatterns.json
│           ├── redFlagPhrases.json
│           ├── resourceLinks.json
│           ├── triageFlows.json
│           └── actionPlanTemplates.json
│
├── extension/                    ← Chrome MV3 (TypeScript, CRXJS)
│   ├── manifest.json
│   ├── vite.config.ts            ← CRXJS plugin
│   └── src/
│       ├── popup/                ← Popup UI (shared React components)
│       ├── background/
│       │   └── service-worker.ts
│       └── content/
│           └── injector.ts       ← Right-click analysis (P1)
│
└── .github/
    └── workflows/
        ├── ci.yml                ← Test + lint on every PR
        └── deploy.yml            ← Deploy on merge to main
```

---

## Performance Profile (What Judges Will See)

| Metric | Value | How |
|---|---|---|
| On-device PII strip | **< 1ms** | Rust WASM regex engine |
| RF classifier (WASM) | **< 5ms** | WASM SIMD, Web Worker thread |
| RAG pattern match | **< 2ms** | JSON lookup, in-memory |
| GPT-4o API round-trip | **~800ms** | Axum proxy, structured output |
| Total scan (felt UX) | **~1 second** | Layer 1+3 stream instantly; Layer 2 fills in |
| Backend binary size | **~8–12MB** | Rust multi-stage Docker |
| Frontend JS bundle | **< 150KB gzip** | Vite tree-shaking + SWC |
| WASM ML engine | **~400KB** | wasm-opt compressed |
| Cloudflare edge p99 | **< 5ms** | 300+ global PoPs |

---

## Why This Stack Wins on Judging Criteria

| Criterion | Stack Contribution |
|---|---|
| **Safety Benefit** | Rust WASM PII stripper — zero leakage mathematically, not by policy |
| **Practical Functionality** | WASM ML = instant offline Layer 1; GPT-4o = rich Layer 2; Axum = fast API |
| **Trust & Responsible Design** | Rust memory safety = no buffer overflows, no data races, structurally private |
| **Clarity & UX** | React 18 Concurrent → no blocking UI; Framer Motion → smooth state transitions |

---

## What We Replaced and Why

| Old Stack Item | Replaced With | Reason |
|---|---|---|
| Node.js / Express | Rust + Axum | Memory safety, 10–20× throughput, no GC pauses |
| Vercel serverless | Fly.io (backend) + Cloudflare Workers (edge) | Rust binary support, no cold starts, true edge |
| Plain JavaScript | TypeScript 5.x strict | Compile-time bug elimination |
| Jest | Vitest | Same Vite config, 10× faster |
| npm scripts | cargo (backend) + Vite (frontend) | Each ecosystem's best-in-class tool |
| Python Flask (was listed) | **Removed entirely** | Rust covers everything Python was doing |

---

## Original Submission Closing

> **Updated session memory should now replace the old tech stack.** The next step remains: begin building P0 items in order. Say **"start coding"** and we begin with file #1. 🦀

*This closing is preserved source text. The user's current instruction is documentation only, not coding. No application code, dependency setup, deployment, or service startup is authorized by this submission.*
