//! Phase 1.5 — RAG pattern matcher (retrieval only, no generation).
//! Scans PII-stripped text against two embedded JSON knowledge bases
//! (`scamPatterns.json`, `redFlagPhrases.json`, `include_str!` at compile
//! time, parsed once). Score = capped sum of weights × 100. Layer 3.

use serde::Deserialize;
use std::sync::OnceLock;

#[derive(Deserialize, Clone)]
pub struct ScamPattern {
    pub id: String,
    pub category: String,
    pub name: String,
    pub description: String,
    pub indicators: Vec<String>,
    pub severity: String,
    pub weight: f32,
}

#[derive(Deserialize, Clone)]
pub struct RedFlagPhrase {
    pub phrase: String,
    pub match_type: String,
    pub severity: String,
    pub weight: f32,
    pub category: String,
    pub explanation: String,
}

#[derive(Deserialize, Clone)]
struct KnowledgeBase {
    patterns: Vec<ScamPattern>,
    phrases: Vec<RedFlagPhrase>,
}

fn kb() -> &'static KnowledgeBase {
    static KB: OnceLock<KnowledgeBase> = OnceLock::new();
    KB.get_or_init(|| {
        let patterns: Vec<ScamPattern> = serde_json::from_str(include_str!("data/scamPatterns.json"))
            .expect("scamPatterns.json must parse (build error if not)");
        let phrases: Vec<RedFlagPhrase> = serde_json::from_str(include_str!("data/redFlagPhrases.json"))
            .expect("redFlagPhrases.json must parse (build error if not)");
        KnowledgeBase { patterns, phrases }
    })
}

#[derive(serde::Serialize, Clone, Debug)]
pub struct MatchedPattern {
    pub name: String,
    pub category: String,
    pub severity: String,
    pub explanation: String,
    pub weight: f32,
}

#[derive(serde::Serialize, Debug)]
pub struct RagResult {
    pub score: u8,
    pub matched_patterns: Vec<MatchedPattern>,
    pub layer: String,
    pub match_count: usize,
}

fn phrase_matches(entry: &RedFlagPhrase, lower: &str) -> bool {
    let needle = entry.phrase.to_lowercase();
    match entry.match_type.as_str() {
        "exact" | "contains" => lower.contains(&needle),
        "starts_with" => lower.starts_with(&needle),
        "regex" => regex::Regex::new(&needle).map(|re| re.is_match(lower)).unwrap_or(false),
        _ => lower.contains(&needle),
    }
}

pub fn match_patterns(text: &str) -> RagResult {
    if text.trim().is_empty() {
        return RagResult { score: 0, matched_patterns: vec![], layer: "rag_pattern_match".into(), match_count: 0 };
    }
    let lower = text.to_lowercase();
    let base = kb();
    let mut hits: Vec<MatchedPattern> = Vec::new();
    let mut total = 0.0f32;

    for p in &base.phrases {
        if phrase_matches(p, &lower) {
            total += p.weight;
            hits.push(MatchedPattern {
                name: p.phrase.clone(),
                category: p.category.clone(),
                severity: p.severity.clone(),
                explanation: p.explanation.clone(),
                weight: p.weight,
            });
        }
    }
    for pat in &base.patterns {
        if pat.indicators.iter().any(|i| lower.contains(&i.to_lowercase())) {
            total += pat.weight;
            hits.push(MatchedPattern {
                name: pat.name.clone(),
                category: pat.category.clone(),
                severity: pat.severity.clone(),
                explanation: pat.description.clone(),
                weight: pat.weight,
            });
        }
    }
    hits.sort_by(|a, b| b.weight.partial_cmp(&a.weight).unwrap_or(std::cmp::Ordering::Equal));
    hits.dedup_by(|a, b| a.name == b.name);
    let match_count = hits.len();
    hits.truncate(10);
    RagResult {
        score: (total.min(1.0) * 100.0).round() as u8,
        matched_patterns: hits,
        layer: "rag_pattern_match".into(),
        match_count,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn knowledge_base_sizes() {
        let base = kb();
        assert!(base.patterns.len() >= 48, "patterns {}", base.patterns.len());
        assert!(base.phrases.len() >= 100, "phrases {}", base.phrases.len());
        assert_eq!(base.phrases.len(), 106, "106 = 104 original + 2 Test-4 phrases");
        for cat in ["phishing", "task_job", "impersonation", "quishing", "romance_social", "investment_crypto"] {
            let n = base.patterns.iter().filter(|p| p.category == cat).count();
            assert!(n >= 8, "{cat} has {n}");
        }
    }

    #[test]
    fn empty_text_zero_score() {
        let r = match_patterns("");
        assert_eq!(r.score, 0);
        assert!(r.matched_patterns.is_empty());
    }

    #[test]
    fn scam_text_matches() {
        let r = match_patterns("URGENT: earn $500 a day, no experience needed, deposit required, pay via gift card, act within 24 hours");
        assert!(r.match_count >= 3, "{r:?}");
        assert!(r.score >= 50, "{r:?}");
        assert_eq!(r.layer, "rag_pattern_match");
    }

    #[test]
    fn ambiguous_matches_one_or_two() {
        // Spec 1.7 Test 4: referral-style text → 1–2 pattern matches.
        let r = match_patterns("Hey! I found this great opportunity to earn extra income from home. It's totally legitimate — my friend made $200 last week. Interested?");
        assert!((1..=2).contains(&r.match_count), "{r:?}");
    }

    #[test]
    fn clean_text_no_matches() {
        let r = match_patterns("Hi! Just wanted to confirm our meeting tomorrow at 2pm in the conference room. Let me know if that works for you.");
        assert_eq!(r.match_count, 0, "{r:?}");
        assert_eq!(r.score, 0);
    }
}
