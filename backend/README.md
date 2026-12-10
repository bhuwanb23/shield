# SHIELD backend

Stateless Rust + Axum API for SHIELD, deployed on Fly.io. See the [root README](../README.md) for the product overview and [phase 2 specification](../docs/plans/phase_2.md) for the full contract.

**Status:** ✅ Implemented (Phases 2.1–2.9). Deployment configuration is in [`fly.toml`](../fly.toml).

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/analyze` | Weighted three-layer verdict, red flags, explanation, action steps |
| `POST` | `/api/triage` | Deterministic crisis triage; LLM only refines final severity |
| `POST` | `/api/plan` | Ordered action plan, age-gated resources, crisis lines |
| `GET` | `/health` | Liveness probe |
| `GET` | `/ready` | OpenAI reachability probe |

All routes are declared in [`src/main.rs`](src/main.rs). The middleware stack is applied inside-out so requests traverse: request ID → timeout → CORS → security headers → gzip/trace → rate limit → sanitizer → PII guard → handler.

## Source map

| File | Responsibility |
|---|---|
| [`src/main.rs`](src/main.rs) | Config validation, CORS, router, middleware, server startup |
| [`src/models.rs`](src/models.rs) | Request/response types, validation, enum serialisation |
| [`src/middleware.rs`](src/middleware.rs) | Security headers, token bucket, sanitizer, PII guard, request IDs |
| [`src/openai.rs`](src/openai.rs) | GPT-4o client: retries, backoff, circuit breaker, readiness probe |
| [`src/prompts.rs`](src/prompts.rs) | Prompt builders and typed LLM output schemas |
| [`src/data.rs`](src/data.rs) | Compile-time triage flows and resource links |
| [`src/data/*.json`](src/data/) | Six scenarios and twelve curated resources |
| [`src/routes.rs`](src/routes.rs) | Handlers and the weighted scoring / fallback logic |

## Run locally

```bash
# Against a real key
OPENAI_API_KEY=sk-... cargo run -p shield-backend

# Against the local stub (no real key required)
python ../stub_openai.py
OPENAI_API_KEY=sk-test OPENAI_BASE_URL=http://localhost:3002/v1 cargo run -p shield-backend

# Container path (host port 8080)
docker compose up --build
```

`OPENAI_API_KEY` is required at startup and the literal placeholder `sk-your-key-here` is rejected. Other knobs: `OPENAI_BASE_URL`, `ALLOWED_ORIGINS`, `RATE_LIMIT_RPM`, `PORT`, `SHIELD_ENV`, `SENTRY_DSN`. Copy [`../.env.example`](../.env.example) to `.env.local` and never commit real values.

## Verify

```bash
cargo test -p shield-backend
curl http://localhost:3000/health
curl http://localhost:3000/ready
```

The OpenAI client never retries `400`/`401`, retries `429`/`500`/`502`/`503` with jittered backoff, opens a circuit after five consecutive failures, and allows a single probe after a 60-second cooldown. Analyze falls back to a static response; plan returns `503` rather than inventing crisis advice.

Diagrams: [architecture](../assets/images/architecture.png) · [middleware stack](../assets/images/middleware-stack.png) · [API contracts](../assets/images/api-contracts.png) · [circuit breaker](../assets/images/circuit-breaker.png).
