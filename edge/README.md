# SHIELD edge

Rust → WASM Cloudflare Worker that sits in front of the Axum backend. See the [root README](../README.md) and the [phase 3 specification](../docs/plans/phase_3.md).

**Status:** ✅ Phase 3 implemented. `src/lib.rs` provides the `#[event(fetch)]` handler, per-IP edge rate limiting, a high-confidence scam-pattern pre-screen backed by KV, Fly.io proxying, and security headers. `wrangler.toml` is configured for local `wrangler dev`.

## Responsibilities

- Token-bucket rate limiting via the native `SHIELD_RATE_LIMITER` binding
- Route `/api/*` traffic to the Fly.io origin with request IDs and stripped hop headers
- Pre-screen requests against cached high-confidence patterns in `SCAM_PATTERN_CACHE`
- Inject security headers at the edge, before the origin response
- Serve built frontend assets from `../frontend/dist` when present

## Local validation

```bash
cd edge
wrangler dev
curl http://localhost:8787/health
```

Deployment is intentionally deferred. Before a real `wrangler deploy`, replace the placeholder KV ids in `wrangler.toml`, populate the KV namespace from `high_confidence_patterns.json`, and set `FLY_BACKEND_URL`. Credentials come from `CLOUDFLARE_ACCOUNT_ID` and `CF_API_TOKEN` in `.env.local` — never commit them.

Diagram: [system architecture](../assets/images/architecture.png).
