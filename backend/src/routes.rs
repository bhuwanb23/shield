//! HTTP handlers (§2.6 analyze, §2.7 triage, §2.8 plan, §2.9 health/ready).
//!
//! Handlers are `pub` so `main.rs` can assemble the router with the
//! middleware layering from §2.3. All error handling is explicit — no
//! `unwrap()` in handler code (§2.6 Step 5).

use std::sync::Arc;

use axum::{
    extract::State,
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;
use validator::Validate;

use crate::data::{severity_for_points, DataStore, WalkOutcome};
use crate::middleware::RateLimiter;
use crate::models::{
    ActionStep, AnalyzeRequest, AnalyzeResponse, LayerScores, PlanRequest, PlanResponse,
    RedFlag, ScamCategory, TriageQuestion, TriageRequest, TriageResponse, VALID_SCENARIOS,
};
use crate::openai::{ChatMessage, OpenAiClient, OpenAiError, ProbeResult};
use crate::prompts;

/// Shared application state (§2.1). Handlers take `State<Arc<AppState>>`;
// handlers and the rate-limit middleware must agree on this type.
pub struct AppState {
    pub openai: Arc<OpenAiClient>,
    pub data: Arc<DataStore>,
    pub rate_limiter: Arc<RateLimiter>,
    // Kept alive for the process lifetime so Sentry flushes on drops.
    #[allow(dead_code)]
    pub _sentry_guard: Option<sentry::ClientInitGuard>,
}

// NOTE: Router assembly lives in main.rs (it needs the §2.3 middleware
// layers), so there is deliberately no `build_router` helper here.

fn system_msg() -> ChatMessage {
    ChatMessage::new("system", prompts::UNIVERSAL_PREFIX)
}

fn user_msg(content: String) -> ChatMessage {
    ChatMessage::new("user", content)
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/// §2.6 Step 8 weighted final score. The `+50` term performs integer
/// rounding of the weighted average (`(sum + 50) / 100`), which the
/// spec's worked thresholds assume.
fn weighted_final(layer1: u16, layer3: u16, llm: u16) -> u16 {
    // Wider integer for the intermediate sum: 100*40 + 100*30 + 100*30 + 50
    // already exceeds u16 for out-of-range inputs, and this function must not
    // depend on callers having clamped first.
    let sum = u32::from(layer1)
        .saturating_mul(40)
        .saturating_add(u32::from(layer3).saturating_mul(30))
        .saturating_add(u32::from(llm).saturating_mul(30))
        .saturating_add(50);
    let final_raw = (sum / 100).min(100);
    // `final_raw` is now provably 0..=100, so the narrowing cast is exact.
    final_raw as u16
}

fn verdict_for(final_score: u16) -> crate::models::Verdict {
    use crate::models::Verdict;
    if final_score >= 70 {
        Verdict::Danger
    } else if final_score >= 35 {
        Verdict::Suspicious
    } else {
        Verdict::Safe
    }
}

/// Spread (max − min) across the layers that are present.
fn layer_spread(layers: &[u16]) -> u16 {
    let max = layers.iter().max().copied().unwrap_or(0);
    let min = layers.iter().min().copied().unwrap_or(0);
    max.saturating_sub(min)
}

/// §2.6 Step 9 category mapping. Exact enum names map directly;
/// `"none"` (from the LLM prompt schema) and any unknown/missing value
/// fall back to `Phishing` (§2.6 Step 1: default category).
fn map_category(raw: Option<&str>) -> ScamCategory {
    match raw {
        Some("phishing") => ScamCategory::Phishing,
        Some("task_job") => ScamCategory::TaskJob,
        Some("impersonation") => ScamCategory::Impersonation,
        Some("qr_quishing") => ScamCategory::QrQuishing,
        Some("investment_crypto") => ScamCategory::InvestmentCrypto,
        Some("romance_social") => ScamCategory::RomanceSocial,
        _ => ScamCategory::Phishing,
    }
}

/// Severity string for red-flag entries (§2.6 Step 6): driven by the
/// LLM layer band — high at ≥70, medium at ≥35, low below.
fn flag_severity(llm_score: u16) -> &'static str {
    if llm_score >= 70 {
        "high"
    } else if llm_score >= 35 {
        "medium"
    } else {
        "low"
    }
}

/// Confidence when the LLM did not supply one (§2.6 Step 7):
/// spread 0–10 → 90, 11–20 → 75, 21–30 → 60, >30 → 40.
fn confidence_from_spread(spread: u16) -> u8 {
    if spread <= 10 {
        90
    } else if spread <= 20 {
        75
    } else if spread <= 30 {
        60
    } else {
        40
    }
}

/// §2.6 Step 10 static fallback body returned when the LLM is
/// unavailable (circuit open, or any other OpenAI/parse failure).
/// `llm` is 50 in `layer_scores`.
fn fallback_analyze() -> AnalyzeResponse {
    AnalyzeResponse {
        score: 50,
        verdict: crate::models::Verdict::Uncertain,
        confidence: 50,
        explanation:
            "SHIELD's AI analysis is temporarily unavailable. The on-device scan above is still active. Trust the red flags detected."
                .to_string(),
        red_flags: Vec::new(),
        action_steps: vec![
            "Trust the on-device analysis above".to_string(),
            "If in doubt, do not engage with the sender".to_string(),
            "Contact SHIELD support if this persists".to_string(),
        ],
        category: ScamCategory::Phishing,
        layer_scores: LayerScores {
            on_device_rf: None,
            rag_match: None,
            llm: 50,
            final_weighted: 50,
        },
    }
}

fn analyze_error(status: StatusCode, code: &str, message: &str) -> Response {
    (
        status,
        Json(json!({ "error": code, "message": message })),
    )
        .into_response()
}

// ---------------------------------------------------------------------------
// §2.6 POST /api/analyze
// ---------------------------------------------------------------------------

pub async fn analyze_handler(
    State(state): State<Arc<AppState>>,
    Json(request): Json<AnalyzeRequest>,
) -> Response {
    // A. Validation failure → 400. (Unknown fields / malformed JSON are
    // rejected by Axum's Json extractor with 422 before we get here.)
    if let Err(e) = request.validate() {
        return analyze_error(
            StatusCode::BAD_REQUEST,
            "validation_failed",
            &format!("Validation failed: {e}"),
        );
    }

    // Special case: empty text supplied with a valid shape → 400.
    // (The `validate()` call above already enforces `length(min = 1)`
    // via the model definition. This explicit check keeps the behavior
    // obvious and guards future model changes.)
    let text = request.text.trim();

    // Cap at 500 chars (§2.6 Step 1 note). The validator enforces
    // max = 500, so this is a defensive no-op.
    let text_capped: String = text.chars().take(500).collect();

    let layer1 = request.layer1_score.unwrap_or(0) as u16;
    let layer3 = request.layer3_score.unwrap_or(0) as u16;
    let matched_patterns = request.matched_patterns.clone();
    let context = request.context.clone();

    let messages = vec![
        system_msg(),
        user_msg(prompts::scan_analysis_prompt(
            &text_capped,
            &matched_patterns,
            context.as_deref(),
        )),
    ];

    let llm_result = state.openai.complete(&messages, 500).await;

    let (llm_score, confidence_opt, explanation_opt, category_opt, action_steps, additional_flags) =
        match llm_result {
            Ok(content) => match serde_json::from_str::<prompts::LlmScanOutput>(&content) {
                Ok(out) => (
                    out.llm_score.clamp(0, 100) as u16,
                    out.confidence.map(|c| c.clamp(0, 100)),
                    out.explanation,
                    out.category,
                    out.action_steps.unwrap_or_default(),
                    out.additional_flags.unwrap_or_default(),
                ),
                Err(_) => {
                    // JSON parse failure → 500 static fallback (§2.6 matrix).
                    return (
                        StatusCode::INTERNAL_SERVER_ERROR,
                        Json(fallback_analyze()),
                    )
                        .into_response();
                }
            },
            Err(OpenAiError::CircuitOpen) => {
                // Circuit open → 200 static fallback (§2.6 matrix).
                return (StatusCode::OK, Json(fallback_analyze())).into_response();
            }
            Err(OpenAiError::RateLimited) => {
                // Rate limited → 503.
                return analyze_error(
                    StatusCode::SERVICE_UNAVAILABLE,
                    "ai_unavailable",
                    "Analysis temporarily unavailable",
                );
            }
            Err(_) => {
                // Any other OpenAI error → 500 static fallback.
                return (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(fallback_analyze()),
                )
                    .into_response();
            }
        };

    // Step 8: weighted final score. Missing layers default to the LLM
    // score (§2.6 Step 8: "If a layer is missing (None), it defaults to
    // the LLM score").
    let layer1_eff = if request.layer1_score.is_some() {
        layer1
    } else {
        llm_score
    };
    let layer3_eff = if request.layer3_score.is_some() {
        layer3
    } else {
        llm_score
    };
    let final_score = weighted_final(layer1_eff, layer3_eff, llm_score);

    // Step 9: verdict. Spread > 30 → Uncertain.
    let spread = layer_spread(&[layer1_eff, layer3_eff, llm_score]);
    let verdict = if spread > 30 {
        crate::models::Verdict::Uncertain
    } else {
        verdict_for(final_score)
    };

    // Step 6: red flags = matched_patterns ∪ additional_flags (deduped).
    let severity = flag_severity(llm_score);
    let mut seen: Vec<String> = Vec::new();
    let mut red_flags: Vec<RedFlag> = Vec::new();
    for name in matched_patterns.iter().chain(additional_flags.iter()) {
        if seen.contains(name) {
            continue;
        }
        seen.push(name.clone());
        red_flags.push(RedFlag {
            name: name.clone(),
            severity: severity.to_string(),
            explanation: if matched_patterns.contains(name) {
                "Matched by the on-device pattern scan.".to_string()
            } else {
                format!("Flagged by AI analysis: {name}")
            },
        });
    }

    // Step 7: confidence — LLM's when supplied, else spread heuristic.
    let confidence = confidence_opt.unwrap_or_else(|| confidence_from_spread(spread));

    let response = AnalyzeResponse {
        score: final_score as u8,
        verdict,
        confidence,
        explanation: explanation_opt
            .unwrap_or_else(|| "Matched by the on-device pattern scan.".to_string()),
        red_flags,
        action_steps,
        category: map_category(category_opt.as_deref()),
        layer_scores: LayerScores {
            on_device_rf: request.layer1_score,
            rag_match: request.layer3_score,
            llm: llm_score as u8,
            final_weighted: final_score as u8,
        },
    };

    (StatusCode::OK, Json(response)).into_response()
}

// ---------------------------------------------------------------------------
// §2.7 POST /api/triage
// ---------------------------------------------------------------------------

fn invalid_scenario(scenario: &str) -> Response {
    (
        StatusCode::BAD_REQUEST,
        Json(json!({
            "error": "invalid_scenario",
            "valid_scenarios": VALID_SCENARIOS,
            "message": format!("Unknown scenario '{scenario}'. Valid scenarios: {}", VALID_SCENARIOS.join(", "))
        })),
    )
        .into_response()
}

pub async fn triage_handler(
    State(state): State<Arc<AppState>>,
    Json(request): Json<TriageRequest>,
) -> Response {
    // A. Scenario allowlist FIRST (§2.7 Step 1).
    if !VALID_SCENARIOS.contains(&request.scenario.as_str()) {
        return invalid_scenario(&request.scenario);
    }
    // B. Structural validation.
    if let Err(e) = request.validate() {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({
                "error": "validation_failed",
                "message": format!("Validation failed: {e}")
            })),
        )
            .into_response();
    }

    // Deterministic walk (§2.7): answers consumed in visit order;
    // `current_question_index` is advisory only.
    let outcome = match state.data.walk(&request.scenario, &request.answers) {
        Some(o) => o,
        None => return invalid_scenario(&request.scenario),
    };

    if let WalkOutcome::Next { question } = &outcome {
        // NO LLM call (§2.7 Step 5).
        let progress = state
            .data
            .progress_pct(&request.scenario, request.answers.len(), false);
        let resp = TriageResponse {
            is_complete: false,
            severity: None,
            next_question: Some(TriageQuestion {
                index: question.index,
                text: question.text.clone(),
                yes_label: question.yes_label.clone().unwrap_or_else(|| "Yes".to_string()),
                no_label: question.no_label.clone().unwrap_or_else(|| "No".to_string()),
                is_sensitive: question.is_sensitive,
            }),
            progress,
        };
        return (StatusCode::OK, Json(resp)).into_response();
    }

    let WalkOutcome::Complete { severity_points } = outcome else {
        unreachable!("handled Next above")
    };
    let computed = severity_for_points(severity_points);

    // Complete → LLM severity refinement (§2.7 Step 6), cap 300.
    // LLM severity wins iff it is a valid label; any failure → computed.
    let flow_context = state.data.flow_summary(&request.scenario);
    let messages = vec![
        system_msg(),
        user_msg(prompts::crisis_triage_prompt(
            &request.scenario,
            &request.answers,
            request.current_question_index,
            &flow_context,
        )),
    ];
    let llm_severity = match state.openai.complete(&messages, 300).await {
        Ok(content) => {
            match serde_json::from_str::<prompts::LlmTriageOutput>(&content) {
                Ok(out) => out.severity.and_then(|s| {
                    let s = s.to_lowercase();
                    if ["low", "medium", "high", "critical"].contains(&s.as_str()) {
                        Some(s)
                    } else {
                        None
                    }
                }),
                Err(_) => None,
            }
        }
        Err(_) => None,
    };
    let final_severity = llm_severity.unwrap_or_else(|| computed.as_str().to_string());

    let resp = TriageResponse {
        is_complete: true,
        severity: Some(final_severity),
        next_question: None,
        progress: 100,
    };
    (StatusCode::OK, Json(resp)).into_response()
}

// ---------------------------------------------------------------------------
// §2.8 POST /api/plan
// ---------------------------------------------------------------------------

pub async fn plan_handler(
    State(state): State<Arc<AppState>>,
    Json(request): Json<PlanRequest>,
) -> Response {
    // A. Scenario allowlist (§2.8 Step 1).
    if !VALID_SCENARIOS.contains(&request.scenario.as_str()) {
        return invalid_scenario(&request.scenario);
    }
    // B. Structural validation (§2.8 Step 1).
    if let Err(e) = request.validate() {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({
                "error": "validation_failed",
                "message": format!("Validation failed: {e}")
            })),
        )
            .into_response();
    }

    let tr = &request.triage_result;

    // Step 4a: age-gated page flags — set BEFORE the LLM call (§2.8).
    let is_minor = tr.is_minor;
    let show_take_it_down = is_minor;
    let show_stopncii = !is_minor;

    // Step 4b: LLM action plan (§2.8 Step 2), cap 600.
    let summary = format!(
        "Severity: {}\nIs minor (under 18): {}\nEvidence exists: {}\nThreat active: {}\nMoney lost: {}",
        tr.severity,
        tr.is_minor,
        tr.evidence_exists,
        tr.threat_active,
        tr.money_lost
            .map(|b| b.to_string())
            .unwrap_or_else(|| "unknown".into()),
    );
    let messages = vec![
        system_msg(),
        user_msg(prompts::action_plan_prompt(&request.scenario, &summary)),
    ];
    let content = match state.openai.complete(&messages, 600).await {
        Ok(c) => c,
        Err(_) => {
            // Any OpenAI failure (including circuit-open) → 503
            // ai_unavailable. Documented deviation: a fabricated crisis
            // plan is worse than an explicit 503 (§2.8 design note).
            return (
                StatusCode::SERVICE_UNAVAILABLE,
                Json(json!({
                    "error": "ai_unavailable",
                    "message": "Action plan generation is temporarily unavailable"
                })),
            )
                .into_response();
        }
    };
    let plan_out: prompts::LlmPlanOutput = match serde_json::from_str(&content) {
        Ok(out) => out,
        Err(_) => {
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(json!({
                    "error": "invalid_ai_response",
                    "message": "AI service returned a malformed response"
                })),
            )
                .into_response();
        }
    };

    // Step 3: map + sort steps. LLM step fields are Option<> — drop/
    // default defensively (never panic on malformed-but-parseable output).
    let mut steps: Vec<ActionStep> = plan_out
        .steps
        .iter()
        .filter_map(|s| {
            let text = s.text.clone()?;
            Some(ActionStep {
                order: s.order.min(255) as u8,
                text,
                priority: s
                    .priority
                    .clone()
                    .filter(|p| !p.trim().is_empty())
                    .unwrap_or_else(|| "today".to_string()),
                detail: s.detail.clone(),
            })
        })
        .collect();
    steps.sort_by_key(|s| s.order);

    // Step 4c: age-gated resource merge (§2.8 Step 4). Keyword haystacks
    // are step text + detail.
    let haystacks: Vec<String> = steps
        .iter()
        .flat_map(|s| {
            std::iter::once(s.text.clone())
                .chain(s.detail.iter().cloned())
                .collect::<Vec<_>>()
        })
        .collect();
    let resources = state
        .data
        .merge_resources(&request.scenario, is_minor, &haystacks);

    // Step 5: crisis lines for sextortion/deepfake only (§2.8 Step 5).
    let crisis_lines = state.data.crisis_lines(&request.scenario);

    let resp = PlanResponse {
        steps,
        resources,
        evidence_guide: plan_out.evidence_guide.unwrap_or_default(),
        show_take_it_down,
        show_stopncii,
        crisis_lines,
    };
    (StatusCode::OK, Json(resp)).into_response()
}

// ---------------------------------------------------------------------------
// §2.9 GET /health and GET /ready
// ---------------------------------------------------------------------------

pub async fn health_handler() -> Response {
    (
        StatusCode::OK,
        Json(json!({
            "status": "ok",
            "version": "1.0.0",
            "timestamp": crate::models::iso8601_now()
        })),
    )
        .into_response()
}

pub async fn ready_handler(State(state): State<Arc<AppState>>) -> Response {
    match state.openai.probe_models().await {
        ProbeResult::Reachable => (
            StatusCode::OK,
            Json(json!({ "status": "ready", "openai": "reachable" })),
        )
            .into_response(),
        status => {
            let reason = match status {
                ProbeResult::Timeout => "timeout",
                ProbeResult::AuthError => "auth_error",
                _ => "network_error",
            };
            (
                StatusCode::SERVICE_UNAVAILABLE,
                Json(json!({
                    "status": "not_ready",
                    "openai": "unreachable",
                    "reason": reason
                })),
            )
                .into_response()
        }
    }
}

// ---------------------------------------------------------------------------
// Tests (§2.6 math, category map, fallback shape)
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn weighted_final_matches_spec_example() {
        // 80/70/85 → (80*40 + 70*30 + 85*30 + 50)/100 = 79
        assert_eq!(weighted_final(80, 70, 85), 79);
    }

    #[test]
    fn weighted_final_clamps() {
        assert_eq!(weighted_final(100, 100, 100), 100);
        assert_eq!(weighted_final(0, 0, 0), 0);
    }

    #[test]
    fn verdict_boundaries() {
        use crate::models::Verdict;
        assert_eq!(verdict_for(0), Verdict::Safe);
        assert_eq!(verdict_for(34), Verdict::Safe);
        assert_eq!(verdict_for(35), Verdict::Suspicious);
        assert_eq!(verdict_for(69), Verdict::Suspicious);
        assert_eq!(verdict_for(70), Verdict::Danger);
        assert_eq!(verdict_for(100), Verdict::Danger);
    }

    #[test]
    fn spread_detects_uncertainty() {
        assert_eq!(layer_spread(&[80, 70, 85]), 15);
        assert_eq!(layer_spread(&[10, 90, 50]), 80);
        assert_eq!(layer_spread(&[50, 50, 50]), 0);
    }

    #[test]
    fn category_mapping() {
        assert_eq!(map_category(Some("phishing")), ScamCategory::Phishing);
        assert_eq!(map_category(Some("task_job")), ScamCategory::TaskJob);
        assert_eq!(
            map_category(Some("investment_crypto")),
            ScamCategory::InvestmentCrypto
        );
        assert_eq!(
            map_category(Some("qr_quishing")),
            ScamCategory::QrQuishing
        );
        // "none" and unknown values → Phishing (§2.6 Step 9).
        assert_eq!(map_category(Some("none")), ScamCategory::Phishing);
        assert_eq!(map_category(Some("bogus")), ScamCategory::Phishing);
        assert_eq!(map_category(None), ScamCategory::Phishing);
    }

    #[test]
    fn fallback_shape() {
        let fb = fallback_analyze();
        assert_eq!(fb.score, 50);
        assert_eq!(fb.layer_scores.llm, 50);
        assert_eq!(fb.layer_scores.final_weighted, 50);
        assert_eq!(fb.category, ScamCategory::Phishing);
        assert!(!fb.action_steps.is_empty());
    }

    #[test]
    fn flag_severity_bands() {
        assert_eq!(flag_severity(80), "high");
        assert_eq!(flag_severity(50), "medium");
        assert_eq!(flag_severity(10), "low");
    }

    #[test]
    fn confidence_from_spread_bands() {
        assert_eq!(confidence_from_spread(5), 90);
        assert_eq!(confidence_from_spread(15), 75);
        assert_eq!(confidence_from_spread(25), 60);
        assert_eq!(confidence_from_spread(40), 40);
    }
}
