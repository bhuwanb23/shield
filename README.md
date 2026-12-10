# 🛡️ SHIELD

**Student Help for Intercepting Exploitation, Links & Deception**

> Intercept the threat. Guide the response. Protect every student.

SHIELD is a student-first safety companion with two modes: **Scan Mode** (intercepts scams/phishing before harm) and **Crisis Mode** (guided triage and action plans after harm — sextortion, deepfakes, account compromise). Full product definition: [`docs/01-product-definition.md`](docs/01-product-definition.md). Tech stack: [`docs/02-revised-tech-stack.md`](docs/02-revised-tech-stack.md). Build sequence: [`docs/03-master-build-plan.md`](docs/03-master-build-plan.md).

> **Status: Phase 0 (Foundation) complete.** Monorepo scaffolding only — no feature code yet. Phases 1+ build on this foundation.

## Monorepo layout

| Workspace | Stack | Purpose |
|---|---|---|
| `backend/` | Rust + Axum (Phase 2) | Stateless API on Fly.io — `/api/analyze`, `/api/triage`, `/api/plan` |
| `edge/` | Rust → WASM, Cloudflare Workers (Phase 3) | Rate limiting, routing, caching at the edge |
| `ml-engine/` | Rust → WASM in browser (Phase 1) | On-device classifier, PII stripper, pattern matcher |
| `frontend/` | TypeScript strict + React + Vite (Phase 4) | PWA web app |
| `extension/` | TypeScript + MV3 (Phase 7) | Chrome extension popup |

Toolchain pins: Rust **1.82** (`rust-toolchain.toml`), Node **22 LTS** (`.nvmrc`), pnpm workspaces (`pnpm-workspace.yaml`).

## Quick start

Prerequisites: Rust 1.82 (rustup installs it automatically from `rust-toolchain.toml`), Node 22, pnpm, Docker.

```bash
pnpm install          # JS workspace deps
cargo check           # verify the Rust workspace compiles
docker compose up --build   # backend on http://localhost:8080/health
```

Unified commands (root `Makefile`): `make dev` · `make build` · `make test` · `make deploy` · `make setup` · `make audit`.

## Environment variables

Copy `.env.example` to `.env.local` (gitignored — never commit real secrets):

| Variable | Required by | Purpose |
|---|---|---|
| `OPENAI_API_KEY` | backend (Phase 2) | OpenAI API key for LLM analysis |
| `SHIELD_API_URL` | frontend / extension | Base URL of the backend API (`http://localhost:8080` locally) |
| `CLOUDFLARE_ACCOUNT_ID` | edge (Phase 3) | Cloudflare account owning the Worker |
| `CF_API_TOKEN` | edge deploy | Cloudflare API token for Wrangler deploys |
| `FLY_APP_NAME` | backend deploy (Phase 2) | Fly.io app name (`shield-safety`) |

## Privacy commitments

Zero storage · PII stripped client-side before any API call · no images uploaded · no account required. See docs/01 §3.1 (Feature 3.1).

## License

MIT — see [LICENSE](LICENSE).
