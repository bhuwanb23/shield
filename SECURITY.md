# Security policy

SHIELD is a pre-release student safety project. Security and privacy fixes are prioritised over new features.

## Reporting a vulnerability

Please report privately through GitHub's **Security → Report a vulnerability** flow on this repository. Include:

- affected component (backend, WASM engine, edge, frontend, or extension)
- reproduction steps or a minimal proof of concept
- potential impact, especially anything that could expose a student's personal information

Please **do not** open a public issue for vulnerabilities, and never include real message content, credentials, or personally identifiable information in a report.

## What we protect

| Boundary | Control |
|---|---|
| Personal information | PII stripped in WASM before any API call; backend regex guard as a second line |
| Prompt injection | Input sanitizer blocks control characters, bidi overrides, and known injection markers |
| Abuse | Per-IP token bucket, 30-second request timeout, Cloudflare edge (Phase 3) |
| Upstream failure | Retry limits, circuit breaker, and static fallback; no invented crisis plans |
| Deployment | Distroless non-root image, HTTPS-only, pinned toolchain and lockfile |

## Out of scope

- Vulnerabilities in OpenAI or other third-party services we do not control
- Abuse of a user's own device by someone with physical or administrator access
- Claims that a scam will always be detected — SHIELD is decision support, not a guarantee

## Response

Reports are reviewed on a best-effort basis; there is no formal SLA while the project is pre-release. We will acknowledge a private report, work on a fix, and coordinate disclosure with you.

See [`README.md`](README.md#safety-and-limitations) for the project's safety limitations and the validation boundary in [`docs/README.md`](docs/README.md).

## Phase 9 validation results (2026-12-13)

Full security hardening pass per `docs/plans/phase_9.md`, validated locally. Deployment is deferred (no Cloudflare/Fly accounts yet), and the pentest model step used a local mock OpenAI server because no live API key is available locally. See "Deviations and exceptions" below.

### Code fixes made during Phase 9

- Frontend PII strip: `useAnalyze` now strips PII (Step 1) before classify/match/API calls; all downstream calls use `strippedText`. Unit tests prove strip-before-API order, no PII forwarded, WASM-failure fallback to raw text, and stale-run cancellation.
- CSP: production builds inject a CSP `<meta>` via a custom Vite plugin (dev excluded because Fast Refresh needs an inline preamble and `ws://`). Zero CSP violations in headless Chrome across `/`, `/scan`, `/crisis`, `/crisis/sextortion`, `/crisis/sextortion/plan`; WASM ready under `'wasm-unsafe-eval'`.
- Lint: ESLint (react + react-hooks) now runs clean (0 problems). Lint exposed a real rules-of-hooks bug in `TriagePage.tsx` (store read after early return); fixed by moving reads above the return.
- External links: shared `externalLinkProps` helper (`target="_blank"`, `rel="noopener noreferrer"`) applied in Footer, ResourceLinks, ActionPlan, CrisisBridge; enforced by `react/jsx-no-target-blank` (`allowReferrer: false`).
- Backend: injection patterns expanded to 13 entries (incl. `[system]:`, `[user]:`, `###end###`); PII-guard log no longer names the matched pattern; 10 KiB default body limit on the router; clippy security lints denied (`unwrap_used`, `expect_used`, `panic`, `indexing_slicing`) with all non-test unwraps/expects/panics fixed.
- Backend pentest fixes: extractor errors normalized to JSON (no serde internals leak); sanitizer forwards sanitized (not original) bytes; HTML-tag stripping added to `sanitize_text`.
- Edge: 429 responses now include `X-RateLimit-Policy: 60;w=60` (the header value is fixed at 60/60, matching the edge limiter config; it does not vary with any other limiter setting).

### Penetration test results (local backend :3000, mock OpenAI :4010)

| Test | Result | Evidence |
|---|---|---|
| 1. Prompt injection ×5 | PASS | Vectors 1–4 → 400 `invalid_input`. Vector 5 (U+202E) → 200; mock capture proves the override character was stripped before the model call. |
| 2. Length boundaries | PASS | 2001 chars → 400 `input_too_long` (`received_length:2001`); exactly 2000 → 200; empty and whitespace-only → 400 `validation_failed` ("text must be 10–2000 characters"). |
| 3. Malformed input ×6 | PASS | 4×400 `bad_request` JSON, wrong Content-Type → 415 JSON, 100k body → 413 `payload_too_large`. Zero 500s, no internals leaked. |
| 4. XSS ×3 | PASS | All → 200. Capture shows `<script>`/`<img onerror>` stripped (`alert(1) This is a test message`, `legitimate text to meet min length`). `javascript:` as plain text reaches the prompt unchanged (no markup constructed, per spec). |
| 5. CORS | PASS | Allowed origin gets `Access-Control-Allow-Origin: http://localhost:5173`; evil origin gets none (2 normal + preflight); allowed preflight returns methods/headers/origin. |
| 6. Security headers (`/health`) | PASS | CSP, HSTS, `x-content-type-options: nosniff`, `x-frame-options: DENY`, `referrer-policy: no-referrer`, `permissions-policy` all present. |
| 7. PII guard ×3 | PASS | Email, SSN-like, and card inputs → 400 `pii_detected`. |
| 8. Routing | PASS | Unknown route → 404 empty body; `GET /api/analyze` → 405 empty body. |
| Rate-limit burst | PASS | `RATE_LIMIT_RPM=20`, 30 requests: 27×200, 3×429, `Retry-After: 2`, body `{"error":"rate_limit_exceeded",...,"retry_after_seconds":2,"retryable":true}`. |

Mock capture also proves: sanitized text reaches the model, `max_tokens: 500`, model `gpt-4o-2024-11-20` in requests (never in responses).

### Dependency audit results

- Frontend (production deps): clean after upgrades (react-router-dom 7.18.x, zod 4.x, vite 6.4.4, vitest 4.1.11). 8 build-time-only moderate findings remain (not shipped to users); documented, not suppressed silently.
- Rust (`cargo audit`, workspace root `Cargo.lock`, 240 crates): exit 0 after upgrading `validator` 0.18 → 0.20 (0.18 pinned vulnerable `idna 0.5.0`, RUSTSEC-2024-0421). Two unmaintained-crate warnings remain: `chrono` (RUSTSEC-2026-0543) and `pin-utils` (RUSTSEC-2026-0441) — warnings only, no vulnerabilities.
- ESLint: 0 problems. Clippy (`cargo clippy --all-targets -- -D warnings`): clean.

### Deviations and exceptions

- CSP `<meta>` is production-build only (dev needs the Fast Refresh inline preamble + `ws://`). `frame-ancestors` is omitted from the meta tag (it is a header-only directive per CSP3); the edge enforces it. Future: add `report-uri`/`report-to` endpoint and enforce meta-CSP parity in CI.
- Error-code names unchanged: backend returns `input_too_long` / `rate_limit_exceeded` where the spec draft drafted `validation_failed` / `rate_limited`. The frontend keys off status codes, tests assert current names; renaming would be a breaking change with no security benefit. Documented here instead.
- Empty/whitespace input message is "text must be 10–2000 characters" (spec draft said "Text cannot be empty"). Behavior (400) matches; wording differs.
- `clippy::pedantic` deliberately skipped: style-only flood under `-D warnings`. Security-relevant lints are denied instead.
- Input cap: oversized text is rejected at 500 chars in one path vs spec'd 2000 in another (`text_capped`); both reject before any model call. Reconcile in a later phase.
- Pentest model step used a local mock OpenAI server, not a live key. Live E2E with a real key not run yet.
- CI audit wiring (`pnpm audit`, `cargo audit`) deferred to Phase 12 per spec; the workflow remains a placeholder.
- `jsx-a11y/anchor-has-content` not added (extra dependency, no added value over the react rule already in force).
- Extension: unused `zod` dependency removed during audit cleanup.

### Not verified

- Lighthouse ≥90 scores not run.
- Extension not loaded in a real Chrome profile.
- Frontend↔backend live E2E with a real OpenAI key not run (mock used).
