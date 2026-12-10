//! Phase 2.2 — data models: the complete type system for every request
//! entering and every response leaving the API (docs/plans/phase_2.md §2.2).
//!
//! Contracts enforced here:
//! - Requests: `Deserialize` + `validator::Validate`; unknown JSON keys
//!   rejected via `deny_unknown_fields`; camelCase on the wire for JS clients.
//! - Responses: `Serialize` + `Debug`.
//! - Missing required field → Axum JSON extractor returns 422 automatically.
//! - Field-level validation failure → handlers return 400 (see routes).

use serde::{Deserialize, Serialize};
use validator::{Validate, ValidationError};

pub const VALID_SCENARIOS: [&str; 6] = [
    "sextortion",
    "deepfake",
    "money_sent",
    "account_hacked",
    "impersonation",
    "not_sure",
];

// ---------------------------------------------------------------------------
// Timestamp helper (no chrono dependency)
// ---------------------------------------------------------------------------

/// Current UTC time formatted as ISO 8601 `YYYY-MM-DDTHH:MM:SSZ`.
/// Used for circuit-breaker log lines (§2.4):
/// `CIRCUIT_BREAKER_OPEN consecutive_failures=5 timestamp=<iso8601>`.
/// The day/era arithmetic below is Howard Hinnant's canonical civil-from-days
/// algorithm, transcribed as specified; rewriting it with checked arithmetic
/// would obscure a well-known, bounded computation (inputs are UNIX seconds
/// from the local clock). Reviewed exception to
/// `clippy::arithmetic_side_effects` — see SECURITY.md.
#[allow(clippy::arithmetic_side_effects)]
pub fn iso8601_now() -> String {
    let secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let days = (secs / 86_400) as i64;
    let day_secs = secs % 86_400;
    let (hour, minute, second) = (
        day_secs / 3600,
        (day_secs % 3600) / 60,
        day_secs % 60,
    );
    // Civil-from-days algorithm (Howard Hinnant).
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64; // [0, 146096]
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365; // [0, 399]
    let y = yoe as i64 + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100); // [0, 365]
    let mp = (5 * doy + 2) / 153; // [0, 11]
    let day = doy - (153 * mp + 2) / 5 + 1; // [1, 31]
    let month = if mp < 10 { mp + 3 } else { mp - 9 }; // [1, 12]
    let year = if month <= 2 { y + 1 } else { y };
    format!(
        "{year:04}-{month:02}-{day:02}T{hour:02}:{minute:02}:{second:02}Z"
    )
}

#[cfg(test)]
mod iso8601_tests {
    use super::iso8601_now;

    #[test]
    fn formats_current_utc_timestamp() {
        let ts = iso8601_now();
        // Shape: YYYY-MM-DDTHH:MM:SSZ (20 chars).
        assert_eq!(ts.len(), 20, "unexpected timestamp shape: {ts}");
        assert!(ts.ends_with('Z'));
        assert_eq!(&ts[4..5], "-");
        assert_eq!(&ts[7..8], "-");
        assert_eq!(&ts[10..11], "T");
        assert!(ts.starts_with("20"), "expected 20xx year: {ts}");
    }
}

fn validate_scenario(scenario: &str) -> Result<(), ValidationError> {
    if VALID_SCENARIOS.contains(&scenario) {
        Ok(())
    } else {
        Err(ValidationError::new("invalid_scenario"))
    }
}

fn validate_severity(severity: &str) -> Result<(), ValidationError> {
    if ["low", "medium", "high", "critical"].contains(&severity) {
        Ok(())
    } else {
        Err(ValidationError::new("invalid_severity"))
    }
}

// ─── Enums (§2.2 serialization) ─────────────────────────────────────────────

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Verdict {
    Safe,
    Suspicious,
    Danger,
    Uncertain,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ScamCategory {
    Phishing,
    TaskJob,
    Impersonation,
    QrQuishing,
    InvestmentCrypto,
    RomanceSocial,
    /// LLM-side marker for "no scam category applies" (§2.5.1 schema uses
    /// `none`). Responses that must carry a real category map `None → Phishing`
    /// at the handler layer; this variant exists so LLM output parses and the
    /// analyze handler can detect off-topic input.
    #[serde(rename = "none")]
    None,
}

/// Triage severity. Serializes as `low|medium|high|critical`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Severity {
    Low,
    Medium,
    High,
    Critical,
}

impl Severity {
    pub fn as_str(self) -> &'static str {
        match self {
            Severity::Low => "low",
            Severity::Medium => "medium",
            Severity::High => "high",
            Severity::Critical => "critical",
        }
    }
}

// ─── Requests (§2.2) ─────────────────────────────────────────────────────────

#[derive(Debug, Clone, Deserialize, Validate)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct AnalyzeRequest {
    #[validate(length(min = 10, max = 2000, message = "text must be 10–2000 characters"))]
    pub text: String,
    // `#[serde(default)]`: the field is optional (§2.2); clients may omit it
    // entirely rather than sending an explicit null.
    #[serde(default)]
    #[validate(length(max = 500, message = "context must be at most 500 characters"))]
    pub context: Option<String>,
    /// Layer 1 (on-device RF) score from WASM, echoed back via `layer_scores`.
    /// Optional because the §2.2 model has no such field; §2.6's request shape
    /// carries it. Defaults when the client omits it.
    #[serde(default)]
    pub layer1_score: Option<u8>,
    /// Layer 3 (on-device RAG) score from WASM.
    #[serde(default)]
    pub layer3_score: Option<u8>,
    /// Pattern names matched by the WASM RAG matcher (§2.6 request shape).
    #[serde(default)]
    pub matched_patterns: Vec<String>,
}

#[derive(Debug, Clone, Deserialize, Validate)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct TriageRequest {
    #[validate(custom(function = "validate_scenario"))]
    pub scenario: String,
    #[validate(length(min = 0, max = 5, message = "answers must have at most 5 elements"))]
    pub answers: Vec<bool>,
    #[validate(range(min = 0, max = 4, message = "current_question_index must be 0–4"))]
    pub current_question_index: u8,
}

#[derive(Debug, Clone, Deserialize, Validate)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct PlanRequest {
    #[validate(custom(function = "validate_scenario"))]
    pub scenario: String,
    #[validate(nested)]
    pub triage_result: TriageResult,
}

/// Nested triage assessment inside `PlanRequest`.
#[derive(Debug, Clone, Deserialize, Validate)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct TriageResult {
    #[validate(custom(function = "validate_severity"))]
    pub severity: String,
    pub is_minor: bool,
    pub evidence_exists: bool,
    pub threat_active: bool,
    #[serde(default)]
    pub money_lost: Option<bool>,
}

// ─── Responses (§2.2) ────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AnalyzeResponse {
    pub score: u8,
    pub verdict: Verdict,
    pub confidence: u8,
    /// 2–4 sentences, plain English, from GPT-4o.
    pub explanation: String,
    pub red_flags: Vec<RedFlag>,
    /// Ordered list, 2–5 items.
    pub action_steps: Vec<String>,
    pub category: ScamCategory,
    pub layer_scores: LayerScores,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RedFlag {
    pub name: String,
    pub severity: String,
    pub explanation: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LayerScores {
    /// From WASM — sent by client, echoed back.
    pub on_device_rf: Option<u8>,
    /// From WASM — sent by client, echoed back.
    pub rag_match: Option<u8>,
    /// From GPT-4o — computed by backend.
    pub llm: u8,
    /// Weighted average: RF 40% + RAG 30% + LLM 30%.
    pub final_weighted: u8,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TriageResponse {
    pub is_complete: bool,
    /// Present only when `is_complete` is true.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub severity: Option<String>,
    /// Present only when `is_complete` is false.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub next_question: Option<TriageQuestion>,
    /// 0–100 percentage through the triage flow.
    pub progress: u8,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TriageQuestion {
    pub index: u8,
    pub text: String,
    pub yes_label: String,
    pub no_label: String,
    /// Triggers softer UI treatment for trauma-sensitive questions.
    pub is_sensitive: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanResponse {
    pub steps: Vec<ActionStep>,
    pub resources: Vec<Resource>,
    pub evidence_guide: String,
    /// True when `is_minor` is true in the triage result.
    pub show_take_it_down: bool,
    /// True when `is_minor` is false.
    pub show_stopncii: bool,
    /// Always included for sextortion/deepfake paths (§2.8 shape).
    pub crisis_lines: Vec<CrisisLine>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ActionStep {
    /// Display order (1-indexed).
    pub order: u8,
    pub text: String,
    /// "immediate" / "today" / "this_week".
    pub priority: String,
    pub detail: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Resource {
    pub name: String,
    pub url: String,
    pub description: String,
    /// "under_18" / "18_plus" / null.
    pub age_restricted: Option<String>,
}

/// Crisis helpline entry (§2.8 crisis_lines shape).
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CrisisLine {
    pub name: String,
    pub contact: String,
    pub url: String,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn analyze_request_validates_length() {
        let short = AnalyzeRequest {
            text: "too short".to_string(), // 9 chars < 10
            context: None,
            layer1_score: None,
            layer3_score: None,
            matched_patterns: vec![],
        };
        assert!(short.validate().is_err());

        let ok = AnalyzeRequest {
            text: "This is a long enough scam message to analyze.".to_string(),
            context: Some("WhatsApp".to_string()),
            layer1_score: Some(72),
            layer3_score: Some(65),
            matched_patterns: vec!["Upfront Fee Request".to_string()],
        };
        assert!(ok.validate().is_ok());
    }

    #[test]
    fn triage_request_scenario_allowlist() {
        let bad = TriageRequest {
            scenario: "unknown_scenario".to_string(),
            answers: vec![true],
            current_question_index: 0,
        };
        assert!(bad.validate().is_err());

        let ok = TriageRequest {
            scenario: "sextortion".to_string(),
            answers: vec![true, false],
            current_question_index: 1,
        };
        assert!(ok.validate().is_ok());

        let too_many = TriageRequest {
            scenario: "deepfake".to_string(),
            answers: vec![true; 6],
            current_question_index: 4,
        };
        assert!(too_many.validate().is_err());
    }

    #[test]
    fn plan_request_nested_validation() {
        let bad = PlanRequest {
            scenario: "money_sent".to_string(),
            triage_result: TriageResult {
                severity: "extreme".to_string(),
                is_minor: false,
                evidence_exists: true,
                threat_active: false,
                money_lost: None,
            },
        };
        assert!(bad.validate().is_err());

        let ok = PlanRequest {
            scenario: "money_sent".to_string(),
            triage_result: TriageResult {
                severity: "high".to_string(),
                is_minor: false,
                evidence_exists: true,
                threat_active: true,
                money_lost: Some(true),
            },
        };
        assert!(ok.validate().is_ok());
    }

    #[test]
    fn enum_serialization_snake_case() {
        let verdicts: Vec<String> = [
            Verdict::Safe,
            Verdict::Suspicious,
            Verdict::Danger,
            Verdict::Uncertain,
        ]
        .iter()
        .map(|v| serde_json::to_string(v).unwrap().trim_matches('"').to_string())
        .collect();
        assert_eq!(verdicts, ["safe", "suspicious", "danger", "uncertain"]);

        let categories: Vec<String> = [
            ScamCategory::Phishing,
            ScamCategory::TaskJob,
            ScamCategory::Impersonation,
            ScamCategory::QrQuishing,
            ScamCategory::InvestmentCrypto,
            ScamCategory::RomanceSocial,
        ]
        .iter()
        .map(|c| serde_json::to_string(c).unwrap().trim_matches('"').to_string())
        .collect();
        assert_eq!(
            categories,
            [
                "phishing",
                "task_job",
                "impersonation",
                "qr_quishing",
                "investment_crypto",
                "romance_social"
            ]
        );

        let severities: Vec<String> = [
            Severity::Low,
            Severity::Medium,
            Severity::High,
            Severity::Critical,
        ]
        .iter()
        .map(|s| serde_json::to_string(s).unwrap().trim_matches('"').to_string())
        .collect();
        assert_eq!(severities, ["low", "medium", "high", "critical"]);
    }

    #[test]
    fn analyze_request_camelcase_and_unknown_fields() {
        // camelCase wire format + §2.6 extra fields deserialize.
        let json = r#"{
            "text": "URGENT: Send $50 gift card now to claim your prize!",
            "context": "WhatsApp",
            "layer1Score": 80,
            "layer3Score": 70,
            "matchedPatterns": ["Upfront Fee"]
        }"#;
        let req: AnalyzeRequest = serde_json::from_str(json).unwrap();
        assert_eq!(req.layer1_score, Some(80));
        assert_eq!(req.matched_patterns, vec!["Upfront Fee".to_string()]);

        // deny_unknown_fields rejects parameter pollution.
        let bad = r#"{ "text": "a long enough scam message here", "admin": true }"#;
        assert!(serde_json::from_str::<AnalyzeRequest>(bad).is_err());
    }
}
