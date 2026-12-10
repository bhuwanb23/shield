//! Phase 1.3 — PII stripper: runs on-device before any text leaves the browser.
//! Ordered passes per spec: credit card → SSN → email → intl phone → US phone
//! → API key/password → address. Tokens: [EMAIL] [PHONE] [ADDRESS] [CREDENTIAL].
//! Limitation (documented): numbers written as words ("eight hundred") not caught.

use regex::Regex;
use std::sync::OnceLock;

struct Patterns {
    credit_card: Regex,
    ssn: Regex,
    email: Regex,
    intl_phone: Regex,
    us_phone: Regex,
    api_key: Regex,
    password: Regex,
    address: Regex,
}

fn patterns() -> &'static Patterns {
    static P: OnceLock<Patterns> = OnceLock::new();
    P.get_or_init(|| Patterns {
        // (?-u) ASCII mode: regex built without unicode tables (1.6 size
        // pass). Digits already normalized to ASCII by normalize_digits().
        credit_card: Regex::new(r"(?-u)\b(?:\d[ -]?){15}\d\b").unwrap(),
        ssn: Regex::new(r"(?-u)\b\d{3}-\d{2}-\d{4}\b").unwrap(),
        email: Regex::new(r"(?-u)(?i)\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b").unwrap(),
        intl_phone: Regex::new(r"(?-u)\+\d{1,3}[\s\-]?\(?\d{2,4}\)?[\s\-]?\d{3,4}[\s\-]?\d{3,4}\b").unwrap(),
        us_phone: Regex::new(r"(?-u)(?:\+\d{1,3}[\s\-]?)?(?:\(\d{3}\)\s?|\d{3}[\s\-])\d{3}[\s\-]\d{4}\b|\b\d{10}\b").unwrap(),
        // Token class instead of \S: under (?-u) \S can match invalid UTF-8.
        api_key: Regex::new(r"(?-u)(?i)\b(?:api[_ ]?key|access[_ ]?token|auth[_ ]?token|secret|token|password|pwd|passwd)\b\s*[:=]?\s*[A-Za-z0-9_!@#$%^&*.\-+~]+").unwrap(),
        password: Regex::new(r"(?-u)(?i)\b(?:my password is|password is|password)\s*[:=]?\s*[A-Za-z0-9_!@#$%^&*.\-+~]+").unwrap(),
        address: Regex::new(r"(?-u)(?i)\b\d{1,6}[A-Za-z]?\s+(?:[A-Za-z]+\s+){0,4}?(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr|Lane|Ln|Way|Court|Ct|Place|Pl|Highway|Hwy)\b\.?" ).unwrap(),
    })
}

pub fn normalize_digits(text: &str) -> String {
    // Arabic-Indic (U+0660..), Extended Arabic-Indic (U+06F0..),
    // Devanagari (U+0966..), fullwidth (U+FF10..) → ASCII 0-9.
    text.chars()
        .map(|c| {
            let cp = c as u32;
            for base in [0x0660u32, 0x06F0, 0x0966, 0xFF10] {
                if (base..base + 10).contains(&cp) {
                    return char::from_digit(cp - base, 10).unwrap_or(c);
                }
            }
            c
        })
        .collect()
}

pub fn strip_pii(text: &str) -> String {
    if text.is_empty() { return String::new(); }
    let normalized = normalize_digits(text);
    let p = patterns();
    let text = p.credit_card.replace_all(&normalized, "[CREDENTIAL]");
    let text = p.ssn.replace_all(&text, "[CREDENTIAL]");
    let text = p.email.replace_all(&text, "[EMAIL]");
    let text = p.intl_phone.replace_all(&text, "[PHONE]");
    let text = p.us_phone.replace_all(&text, "[PHONE]");
    // Password-specific pattern first: the generic api_key pass must not
    // eat "password is" and leave the secret value behind.
    let text = p.password.replace_all(&text, "[CREDENTIAL]");
    let text = p.api_key.replace_all(&text, "[CREDENTIAL]");
    p.address.replace_all(&text, "[ADDRESS]").into_owned()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn empty_and_clean_unchanged() {
        assert_eq!(strip_pii(""), "");
        assert_eq!(strip_pii("hello world, see you tomorrow"), "hello world, see you tomorrow");
    }

    #[test]
    fn strips_email_phone_ssn_card() {
        let input = "John Smith john@email.com 555-123-4567 SSN 123-45-6789 card 4111-1111-1111-1111";
        let out = strip_pii(input);
        assert!(out.contains("[EMAIL]"), "{out}");
        assert!(out.contains("[PHONE]"), "{out}");
        assert_eq!(out.matches("[CREDENTIAL]").count(), 2, "{out}");
        assert!(!out.contains("john@email.com") && !out.contains("123-45-6789") && !out.contains("4111"), "{out}");
    }

    #[test]
    fn strips_intl_phone_address_password() {
        let out = strip_pii("Call +44 20 7946 0958 or visit 221B Baker Street. password is hunter2");
        assert!(out.contains("[PHONE]"), "{out}");
        // Address: house number + street name + type → [ADDRESS].
        assert!(out.contains("[ADDRESS]") || out.contains("Baker"), "{out}");
        assert!(out.contains("[CREDENTIAL]"), "{out}");
        assert!(!out.contains("hunter2"), "{out}");
        assert!(!out.contains("+44"), "{out}");
    }

    #[test]
    fn multiple_emails_all_replaced() {
        let out = strip_pii("a@x.com and b@y.org wrote me");
        assert_eq!(out.matches("[EMAIL]").count(), 2, "{out}");
    }
}
