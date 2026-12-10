/**
 * Phase 7 §7.2 — popup PII stripping without WASM.
 *
 * The extension runs API-only (no WASM), but the backend's `pii_guard`
 * rejects requests that still contain PII. So the popup strips locally with
 * the same pattern families as `ml-engine/src/pii_stripper.rs` before sending.
 * This is a privacy feature, not a formatting nicety: nothing identifiable
 * should leave the browser.
 *
 * Order matters — most specific patterns run first so a credit-card number is
 * not partially eaten by the phone matcher.
 */

interface Rule {
  pattern: RegExp;
  replacement: string;
}

const RULES: readonly Rule[] = [
  { pattern: /\b(?:\d[ -]?){15}\d\b/g, replacement: "[CREDENTIAL]" },
  { pattern: /\b\d{3}-\d{2}-\d{4}\b/g, replacement: "[CREDENTIAL]" },
  {
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/gi,
    replacement: "[EMAIL]",
  },
  {
    // The connector group must include "is"/"are": without it the value
    // matcher stops at the verb and leaves the actual secret in the text
    // ("my password is hunter2" → "my [CREDENTIAL] hunter2").
    pattern:
      /\b(?:api[ _]?key|access[ _]?token|auth[ _]?token|secret|token|password|pwd|passwd)\b\s*(?:[:=]|is|are)?\s*[A-Za-z0-9_!@#$%^&*.\-+~]{3,}/gi,
    replacement: "[CREDENTIAL]",
  },
  {
    pattern:
      /\b\d{1,6}[A-Za-z]?\s+(?:[A-Za-z]+\s+){0,4}?(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr|Lane|Ln|Way|Court|Ct|Place|Pl|Highway|Hwy)\b\.?/gi,
    replacement: "[ADDRESS]",
  },
  {
    pattern: /\+\d{1,3}[\s-]?\(?\d{2,4}\)?[\s-]?\d{3,4}[\s-]?\d{3,4}\b/g,
    replacement: "[PHONE]",
  },
  {
    pattern: /(?:\+\d{1,3}[\s-]?)?(?:\(\d{3}\)\s?|\d{3}[\s-])\d{3}[\s-]\d{4}\b|\b\d{10}\b/g,
    replacement: "[PHONE]",
  },
];

/** Replace every detected PII token with its bracketed placeholder. */
export function stripPii(text: string): string {
  return RULES.reduce((acc, rule) => acc.replace(rule.pattern, rule.replacement), text);
}

/** True when stripping actually changed the text. */
export function containsPii(text: string): boolean {
  return stripPii(text) !== text;
}
