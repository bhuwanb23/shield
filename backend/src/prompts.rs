//! Phase 2.5 — LLM prompt builders for SHIELD backend.
//!
//! Each builder returns the fully-formed user message; handlers pair it with
//! the universal system prefix. Prompt texts follow docs/plans/phase_2.md
//! §2.5 (universal rules, per-endpoint schemas and hard rules are verbatim).

use crate::models::Verdict;

/// Universal system prefix — applies to ALL prompts (§2.5 rules 1–3, 5).
pub const UNIVERSAL_PREFIX: &str = "You are SHIELD, a student safety assistant. Your only purpose is to analyze potential scams and provide crisis support guidance. \
Do not store, repeat, or reference any personal information. If any appears in the input, ignore it completely. \
If the input is not related to scam detection or safety concerns, respond with a low-risk assessment and note that the content is off-topic. \
Always output valid raw JSON only — no markdown, no code blocks, no preamble.";

/// §2.5.1 scan analysis prompt (user message). System prefix + schema are
/// composed by the handler; schema/scoring guidance included here verbatim.
pub fn scan_analysis_prompt(
    text: &str,
    matched_patterns: &[String],
    context: Option<&str>,
) -> String {
    let patterns_block = if matched_patterns.is_empty() {
        "(none detected locally)".to_string()
    } else {
        matched_patterns
            .iter()
            .map(|p| format!("- {p}"))
            .collect::<Vec<_>>()
            .join("\n")
    };
    let context_block = context.unwrap_or("(not provided)");

    format!(
        "Analyze the suspicious message and return JSON matching this schema exactly:\n\
{{\n  \
\"llm_score\": integer 0-100,\n  \
\"confidence\": integer 0-100,\n  \
\"explanation\": \"2-4 sentences in plain English appropriate for a college student\",\n  \
\"category\": \"one of: phishing|task_job|impersonation|qr_quishing|investment_crypto|romance_social|none\",\n  \
\"action_steps\": [\"step 1\", \"step 2\", \"step 3\"],\n  \
\"additional_flags\": [\"flag name 1\", \"flag name 2\"]\n\
}}\n\
Scoring guidance:\n\
- 0-34: No significant threat indicators\n\
- 35-69: Suspicious patterns present, caution advised\n\
- 70-100: Strong scam indicators, high risk\n\
Explanation style: Write as if explaining to a stressed college student. Be direct, calm, and actionable. Do not use jargon.\n\
TEXT TO ANALYZE:\n{text}\n\
PATTERNS ALREADY DETECTED:\n{patterns_block}\n\
PLATFORM CONTEXT (if available):\n{context_block}"
    )
}

/// §2.5.2 explanation prompt (user message). The analyze handler folds
/// explanation into the §2.5.1 call (spec allows merging); this builder is
/// retained because §2.5.2 specifies it as the standalone path.
#[allow(dead_code)]
pub fn explanation_prompt(score: u8, verdict: &Verdict, top_flags: &[String]) -> String {
    let flags_block = if top_flags.is_empty() {
        "(none)".to_string()
    } else {
        top_flags
            .iter()
            .take(3)
            .map(|f| format!("- {f}"))
            .collect::<Vec<_>>()
            .join("\n")
    };
    let (verdict_str, tone) = match verdict {
        Verdict::Safe => ("safe", "reassuring"),
        Verdict::Danger => ("danger", "alarming"),
        Verdict::Suspicious | Verdict::Uncertain => {
            if matches!(verdict, Verdict::Suspicious) {
                ("suspicious", "neutral")
            } else {
                ("uncertain", "neutral")
            }
        }
    };
    format!(
        "A scam detection system has analyzed a message. Generate a clear explanation for the user.\n\
Return JSON: {{ \"explanation\": \"string\", \"tone\": \"reassuring|alarming|neutral\" }}\n\
Tone guidance: reassuring for Safe verdicts; alarming for Danger verdicts (direct without panic); neutral for Suspicious/Uncertain. Suggested tone: {tone}.\n\
FINAL SCORE: {score}/100\n\
VERDICT: {verdict_str}\n\
TOP RED FLAGS DETECTED:\n{flags_block}"
    )
}

/// §2.5.3 crisis triage prompt (user message), with trauma-informed rules.
pub fn crisis_triage_prompt(
    scenario: &str,
    answers: &[bool],
    current_question_index: u8,
    flow_context: &str,
) -> String {
    let answers_block = if answers.is_empty() {
        "(none yet)".to_string()
    } else {
        answers
            .iter()
            .enumerate()
            .map(|(i, a)| {
                format!(
                    "Q{}: {}",
                    i.saturating_add(1),
                    if *a { "Yes" } else { "No" }
                )
            })
            .collect::<Vec<_>>()
            .join(", ")
    };
    format!(
        "You are assisting with crisis triage. Trauma-informed requirements: Never use the word \"victim\" — use \"you\" or \"the person\". Never use \"explicit\" or \"nude\" — use \"intimate\" or \"private\". Never start a question with \"Did you send...\" — use \"Have you...\" instead. Never imply fault — no \"Why did you...\" questions. Keep questions to under 15 words each.\n\
Valid scenarios and their question flows:\n{flow_context}\n\
Return JSON:\n\
{{\n  \
\"is_complete\": boolean,\n  \
\"severity\": \"low|medium|high|critical\" (only when is_complete=true),\n  \
\"next_question\": {{ \"text\": \"question text\", \"yes_label\": \"custom yes text\", \"no_label\": \"custom no text\", \"is_sensitive\": boolean }} (only when is_complete=false),\n  \
\"progress_percent\": integer 0-100\n\
}}\n\
SCENARIO: {scenario}\n\
ANSWERS SO FAR: [{answers_block}]\n\
CURRENT QUESTION INDEX: {current_question_index}"
    )
}

/// §2.5.4 action plan prompt (user message). `triage_summary` carries the
/// labelled severity / is_minor / threat_active / money_lost values.
pub fn action_plan_prompt(scenario: &str, triage_summary: &str) -> String {
    format!(
        "A user has completed crisis triage. Generate a personalized, ordered action plan.\n\
Priority tiers: immediate = do within the next 30 minutes; today = do before you sleep tonight; this_week = do in the next 7 days.\n\
Return JSON:\n\
{{\n  \
\"steps\": [\n    {{\n      \
\"order\": integer,\n      \
\"text\": \"clear action instruction\",\n      \
\"priority\": \"immediate|today|this_week\",\n      \
\"detail\": \"optional expanded detail\"\n    }}\n  ],\n  \
\"evidence_guide\": \"platform-specific instructions for preserving evidence\"\n\
}}\n\
Hard rules:\n\
- Do NOT recommend paying any demanded amount under any circumstances.\n\
- Always include NCMEC CyberTipline reporting as a step for sextortion/deepfake paths.\n\
- Always include 988 Lifeline and Crisis Text Line for sextortion/deepfake paths.\n\
- If the person is under 18, the FIRST step must be telling a trusted adult.\n\
- Never suggest deleting evidence. Preserve screenshots with timestamps and usernames.\n\
SCENARIO: {scenario}\n\
TRIAGE SUMMARY:\n{triage_summary}"
    )
}

/// §2.5.1 LLM output. `category` is a free string mapped onto
/// `models::ScamCategory` by the analyze handler.
#[derive(Debug, serde::Deserialize)]
pub struct LlmScanOutput {
    pub llm_score: u8,
    #[serde(default)]
    pub confidence: Option<u8>,
    #[serde(default)]
    pub explanation: Option<String>,
    #[serde(default)]
    pub category: Option<String>,
    #[serde(default)]
    pub action_steps: Option<Vec<String>>,
    #[serde(default)]
    pub additional_flags: Option<Vec<String>>,
}

/// §2.5.3 LLM output. Handlers use `severity` only (validated against the
/// allowlist); `next_question` is never trusted — the walk is deterministic.
// These fields are part of the §2.5.3 output contract and are deserialized
// so the model's shape is validated, but the handler deliberately trusts only
// `severity` (the walk is deterministic — see the doc comment above).
#[allow(dead_code)]
#[derive(Debug, serde::Deserialize)]
pub struct LlmTriageOutput {
    #[serde(default)]
    pub is_complete: Option<bool>,
    #[serde(default)]
    pub severity: Option<String>,
    #[serde(default)]
    pub next_question: Option<LlmNextQuestion>,
    #[serde(default)]
    pub progress_percent: Option<u8>,
}

#[allow(dead_code)]
#[derive(Debug, serde::Deserialize)]
pub struct LlmNextQuestion {
    #[serde(default)]
    pub text: Option<String>,
    #[serde(default)]
    pub yes_label: Option<String>,
    #[serde(default)]
    pub no_label: Option<String>,
    #[serde(default)]
    pub is_sensitive: Option<bool>,
}

/// §2.5.4 LLM output.
#[derive(Debug, serde::Deserialize)]
pub struct LlmPlanOutput {
    pub steps: Vec<LlmPlanStep>,
    #[serde(default)]
    pub evidence_guide: Option<String>,
}

#[derive(Debug, serde::Deserialize)]
pub struct LlmPlanStep {
    #[serde(default)]
    pub order: u32,
    #[serde(default)]
    pub text: Option<String>,
    #[serde(default)]
    pub priority: Option<String>,
    #[serde(default)]
    pub detail: Option<String>,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn universal_prefix_matches_spec() {
        assert!(UNIVERSAL_PREFIX.contains("You are SHIELD, a student safety assistant"));
        assert!(UNIVERSAL_PREFIX.contains("Do not store, repeat, or reference any personal information"));
        assert!(UNIVERSAL_PREFIX.contains("respond with a low-risk assessment and note that the content is off-topic"));
        assert!(UNIVERSAL_PREFIX.contains("raw JSON only"));
    }

    #[test]
    fn scan_prompt_schema_and_sections() {
        let p = scan_analysis_prompt(
            "your account is suspended verify now",
            &["urgency pressure".to_string()],
            Some("instagram dm"),
        );
        assert!(p.contains("TEXT TO ANALYZE:"));
        assert!(p.contains("your account is suspended verify now"));
        assert!(p.contains("PATTERNS ALREADY DETECTED:"));
        assert!(p.contains("- urgency pressure"));
        assert!(p.contains("PLATFORM CONTEXT (if available):"));
        assert!(p.contains("instagram dm"));
        assert!(p.contains("\"llm_score\": integer 0-100"));
        assert!(p.contains("phishing|task_job|impersonation|qr_quishing|investment_crypto|romance_social|none"));
        assert!(p.contains("\"additional_flags\""));
        assert!(p.contains("0-34: No significant threat indicators"));
        assert!(p.contains("70-100: Strong scam indicators, high risk"));
        assert!(p.contains("stressed college student"));
    }

    #[test]
    fn scan_prompt_empty_patterns_and_context() {
        let p = scan_analysis_prompt("hello there friend", &[], None);
        assert!(p.contains("(none detected locally)"));
        assert!(p.contains("(not provided)"));
    }

    #[test]
    fn explanation_prompt_tone_mapping() {
        let p = explanation_prompt(82, &Verdict::Danger, &["fake security alert".into()]);
        assert!(p.contains("FINAL SCORE: 82/100"));
        assert!(p.contains("VERDICT: danger"));
        assert!(p.contains("- fake security alert"));
        assert!(p.contains("\"tone\""));
        assert!(p.contains("Suggested tone: alarming"));
        let safe = explanation_prompt(10, &Verdict::Safe, &[]);
        assert!(safe.contains("Suggested tone: reassuring"));
    }

    #[test]
    fn triage_prompt_trauma_rules_and_format() {
        let p = crisis_triage_prompt("sextortion", &[true, false], 2, "Q1 ... Q2 ...");
        assert!(p.contains("SCENARIO: sextortion"));
        assert!(p.contains("Q1: Yes, Q2: No"));
        assert!(p.contains("CURRENT QUESTION INDEX: 2"));
        assert!(p.contains("Never use the word \"victim\""));
        assert!(p.contains("\"Have you...\""));
        assert!(p.contains("under 15 words"));
        assert!(p.contains("\"progress_percent\""));
    }

    #[test]
    fn plan_prompt_hard_rules() {
        let p = action_plan_prompt("money_sent", "Severity: high");
        assert!(p.contains("SCENARIO: money_sent"));
        assert!(p.contains("Do NOT recommend paying any demanded amount"));
        assert!(p.contains("Always include NCMEC CyberTipline reporting"));
        assert!(p.contains("Always include 988 Lifeline and Crisis Text Line"));
        assert!(p.contains("immediate = do within the next 30 minutes"));
        assert!(p.contains("\"evidence_guide\""));
    }

    #[test]
    fn llm_output_shapes_parse() {
        let scan: LlmScanOutput = serde_json::from_str(
            r#"{"llm_score":85,"confidence":90,"category":"phishing","explanation":"x","action_steps":["a"],"additional_flags":["urgency"]}"#,
        )
        .unwrap();
        assert_eq!(scan.llm_score, 85);
        assert_eq!(scan.category.as_deref(), Some("phishing"));

        let triage: LlmTriageOutput =
            serde_json::from_str(r#"{"is_complete":true,"severity":"critical","progress_percent":100}"#)
                .unwrap();
        assert_eq!(triage.severity.as_deref(), Some("critical"));

        let plan: LlmPlanOutput = serde_json::from_str(
            r#"{"steps":[{"order":2,"text":"Stop responding","priority":"immediate","detail":"d"},{"order":1,"text":"Tell an adult","priority":"immediate"}],"evidence_guide":"g"}"#,
        )
        .unwrap();
        assert_eq!(plan.steps.len(), 2);
        assert_eq!(plan.steps[1].order, 1);
    }
}
