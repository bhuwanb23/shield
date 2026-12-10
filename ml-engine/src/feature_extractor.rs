//! Phase 1.2 — feature extractor: raw text → 9-float vector (all 0.0–1.0).
//! Index order: 0 token_count(/100), 1 url_count(/10), 2 urgency, 3 money,
//! 4 caps_ratio, 5 emoji_count(/10), 6 sentence-length variance,
//! 7 external_link_ratio, 8 threat. Deterministic. See docs/plans/phase_1.md 1.2.

const MAX_CHARS: usize = 2000;
const URGENCY: &[&str] = &[
    "act now", "urgent", "immediately", "expires", "limited time", "last chance",
    "today only", "respond now", "don't wait", "deadline", "hurry", "asap",
    "right now", "within 24 hours", "within 48 hours", "time sensitive",
    "before it's too late", "final notice", "final warning",
];
const MONEY: &[&str] = &[
    "$", "usd", "dollars", "euros", "pounds", "payment", "pay", "earn", "income",
    "salary", "deposit", "fee", "transfer", "wire", "crypto", "bitcoin", "ethereum",
    "usdt", "paypal", "cashapp", "venmo", "zelle", "gift card", "amazon card",
    "itunes card", "investment", "profit", "returns", "commission", "bonus",
];
const THREAT: &[&str] = &[
    "suspended", "terminated", "blocked", "arrested", "legal action", "lawsuit",
    "court", "penalty", "fine", "violation", "compromised", "hacked",
    "unauthorized", "verify immediately", "confirm identity", "your account",
    "your information", "failure to comply",
];
const URL_MARKERS: &[&str] = &["http", "https", "bit.ly", "tinyurl", "www.", ".com", ".net", ".org", ".io", ".co"];

fn cap01(v: f32) -> f32 {
    if v.is_nan() || v < 0.0 { 0.0 } else if v > 1.0 { 1.0 } else { v }
}

pub fn extract_features(text: &str) -> Vec<f32> {
    let truncated: String = text.chars().take(MAX_CHARS).collect();
    let lower = truncated.to_lowercase();
    let tokens: Vec<&str> = lower.split_whitespace().collect();
    let token_count = tokens.len() as f32;
    if token_count == 0.0 {
        return vec![0.0; 9];
    }
    let ratio = |phrases: &[&str]| -> f32 {
        let hits: usize = phrases.iter().map(|p| lower.matches(p).count()).sum();
        cap01(hits as f32 / token_count)
    };
    let url_count = tokens.iter().filter(|t| URL_MARKERS.iter().any(|m| t.contains(m))).count() as f32;
    let alpha: u32 = truncated.chars().filter(|c| c.is_alphabetic()).count() as u32;
    let upper: u32 = truncated.chars().filter(|c| c.is_uppercase()).count() as u32;
    let caps_ratio = if alpha == 0 { 0.0 } else { cap01(upper as f32 / alpha as f32) };
    let emoji = truncated.chars().filter(|c| {
        let cp = *c as u32;
        (0x1F600..=0x1F64F).contains(&cp) || (0x1F300..=0x1F5FF).contains(&cp)
            || (0x1F680..=0x1F6FF).contains(&cp) || (0x2600..=0x26FF).contains(&cp)
            || (0x2700..=0x27BF).contains(&cp)
    }).count() as f32;
    let lens: Vec<f32> = truncated.split(['.', '!', '?']).map(|s| s.trim().len() as f32).filter(|l| *l > 0.0).collect();
    let variance_norm = if lens.len() < 2 {
        0.0
    } else {
        let mean = lens.iter().sum::<f32>() / lens.len() as f32;
        let var = lens.iter().map(|l| (l - mean).powi(2)).sum::<f32>() / lens.len() as f32;
        cap01(var.sqrt() / 100.0)
    };
    vec![
        cap01(token_count / 100.0),
        cap01(url_count / 10.0),
        ratio(URGENCY),
        ratio(MONEY),
        caps_ratio,
        cap01(emoji / 10.0),
        variance_norm,
        cap01(url_count / token_count),
        ratio(THREAT),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn empty_text_zero_vector() {
        assert_eq!(extract_features(""), vec![0.0; 9]);
        assert_eq!(extract_features("   ").len(), 9);
    }

    #[test]
    fn all_values_in_range_and_deterministic() {
        let t = "URGENT!!! Act now, earn $500/day. Visit bit.ly/x9 LIMITED TIME 💰🎉";
        let a = extract_features(t);
        assert_eq!(a.len(), 9);
        assert!(a.iter().all(|v| (0.0..=1.0).contains(v)));
        assert_eq!(a, extract_features(t));
    }

    #[test]
    fn scam_text_scores_high_on_risk_features() {
        let scam = "URGENT: You have been selected! Earn $800/day, no experience needed. Send $50 training fee via gift card. ACT NOW! Click: bit.ly/job123";
        let f = extract_features(scam);
        assert!(f[2] > 0.0, "urgency {f:?}");
        assert!(f[3] > 0.05, "money {f:?}");
        assert!(f[1] > 0.0, "url {f:?}");
        assert!(f[4] > 0.03, "caps {f:?}");
    }

    #[test]
    fn clean_text_scores_low() {
        let f = extract_features("Hi! Just wanted to confirm our meeting tomorrow at 2pm in the conference room. Let me know if that works for you.");
        assert!(f[2] < 0.05 && f[3] < 0.05 && f[8] < 0.05, "{f:?}");
    }

    #[test]
    fn long_text_truncated_not_panic() {
        let long = "word ".repeat(1000);
        assert_eq!(extract_features(&long).len(), 9);
    }
}
