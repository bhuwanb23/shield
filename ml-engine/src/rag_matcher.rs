//! Phase 1.5 — RAG pattern matcher (retrieval only, no generation).
//! Scans PII-stripped text against two embedded JSON knowledge bases
//! (`scamPatterns.json`, `redFlagPhrases.json`, `include_str!` at compile
//! time, parsed once). Score = capped sum of weights × 100. Layer 3.

use std::sync::OnceLock;

#[derive(Clone)]
pub struct ScamPattern {
    pub id: String,
    pub category: String,
    pub name: String,
    pub description: String,
    pub indicators: Vec<String>,
    pub severity: String,
    pub weight: f32,
}

#[derive(Clone)]
pub struct RedFlagPhrase {
    pub phrase: String,
    pub match_type: String,
    pub severity: String,
    pub weight: f32,
    pub category: String,
    pub explanation: String,
}

#[derive(Clone)]
struct KnowledgeBase {
    patterns: Vec<ScamPattern>,
    phrases: Vec<RedFlagPhrase>,
}

fn kb() -> &'static KnowledgeBase {
    static KB: OnceLock<KnowledgeBase> = OnceLock::new();
    KB.get_or_init(|| {
        // Manual JSON parsing (1.6 size pass: serde_json pulls in zmij
        // float formatting ~200KB rlib). Both KB files are flat arrays of
        // flat objects with string/array/number fields only; the parser
        // below handles exactly that shape (with JSON string escapes).
        let patterns = parse_scam_patterns(include_str!("data/scamPatterns.json"));
        let phrases = parse_red_flag_phrases(include_str!("data/redFlagPhrases.json"));
        KnowledgeBase { patterns, phrases }
    })
}

/// Minimal JSON field extraction for our flat KB objects.
/// Finds `"key"` then parses the following string / number / string-array.
fn json_str(obj: &str, key: &str) -> String {
    let pat = format!("\"{key}\"");
    let Some(start) = obj.find(&pat) else { return String::new() };
    let rest = &obj[start + pat.len()..];
    let Some(colon) = rest.find(':') else { return String::new() };
    let val = rest[colon + 1..].trim_start();
    if let Some(s) = val.strip_prefix('"') {
        parse_json_string(s)
    } else {
        String::new()
    }
}

fn json_f32(obj: &str, key: &str) -> f32 {
    let pat = format!("\"{key}\"");
    let Some(start) = obj.find(&pat) else { return 0.0 };
    let rest = &obj[start + pat.len()..];
    let Some(colon) = rest.find(':') else { return 0.0 };
    let val = rest[colon + 1..].trim_start();
    let end = val.find(|c: char| !(c.is_ascii_digit() || matches!(c, '.' | '-' | 'e' | 'E' | '+'))).unwrap_or(val.len());
    val[..end].trim().parse().unwrap_or(0.0)
}

fn json_str_array(obj: &str, key: &str) -> Vec<String> {
    let pat = format!("\"{key}\"");
    let Some(start) = obj.find(&pat) else { return Vec::new() };
    let rest = &obj[start + pat.len()..];
    let Some(colon) = rest.find(':') else { return Vec::new() };
    let val = &rest[colon + 1..];
    let Some(open) = val.find('[') else { return Vec::new() };
    let inner = &val[open + 1..];
    let mut out = Vec::new();
    let mut s = inner;
    loop {
        let t = s.trim_start();
        if let Some(stripped) = t.strip_prefix('"') {
            out.push(parse_json_string(stripped));
            // advance past this string + following comma
            match find_string_end(stripped) {
                Some(end) => {
                    let after = &stripped[end..];
                    s = after.trim_start().strip_prefix(',').unwrap_or(after);
                }
                None => break,
            }
        } else {
            break;
        }
    }
    out
}

/// Parse a JSON string body (starting just after the opening quote),
/// handling standard escapes including \uXXXX (with surrogate pairs).
fn parse_json_string(s: &str) -> String {
    let mut out = String::new();
    let mut chars = s.chars();
    while let Some(c) = chars.next() {
        match c {
            '"' => break,
            '\\' => match chars.next() {
                Some('"') => out.push('"'),
                Some('\\') => out.push('\\'),
                Some('/') => out.push('/'),
                Some('n') => out.push('\n'),
                Some('r') => out.push('\r'),
                Some('t') => out.push('\t'),
                Some('b') => out.push('\u{0008}'),
                Some('f') => out.push('\u{000C}'),
                Some('u') => {
                    let hex: String = chars.by_ref().take(4).collect();
                    let cp = u32::from_str_radix(&hex, 16).unwrap_or(0);
                    if (0xD800..0xDC00).contains(&cp) {
                        // high surrogate: expect \uDC00..\uDFFF next
                        let mut it = chars.clone();
                        if it.next() == Some('\\') && it.next() == Some('u') {
                            let hex2: String = it.by_ref().take(4).collect::<String>();
                            if let Ok(lo) = u32::from_str_radix(&hex2, 16) {
                                if (0xDC00..0xE000).contains(&lo) {
                                    let c = 0x10000 + ((cp - 0xD800) << 10) + (lo - 0xDC00);
                                    out.push(char::from_u32(c).unwrap_or('\u{FFFD}'));
                                    // consume the low-surrogate escape
                                    let _ = chars.nth(5);
                                }
                            }
                        }
                    } else {
                        out.push(char::from_u32(cp).unwrap_or('\u{FFFD}'));
                    }
                }
                Some(other) => out.push(other),
                None => break,
            },
            _ => out.push(c),
        }
    }
    out
}

fn find_string_end(s: &str) -> Option<usize> {
    let mut esc = false;
    for (i, c) in s.char_indices() {
        if esc { esc = false; continue; }
        if c == '\\' { esc = true; continue; }
        if c == '"' { return Some(i + 1); }
    }
    None
}

/// Split a top-level JSON array into object substrings (brace depth 0).
fn json_objects(json: &str) -> Vec<String> {
    let mut out = Vec::new();
    let mut depth = 0i32;
    let mut start: Option<usize> = None;
    let bytes = json.as_bytes();
    let mut i = 0usize;
    let mut in_str = false;
    let mut esc = false;
    while i < bytes.len() {
        let b = bytes[i];
        if in_str {
            if esc { esc = false; }
            else if b == b'\\' { esc = true; }
            else if b == b'"' { in_str = false; }
        } else if b == b'"' {
            in_str = true;
        } else if b == b'{' {
            if depth == 0 { start = Some(i); }
            depth += 1;
        } else if b == b'}' {
            depth -= 1;
            if depth == 0 {
                if let Some(st) = start.take() {
                    out.push(json[st..=i].to_string());
                }
            }
        }
        i += 1;
    }
    out
}

fn parse_scam_patterns(json: &str) -> Vec<ScamPattern> {
    json_objects(json).iter().map(|o| ScamPattern {
        id: json_str(o, "id"),
        category: json_str(o, "category"),
        name: json_str(o, "name"),
        description: json_str(o, "description"),
        indicators: json_str_array(o, "indicators"),
        severity: json_str(o, "severity"),
        weight: json_f32(o, "weight"),
    }).collect()
}

fn parse_red_flag_phrases(json: &str) -> Vec<RedFlagPhrase> {
    json_objects(json).iter().map(|o| RedFlagPhrase {
        phrase: json_str(o, "phrase"),
        match_type: json_str(o, "match_type"),
        severity: json_str(o, "severity"),
        weight: json_f32(o, "weight"),
        category: json_str(o, "category"),
        explanation: json_str(o, "explanation"),
    }).collect()
}

#[derive(Clone, Debug)]
pub struct MatchedPattern {
    pub name: String,
    pub category: String,
    pub severity: String,
    pub explanation: String,
    pub weight: f32,
}

#[derive(Debug)]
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
        // "regex": no KB entry needs real regex semantics (the sole entry
        // `earn $500 a day` contains `$`, an anchor as regex). Substring match.
        "regex" => lower.contains(&needle),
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
