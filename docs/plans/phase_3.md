# 🌐 PHASE 3 — EDGE LAYER (Cloudflare Workers) — Full Deep Specification

> No code. Pure information. Input → Validation → Process → Output for every sub-phase.

---

## Critical Architectural Clarification Before Starting

Before going into sub-phases, there is one **design correction** from the master plan that must be addressed. The master plan specified using Workers KV as the counter store for rate limiting. This is now a known bad pattern.

KV is not appropriate for per-request rate limiting on active APIs because KV has a 1 write per second per key platform constraint. If a single user fires more than 1 req/s, KV returns HTTP 429 on the write — not your rate limit response, but a KV infrastructure error.

**The correct tool is Cloudflare's native Rate Limiting binding.** Rate Limiting within Cloudflare Workers is now Generally Available (GA). The ratelimit binding is now stable and recommended for all production workloads. It hit general availability on September 19, 2025. It's backed by the same memcached-based sliding window algorithm that powers Cloudflare's WAF rate limiting — the same system handling billions of requests per day with a measured 0.003% error rate.

This changes 3.2 materially. Everything else in Phase 3 stays the same. The updated design:

- **Rate Limiting:** Cloudflare native `[[ratelimits]]` binding — correct tool
- **Scam Pattern Cache:** Workers KV — correct tool (read-heavy, infrequent writes)
- **Request Routing:** workers-rs `Router` — correct tool

---

## 3.1 — Workers Crate Setup

### What This Is
Cloudflare Workers provides support for Rust via the workers-rs crate, which makes Runtime APIs and bindings to developer platform products, such as Workers KV, R2, and Queues, available directly from your Rust code.

This is a completely different Rust compilation target than the backend (Phase 2). The backend compiles to a native Linux binary that runs on Fly.io's machines. This crate compiles to `wasm32-unknown-unknown` and runs inside Cloudflare's V8 isolates at their edge network.

---

### Toolchain Prerequisites

Everything needed before creating the crate:

| Tool | Purpose | Install Command |
|---|---|---|
| Rust stable | Compiler | Already installed from Phase 1 |
| `wasm32-unknown-unknown` target | WASM compilation target | `rustup target add wasm32-unknown-unknown` |
| `cargo-generate` | Scaffolds from Cloudflare's official template | `cargo install cargo-generate` |
| `worker-build` | Build tool that compiles Rust → WASM → wrangler-ready bundle | Installed as a dev dependency via npm |
| Wrangler CLI | Local dev server + deployment | `npm install -g wrangler` — must be **≥ 4.36.0** for the Rate Limiting binding |
| Node.js | Required by Wrangler | Already installed from Phase 0 |

**Why wrangler ≥ 4.36.0 is mandatory:** Wrangler ≥ 4.36.0 is required for the Rate Limiting API. Lower versions do not support the `[[ratelimits]]` binding syntax.

---

### Project Scaffolding Method

Create a new project with Wrangler: `cargo generate cloudflare/workers-rs`

This generates a project pre-configured for WASM on Workers. Do not create the crate manually — the template sets critical WASM release-profile settings in `Cargo.toml` that are easy to miss manually:
- `opt-level = "z"` (optimize for binary size)
- `lto = true` (link-time optimization — reduces final WASM size)
- `codegen-units = 1` (improves optimization quality)
- `panic = "abort"` (smaller binary — no stack unwinding in WASM)

---

### Cargo.toml — Dependencies Specification

| Crate | Purpose | WASM Compatible? |
|---|---|---|
| `worker` (workers-rs) | The entire Workers API — routing, KV, fetch, rate limiting | ✅ Designed for it |
| `serde` + `serde_json` | JSON serialization for KV values and routing responses | ✅ |
| `regex` | Pattern matching in the scam cache screener | ✅ (pure Rust) |
| `console_error_panic_hook` | Readable panic messages in Cloudflare's log dashboard | ✅ |

**What you cannot use in workers-rs:**
- `tokio` — not supported. Async is not generally supported by Wasm, but you are able to use async in a workers-rs project. workers-rs provides its own async mechanism via `wasm-bindgen-futures` under the hood. You write `async fn` normally — workers-rs handles the bridge.
- `std::thread` — not supported in WASM. Use JavaScript setTimeout via Delay. You will not need threads here.
- `reqwest` — cannot be used for fetch in Workers. Use `worker::Fetch` instead (the workers-rs built-in HTTP client that maps to the Workers `fetch()` API).
- Any crate that depends on system calls, filesystem access, or OS networking

---

### `wrangler.toml` — Complete Configuration Specification

The wrangler.toml for the edge crate is different from the backend's fly.toml. It configures bindings (connections to Cloudflare platform products), not a server runtime.

**`[main]` section:**
- `name`: `shield-edge`
- `main`: `build/worker/shim.mjs` — the output of `worker-build` (the JS shim that bootstraps the WASM module)
- `compatibility_date`: set to current date at time of setup (e.g., `"2026-10-01"`) — this pins the Workers runtime API version your Worker expects. Never change this without testing.

**`[build]` section:**
- `command`: `worker-build --release` — this is the build tool from workers-rs that runs `cargo build --target wasm32-unknown-unknown --release` and then produces the wrangler-ready output

**`[[kv_namespaces]]` section:**
- `binding`: `SCAM_PATTERN_CACHE` — the name used in Rust code to access this KV namespace
- `id`: the KV namespace ID (created via `npx wrangler kv namespace create SCAM_PATTERN_CACHE` — generates this ID)
- `preview_id`: a separate KV namespace ID for local `wrangler dev` testing (created with `npx wrangler kv namespace create SCAM_PATTERN_CACHE --preview`)

**`[[ratelimits]]` section:**
- `name`: `SHIELD_RATE_LIMITER`
- `namespace_id`: `"1001"` — any positive integer unique within your Cloudflare account
- `[ratelimits.simple]`: `limit = 60`, `period = 60` — 60 requests per 60-second window per key

**`[vars]` section (non-secret config):**
- `FLY_BACKEND_URL`: `https://shield-api.fly.dev` — the Fly.io backend URL
- `ENVIRONMENT`: `production`

**`[[routes]]` section:**
- Pattern: `shield.app/*` — all traffic to your domain routes through this Worker
- Note: During development before you have a custom domain, use the `workers.dev` subdomain assigned by Cloudflare automatically

---

### `lib.rs` Entry Point Structure

workers-rs provides an event macro which expects a handler function signature identical to those seen in JavaScript Workers.

The entry point is `#[event(fetch)]` — a macro that tells workers-rs this async function is the HTTP request handler. Every request to the Worker URL hits this function.

The function signature: `async fn main(req: Request, env: Env, ctx: Context) -> Result<Response>`

- `req`: the incoming HTTP request
- `env`: access to all bindings declared in wrangler.toml (KV, rate limiter, secrets, vars)
- `ctx`: worker context (for `ctx.wait_until()` — fire-and-forget async tasks after response is sent)

Inside the entry point, create a Router (workers-rs has a built-in Router) and register all route handlers. The router matches method + path pattern → calls the handler function.

---

### Validation
- `npx wrangler dev` must start the local dev server without errors
- The terminal should show: `Ready on http://localhost:8787`
- A `GET http://localhost:8787/health` must return 200 (stub route to confirm Workers pipeline works)
- When you see Hello, World!, the Rust to Wasm to Workers development loop is working. When you edit src/lib.rs, Wrangler rebuilds the Worker for local testing.

---

### Output
A locally running Workers dev server. The WASM binary compiles from Rust on every save. The pipeline — Rust source → wasm32 binary → JS shim → V8 isolate — is proven to work before any logic is written.

---

## 3.2 — Edge Rate Limiter

### What This Is
The first line of defense for SHIELD's API. Every request that comes into the edge Worker is checked against a rate limit before anything else happens — before proxying to Fly.io, before KV lookups, before any pattern matching. Requests that exceed the limit are rejected at the edge, never touching the backend.

---

### Rate Limiting Binding — How It Actually Works

Start here. Available on all plans including Free. Requires zero extra infrastructure. Added latency: none — the counter lives on the same machine as your Worker.

The official documentation states: The Rate Limiting API is permissive, eventually consistent, and intentionally designed to not be used as an accurate accounting system. The isolate that serves each request will check against its locally cached value of the rate limit. Very quickly, but not immediately.

**What "eventually consistent" means in practice:** A user could theoretically exceed the limit by a small number of requests if their requests hit different Cloudflare edge nodes in the same window and those nodes haven't synced their counters yet. For SHIELD's use case — protecting a student safety tool, not billing by request — this is fully acceptable. The alternative (Durable Objects for exact counting) would add latency and cost.

---

### Rate Limit Parameters — SHIELD-Specific Design

| Parameter | Value | Reasoning |
|---|---|---|
| Binding name | `SHIELD_RATE_LIMITER` | Referenced in Rust as `env.rate_limiter("SHIELD_RATE_LIMITER")` |
| Limit | `60` requests | Enough for heavy legitimate use in a 60-second window |
| Period | `60` seconds | The only valid values are `10` or `60` — 60 is the right choice here |
| Rate limit key | IP address | `req.headers().get("CF-Connecting-IP")` — Cloudflare sets this header automatically and accurately |

**Why `CF-Connecting-IP` over `X-Forwarded-For`:** Since Cloudflare sits in front of everything, `CF-Connecting-IP` is always the real client IP — Cloudflare sets it and it cannot be spoofed by the client. `X-Forwarded-For` can be manipulated. Use `CF-Connecting-IP` at the edge, then set a clean `X-Real-IP` header when proxying to Fly.io.

---

### Rate Limiter in workers-rs — How to Access the Binding

workers-rs supports Rate Limiter binding as `rate_limiter.rs` in the bindings.

Access pattern in Rust:
- Get the rate limiter from env: `env.rate_limiter("SHIELD_RATE_LIMITER")?`
- Call limit check with the key (IP): `limiter.limit(RateLimitKey { key: ip_address }).await?`
- Result: either `Success` (proceed) or `Failure` (return 429)

The check is a single async call. It adds zero perceptible latency because the counter store is co-located with the Worker isolate on the same Cloudflare machine.

---

### Health Check Exemption

Fly.io's health check on `GET /health` must never be rate-limited — if it is, Fly.io will think the backend is down and restart the machine. The edge Worker must check the path before checking the rate limit:

Exemption rules (bypass rate limiter entirely):
- Path is exactly `/health`
- Path is exactly `/ready`
- Method is `OPTIONS` (CORS preflight — rate limiting preflight requests would break every browser request)

---

### 429 Response Specification

| Field | Value |
|---|---|
| HTTP Status | `429 Too Many Requests` |
| `Retry-After` header | `60` (the period duration in seconds) |
| `Content-Type` | `application/json` |
| Body | `{ "error": "rate_limit_exceeded", "message": "Too many requests. Please wait before trying again.", "retry_after_seconds": 60 }` |

---

### Input
Every incoming HTTP request to the edge Worker.

### Validation
- Extract `CF-Connecting-IP` header — if absent (impossible in production Cloudflare, possible in `wrangler dev` local testing), fall back to a static key `"local-dev"` so local development is not blocked
- Check path against exemption list before rate limit check

### Process
1. Check if path is exempted → if yes, skip to routing
2. Extract IP from `CF-Connecting-IP`
3. Call `rate_limiter.limit({ key: ip })` async
4. If `Failure` → return 429 response immediately
5. If `Success` → proceed to request router (3.3)

### Output
Either a `429 Response` (request terminates at edge) or the request passes through to 3.3.

---

## 3.3 — Request Router

### What This Is
After the rate limiter passes a request, the router decides where it goes: either proxied to the Fly.io backend (`/api/*`) or served from Cloudflare Pages (all other paths). It also handles header injection and IP forwarding cleanup.

---

### Routing Table — Complete

| Pattern | Method(s) | Destination | Notes |
|---|---|---|---|
| `/api/analyze` | POST | Fly.io backend | Core analysis endpoint |
| `/api/triage` | POST | Fly.io backend | Triage step endpoint |
| `/api/plan` | POST | Fly.io backend | Action plan endpoint |
| `/health` | GET | Fly.io backend | Proxied — edge doesn't answer this, backend does |
| `/ready` | GET | Fly.io backend | Proxied — Fly.io uses this for readiness |
| `/api/*` (catch-all) | ANY | Fly.io backend | Future API routes |
| `/*` (catch-all) | GET | Cloudflare Pages | Frontend static assets |

**Important:** The `/health` route is proxied to the backend — the edge Worker does not answer it itself. This is intentional. If the edge is healthy but the backend is down, `/health` should return a failure, triggering Fly.io's recovery mechanism. If the edge answered `/health` itself, Fly.io would think everything is fine even when the backend is dead.

---

### Proxy to Fly.io — How It Works in workers-rs

Workers-rs uses `worker::Fetch` (not reqwest) to make outbound HTTP requests. The Workers `fetch()` API is the same API available in the browser — it maps directly to `fetch()` in JavaScript Workers.

**What the proxy does:**
1. Take the incoming request
2. Build a new request to the Fly.io URL: replace the origin with `FLY_BACKEND_URL` from env, keep the path and method
3. Forward the original request body unchanged
4. Add required headers (see below)
5. Remove headers that must not be forwarded (see below)
6. Await the backend response
7. Return the backend response to the client (with security headers injected — see below)

---

### Header Management — What Gets Forwarded, Added, Stripped

**Headers ADDED when proxying to Fly.io:**

| Header | Value | Purpose |
|---|---|---|
| `X-Real-IP` | Value of `CF-Connecting-IP` | Clean IP forwarding for Axum's rate limiter |
| `X-Forwarded-Proto` | `https` | Tells Axum the original connection was HTTPS |
| `X-Shield-Edge` | `cloudflare-workers` | Backend can confirm it was routed through edge |
| `X-Request-ID` | UUID v4 generated at edge | Consistent request tracing across edge + backend |

**Headers STRIPPED before forwarding to Fly.io:**

| Header | Reason |
|---|---|
| `CF-Connecting-IP` | Replaced by `X-Real-IP` — cleaner contract |
| `CF-Ray` | Cloudflare internal header — not needed by backend |
| `CF-Visitor` | Cloudflare internal header |
| `X-Forwarded-For` | Replaced by `X-Real-IP` — prevents IP spoofing via stacked proxies |
| `Cookie` | SHIELD has no cookies — stripping prevents any accidental cookie forwarding |

**Headers INJECTED on every response going back to client (from edge, not from backend):**

These are injected at the edge regardless of what the backend returns. The backend also sets these (Phase 2.3), but the edge injects them first as a belt-and-suspenders measure:

| Header | Value |
|---|---|
| `X-Frame-Options` | `DENY` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `no-referrer` |
| `X-Request-ID` | Same UUID injected on the forwarded request |
| `Cache-Control` | `no-store, no-cache, must-revalidate` for `/api/*` responses |
| `Cache-Control` | `public, max-age=86400` for static asset responses (`/*`) |

---

### Why `Cache-Control: no-store` for API responses
Scam analysis results must never be cached — two different texts sent by different users could share a cached response if caching were enabled. This is both a correctness bug and a privacy concern.

Static assets (`/*`) are safe to cache aggressively — they never contain user data.

---

### Fly.io Backend URL Configuration
The `FLY_BACKEND_URL` is set in `wrangler.toml` as a plain `[vars]` entry (not a secret). The URL is not sensitive — it's just your Fly.io app URL (`https://shield-api.fly.dev`). There is no API key on the edge-to-backend route — rate limiting and security happen at both layers independently.

---

### Cloudflare Pages — Frontend Serving

For the `/*` route (static frontend), there are two options:

**Option A — Cloudflare Pages (recommended):**
Deploy the frontend build output (`frontend/dist/`) to Cloudflare Pages. The Worker routes `/*` to the Pages deployment using a Service Binding. This is entirely within Cloudflare's network — zero latency, global CDN distribution.

**Option B — Worker serves static assets directly:**
Workers now supports static asset uploads directly. For a hackathon with a small bundle, this works fine. Upload `frontend/dist/` as the Worker's static assets in `wrangler.toml`. Simpler setup than Pages.

For the hackathon: use **Option B** (simpler, one deploy command). The Worker serves both the edge logic and the static files from one `wrangler deploy`.

---

### Input
An HTTP request that passed the rate limiter.

### Validation
- Path must match a known route pattern — if nothing matches, return `404 Not Found` from edge
- For `/api/*` routes: verify `Content-Type: application/json` on POST requests — reject non-JSON POSTs with `415 Unsupported Media Type` before proxying to backend
- For `/api/*` routes: verify method is POST — reject GET/PUT/DELETE to API routes with `405 Method Not Allowed`

### Process
1. Match path and method against routing table
2. For `/api/*`: add headers, strip headers, proxy to Fly.io, inject response headers, return
3. For `/*`: serve from static assets or Pages, inject cache headers, return

### Output
Either a proxied response from Fly.io (for `/api/*`) or a static file response (for `/*`), always with security headers injected.

---

## 3.4 — Scam Pattern Cache

### What This Is
An optional edge-level pre-screening that can short-circuit the most obvious scam requests without hitting Fly.io at all. For requests that contain text matching a small set of definitive, high-confidence patterns, the edge returns a Danger verdict immediately. For everything else, it passes through to the backend as normal.

---

### Design Principle: Conservative Pre-Screening Only

The edge cache does NOT replace the full 3-layer analysis. It only short-circuits when a match is found against **the most unambiguous, highest-confidence patterns** — patterns so distinctive that a false positive is essentially impossible.

If ANY doubt exists about a pattern → it must go to the full backend pipeline.

Pre-screening short-circuit is only triggered for patterns with:
- Severity: `high`
- Confidence: `>= 95%`
- Zero known false positive examples in testing

---

### Workers KV — How It's Used Here

Use `npx wrangler kv namespace create` and add the configuration to wrangler.toml. KV is accessed via `ctx.kv("SCAM_PATTERN_CACHE")?` and supports `kv.put("key", "value")?.execute().await?`.

KV is **read-heavy, write-rare** in this design — perfect for Workers KV's access pattern:
- Reads: on every request that reaches the edge (after rate limit passes)
- Writes: only during deployment (when patterns are updated)

The 1-write-per-second KV constraint does not matter here because pattern data is written once per deploy, not per request.

---

### What Gets Stored in KV

The entire `scamPatterns.json` is stored as a single KV entry at deploy time (not at runtime). The key is `"high_confidence_patterns"`. The value is a JSON string of only the patterns with `severity: "high"` and `confidence >= 95`.

**Why only high-confidence patterns in KV — not all patterns:**
Storing all patterns in KV and doing full pattern matching at the edge would add latency to every request. The edge pre-screening is only valuable if it can answer immediately with certainty. All other pattern matching happens in the full backend pipeline.

**Approximate count:** 10–15 patterns maximum in the KV cache. Examples:
- "Send gift cards to claim prize" — confidence 99%
- "IRS: Final notice, you will be arrested" — confidence 99%
- "You have been selected, send $X training fee" — confidence 97%
- "Your account has been suspended verify by clicking" — confidence 96%

---

### KV Cache Population — When and How

**During development:** `npx wrangler kv key put --namespace-id=<id> "high_confidence_patterns" --path=./high_confidence_patterns.json`

**During CI/CD deploy:** Add a step in the GitHub Actions deploy workflow that runs the above command before deploying the Worker. This ensures the patterns are in KV before the Worker code that reads them goes live.

**TTL:** No TTL set on this KV entry. It lives until overwritten by the next deploy. This is correct — patterns should only change on explicit deployment, not expire automatically.

---

### Edge Pre-Screening Flow

**Step 1:** After rate limiter passes the request, before proxying to backend:
- Read the `text` field from the request JSON body
- Load the `high_confidence_patterns` entry from KV (Workers KV reads are fast — typically < 1ms for small values)
- If KV read fails (key missing, KV error) → log warning, skip pre-screening, proceed to backend proxy. Never fail a user request because the cache is unavailable.

**Step 2:** Pattern matching at edge:
- Lowercase the request text
- Check for each high-confidence pattern (simple `contains` check — no regex at edge, keep it fast)
- If ANY pattern matches: return immediate Danger verdict (see response spec below)
- If NO patterns match: proceed to Fly.io backend proxy

---

### Edge Pre-Screen Response Specification

When a high-confidence pattern is matched at the edge, return this response without calling Fly.io:

```
HTTP 200 OK
{
  "score": 95,
  "verdict": "danger",
  "confidence": 95,
  "explanation": "SHIELD detected a known high-risk scam pattern in this message. This matches a pattern associated with [pattern name].",
  "red_flags": ["Known high-confidence scam indicator detected"],
  "action_steps": [
    "Do not respond to this message",
    "Block the sender immediately",
    "Report to FTC at reportfraud.ftc.gov"
  ],
  "category": "[matched pattern category]",
  "source": "edge_cache"
}
```

The `"source": "edge_cache"` field tells the frontend this came from the edge pre-screen, not the full analysis. The frontend can optionally show a "Quick detection — full analysis available" note.

---

### KV Read Latency Consideration

Workers KV reads from the globally distributed KV store. First read for a key on a cold isolate: ~5–10ms. Subsequent reads on the same isolate (same location, same key): ~1ms (cached in-memory within the isolate).

For SHIELD's use case: the slight latency is irrelevant on cache misses (because the request is going to Fly.io anyway) and results in a faster response on cache hits (because Fly.io is bypassed entirely). Net result: neutral-to-positive performance impact.

---

### Input
Request JSON body containing `text` field (already rate-limit-approved).

### Validation
- KV lookup failure → not an error, skip pre-screening silently
- If `text` field absent from body → skip pre-screening (input validation handles this downstream)
- Pattern list from KV empty → skip pre-screening

### Process
1. Read `high_confidence_patterns` from KV
2. Lowercase request text
3. Check each pattern
4. Match found → return edge response immediately
5. No match → proceed to backend proxy

### Output
Either an `AnalyzeResponse`-shaped JSON (from edge cache, with `"source": "edge_cache"`) or passes through to 3.3's backend proxy.

---

## 3.5 — Workers Deployment

### What This Is
The process of building the Rust source, packaging it as WASM, and deploying to Cloudflare's global edge network — 300+ locations simultaneously, in a single command.

---

### Build Pipeline — What Happens During Deploy

`npx wrangler deploy` triggers this sequence:

| Step | Tool | What Happens |
|---|---|---|
| 1 | `worker-build` | Runs `cargo build --target wasm32-unknown-unknown --release` |
| 2 | `worker-build` | Runs `wasm-bindgen` on the output `.wasm` file |
| 3 | `worker-build` | Generates `build/worker/shim.mjs` (JS bootstrap for the WASM module) |
| 4 | Wrangler | Packages shim.mjs + .wasm binary + static assets |
| 5 | Wrangler | Uploads to Cloudflare's API |
| 6 | Cloudflare | Distributes to all 300+ edge nodes globally |
| 7 | Cloudflare | Traffic routes to new version (zero-downtime, gradual rollout) |

Rust compiles to WASM with excellent performance and a tiny binary footprint. A typical Rust WASM binary is 200KB–2MB, well within limits.

---

### Pre-Deployment Checklist

Before running `npx wrangler deploy` for the first time:

**Cloudflare account setup:**
- [ ] Cloudflare account created (free tier is sufficient)
- [ ] Logged in via `npx wrangler login` (opens browser OAuth flow)
- [ ] Account ID noted (found in Cloudflare dashboard URL or via `npx wrangler whoami`)

**KV namespace creation:**
- [ ] Run `npx wrangler kv namespace create SCAM_PATTERN_CACHE` → note the `id` returned
- [ ] Run `npx wrangler kv namespace create SCAM_PATTERN_CACHE --preview` → note the `preview_id` returned
- [ ] Add both IDs to `wrangler.toml` under `[[kv_namespaces]]`

**Rate limiter setup:**
- [ ] `[[ratelimits]]` block is in `wrangler.toml` with `namespace_id = "1001"`
- [ ] No additional Cloudflare dashboard setup needed — the binding is self-configuring

**Secrets:**
- [ ] Run `npx wrangler secret put FLY_BACKEND_URL` → enter `https://shield-api.fly.dev`
- [ ] Any secrets that should not appear in `wrangler.toml` go here

**Populate KV cache:**
- [ ] Run the `wrangler kv key put` command to populate `high_confidence_patterns` before first deploy

---

### Deployment Command Sequence (in order)

1. `cargo check` — verify Rust compiles cleanly to native target
2. `npx wrangler dev` — confirm local dev works one final time
3. `npx wrangler kv key put --namespace-id=<production-id> "high_confidence_patterns" --path=./high_confidence_patterns.json` — populate KV
4. `npx wrangler deploy` — deploy to production
5. Note the deployed URL: `https://shield-edge.<your-subdomain>.workers.dev` (before custom domain) or `https://shield.app` (after custom domain)

---

### End-to-End Verification Tests (run after deploy)

**Test 1 — Worker is live:**
```
curl https://shield-edge.<subdomain>.workers.dev/health
```
Expected: `200 OK` with status body from Fly.io backend (confirms full proxy chain works)

**Test 2 — Rate limiter active:**
Run 65 requests in rapid succession to `/api/analyze`. Requests 61+ must return `429 Too Many Requests` with `Retry-After: 60`.

**Test 3 — Security headers present:**
Open browser DevTools → Network tab → inspect any response from the Worker URL. Verify all 6 security headers are present: `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Cache-Control`, `X-Request-ID`, `Content-Security-Policy`.

**Test 4 — Edge cache hit:**
Send a POST to `/api/analyze` with text: `"Send gift cards to claim your prize now"`. Response should come back in < 50ms (edge cache hit, no Fly.io call) and contain `"source": "edge_cache"`.

**Test 5 — Full proxy chain (cache miss):**
Send a POST to `/api/analyze` with a novel message not in the edge cache. Response should come back in ~800–1200ms (Fly.io + GPT-4o). Verify `X-Shield-Edge: cloudflare-workers` header is present in the backend logs.

**Test 6 — OPTIONS preflight not rate-limited:**
Send an OPTIONS request. Must return `200` with CORS headers, not a 429 regardless of prior request count.

**Test 7 — Static asset serving:**
Navigate to the Worker URL in a browser. The React frontend must load. All JS/CSS/WASM assets must be served with `Cache-Control: public, max-age=86400`.

---

### Latency Profile After Full Deployment

| Request Type | Edge Processing | Backend | Total |
|---|---|---|---|
| Rate limited (429) | < 1ms | Not called | < 1ms |
| Edge cache hit | < 10ms | Not called | < 10ms |
| Full analysis (cache miss) | < 5ms | ~800–1200ms | ~810ms |
| Static asset | < 5ms | Not called | < 5ms |
| Health check | < 2ms | < 10ms | < 12ms |

---

## Phase 3 — Complete Input / Output Summary

| Sub-Phase | Input | Output |
|---|---|---|
| 3.1 Workers Crate Setup | Configuration + toolchain | Locally running Workers dev server, WASM pipeline proven |
| 3.2 Edge Rate Limiter | Every incoming HTTP request | Either `429 Too Many Requests` or request cleared to proceed |
| 3.3 Request Router | Rate-limit-cleared request | Proxied response from Fly.io OR static file from edge |
| 3.4 Scam Pattern Cache | Request text from JSON body | Edge `AnalyzeResponse` (cache hit) OR pass-through to Fly.io |
| 3.5 Workers Deployment | Rust source + wrangler.toml | Live global edge deployment at workers.dev URL |

---

**Phase 3 complete. Say `Phase 4` when ready.** 🌐🦀