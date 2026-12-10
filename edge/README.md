# SHIELD edge

Rust → WASM Cloudflare Worker that sits in front of the Axum backend. See the [root README](../README.md) and [phase 3 specification](../docs/03-master-build-plan.md).

**Status:** ⏳ Stub. `src/lib.rs` currently exposes only the worker name; the `#[event(fetch)]` handler, rate limiting, routing, KV pattern cache, and Wrangler deployment arrive in Phase 3.

## Planned responsibilities

- Token-bucket rate limiting backed by Cloudflare KV
- Route traffic to the Fly.io origin with minimal edge latency
- Cache scam patterns close to students
- Add security headers and absorb abusive traffic before the origin

## Build & deploy (planned)

```bash
wasm-pack build --target web --release
wrangler deploy
```

Credentials come from `CLOUDFLARE_ACCOUNT_ID` and `CF_API_TOKEN` in `.env.local` — never commit them.

Diagram: [system architecture](../assets/images/architecture.png).
