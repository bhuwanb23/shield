<div align="center">

<img src="assets/images/banner.png" alt="SHIELD — Student Help for Intercepting Exploitation, Links & Deception" width="100%">

[![Status · active development](https://img.shields.io/badge/status-active%20development-06B6D4?style=for-the-badge)](docs/03-master-build-plan.md)
[![Rust · stable](https://img.shields.io/badge/Rust-stable-DEA584?style=for-the-badge&logo=rust&logoColor=white)](rust-toolchain.toml)
[![Node 22 · pnpm 11](https://img.shields.io/badge/Node%2022%20%C2%B7%20pnpm%2011-339933?style=for-the-badge&logo=pnpm&logoColor=white)](package.json)
[![Privacy · zero storage](https://img.shields.io/badge/privacy-zero%20storage-7C3AED?style=for-the-badge)](docs/01-product-definition.md)
[![License · MIT](https://img.shields.io/badge/license-MIT-10B981?style=for-the-badge)](LICENSE)

**Intercept the threat. Guide the response. Protect every student.**

SHIELD is a free, student-first safety companion with two modes: **Scan Mode** intercepts scams and phishing before harm, and **Crisis Mode** guides a student through triage and an action plan after harm — sextortion, deepfakes, account compromise, or money already sent.

[Why SHIELD](#why-shield) · [What it does](#what-shield-does) · [Architecture](#architecture) · [Quick start](#quick-start) · [API](#api-reference) · [Roadmap](#roadmap) · [Safety](#safety-and-limitations)

</div>

---

## Why SHIELD

Students face two gaps that mainstream tools leave open:

- **Before harm** — scams are engineered around urgency, authority, and confusion. A student who feels certain is often the easiest to manipulate.
- **After harm** — sextortion and image-based abuse create shame and silence. What is needed is not a lecture, but a calm, ordered set of next steps.

SHIELD answers both with one principle: **privacy first, guidance second, judgement never**. It strips personal information on the device, explains its reasoning in plain English, and never stores a message.

| Commitment | What it means in practice |
|---|---|
| Zero storage | Analyze-and-forget. No database, no retained prompts, no message logs. |
| No account | No sign-up, no identity, no behavioural profile. |
| Local-first | PII stripping, feature extraction, classification, and pattern matching run in WASM before any API call. |
| Explainable | Every verdict carries a score, confidence, red flags, and ordered action steps. |
| Trauma-informed | Crisis questions avoid blame, victim language, and explicit wording. |

## What SHIELD does

### Scan Mode — before harm

A student pastes a message, link, job offer, or QR payload. SHIELD strips PII locally, runs three independent analysis layers, and returns a verdict in about one second.

<img src="assets/images/scan-mode-flow.png" alt="Scan Mode user journey" width="100%">

Three signals are combined — an on-device random forest (40%), GPT-4o contextual analysis (30%), and an embedded RAG pattern matcher (30%). The final score is `(RF×40 + RAG×30 + LLM×30 + 50) / 100`, clamped to 0–100. If the layers disagree by more than 30 points, the verdict is **Uncertain** rather than a confident guess.

<details>
<summary><b>How the three-layer score works</b></summary>

<img src="assets/images/three-layer-analysis.png" alt="Three-layer analysis and weighted scoring" width="100%">
<img src="assets/images/verdict-scale.png" alt="Verdict bands, uncertainty, and confidence" width="100%">

</details>

**Categories:** phishing · task/job scam · impersonation · QR quishing · investment/crypto · romance/social.

### Crisis Mode — after harm

A trauma-informed entry point offers six paths — sextortion, deepfake, money sent, account hacked, impersonation, or "not sure". Each path walks through 4–5 yes/no questions, computes severity deterministically on the server, and produces a personalised action plan with age-appropriate resources and crisis lines.

<img src="assets/images/crisis-mode-flow.png" alt="Crisis Mode response journey" width="100%">

<details>
<summary><b>Inside the triage engine</b></summary>

<img src="assets/images/triage-engine.png" alt="Deterministic triage branching and severity mapping" width="100%">

</details>

The question flow is owned by the backend, not the model — an LLM may only refine the final severity label. The plan generator has hard rules: never recommend paying, never suggest deleting evidence, put "tell a trusted adult" first for minors, and always include NCMEC CyberTipline plus crisis support for sextortion and deepfake paths. If generation fails, the API returns an explicit `503` rather than inventing crisis advice.

## Architecture

<img src="assets/images/architecture.png" alt="SHIELD system architecture" width="100%">

| Workspace | Stack | Role | Status |
|---|---|---|---|
| [`ml-engine/`](ml-engine/) | Rust → WASM | Feature extraction, PII stripping, 100-tree forest, RAG matcher | ✅ Implemented |
| [`backend/`](backend/) | Rust + Axum + Tokio | Stateless API, middleware, prompts, triage data, OpenAI client | ✅ Implemented |
| [`edge/`](edge/) | Rust → WASM on Cloudflare Workers | Edge rate limiting, routing, pattern cache | ✅ Implemented |
| [`frontend/`](frontend/) | Strict TypeScript + React + Vite | PWA app shell, WASM hook, typed API client | 🚧 In progress |
| [`extension/`](extension/) | TypeScript + MV3 | Chrome popup and service worker | 🚧 In progress |

<img src="assets/images/monorepo-map.png" alt="Repository and workspace map" width="100%">

**Request lifecycle:** request ID → 30s timeout → CORS → security headers → GZip/trace → token-bucket rate limit → input sanitizer → PII guard → handler. Health and readiness probes bypass the limiter.

<img src="assets/images/middleware-stack.png" alt="Axum middleware execution order" width="100%">

## Privacy by design

<img src="assets/images/privacy-pipeline.png" alt="Privacy pipeline from raw text to model call" width="100%">

Personal data is replaced on the device with `[EMAIL]`, `[PHONE]`, `[ADDRESS]`, and `[CREDENTIAL]` tokens before any network request. The backend re-checks the text with regex guards and rejects prompt-injection patterns. No images are uploaded, no account is required, and nothing is persisted.

## Quick start

Prerequisites: **Node 22+**, **pnpm 11+**, **Rust** (installed automatically from `rust-toolchain.toml`), and **Docker** for the container path.

```bash
pnpm install                 # JavaScript workspace dependencies
cargo check                  # compile the Rust workspace
cargo test --workspace       # unit tests
docker compose up --build    # backend at http://localhost:8080/health
```

To run the API against a local OpenAI-compatible stub instead of a real key:

```bash
python stub_openai.py                       # terminal 1 — http://localhost:3002/v1
OPENAI_API_KEY=sk-test \
OPENAI_BASE_URL=http://localhost:3002/v1 \
cargo run -p shield-backend                 # terminal 2 — http://localhost:3000
```

On Windows PowerShell, set the two variables with `$env:OPENAI_API_KEY = 'sk-test'` and `$env:OPENAI_BASE_URL = 'http://localhost:3002/v1'` before `cargo run`.

Copy `.env.example` to `.env.local` for local development. **Never commit real secrets.**

| Variable | Used by | Purpose |
|---|---|---|
| `OPENAI_API_KEY` | backend | Required at startup; placeholder value is rejected |
| `OPENAI_BASE_URL` | backend | Override the OpenAI endpoint (default `https://api.openai.com/v1`) |
| `ALLOWED_ORIGINS` | backend | Comma-separated CORS allowlist |
| `RATE_LIMIT_RPM` | backend | Token-bucket refill rate (default 20/min) |
| `PORT` | backend | Listen port (default 3000; Docker Compose uses 8080) |
| `SHIELD_ENV` | backend | `production` enables JSON logs |
| `SENTRY_DSN` | backend | Optional error reporting |
| `SHIELD_API_URL` | frontend / extension | Backend base URL |
| `CLOUDFLARE_ACCOUNT_ID`, `CF_API_TOKEN` | edge | Worker deployment |
| `FLY_APP_NAME` | deploy | Fly.io application name |

Unified commands live in the root [`Makefile`](Makefile): `make dev` · `make build` · `make test` · `make lint` · `make audit` · `make deploy`.

## API reference

<img src="assets/images/api-contracts.png" alt="SHIELD HTTP API contracts" width="100%">

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/analyze` | Score a message; returns verdict, confidence, red flags, category, action steps |
| `POST` | `/api/triage` | Advance a crisis scenario; returns next question or final severity |
| `POST` | `/api/plan` | Build an ordered, age-gated action plan and resources |
| `GET` | `/health` | Liveness probe (`status`, `version`, `timestamp`) |
| `GET` | `/ready` | Upstream reachability probe via `GET /models` |

```bash
curl -X POST http://localhost:8080/api/analyze \
  -H 'Content-Type: application/json' \
  -d '{"text":"URGENT: Send $50 gift card now to claim your prize!","layer1Score":80,"layer3Score":70,"matchedPatterns":["Upfront Fee"]}'
```

<details>
<summary><b>Reliability: retries and circuit breaker</b></summary>

<img src="assets/images/circuit-breaker.png" alt="LLM retry and circuit breaker state machine" width="100%">

The OpenAI client uses three attempts with jittered backoff, a five-failure circuit breaker with a 60-second cooldown and a single half-open probe. `/api/analyze` degrades to a static fallback response; `/api/plan` fails loudly with `503` because a fabricated crisis plan is worse than an unavailable one.

</details>

## Roadmap

<img src="assets/images/roadmap.png" alt="SHIELD 14-phase build roadmap" width="100%">

| Phase | Deliverable | State |
|---|---|---|
| 0 | Foundation & repo setup | ✅ Done |
| 1 | ML engine (Rust → WASM) | ✅ Done |
| 2 | Backend API (Axum on Fly.io) | ✅ Implemented |
| 3 | Edge layer (Cloudflare Workers) | ✅ Done |
| 4 | Frontend core (React + Vite) | ✅ Done |
| 5 | Scan Mode — full feature | 🚧 In progress |
| 6 | Crisis Mode — full feature | 🚧 In progress |
| 7 | Chrome extension (MV3) | 🚧 In progress |
| 8 | PWA & offline | 🚧 In progress |
| 9 | Security hardening | ⏳ Planned |
| 10 | Testing suite | ⏳ Planned |
| 11 | Performance optimisation | ⏳ Planned |
| 12 | DevOps & CI/CD | ⏳ Planned |
| 13 | Demo & submission polish | ⏳ Planned |

The build proceeds one sub-phase at a time, in order. Full specifications are in [`docs/03-master-build-plan.md`](docs/03-master-build-plan.md) and [`docs/plans/`](docs/plans/).

## Testing & quality

```bash
cargo test --workspace          # Rust unit tests (46 backend tests)
cargo clippy --workspace        # lint
cargo fmt --all -- --check      # formatting
pnpm lint                       # TypeScript lint
pnpm format                     # formatting check
```

All diagrams are versioned as SVG in [`assets/src/`](assets/src/) and exported to PNG with [`assets/generate.ps1`](assets/generate.ps1) or [`assets/generate.sh`](assets/generate.sh). See [`assets/README.md`](assets/README.md) for the full index and design tokens.

## Safety and limitations

> [!IMPORTANT]
> SHIELD is **decision support, not an emergency service**. It cannot detect every scam, and its models can be wrong. If someone is in immediate danger, contact local emergency services or a trusted adult right away.

- Crisis resources in this repository are **US-oriented source material and have not been independently verified**. Validate contacts and reporting pathways for the audience you deploy to.
- The on-device classifier is trained on synthetic data; novel scam variants may be missed.
- Confidence is a heuristic signal, not a calibrated probability.
- No demographic, global, or legal claims have been validated. See the validation boundary in [`docs/README.md`](docs/README.md).

## Documentation

- [`docs/01-product-definition.md`](docs/01-product-definition.md) — product identity, personas, feature set, design system, judging criteria
- [`docs/02-revised-tech-stack.md`](docs/02-revised-tech-stack.md) — revised architecture and rationale
- [`docs/03-master-build-plan.md`](docs/03-master-build-plan.md) — 14 phases, 83 sub-phases
- [`docs/plans/phase_1.md`](docs/plans/phase_1.md) — ML engine deep specification
- [`docs/plans/phase_2.md`](docs/plans/phase_2.md) — backend deep specification
- [`docs/plans/phase_3.md`](docs/plans/phase_3.md) — edge layer deep specification
- [`assets/README.md`](assets/README.md) — visual asset index and regeneration instructions

## Contributing

Work follows the phased plan: pick the current sub-phase, implement it against its deep specification, add tests, and keep the README and diagrams in sync with what actually ships. Keep PII client-side, keep the API stateless, and never trade a safety guarantee for a shortcut.

## License

MIT — see [`LICENSE`](LICENSE).

<div align="center">

**Intercept the threat. Guide the response. Protect every student.** 🛡️

</div>
