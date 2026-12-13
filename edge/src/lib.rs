//! SHIELD edge layer — Phase 3 (docs/plans/phase_3.md §3.1–3.4).
//!
//! Request flow (order matters):
//!   1. §3.2 rate limit via the native `[[ratelimits]]` binding — before
//!      routing, KV, or proxying. `/health`, `/ready`, and OPTIONS are
//!      exempt so Fly.io probes and CORS preflight are never throttled.
//!   2. §3.3 routing: `/api/*`, `/health`, `/ready` → Fly.io backend proxy;
//!      everything else → Worker static-assets binding (Option B).
//!   3. §3.4 KV pre-screen (POST `/api/analyze` only): a contains-match
//!      against `high_confidence_patterns` short-circuits with a Danger
//!      verdict; any miss/error falls through to the backend.
//!
//! Deviations from the spec text, all forced by the real workers-rs 0.8.7
//! API (verified against docs.rs): `Fetch` is an enum
//! (`Fetch::Request(req).send()`), the ratelimiter takes a plain `String`
//! key (there is no `RateLimitKey` type), and KV reads go through
//! `kv.get(key).json()` on `env.kv(...)`.

use serde::{Deserialize, Serialize};
use worker::*;

// ── Constants ────────────────────────────────────────────────────────────────

/// Worker entry-point name (used in logs / deployment).
pub const WORKER_NAME: &str = "shield-edge";

const RATE_LIMITER_BINDING: &str = "SHIELD_RATE_LIMITER";
const KV_BINDING: &str = "SCAM_PATTERN_CACHE";
const ASSETS_BINDING: &str = "ASSETS";
const KV_PATTERNS_KEY: &str = "high_confidence_patterns";

/// §3.2 429 response values (exact spec strings).
const RETRY_AFTER_SECONDS: u64 = 60;

/// `limit;w=window-seconds`, mirroring `[[ratelimits]]` in wrangler.toml
/// (60 requests per 60 seconds). Exposed as a response header on 429.
const RATE_LIMIT_POLICY: &str = "60;w=60";

/// Backend security headers also injected at the edge (belt-and-suspenders,
/// spec §3.3). CSP mirrors `backend/src/middleware.rs` exactly so Test 3's
/// 6-header check passes even on edge-generated responses (429, cache hit,
/// 404).
const CSP: &str = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://api.openai.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";

/// Headers stripped before proxying to Fly.io (spec §3.3).
const STRIPPED_HEADERS: [&str; 5] = [
    "CF-Connecting-IP",
    "CF-Ray",
    "CF-Visitor",
    "X-Forwarded-For",
    "Cookie",
];

/// The three POST-only API routes. Other `/api/*` paths are still proxied
/// (routing table: `/api/*` ANY → backend — future routes); the 405 rule
/// applies to the known routes only.
const POST_ROUTES: [&str; 3] = ["/api/analyze", "/api/triage", "/api/plan"];

// ── Entry point ──────────────────────────────────────────────────────────────

#[event(fetch)]
pub async fn main(mut req: Request, env: Env, _ctx: Context) -> Result<Response> {
    console_error_panic_hook::set_once();

    let request_id = uuid_v4();
    let path = req.path();
    let method = req.method();

    // ── §3.2 Rate limit (FIRST, before routing / KV / proxy) ──────────────
    if !is_rate_limit_exempt(&path, &method) {
        let ip = client_ip(&req);
        match env.rate_limiter(RATE_LIMITER_BINDING) {
            Ok(limiter) => match limiter.limit(ip).await {
                Ok(outcome) if outcome.success => {}
                Ok(_) => {
                    let mut resp = rate_limited_response(&request_id)?;
                    inject_security_headers(&mut resp, &request_id, &path);
                    return Ok(resp);
                }
                Err(e) => {
                    // Limiter unavailable → fail open. A broken limiter must
                    // never take the edge down; the backend has its own
                    // token-bucket limiter as the second line of defense.
                    console_warn!("rate limiter error, failing open: {}", e);
                }
            },
            Err(e) => {
                console_warn!("rate limiter binding missing, failing open: {}", e);
            }
        }
    }

    // ── §3.3 Routing ──────────────────────────────────────────────────────
    let is_api = path.starts_with("/api/");
    let is_health = path == "/health" || path == "/ready";

    // Validation (spec §3.3): known POST routes reject other methods…
    // (OPTIONS exempt: CORS preflight must reach the backend, §3.2.)
    if POST_ROUTES.contains(&path.as_str()) && method != Method::Post && method != Method::Options {
        return error_json_response(
            405,
            "method_not_allowed",
            "Method not allowed. This endpoint requires POST.",
            &request_id,
            &path,
        );
    }
    // …and non-JSON POSTs get 415 before proxying.
    if is_api && method == Method::Post {
        let content_type = req
            .headers()
            .get("content-type")
            .ok()
            .flatten()
            .unwrap_or_default();
        if !content_type.to_ascii_lowercase().contains("json") {
            return error_json_response(
                415,
                "unsupported_media_type",
                "Content-Type must be application/json.",
                &request_id,
                &path,
            );
        }
    }

    // ── §3.4 KV pre-screen (POST /api/analyze only) ───────────────────────
    if path == "/api/analyze" && method == Method::Post {
        match edge_prescreen(&mut req, &env, &request_id).await {
            Ok(Some(mut resp)) => {
                // The body is consumed here; on a miss the proxy below
                // rebuilds the request from the buffered bytes.
                inject_security_headers(&mut resp, &request_id, &path);
                return Ok(resp);
            }
            Ok(None) => {
                // Cache miss: fall through to the backend proxy. `req` has
                // been drained by the pre-screen; rebuild it below from
                // `prescreen_body` if present (see `body_override`).
                if let Some(bytes) = take_prescreen_body(&mut req) {
                    return proxy_with_body(
                        req,
                        &env,
                        path.clone(),
                        request_id.clone(),
                        &bytes,
                    )
                    .await;
                }
                // Body unreadable: let the proxy stream it as-is.
            }
            Err(e) => {
                console_warn!("edge pre-screen error, falling through to backend: {}", e);
            }
        }
    }

    // ── Proxy to Fly.io ───────────────────────────────────────────────────
    if is_api || is_health {
        return proxy(req, &env, path, request_id).await;
    }

    // ── Static assets (Option B) ──────────────────────────────────────────
    match env.assets(ASSETS_BINDING) {
        Ok(assets) => match assets.fetch_request(req).await {
            Ok(asset_resp) => {
                let mut resp = asset_resp;
                inject_security_headers(&mut resp, &request_id, &path);
                return Ok(resp);
            }
            Err(e) => {
                console_warn!("assets fetch failed, trying plain fetch: {}", e);
            }
        },
        Err(e) => {
            console_warn!("ASSETS binding unavailable: {}", e);
        }
    }

    // No assets binding (local `wrangler dev` without a dist build): the
    // frontend arrives in Phase 4. A plain 404 from the edge — spec §3.3
    // validation: unmatched path → 404 Not Found from edge.
    error_json_response(
        404,
        "not_found",
        "Not found.",
        &request_id,
        &path,
    )
}

// ── §3.2 helpers ─────────────────────────────────────────────────────────────

/// Exemption list (spec §3.2): exactly `/health`, exactly `/ready`, and any
/// OPTIONS (CORS preflight). Exempt requests skip the limiter entirely.
fn is_rate_limit_exempt(path: &str, method: &Method) -> bool {
    *method == Method::Options || path == "/health" || path == "/ready"
}

/// Client IP for the limiter key: `CF-Connecting-IP` (Cloudflare sets it and
/// it cannot be spoofed) with the `"local-dev"` fallback for `wrangler dev`,
/// where the header is absent.
fn client_ip(req: &Request) -> String {
    req.headers()
        .get("CF-Connecting-IP")
        .ok()
        .flatten()
        .filter(|ip| !ip.trim().is_empty())
        .unwrap_or_else(|| "local-dev".to_string())
}

/// §3.2 429 body — exact spec strings.
fn rate_limited_response(request_id: &str) -> Result<Response> {
    #[derive(Serialize)]
    struct RateLimitedBody {
        error: &'static str,
        message: &'static str,
        retry_after_seconds: u64,
    }
    let body = RateLimitedBody {
        error: "rate_limit_exceeded",
        message: "Too many requests. Please wait before trying again.",
        retry_after_seconds: RETRY_AFTER_SECONDS,
    };
    let resp = Response::from_json(&body)?.with_status(429);
    let _ = resp.headers().set("Retry-After", &RETRY_AFTER_SECONDS.to_string());
    // §9.2 — advertise the policy alongside the retry hint so a client can
    // back off correctly without hardcoding our numbers.
    let _ = resp
        .headers()
        .set("X-RateLimit-Policy", RATE_LIMIT_POLICY);
    let _ = request_id; // header injected by the caller via inject_security_headers
    Ok(resp)
}

// ── §3.4 KV pre-screen ───────────────────────────────────────────────────────

#[derive(Debug, Deserialize)]
struct ScamPattern {
    name: String,
    category: String,
    phrases: Vec<String>,
}

/// Edge pre-screen reply. Must match the backend shape in
/// `backend/src/models.rs` / `AnalyzeResponse` in `frontend/src/lib/schemas.ts`:
/// camelCase, `redFlags` are objects (not strings), `category` is one of the
/// 7 frontend enum values, and `layerScores` is present. Sending the old
/// shape made the frontend Zod check fail, so a cache hit looked like a
/// server error. `category` is normalised: the KV `task` value becomes
/// `task_job`; anything unknown becomes `phishing`.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct EdgeCacheResponse {
    score: u8,
    verdict: &'static str,
    confidence: u8,
    explanation: String,
    red_flags: Vec<EdgeRedFlag>,
    action_steps: Vec<&'static str>,
    category: String,
    layer_scores: EdgeLayerScores,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct EdgeRedFlag {
    name: &'static str,
    severity: &'static str,
    explanation: &'static str,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct EdgeLayerScores {
    on_device_rf: Option<u8>,
    rag_match: Option<u8>,
    llm: u8,
    final_weighted: u8,
}

/// Map a KV pattern category onto the shared enum (`schemas.ts`).
fn edge_category(kv_category: &str) -> String {
    match kv_category {
        "phishing" | "task_job" | "impersonation" | "qr_quishing" | "investment_crypto"
        | "romance_social" | "none" => kv_category.to_string(),
        "task" => "task_job".to_string(),
        _ => "phishing".to_string(),
    }
}

thread_local! {
    /// Body bytes captured by the pre-screen so the proxy can replay them
    /// after the (mut) request body has been consumed. A thread_local is
    /// safe here: a Workers isolate handles one request at a time on its
    /// thread, and the value is cleared on every pre-screen call.
    static PRESCREEN_BODY: std::cell::RefCell<Option<Vec<u8>>> =
        const { std::cell::RefCell::new(None) };
}

fn take_prescreen_body(_req: &mut Request) -> Option<Vec<u8>> {
    PRESCREEN_BODY.with(|slot| slot.borrow_mut().take())
}

/// §3.4 Edge Pre-Screening Flow:
/// 1. Read `text` from the request JSON body (absent → skip).
/// 2. Load `high_confidence_patterns` from KV (any failure → skip silently).
/// 3. Lowercase the text; contains-check each pattern's phrases.
/// 4. Match → immediate Danger verdict with `source: "edge_cache"`.
///    No match → `Ok(None)`; the caller proxies to the backend.
async fn edge_prescreen(
    req: &mut Request,
    env: &Env,
    _request_id: &str,
) -> Result<Option<Response>> {
    // Read (and buffer) the body so the proxy can replay it on a miss.
    let bytes = req.text().await.unwrap_or_default();
    PRESCREEN_BODY.with(|slot| *slot.borrow_mut() = Some(bytes.as_bytes().to_vec()));

    let text: Option<String> = serde_json::from_str::<serde_json::Value>(&bytes)
        .ok()
        .and_then(|v| {
            v.get("text")
                .and_then(|t| t.as_str())
                .map(str::to_string)
        });
    let Some(text) = text else {
        return Ok(None); // absent text → downstream validation handles it
    };

    let kv = match env.kv(KV_BINDING) {
        Ok(kv) => kv,
        Err(e) => {
            console_warn!("KV binding unavailable, skipping pre-screen: {}", e);
            return Ok(None);
        }
    };
    let patterns: Vec<ScamPattern> = match kv.get(KV_PATTERNS_KEY).json().await {
        Ok(Some(p)) => p,
        Ok(None) => return Ok(None), // empty pattern list → skip
        Err(e) => {
            console_warn!("KV pre-screen unavailable, skipping: {}", e);
            return Ok(None);
        }
    };

    if patterns.is_empty() {
        return Ok(None);
    }

    let lower = text.to_lowercase();
    for pattern in &patterns {
        if pattern
            .phrases
            .iter()
            .any(|phrase| lower.contains(&phrase.to_lowercase()))
        {
            let body = EdgeCacheResponse {
                score: 95,
                verdict: "danger",
                confidence: 95,
                explanation: format!(
                    "SHIELD detected a known high-risk scam pattern in this message. \
                     This matches a pattern associated with {}.",
                    pattern.name
                ),
                red_flags: vec![EdgeRedFlag {
                    name: "Known high-confidence scam indicator detected",
                    severity: "high",
                    explanation: "Matched by the edge pattern cache.",
                }],
                action_steps: vec![
                    "Do not respond to this message",
                    "Block the sender immediately",
                    "Report to FTC at reportfraud.ftc.gov",
                ],
                category: edge_category(&pattern.category),
                layer_scores: EdgeLayerScores {
                    on_device_rf: None,
                    rag_match: None,
                    llm: 95,
                    final_weighted: 95,
                },
            };
            return Response::from_json(&body).map(Some);
        }
    }
    Ok(None)
}

// ── §3.3 Proxy ───────────────────────────────────────────────────────────────

/// Proxy the (still unread) incoming request to `FLY_BACKEND_URL`, replacing
/// the origin and keeping path + method + body.
async fn proxy(mut req: Request, env: &Env, path: String, request_id: String) -> Result<Response> {
    let body = match req.method() {
        Method::Get | Method::Head | Method::Options => None,
        _ => Some(req.text().await.unwrap_or_default()),
    };
    proxy_inner(req, env, path, request_id, body).await
}

/// Proxy variant for requests whose body was consumed by the pre-screen:
/// replay the buffered bytes.
async fn proxy_with_body(
    req: Request,
    env: &Env,
    path: String,
    request_id: String,
    body_bytes: &[u8],
) -> Result<Response> {
    let body = String::from_utf8_lossy(body_bytes).into_owned();
    proxy_inner(req, env, path, request_id, Some(body)).await
}

async fn proxy_inner(
    req: Request,
    env: &Env,
    path: String,
    request_id: String,
    body: Option<String>,
) -> Result<Response> {
    let backend_url = env
        .var("FLY_BACKEND_URL")
        .map(|v| v.to_string())
        .unwrap_or_else(|_| "https://shield-api.fly.dev".to_string());
    let backend_url = backend_url.trim_end_matches('/');

    let query = req
        .url()
        .ok()
        .and_then(|u| u.query().map(str::to_string));
    let target = match query {
        Some(q) if !q.is_empty() => format!("{backend_url}{path}?{q}"),
        _ => format!("{backend_url}{path}"),
    };

    // Forward all headers except the stripped set (spec §3.3).
    let headers = Headers::new();
    for (name, value) in req.headers().entries() {
        if STRIPPED_HEADERS
            .iter()
            .any(|s| name.eq_ignore_ascii_case(s))
        {
            continue;
        }
        let _ = headers.append(&name, &value);
    }
    let _ = headers.set("X-Real-IP", &client_ip(&req));
    let _ = headers.set("X-Forwarded-Proto", "https");
    let _ = headers.set("X-Shield-Edge", "cloudflare-workers");
    let _ = headers.set("X-Request-ID", &request_id);

    let mut init = RequestInit::new();
    init.with_method(req.method());
    init.with_headers(headers);
    if let Some(b) = body {
        init.with_body(Some(wasm_bindgen::JsValue::from_str(&b)));
    }
    let outbound = Request::new_with_init(&target, &init)?;
    let mut resp = Fetch::Request(outbound).send().await?;
    inject_security_headers(&mut resp, &request_id, &path);
    Ok(resp)
}

// ── §3.3 Response headers ────────────────────────────────────────────────────

/// Injects the edge security headers on every response (spec §3.3 table plus
/// the Phase 2.3.1 CSP set, which the §3.5 Test 3 check requires):
/// X-Frame-Options, X-Content-Type-Options, Referrer-Policy, X-Request-ID,
/// Cache-Control (no-store for `/api/*`, public 86400 for static), CSP and
/// friends. Backend responses already carry most of these; `set` overwrites
/// with identical values, which is the intended belt-and-suspenders.
fn inject_security_headers(resp: &mut Response, request_id: &str, path: &str) {
    let headers = resp.headers();
    let _ = headers.set("X-Frame-Options", "DENY");
    let _ = headers.set("X-Content-Type-Options", "nosniff");
    let _ = headers.set("Referrer-Policy", "no-referrer");
    let _ = headers.set("Content-Security-Policy", CSP);
    let _ = headers.set(
        "Strict-Transport-Security",
        "max-age=63072000; includeSubDomains; preload",
    );
    let _ = headers.set(
        "Permissions-Policy",
        "camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=()",
    );
    let _ = headers.set("X-Request-ID", request_id);
    if path.starts_with("/api/") {
        let _ = headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    } else {
        let _ = headers.set("Cache-Control", "public, max-age=86400");
    }
}

/// JSON error body in the backend's `{error, message}` shape, with edge
/// security headers injected.
fn error_json_response(
    status: u16,
    error: &'static str,
    message: &'static str,
    request_id: &str,
    path: &str,
) -> Result<Response> {
    #[derive(Serialize)]
    struct ErrorBody {
        error: &'static str,
        message: &'static str,
    }
    let resp = Response::from_json(&ErrorBody { error, message })?.with_status(status);
    let mut resp = resp;
    inject_security_headers(&mut resp, request_id, path);
    Ok(resp)
}

// ── UUID v4 (hand-rolled; no getrandom in the WASM shim) ─────────────────────

/// Random UUID v4 for `X-Request-ID` tracing (spec §3.3). Uses the Workers
/// `crypto.randomUUID()` when available; falls back to a
/// `Math.random`-seeded xorshift generator.
fn uuid_v4() -> String {
    // Prefer the platform generator.
    let global = js_sys::global();
    let crypto = js_sys::Reflect::get(&global, &js_sys::JsString::from("crypto"))
        .ok()
        .and_then(|c| {
            js_sys::Reflect::get(&c, &js_sys::JsString::from("randomUUID")).ok()
        });
    if let Some(uuid_fn) = crypto {
        if let Ok(f) = wasm_bindgen::JsCast::dyn_into::<js_sys::Function>(uuid_fn) {
            if let Ok(v) = f.call0(&wasm_bindgen::JsValue::UNDEFINED) {
                if let Some(s) = v.as_string() {
                    let s = s.to_lowercase();
                    if s.len() == 36 {
                        return s;
                    }
                }
            }
        }
    }
    // Fallback: xorshift64 seeded from Math.random + performance.now().
    let now_ms = js_sys::Reflect::get(&global, &js_sys::JsString::from("performance"))
        .ok()
        .and_then(|p| {
            js_sys::Reflect::get(&p, &js_sys::JsString::from("now")).ok()
        })
        .and_then(|f| {
            wasm_bindgen::JsCast::dyn_into::<js_sys::Function>(f)
                .ok()
                .and_then(|fun| fun.call0(&wasm_bindgen::JsValue::UNDEFINED).ok())
        })
        .and_then(|v| v.as_f64())
        .unwrap_or(0.0) as u64;
    let mut state = now_ms ^ 0x9E37_79B9_7F4A_7C15;
    if state == 0 {
        state = 0x2545_F491_4F6C_DD1D;
    }
    let mut next = move || {
        // xorshift64*
        state ^= state >> 12;
        state ^= state << 25;
        state ^= state >> 27;
        state.wrapping_mul(0x2545_F491_4F6C_DD1D)
    };
    let mut b = [0u8; 16];
    b[..8].copy_from_slice(&next().to_le_bytes());
    b[8..].copy_from_slice(&next().to_le_bytes());
    b[6] = (b[6] & 0x0f) | 0x40; // version 4
    b[8] = (b[8] & 0x3f) | 0x80; // variant 10xx
    format!(
        "{:02x}{:02x}{:02x}{:02x}-{:02x}{:02x}-{:02x}{:02x}-{:02x}{:02x}-{:02x}{:02x}{:02x}{:02x}{:02x}{:02x}",
        b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], b[8], b[9], b[10], b[11], b[12], b[13],
        b[14], b[15]
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn worker_name_is_stable() {
        assert_eq!(WORKER_NAME, "shield-edge");
    }

    #[test]
    fn health_and_ready_and_options_are_exempt() {
        // §3.2 exemption list.
        assert!(is_rate_limit_exempt("/health", &Method::Get));
        assert!(is_rate_limit_exempt("/ready", &Method::Get));
        assert!(is_rate_limit_exempt("/api/analyze", &Method::Options));
        assert!(!is_rate_limit_exempt("/api/analyze", &Method::Post));
        assert!(!is_rate_limit_exempt("/healthz", &Method::Get));
        assert!(!is_rate_limit_exempt("/api/health", &Method::Get));
    }

    #[test]
    fn rate_limit_policy_matches_wrangler_config() {
        // §9.2: the 429 header must advertise the limiter we actually deploy.
        let cfg = include_str!("../wrangler.toml");
        let value = |key: &str| -> String {
            cfg.lines()
                .find(|l| l.trim_start().starts_with(key))
                .and_then(|l| l.split('=').nth(1))
                .map(|v| v.trim().trim_matches('"').to_string())
                .unwrap_or_default()
        };
        assert_eq!(value("limit"), "60");
        assert_eq!(value("period"), "60");
        assert_eq!(RATE_LIMIT_POLICY, "60;w=60");
        assert_eq!(RETRY_AFTER_SECONDS, 60);
    }

    #[test]
    fn strip_list_matches_spec() {
        assert_eq!(STRIPPED_HEADERS.len(), 5);
        for h in STRIPPED_HEADERS {
            assert!(h.starts_with("CF-") || h == "X-Forwarded-For" || h == "Cookie");
        }
    }

    #[test]
    fn post_routes_are_the_three_spec_routes() {
        assert!(POST_ROUTES.contains(&"/api/analyze"));
        assert!(POST_ROUTES.contains(&"/api/triage"));
        assert!(POST_ROUTES.contains(&"/api/plan"));
        assert_eq!(POST_ROUTES.len(), 3);
    }

    #[test]
    fn pattern_match_is_case_insensitive_contains() {
        let patterns: Vec<ScamPattern> = serde_json::from_str(
            r#"[{"name":"Gift Card Payment Demand","category":"task","phrases":["send gift cards"]}]"#,
        )
        .unwrap();
        let lower = "Send GIFT CARDS to claim your prize now".to_lowercase();
        let matched = patterns.iter().any(|p| {
            p.phrases
                .iter()
                .any(|phrase| lower.contains(&phrase.to_lowercase()))
        });
        assert!(matched);
    }

    #[test]
    fn edge_cache_response_shape_matches_frontend_schema() {
        // KV data uses `task`; `schemas.ts` allows only `task_job` etc.
        assert_eq!(edge_category("task"), "task_job");
        assert_eq!(edge_category("unknown"), "phishing");
        assert_eq!(edge_category("phishing"), "phishing");
        let body = EdgeCacheResponse {
            score: 95,
            verdict: "danger",
            confidence: 95,
            explanation: "SHIELD detected a known high-risk scam pattern in this message. This matches a pattern associated with Gift Card Payment Demand.".to_string(),
            red_flags: vec![EdgeRedFlag {
                name: "Known high-confidence scam indicator detected",
                severity: "high",
                explanation: "Matched by the edge pattern cache.",
            }],
            action_steps: vec![
                "Do not respond to this message",
                "Block the sender immediately",
                "Report to FTC at reportfraud.ftc.gov",
            ],
            category: edge_category("task"),
            layer_scores: EdgeLayerScores {
                on_device_rf: None,
                rag_match: None,
                llm: 95,
                final_weighted: 95,
            },
        };
        let json = serde_json::to_value(&body).unwrap();
        assert_eq!(json["score"], 95);
        assert_eq!(json["verdict"], "danger");
        assert_eq!(json["confidence"], 95);
        assert_eq!(json["category"], "task_job");
        assert_eq!(json["redFlags"][0]["name"], "Known high-confidence scam indicator detected");
        assert_eq!(json["redFlags"][0]["severity"], "high");
        assert_eq!(json["layerScores"]["llm"], 95);
        assert_eq!(json["layerScores"]["finalWeighted"], 95);
        assert_eq!(json["actionSteps"].as_array().unwrap().len(), 3);
        assert!(json.get("source").is_none());
        assert!(json.get("red_flags").is_none());
    }
}
