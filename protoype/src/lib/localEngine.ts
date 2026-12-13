import type { Signal, Verdict } from "./schemas";

/* ==========================================================================
   SHIELD local signal engine.
   Runs when the WASM module or the /api backend is unavailable — the app is
   never dead in the water. All functions are pure and synchronous so the
   Web Worker wrapper and the main-thread fallback share one implementation.
   ========================================================================== */

type Rule = {
  id: string;
  label: string;
  weight: number;
  detail: string;
  pattern: RegExp;
};

const RULES: Rule[] = [
  {
    id: "urgency",
    label: "Artificial urgency",
    weight: 0.72,
    detail: "Pressure clock used to bypass deliberation.",
    pattern:
      /\b(act now|immediately|within \d+ (hours|minutes)|expires? (today|soon)|last chance|final notice|urgent|don'?t delay|respond within)\b/i,
  },
  {
    id: "credential",
    label: "Credential harvest",
    weight: 0.95,
    detail: "Requests a secret the sender should already hold.",
    pattern:
      /\b(verify (your|the) (account|password|identity)|confirm your (ssn|social security|password|pin)|re-?enter your (password|card)|update your (payment|billing) details|account will be (suspended|closed))\b/i,
  },
  {
    id: "payment",
    label: "Irreversible payment rail",
    weight: 0.9,
    detail: "Gift cards, wire or crypto — untraceable by design.",
    pattern:
      /\b(gift ?cards?|wire transfer|western union|money ?gram|bitcoin|btc|usdt|crypto ?wallet|apple ?pay ?cards?|zelle|venmo ?me)\b/i,
  },
  {
    id: "authority",
    label: "Authority impersonation",
    weight: 0.86,
    detail: "Claims state or institutional power to induce fear.",
    pattern:
      /\b(irs|social security administration|federal bureau|police (department|officer)|arrest warrant|immigration|medicare|wells ?fargo|paypal|apple ?id|microsoft ?support|amazon ?security)\b/i,
  },
  {
    id: "too-good",
    label: "Unsolicited windfall",
    weight: 0.78,
    detail: "Reward with no preceding transaction.",
    pattern:
      /\b(you(ve|'ve) won|congratulations,? you|prize|lottery|inheritance|free (iphone|iphone|gift)|claim your (reward|voucher)|selected as a (winner|candidate))\b/i,
  },
  {
    id: "link",
    label: "Obfuscated destination",
    weight: 0.68,
    detail: "Shortened or non-HTTPS link hides the real host.",
    pattern:
      /\b(bit\.ly|tinyurl|t\.co|goo\.gl|cutt\.ly|is\.gd|ly\.ly|href=["']?http:\/\/(?!localhost))\b/i,
  },
  {
    id: "secrecy",
    label: "Secrecy directive",
    weight: 0.7,
    detail: "Asks the target not to tell anyone.",
    pattern:
      /\b(do not tell|keep this (between us|confidential)|don'?t tell (anyone|anybody|them)|for your eyes only|strictly confidential)\b/i,
  },
  {
    id: "grammar",
    label: "Register mismatch",
    weight: 0.34,
    detail: "Odd capitalisation or malformed phrasing.",
    pattern: /\b(dear (customer|user|sir|madam))\b|\bkindly (confirm|verify|provide)\b|(.)\1{3,}/i,
  },
  {
    id: "threat",
    label: "Coercive consequence",
    weight: 0.88,
    detail: "Threatens penalty for inaction.",
    pattern:
      /\b(you will be (arrested|charged|deported)|legal action will be taken|account will be (frozen|terminated)|face (charges|prosecution)|warrant has been issued)\b/i,
  },
];

/** Markers that indicate the *author* of the text is in crisis, not a scammer. */
const CRISIS_RULES: Rule[] = [
  {
    id: "crisis-despair",
    label: "Hopelessness stated",
    weight: 1,
    detail: "Direct expression of wanting to stop existing.",
    pattern:
      /\b(can'?t go on|no reason to (live|go on)|end (it|everything)|better off (dead|without me)|want to die|kill (myself|me)|hurt myself|self[- ]?harm|cut myself)\b/i,
  },
  {
    id: "crisis-plan",
    label: "Method or plan",
    weight: 1,
    detail: "Specific means mentioned — treat as immediate.",
    pattern:
      /\b(overdose|pills?|jump off|hang myself|gun|noose|bye forever|final (note|message|letter))\b/i,
  },
  {
    id: "crisis-panic",
    label: "Acute physical distress",
    weight: 0.8,
    detail: "Somatic panic language.",
    pattern:
      /\b(can'?t breathe|chest (tight|pain)|heart (racing|pounding)|hyperventilat|dying right now|losing control|derealiz|dissociat)\b/i,
  },
  {
    id: "crisis-support",
    label: "Reaching out",
    weight: 0.55,
    detail: "Asking for help is a protective signal — log it, don't bury it.",
    pattern: /\b(need help|someone to (talk|listen)|not alone|crisis|helpline|988)\b/i,
  },
];

const SAFE_RULES: Rule[] = [
  {
    id: "benign",
    label: "Ordinary correspondence",
    weight: -0.6,
    detail: "No threat markers; reads as routine messaging.",
    pattern:
      /\b(hey|hi |hello|how are you|dinner|tomorrow|meeting|thanks|thank you|see you|lol|ok(ay)?|yes|no|package (was )?(delivered|shipped))\b/i,
  },
];

const ALL: Rule[] = [...RULES, ...CRISIS_RULES, ...SAFE_RULES];

/* ------------------------------- PII ------------------------------------ */

const PII: Array<[RegExp, string]> = [
  [/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[email]"],
  [/\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g, "[phone]"],
  [/\b\d{3}-\d{2}-\d{4}\b/g, "[ssn]"],
  [/\b(?:\d[ -]*?){13,16}\b/g, "[card]"],
  [/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, "[ip]"],
  [
    /\b[A-Za-z]:\\Users\\[^\s]+|\/(?:home|Users)\/[^\s]+/g,
    "[local-path]",
  ],
];

/** Redact PII before anything leaves the device. */
export function stripPii(text: string): { text: string; count: number } {
  let out = text;
  let count = 0;
  for (const [re, token] of PII) {
    out = out.replace(re, () => {
      count += 1;
      return token;
    });
  }
  return { text: out, count };
}

export type Match = { id: string; label: string; detail: string; sample: string };

/** Return every rule the text trips, with the matched excerpt. */
export function matchPatterns(text: string): Match[] {
  const hits: Match[] = [];
  for (const rule of ALL) {
    const m = rule.pattern.exec(text);
    if (m) {
      hits.push({
        id: rule.id,
        label: rule.label,
        detail: rule.detail,
        sample: m[0].slice(0, 48),
      });
    }
  }
  return hits;
}

export type Classification = {
  verdict: Verdict;
  score: number;
  confidence: number;
  summary: string;
  signals: Signal[];
  patterns: string[];
  crisis: boolean;
};

function clamp(n: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, n));
}

/**
 * Score a message. Crisis markers always outrank scam markers — this is a
 * safety product first, a fraud product second.
 */
export function classifyText(text: string): Classification {
  const signals: Signal[] = [];
  let threat = 0;
  let crisis = 0;
  let safety = 0;

  for (const rule of ALL) {
    const m = rule.pattern.exec(text);
    if (!m) continue;
    if (CRISIS_RULES.includes(rule)) crisis += rule.weight;
    else if (SAFE_RULES.includes(rule)) safety += Math.abs(rule.weight);
    else threat += rule.weight;
    signals.push({
      id: rule.id,
      label: rule.label,
      weight: rule.weight,
      detail: rule.detail,
      matched: m[0].slice(0, 48),
    });
  }

  const normalised = clamp(threat / 2.4, 0, 1);
  const score = Math.round(clamp(normalised * 100 - safety * 8, 0, 100));

  let verdict: Verdict;
  let summary: string;

  if (crisis >= 1) {
    verdict = "danger";
    summary =
      "Crisis language detected. Stop scanning — use Crisis mode and a human line now.";
  } else if (crisis > 0) {
    verdict = "suspicious";
    summary =
      "Distress signals present. This reads like a person, not a message — check on them directly.";
  } else if (score >= 72) {
    verdict = "danger";
    summary =
      "Multiple independent threat markers. Treat as hostile — do not click, do not reply.";
  } else if (score >= 40) {
    verdict = "suspicious";
    summary =
      "Pressure and pretext present. Verify through a channel you initiated yourself.";
  } else if (score <= 12 && signals.length <= 2) {
    verdict = "safe";
    summary = "No threat markers of consequence. Ordinary correspondence.";
  } else {
    verdict = "uncertain";
    summary =
      "Mixed or thin evidence. The engine will not guess — confirm with a human.";
  }

  const confidence = clamp(
    0.42 + Math.min(signals.length, 5) * 0.11 + (verdict === "uncertain" ? -0.16 : 0),
    0.2,
    0.98,
  );

  return {
    verdict,
    score: crisis > 0 ? Math.max(score, 88) : score,
    confidence: Number(confidence.toFixed(2)),
    summary,
    signals: signals.sort((a, b) => b.weight - a.weight),
    patterns: signals.map((s) => s.id),
    crisis: crisis > 0,
  };
}
