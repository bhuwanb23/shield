//! SHIELD backend — Phase 2.1 Axum entry point (docs/plans/phase_2.md §2.1).
//!
//! Startup order (spec-mandated, do not reorder casually):
//!   1. Load `.env` via dotenvy (development only; Fly.io injects env in prod)
//!   2. Initialize structured logging (JSON in production, pretty in dev)
//!   3. Initialize Sentry (disabled when `SENTRY_DSN` is absent)
//!   4. Read + validate required env vars — fail fast, never serve broken
//!   5. Build the router (all routes declared here, spec §2.1 table)
//!   6. Apply the middleware stack (spec §2.3 order — see below)
//!   7. Bind `0.0.0.0:3000` (or `$PORT`) and serve via Tokio
//!
//! Middleware application order in Axum is inside-out: the LAST `.layer()`
//! call is the OUTERMOST layer (runs first on request). Spec order
//! (outermost → innermost): request-ID → timeout → CORS → security headers
//! → gzip → rate limiter → sanitizer → PII guard → handler. The code below
//! applies them in reverse so execution matches the spec.

// ─── Phase 9 §9.2 — security lint gates ────────────────────────────────────
// Promoted to `deny` so `cargo clippy -- -D warnings` fails on any new one.
// `#[cfg(test)]` code is exempt from unwrap/expect via the test module's own
// allow, so tests keep their concise assertions.
#![deny(clippy::unwrap_used)]
#![deny(clippy::expect_used)]
#![deny(clippy::panic)]
#![deny(clippy::indexing_slicing)]
#![warn(clippy::arithmetic_side_effects)]
// Tests may unwrap freely: a panic there is a failed assertion, not a
// runtime path a user can reach.
#![cfg_attr(
    test,
    allow(
        clippy::unwrap_used,
        clippy::expect_used,
        clippy::panic,
        clippy::indexing_slicing
    )
)]

mod data;
mod middleware;
mod models;
mod openai;
mod prompts;
mod routes;

use std::sync::Arc;
use std::time::Duration;

use anyhow::{bail, Context, Result};
use axum::{http::HeaderValue, routing::{get, post}, Router};
use tower_http::{compression::CompressionLayer, cors::CorsLayer, timeout::TimeoutLayer, trace::TraceLayer};
use tracing::info;

use middleware::RateLimiter;
use routes::AppState;

const DEFAULT_PORT: u16 = 3000;
const DEFAULT_ALLOWED_ORIGINS: &str =
    "http://localhost:3000,http://localhost:5173,http://127.0.0.1:3000,http://127.0.0.1:5173";
const DEFAULT_OPENAI_BASE_URL: &str = "https://api.openai.com/v1";
const PLACEHOLDER_OPENAI_KEY: &str = "sk-your-key-here";

/// Validated runtime configuration, read synchronously before serving.
struct Config {
    shield_env: String,
    port: u16,
    openai_api_key: String,
    openai_base_url: String,
    allowed_origins: Vec<String>,
    rate_limit_rpm: f64,
}

fn init_logging(production: bool) {
    use tracing_subscriber::{fmt, layer::SubscriberExt, util::SubscriberInitExt, EnvFilter};
    let filter = EnvFilter::try_from_default_env()
        .unwrap_or_else(|_| EnvFilter::new(if production { "info" } else { "debug" }));
    if production {
        tracing_subscriber::registry()
            .with(filter)
            .with(fmt::layer().json())
            .init();
    } else {
        tracing_subscriber::registry()
            .with(filter)
            .with(fmt::layer().pretty())
            .init();
    }
}

fn load_config(shield_env: String) -> Result<Config> {
    // Fail fast: OPENAI_API_KEY is the only hard requirement (spec §2.1).
    let openai_api_key = std::env::var("OPENAI_API_KEY")
        .ok()
        .filter(|k| !k.trim().is_empty() && k.trim() != PLACEHOLDER_OPENAI_KEY)
        .context("OPENAI_API_KEY is required (set a real key, or a dummy key for local smoke tests)")?;

    let openai_base_url = std::env::var("OPENAI_BASE_URL")
        .ok()
        .filter(|u| !u.trim().is_empty())
        .unwrap_or_else(|| DEFAULT_OPENAI_BASE_URL.to_string());

    let allowed_origins_raw = std::env::var("ALLOWED_ORIGINS")
        .ok()
        .filter(|o| !o.trim().is_empty())
        .unwrap_or_else(|| DEFAULT_ALLOWED_ORIGINS.to_string());
    let allowed_origins: Vec<String> = allowed_origins_raw
        .split(',')
        .map(|o| o.trim().to_string())
        .filter(|o| !o.is_empty())
        .collect();

    let rate_limit_rpm = std::env::var("RATE_LIMIT_RPM")
        .ok()
        .and_then(|v| v.trim().parse::<f64>().ok())
        .filter(|v| *v > 0.0)
        .unwrap_or(20.0);

    let port = match std::env::var("PORT") {
        Ok(v) => v
            .trim()
            .parse::<u16>()
            .with_context(|| format!("PORT={v:?} is not a valid port number"))?,
        Err(_) => DEFAULT_PORT,
    };

    Ok(Config {
        shield_env,
        port,
        openai_api_key,
        openai_base_url,
        allowed_origins,
        rate_limit_rpm,
    })
}

#[tokio::main]
async fn main() -> Result<()> {
    // 1. .env (dev only — production env vars come from Fly.io secrets).
    let _ = dotenvy::dotenv();

    // 2. Structured logging. SHIELD_ENV selects format + default level.
    let shield_env = std::env::var("SHIELD_ENV")
        .unwrap_or_else(|_| "development".to_string())
        .to_lowercase();
    let production = shield_env == "production" || shield_env == "prod";
    init_logging(production);

    // 3. Sentry (optional — disabled without a DSN). The guard must live for
    //    the whole process; it is moved into AppState below.
    let sentry_guard = std::env::var("SENTRY_DSN")
        .ok()
        .filter(|dsn| !dsn.trim().is_empty())
        .map(|dsn| {
            sentry::init((
                dsn,
                sentry::ClientOptions {
                    release: Some(env!("CARGO_PKG_VERSION").into()),
                    environment: Some(shield_env.clone().into()),
                    ..Default::default()
                },
            ))
        });

    // 4. Fail-fast config. A missing OPENAI_API_KEY aborts startup here.
    let config = load_config(shield_env)?;
    info!(
        env = %config.shield_env,
        port = config.port,
        rate_limit_rpm = config.rate_limit_rpm,
        allowed_origins = config.allowed_origins.len(),
        "config loaded"
    );

    // CORS origins must be valid header values; an invalid origin is a
    // config error worth failing fast on rather than silently dropping.
    let mut cors_origins: Vec<HeaderValue> = Vec::with_capacity(config.allowed_origins.len());
    for origin in &config.allowed_origins {
        match HeaderValue::from_str(origin) {
            Ok(v) => cors_origins.push(v),
            Err(e) => bail!("ALLOWED_ORIGINS entry {origin:?} is not a valid origin: {e}"),
        }
    }
    let cors = CorsLayer::new()
        .allow_origin(cors_origins)
        .allow_methods([axum::http::Method::GET, axum::http::Method::POST, axum::http::Method::OPTIONS])
        .allow_headers([axum::http::header::CONTENT_TYPE, axum::http::header::AUTHORIZATION])
        .expose_headers([axum::http::header::HeaderName::from_static("x-request-id")]);

    let openai_client = Arc::new(
        openai::OpenAiClient::new(&config.openai_api_key, &config.openai_base_url)
            .map_err(|e| anyhow::anyhow!("failed to initialize OpenAI client: {e}"))?,
    );
    // DataStore::load is infallible (panics with a clear message on malformed
    // embedded JSON — a build-time bug discovered before binding).
    let data_store = Arc::new(data::DataStore::load());

    let state = Arc::new(AppState {
        openai: openai_client,
        data: data_store,
        rate_limiter: Arc::new(RateLimiter::new(config.rate_limit_rpm)),
        _sentry_guard: sentry_guard,
    });

    // 5. Router — all routes in one place (spec §2.1 table).
    let app = Router::new()
        .route("/api/analyze", post(routes::analyze_handler))
        .route("/api/triage", post(routes::triage_handler))
        .route("/api/plan", post(routes::plan_handler))
        .route("/health", get(routes::health_handler))
        .route("/ready", get(routes::ready_handler))
        // 6. Middleware stack, applied innermost-first (see module docs).
        //    Execution order ends up: request-id → timeout → CORS →
        //    security headers → gzip/trace → rate limit → sanitizer →
        //    PII guard → handler.
        .layer(axum::middleware::from_fn(middleware::pii_guard))
        .layer(axum::middleware::from_fn(middleware::input_sanitizer))
        // §9.3 Test 3 — Axum's own extractor rejections (malformed JSON, wrong
        // content-type, oversized body) are plain text and echo serde internals.
        // Normalise them to our JSON error shape. Outermost of the body
        // middlewares so it also catches the body-limit layer's rejection.
        .layer(axum::middleware::from_fn(middleware::json_error_bodies))
        // §9.3 Test 3f — reject oversized bodies before any parsing. The
        // sanitizer/PII middlewares read the body themselves (same limit);
        // this layer covers Axum's typed `Json` extractors.
        .layer(axum::extract::DefaultBodyLimit::max(middleware::MAX_BODY_BYTES))
        .layer(axum::middleware::from_fn_with_state(state.clone(), middleware::rate_limit))
        .layer(CompressionLayer::new())
        .layer(TraceLayer::new_for_http())
        .layer(axum::middleware::from_fn(middleware::security_headers))
        .layer(cors)
        .layer(TimeoutLayer::with_status_code(axum::http::StatusCode::REQUEST_TIMEOUT, Duration::from_secs(30)))
        .layer(axum::middleware::from_fn(middleware::assign_request_id))
        .with_state(state);

    // 7. Bind + serve.
    let listener = tokio::net::TcpListener::bind(("0.0.0.0", config.port)).await?;
    info!(port = config.port, "shield-backend listening");
    axum::serve(listener, app).await?;
    Ok(())
}
