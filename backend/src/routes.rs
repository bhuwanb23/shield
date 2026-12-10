//! Phase 2.1 route stubs — executable shape now, real logic in 2.6/2.7/2.8.
//!
//! Per spec §2.1: "handlers return `501 Not Implemented` stubs until their
//! respective phases are complete." Each stub still runs the §2.2 validation
//! contract (validator → 400 with field-level errors) so clients see the
//! final error shape already. `/health` and `/ready` are real (§2.9).

use std::time::Duration;

use axum::{
    extract::State,
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;
use validator::Validate;

use crate::models::{AnalyzeRequest, PlanRequest, TriageRequest};

/// Shared application state. `openai_base_url` is used by `/ready` now and by
/// the Phase 2.4 OpenAI client later; `0.34`'s sentry guard is held for the
/// process lifetime (dropping it flushes/closes the SDK).
pub struct AppState {
    pub openai_base_url: String,
    pub openai_api_key: String,
    /// Token-bucket rate limiter (§2.3.2) shared by the middleware layer.
    pub rate_limiter: std::sync::Arc<crate::middleware::RateLimiter>,
    #[allow(dead_code)]
    pub _sentry_guard: Option<sentry::ClientInitGuard>,
}

fn not_implemented(route: &str) -> Response {
    (
        StatusCode::NOT_IMPLEMENTED,
        Json(json!({
            "error": "not_implemented",
            "message": format!("{route} lands in a later Phase 2 sub-phase"),
        })),
    )
        .into_response()
}

fn validation_failed(err: validator::ValidationErrors) -> Response {
    let mut fields = serde_json::Map::new();
    for (field, errors) in err.field_errors() {
        let messages: Vec<String> = errors
            .iter()
            .map(|e| e.message.clone().map(|m| m.to_string()).unwrap_or_else(|| e.code.to_string()))
            .collect();
        fields.insert(field.to_string(), json!(messages));
    }
    (
        StatusCode::BAD_REQUEST,
        Json(json!({ "error": "validation_failed", "fields": fields })),
    )
        .into_response()
}

// ─── 501 stubs (real logic: §2.6 analyze, §2.7 triage, §2.8 plan) ───────────

pub async fn analyze_handler(Json(body): Json<AnalyzeRequest>) -> Response {
    if let Err(err) = body.validate() {
        return validation_failed(err);
    }
    not_implemented("/api/analyze")
}

pub async fn triage_handler(Json(body): Json<TriageRequest>) -> Response {
    if let Err(err) = body.validate() {
        return validation_failed(err);
    }
    not_implemented("/api/triage")
}

pub async fn plan_handler(Json(body): Json<PlanRequest>) -> Response {
    if let Err(err) = body.validate() {
        return validation_failed(err);
    }
    not_implemented("/api/plan")
}

// ─── 2.9 Health & readiness (real implementations) ──────────────────────────

/// `GET /health` — binary liveness. No I/O, no external calls; must answer
/// in <10ms. Fly.io restarts the machine if this fails.
pub async fn health_handler() -> impl IntoResponse {
    (
        StatusCode::OK,
        Json(json!({
            "status": "ok",
            "version": env!("CARGO_PKG_VERSION"),
            "timestamp": chrono_timestamp_now(),
        })),
    )
}

/// `GET /ready` — app can serve traffic: verifies the OpenAI key is valid and
/// the API is reachable with a cheap `GET /models` probe (5s timeout).
pub async fn ready_handler(State(state): State<std::sync::Arc<AppState>>) -> impl IntoResponse {
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(5))
        .build();
    let client = match client {
        Ok(c) => c,
        Err(_) => {
            return (
                StatusCode::SERVICE_UNAVAILABLE,
                Json(json!({
                    "status": "not_ready",
                    "openai": "unreachable",
                    "reason": "network_error",
                })),
            )
        }
    };
    let url = format!("{}/models", state.openai_base_url.trim_end_matches('/'));
    let result = client
        .get(&url)
        .bearer_auth(&state.openai_api_key)
        .send()
        .await;
    match result {
        Ok(resp) if resp.status().is_success() => (
            StatusCode::OK,
            Json(json!({ "status": "ready", "openai": "reachable" })),
        ),
        Ok(resp) if resp.status() == StatusCode::UNAUTHORIZED => (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({
                "status": "not_ready",
                "openai": "unreachable",
                "reason": "auth_error",
            })),
        ),
        Ok(_) => (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({
                "status": "not_ready",
                "openai": "unreachable",
                "reason": "network_error",
            })),
        ),
        Err(e) if e.is_timeout() => (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({
                "status": "not_ready",
                "openai": "unreachable",
                "reason": "timeout",
            })),
        ),
        Err(_) => (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({
                "status": "not_ready",
                "openai": "unreachable",
                "reason": "network_error",
            })),
        ),
    }
}

/// ISO-8601 UTC timestamp without a chrono dependency: derive from unix
/// seconds via a small civil-date conversion (days-since-epoch algorithm).
/// Full dependency-free implementation — /health only needs a sane value.
fn chrono_timestamp_now() -> String {
    let secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let days = (secs / 86_400) as i64;
    let tod = secs % 86_400;
    let (h, m, s) = (tod / 3600, (tod % 3600) / 60, tod % 60);
    // Howard Hinnant's civil_from_days (public domain algorithm).
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let month = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = if month <= 2 { y + 1 } else { y };
    format!("{year:04}-{month:02}-{d:02}T{h:02}:{m:02}:{s:02}Z")
}
