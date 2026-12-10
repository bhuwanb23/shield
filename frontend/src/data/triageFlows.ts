import type { CrisisScenario, TriageSeverity } from "../types/shield";

/**
 * Crisis triage flows (Phase 6 §6.1/§6.2) — typed `.ts` instead of the
 * spec's `.json`, per the Phase 5 precedent (same content, type-safe).
 *
 * Severity vocab is the backend's (`low|medium|high|critical`); the spec's
 * `moderate` maps to `medium` at this boundary.
 */

export type TriageQuestionCategory =
  | "urgency"
  | "exposure"
  | "financial"
  | "account"
  | "identity"
  | "support";

export interface TriageFlowQuestion {
  id: string;
  index: number;
  text: string;
  subtext: string | null;
  yesLabel: string;
  noLabel: string;
  skipIf: { questionId: string; answer: boolean } | null;
  triggersAgeGate: boolean;
  isAgeGate: boolean;
  category: TriageQuestionCategory;
}

export interface TriageFlow {
  scenario: CrisisScenario;
  displayName: string;
  entryMessage: string;
  questions: TriageFlowQuestion[];
  /** Binary answer key over ACTIVE questions ("1101" = yes,yes,no,yes) → severity. */
  severityMatrix: Record<string, TriageSeverity>;
}

const q = (
  id: string,
  index: number,
  text: string,
  options: {
    subtext?: string | null;
    yesLabel?: string;
    noLabel?: string;
    skipIf?: { questionId: string; answer: boolean } | null;
    triggersAgeGate?: boolean;
    isAgeGate?: boolean;
    category: TriageQuestionCategory;
  },
): TriageFlowQuestion => ({
  id,
  index,
  text,
  subtext: options.subtext ?? null,
  yesLabel: options.yesLabel ?? "Yes",
  noLabel: options.noLabel ?? "No",
  skipIf: options.skipIf ?? null,
  triggersAgeGate: options.triggersAgeGate ?? false,
  isAgeGate: options.isAgeGate ?? false,
  category: options.category,
});

export const triageFlows: Record<CrisisScenario, TriageFlow> = {
  sextortion: {
    scenario: "sextortion",
    displayName: "Sextortion",
    entryMessage:
      "You reached out for help, and that took courage. This is never your fault. We're going to help you figure out what to do — one step at a time. Take a breath. You're not alone in this.",
    questions: [
      q(
        "sx_q1",
        0,
        "Has the person already sent or posted the images anywhere?",
        {
          subtext: "This includes social media, messaging apps, or websites.",
          yesLabel: "Yes, they have",
          noLabel: "Not yet / I don't know",
          category: "exposure",
        },
      ),
      q("sx_q2", 1, "Have you paid them any money so far?", {
        yesLabel: "Yes, I paid them",
        noLabel: "No, I haven't paid",
        category: "financial",
      }),
      q(
        "sx_q3",
        2,
        "Were you under 18 when this content was created?",
        {
          subtext:
            "This determines which removal tools we recommend. It doesn't change how we help you.",
          yesLabel: "Yes, I was under 18",
          noLabel: "No, I was 18 or older",
          triggersAgeGate: true,
          isAgeGate: true,
          category: "identity",
        },
      ),
      q(
        "sx_q4",
        3,
        "Are you in contact with the person right now — messages, calls, or social media?",
        {
          yesLabel: "Yes, we're in contact",
          noLabel: "No, I've blocked them",
          category: "urgency",
        },
      ),
      q(
        "sx_q5",
        4,
        "Do you have screenshots or other evidence saved?",
        {
          subtext: "We'll help you save it safely if not.",
          yesLabel: "Yes, I have some",
          noLabel: "No, I need help with that",
          category: "support",
        },
      ),
    ],
    // Representative entries per §6.1; counting fallback covers the rest.
    severityMatrix: {
      "11111": "critical",
      "11110": "critical",
      "11011": "critical",
      "11010": "critical",
      "10111": "critical",
      "10110": "critical",
      "10011": "critical",
      "10010": "critical",
      "01111": "high",
      "01011": "high",
      "00111": "high",
      "11101": "high",
      "11001": "high",
      "10101": "high",
      "10001": "high",
      "00000": "low",
      "00001": "low",
      "00010": "low",
      // §6.1: no exposure + no payment = moderate — this covers the
      // "only the age gate is yes" key (00100) explicitly.
      "00100": "medium",
    },
  },

  deepfake: {
    scenario: "deepfake",
    displayName: "Deepfake / AI Images",
    entryMessage:
      "Finding out that fake images or videos of you exist is a serious violation, and it's not your fault. AI tools have made this increasingly common, and there are real steps you can take. We'll guide you through what to do.",
    questions: [
      q("df_q1", 0, "Have you seen the fake content yourself?", {
        subtext: "On social media, a website, or sent directly to you.",
        yesLabel: "Yes, I've seen it",
        noLabel: "Someone told me about it",
        category: "exposure",
      }),
      q("df_q2", 1, "Has anyone else seen it, or has it been shared publicly?", {
        yesLabel: "Yes, it has been shared",
        noLabel: "I don't think so",
        category: "exposure",
      }),
      q("df_q3", 2, "Were you under 18 in the images or videos?", {
        subtext: "This determines which removal services apply to your situation.",
        triggersAgeGate: true,
        isAgeGate: true,
        category: "identity",
      }),
      q("df_q4", 3, "Do you know who created the content?", {
        yesLabel: "Yes, I know who did this",
        noLabel: "No, I'm not sure",
        category: "identity",
      }),
    ],
    // Age gate (q3) and creator knowledge (q4) vary the key length; the
    // narrative rules (§6.1) cover q1/q2: seen+shared = critical,
    // seen+not shared = high, not seen+shared = high, neither = medium.
    severityMatrix: {
      "1111": "critical",
      "1110": "critical",
      "1101": "critical",
      "1100": "critical",
      "1011": "high",
      "1010": "high",
      "1001": "high",
      "1000": "high",
      "0111": "high",
      "0110": "high",
      "0101": "high",
      "0100": "high",
      "0011": "medium",
      "0010": "medium",
      "0001": "medium",
      "0000": "medium",
    },
  },

  money_sent: {
    scenario: "money_sent",
    displayName: "I Sent Money",
    entryMessage:
      "Being tricked into sending money can feel overwhelming and embarrassing — but this happens to thousands of students every year, and it's not a reflection of your intelligence. Some of this money can be recovered. Let's figure out your best next steps.",
    questions: [
      q("ms_q1", 0, "How did you send the money?", {
        subtext: "Select the closest match.",
        yesLabel: "Bank transfer, Zelle, or wire",
        noLabel: "Gift card, crypto, or cash app",
        category: "financial",
      }),
      q("ms_q2", 1, "Did this happen within the last 24 hours?", {
        subtext: "Recovery chances are higher when reported quickly.",
        yesLabel: "Yes, it was recent",
        noLabel: "No, it was more than a day ago",
        category: "urgency",
      }),
      q("ms_q3", 2, "Do you still have contact with the scammer?", {
        subtext: "This includes their number, email, or social media profile.",
        yesLabel: "Yes, I have their info",
        noLabel: "No, they've disappeared",
        category: "support",
      }),
      q("ms_q4", 3, "Has your bank or the platform been contacted yet?", {
        yesLabel: "Yes, I've already called them",
        noLabel: "Not yet",
        category: "financial",
      }),
    ],
    // Key = [bankTransfer, within24h, haveContact, alreadyContactedBank].
    // Narrative (§6.1): bank+recent+not contacted = critical; gift card (any
    // timing) = high; bank+older than 24h = high; all steps taken = medium.
    // Note ms_q1="no" means gift card — semantically a risk, not "safe" —
    // so the counting fallback must NOT be used for money_sent; the full
    // 16-key matrix below encodes the narrative directly.
    severityMatrix: {
      "1111": "high",
      "1110": "critical",
      "1101": "critical",
      "1100": "critical",
      "1011": "medium",
      "1010": "high",
      "1001": "high",
      "1000": "high",
      "0111": "high",
      "0110": "high",
      "0101": "high",
      "0100": "high",
      "0011": "high",
      "0010": "high",
      "0001": "high",
      "0000": "high",
    },
  },

  account_hacked: {
    scenario: "account_hacked",
    displayName: "Account Hacked",
    entryMessage:
      "Account takeovers can feel violating and scary. If you act quickly, there's a good chance you can get your account back and limit the damage. We'll walk you through exactly what to do.",
    questions: [
      q(
        "ah_q1",
        0,
        "Have you lost access to the account — meaning you can't log in?",
        {
          subtext: "Or has it been locked out or the password changed?",
          yesLabel: "Yes, I'm locked out",
          noLabel: "I still have access but suspect intrusion",
          category: "account",
        },
      ),
      q("ah_q2", 1, "Is this a financial account such as a bank, Venmo, or PayPal?", {
        yesLabel: "Yes, financial account",
        noLabel: "No, social media or email",
        category: "financial",
      }),
      q(
        "ah_q3",
        2,
        "Have you noticed any unauthorized activity — posts, messages, or charges?",
        {
          yesLabel: "Yes, there's been activity",
          noLabel: "Not that I can see",
          category: "exposure",
        },
      ),
      q(
        "ah_q4",
        3,
        "Have you already changed your password on this or related accounts?",
        {
          yesLabel: "Yes, I've changed passwords",
          noLabel: "Not yet",
          skipIf: { questionId: "ah_q1", answer: true },
          category: "support",
        },
      ),
    ],
    // Keys are over ACTIVE questions: 4-bit when ah_q4 is asked (ah_q1=false),
    // 3-bit when skipped (ah_q1=true). Narrative (§6.1):
    // locked out + financial + activity = critical; locked out + non-financial
    // = high; still has access + financial = high; still has access + no
    // activity + passwords changed = low.
    severityMatrix: {
      // ah_q1=true → ah_q4 skipped → keys are [lockedOut, financial, activity]
      "111": "critical",
      "110": "high",
      "101": "high",
      "100": "high",
      "011": "high",
      "010": "high",
      "001": "high",
      "000": "high",
      // ah_q1=false → keys are [hasAccess, financial, activity, pwChanged]
      "0111": "high",
      "0110": "high",
      "0101": "high",
      "0100": "high",
      "0011": "medium",
      "0010": "high",
      "0001": "low",
      "0000": "medium",
    },
  },

  impersonation: {
    scenario: "impersonation",
    displayName: "Impersonation",
    entryMessage:
      "Someone pretending to be you can damage your reputation and relationships. This is a recognized crime in most places, and you have options. Here's what we'll help you figure out.",
    questions: [
      q("ip_q1", 0, "Are they using your real name, photos, or personal information?", {
        subtext: "On a fake social media profile, messaging app, or website.",
        yesLabel: "Yes, using my real identity",
        noLabel: "Partially — a variation of my identity",
        category: "identity",
      }),
      q(
        "ip_q2",
        1,
        "Have they contacted your friends, family, or classmates while pretending to be you?",
        {
          yesLabel: "Yes, they've contacted people I know",
          noLabel: "Not that I'm aware of",
          category: "exposure",
        },
      ),
      q("ip_q3", 2, "Have you reported the fake account to the platform yet?", {
        yesLabel: "Yes, reported",
        noLabel: "Not yet",
        category: "support",
      }),
    ],
    // Key = [realIdentity, contactedOthers, alreadyReported]. Narrative
    // (§6.1): real identity + contacted = high; partial + contacted = high;
    // not reported yet + any = medium minimum; already reported = low.
    // Counting fallback cannot express this (ip_q3=yes is protective), so
    // all 8 keys are mapped.
    severityMatrix: {
      "111": "high",
      "110": "high",
      "101": "low",
      "100": "medium",
      "011": "high",
      "010": "high",
      "001": "low",
      "000": "medium",
    },
  },

  not_sure: {
    scenario: "not_sure",
    displayName: "Not Sure",
    entryMessage:
      "It's completely okay not to know exactly what's happening. Something felt off, and you came here — that instinct matters. Answer a few quick questions and we'll help you figure out what you might be dealing with.",
    questions: [
      q("ns_q1", 0, "Has someone asked you for money, gift cards, or financial information?", {
        category: "financial",
      }),
      q(
        "ns_q2",
        1,
        "Has someone asked you to share private images, passwords, or account access?",
        {
          category: "identity",
        },
      ),
      q("ns_q3", 2, "Do you feel pressured, threatened, or like you can't say no?", {
        subtext: "This includes feeling afraid of what happens if you don't respond.",
        yesLabel: "Yes, I feel pressured",
        noLabel: "No, it doesn't feel that way",
        category: "urgency",
      }),
      q("ns_q4", 3, "Is this happening with someone you've never met in person?", {
        yesLabel: "Yes, never met in person",
        noLabel: "No, I know them",
        category: "exposure",
      }),
    ],
    // Key = [askedMoney, askedImages, pressured, neverMet]. Narrative (§6.1):
    // money+images+pressured = critical; money+pressured = high;
    // images+pressured = high; single yes = medium; all no = low.
    severityMatrix: {
      "1111": "critical",
      "1110": "critical",
      "1101": "critical",
      "1100": "critical",
      "1011": "high",
      "1010": "high",
      "1001": "high",
      "1000": "high",
      "0111": "high",
      "0110": "high",
      "0101": "high",
      "0100": "high",
      "0011": "medium",
      "0010": "medium",
      "0001": "medium",
      "0000": "low",
    },
  },
};

/** Total question count across all flows (spec: 24). */
export const TRIAGE_QUESTION_COUNT: number = Object.values(triageFlows).reduce(
  (sum, flow) => sum + flow.questions.length,
  0,
);
