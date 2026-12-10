import { resourceLinks } from "./resourceLinks";
import type {
  CrisisScenario,
  PlanResponse,
  TriageSeverity,
} from "../types/shield";

/**
 * Static fallback action-plan templates (Phase 6 §6.1), used when
 * POST /plan fails twice (§6.9). Typed `.ts` per the Phase 5 precedent.
 *
 * Spec severity vocab `moderate` maps to backend `medium`. Step `links`
 * reference `resourceLinks` ids (`res_*`); every id is validated by tests.
 * Steps are emitted in the real backend `PlanResponse` shape so the
 * fallback is indistinguishable from an API success downstream.
 */

export type StepPriority = "immediate" | "today" | "this_week";

export interface TemplateStep {
  text: string;
  priority: StepPriority;
  detail: string;
  links: string[];
}

export interface SeverityPlanTemplate {
  steps: TemplateStep[];
  evidenceGuide: string[];
  defaultResources: string[];
}

export interface ScenarioTemplate {
  scenario: CrisisScenario;
  severityPlans: Record<TriageSeverity, SeverityPlanTemplate>;
}

const step = (
  text: string,
  priority: StepPriority,
  detail: string,
  links: string[] = [],
): TemplateStep => ({ text, priority, detail, links });

/** Re-prioritize a step for a lower-severity plan (same ids/content). */
const withPriority = (s: TemplateStep, priority: StepPriority): TemplateStep => ({
  ...s,
  priority,
});

// ─── Shared step fragments ──────────────────────────────────────────────────

const SX_NO_PAY = step(
  "Do not pay any additional money — payment does not stop them and signals you will pay again.",
  "immediate",
  "Scammers who receive payment almost always return with higher demands. Paying once virtually guarantees ongoing extortion. This is not negotiable.",
);
const SX_BLOCK = step(
  "Stop all communication with the person and block them on every platform you are in contact on.",
  "immediate",
  "Blocking removes their leverage over direct contact. Do not send a final message — silence communicates nothing they can use.",
);
const SX_SCREENSHOT = step(
  "Screenshot every message, threat, and their profile before blocking.",
  "immediate",
  "Screenshots must include the sender's username, the message text, and a timestamp. Take them in a systematic order — most recent last — so they can be presented chronologically. Do not edit or crop.",
  ["res_national_center"],
);
const SX_TAKE_IT_DOWN = step(
  "If you are under 18, go to takeitdown.ncmec.org immediately to generate a hash and request removal.",
  "immediate",
  "Take It Down creates a digital fingerprint of the image without you uploading the image itself. This fingerprint is shared with participating platforms to prevent the image from spreading. No one sees the content.",
  ["res_take_it_down"],
);
const SX_STOPNCII = step(
  "If you are 18 or older, go to stopncii.org to register your image hashes for cross-platform removal.",
  "immediate",
  "StopNCII works identically for adults. The hash never leaves your device; only the fingerprint is shared with partner platforms.",
  ["res_stop_ncii"],
);
const SX_TIP = step(
  "File a report with the NCMEC CyberTipline at cybertipline.org.",
  "today",
  "NCMEC reports trigger active follow-up from federal partners including the FBI.",
  ["res_ncmec_tip"],
);
const SX_IC3 = step(
  "File a complaint with the FBI Internet Crime Complaint Center at ic3.gov.",
  "today",
  "Include every screenshot, the platform where contact occurred, and any payment receipts. This creates an official record.",
  ["res_ic3"],
);
const SX_TRUSTED_ADULT = step(
  "Tell one trusted adult — a parent, counselor, or school official — what is happening.",
  "today",
  "You do not have to handle this alone. Adults with authority can help advocate, contact platforms, and escalate to law enforcement if needed. This is not about getting in trouble.",
);
const SX_SCHOOL = step(
  "Contact your school's counselor or Title IX coordinator if the person is connected to your school.",
  "this_week",
  "Schools have legal obligations to respond to these situations. Title IX protections extend to online threats related to sexual content.",
);
const SX_CRISIS = step(
  "If suicidal thoughts arise, call 988 or text HOME to 741741 immediately.",
  "this_week",
  "Sextortion is documented to significantly increase suicidality risk. These feelings are a normal response to an abnormal violation. Help is available right now.",
  ["res_988", "res_crisis_text"],
);
const SX_EVIDENCE = step(
  "Save all screenshots and evidence in a safe, private folder before reporting.",
  "immediate",
  "Reports may cause content or accounts to be removed. If you save evidence first, you keep a complete record for platforms and law enforcement.",
  ["res_national_center"],
);

const SX_CRITICAL: TemplateStep[] = [
  SX_NO_PAY,
  SX_BLOCK,
  SX_SCREENSHOT,
  SX_TAKE_IT_DOWN,
  SX_STOPNCII,
  SX_TIP,
  SX_IC3,
  SX_TRUSTED_ADULT,
  SX_SCHOOL,
  SX_CRISIS,
];
const SX_HIGH: TemplateStep[] = [
  SX_BLOCK,
  SX_SCREENSHOT,
  SX_TAKE_IT_DOWN,
  SX_STOPNCII,
  SX_TIP,
  SX_IC3,
  withPriority(SX_TRUSTED_ADULT, "this_week"),
  SX_SCHOOL,
  SX_CRISIS,
];
const SX_MEDIUM: TemplateStep[] = [
  SX_BLOCK,
  SX_EVIDENCE,
  withPriority(SX_TIP, "today"),
  withPriority(SX_IC3, "today"),
  withPriority(SX_TRUSTED_ADULT, "today"),
  SX_SCHOOL,
  SX_CRISIS,
];
const SX_LOW: TemplateStep[] = [
  withPriority(SX_EVIDENCE, "today"),
  withPriority(SX_BLOCK, "today"),
  withPriority(SX_TRUSTED_ADULT, "this_week"),
  withPriority(SX_TIP, "this_week"),
  SX_CRISIS,
];

const DF_NO_ENGAGE = step(
  "Do not interact with or respond to the person who created the content.",
  "immediate",
  "Engagement can lead to more content being created or shared. Preserve evidence first, then report through official channels.",
);
const DF_SCREENSHOT = step(
  "Screenshot the content and the account that posted it, including the URL and timestamp.",
  "immediate",
  "Platforms may remove content after a report, so capture the URL, account name, and timestamp first. Do not edit the screenshots.",
);
const DF_TIP = step(
  "If you are under 18 and the content is sexual in nature, report immediately via NCMEC CyberTipline.",
  "immediate",
  "The CyberTipline routes reports of child sexual exploitation imagery to the National Center for Missing & Exploited Children for follow-up.",
  ["res_ncmec_tip"],
);
const DF_REMOVE = step(
  "Use Take It Down (under 18) or StopNCII (18+) to generate image hashes for cross-platform removal.",
  "immediate",
  "Both services hash the image on your device and share only the fingerprint with participating platforms, so the content can be blocked from being uploaded or shared again.",
  ["res_take_it_down", "res_stop_ncii"],
);
const DF_PLATFORM_REPORT = step(
  "Report the specific post, video, or profile on the platform using the platform's abuse reporting system.",
  "today",
  "Use the platform's non-consensual intimate image or impersonation reporting flow where available — it routes faster than a general report.",
);
const DF_IC3 = step(
  "File an IC3 complaint with the FBI.",
  "today",
  "Include the URLs where the content appears, screenshots with timestamps, and any information about who created it.",
  ["res_ic3"],
);
const DF_SCHOOL = step(
  "Contact your school's administration if the content is being shared by other students.",
  "today",
  "Schools can intervene quickly when students are spreading the content and can support you through the process.",
);
const DF_LEGAL = step(
  "Consult the Cyber Civil Rights Initiative for legal options around non-consensual image creation.",
  "this_week",
  "The Cyber Civil Rights Initiative publishes guidance on image-based abuse laws by state and can help you understand your options.",
  ["res_cyber_civil_rights"],
);
const DF_COUNSELOR = step(
  "Consider speaking with a counselor — having fake images made of you is a recognized trauma.",
  "this_week",
  "What happened to you is a violation, not something to carry alone. A counselor experienced with image-based abuse can help.",
  ["res_crisis_text"],
);
const DF_MEDIUM_STEPS: TemplateStep[] = [
  DF_SCREENSHOT,
  withPriority(DF_REMOVE, "today"),
  withPriority(DF_PLATFORM_REPORT, "today"),
  withPriority(DF_SCHOOL, "this_week"),
  DF_COUNSELOR,
];
const DF_LOW_STEPS: TemplateStep[] = [
  DF_SCREENSHOT,
  withPriority(DF_PLATFORM_REPORT, "today"),
  withPriority(DF_REMOVE, "this_week"),
  DF_COUNSELOR,
];

const MS_CALL_BANK = step(
  "Call your bank or the payment platform right now and report the transaction as fraud.",
  "immediate",
  "For bank wire transfers, the recall window is typically 24–72 hours. The sooner you call, the better.",
);
const MS_FRAUD_RECALL = step(
  "Ask explicitly for a 'fraud recall' or 'wire reversal' — use those exact words.",
  "immediate",
  "Using the exact terms helps the representative route your request to the fraud department immediately instead of general support.",
);
const MS_NO_MORE = step(
  "Do not send any additional money even if the scammer promises to return what you sent.",
  "immediate",
  "Requests for 'verification payments' or 'refund fees' are a second scam layered on the first. Legitimate refunds never require payment.",
);
const MS_SAVE = step(
  "Save every message, receipt, and account detail related to the scammer.",
  "immediate",
  "Your bank and law enforcement will ask for transaction IDs, amounts, dates, and the scammer's account details. Gather them now while you have them.",
);
const MS_PASSWORD = step(
  "Change your bank login password and enable two-factor authentication now if you haven't already.",
  "immediate",
  "If the scammer got any of your login details, securing the account prevents further losses while the fraud claim processes.",
);
const MS_FTC = step(
  "File a report with the FTC at reportfraud.ftc.gov — include all amounts, dates, and payment methods.",
  "today",
  "FTC reports are aggregated nationally and help investigators track these operations.",
  ["res_ftc_fraud"],
);
const MS_IC3 = step(
  "File an IC3 complaint at ic3.gov with all evidence.",
  "today",
  "IC3 is the FBI's internet crime intake. Include screenshots of messages and every payment record.",
  ["res_ic3"],
);
const MS_BBB = step(
  "If the scammer impersonated a job or company, report to the BBB Scam Tracker.",
  "this_week",
  "The BBB Scam Tracker warns others searching for the same company name.",
  ["res_better_business"],
);
const MS_AG = step(
  "Contact your state attorney general's consumer protection office if the amount is significant.",
  "this_week",
  "State consumer protection offices can sometimes intervene where federal reporting alone does not recover funds.",
  ["res_consumer_finance"],
);
const MS_IDENTITY = step(
  "If you shared personal information, create a recovery plan at IdentityTheft.gov.",
  "this_week",
  "IdentityTheft.gov generates a personalized checklist and pre-filled letters for disputing fraudulent accounts.",
  ["res_ftc_identity"],
);
const MS_CRITICAL: TemplateStep[] = [
  MS_CALL_BANK,
  MS_FRAUD_RECALL,
  MS_NO_MORE,
  MS_SAVE,
  MS_PASSWORD,
  MS_FTC,
  MS_IC3,
  MS_BBB,
  MS_AG,
];
const MS_HIGH: TemplateStep[] = [
  MS_CALL_BANK,
  MS_NO_MORE,
  MS_SAVE,
  withPriority(MS_PASSWORD, "today"),
  MS_FTC,
  MS_IC3,
  MS_IDENTITY,
];
const MS_MEDIUM: TemplateStep[] = [
  withPriority(MS_SAVE, "today"),
  withPriority(MS_CALL_BANK, "today"),
  MS_FTC,
  withPriority(MS_IC3, "this_week"),
  withPriority(MS_BBB, "this_week"),
];
const MS_LOW: TemplateStep[] = [
  withPriority(MS_SAVE, "today"),
  MS_FTC,
  withPriority(MS_IDENTITY, "this_week"),
  withPriority(MS_BBB, "this_week"),
];

const AH_RECOVER = step(
  "Go to the platform's official account recovery page and start the account recovery process now.",
  "immediate",
  "Use the official recovery flow from the platform's own website or app — never links sent to you by the attacker.",
);
const AH_BANK = step(
  "If this is a financial account, call your bank's fraud line immediately — the number is on the back of your card.",
  "immediate",
  "Freeze the account and dispute any unauthorized transactions while you still can.",
);
const AH_EMAIL_FIRST = step(
  "Change the password on your email account first — it is often used to recover everything else.",
  "immediate",
  "Whoever controls your email can reset passwords everywhere else. Securing email first locks the attacker out of the recovery chain.",
);
const AH_LINKED = step(
  "Check if any linked accounts (email, phone number, backup codes) have also been changed by the attacker.",
  "immediate",
  "Attackers often change recovery email or phone numbers so you cannot get back in. Verify and reset each one.",
);
const AH_2FA = step(
  "Enable two-factor authentication (2FA) on every recovered account using an authenticator app, not SMS.",
  "today",
  "Authenticator apps resist SIM-swap attacks that SMS codes do not.",
);
const AH_REVIEW = step(
  "Review recent account activity for unauthorized actions — posts, purchases, messages sent on your behalf.",
  "today",
  "Document everything you find with screenshots before you clean it up — it may be evidence.",
);
const AH_RECOVERY_INFO = step(
  "Check whether the attacker changed your recovery email or phone — reset them if so.",
  "today",
  "Changed recovery details are the most common reason victims stay locked out after resetting their password.",
);
const AH_AUDIT = step(
  "Run a password audit across all accounts — use a password manager and ensure no two accounts share a password.",
  "this_week",
  "Reused passwords are the usual entry point. A password manager makes every account unique without memorization.",
);
const AH_REPORT = step(
  "Report to the platform's trust and safety team to flag the takeover for their records.",
  "this_week",
  "A formal report creates a record that helps if the attacker uses your account for fraud against others.",
  ["res_ic3"],
);
const AH_IC3 = step(
  "File a report at ic3.gov if money or identity theft was involved.",
  "today",
  "Include dates, what was taken or changed, and any financial losses.",
  ["res_ic3"],
);
const AH_CRITICAL: TemplateStep[] = [
  AH_RECOVER,
  AH_BANK,
  AH_EMAIL_FIRST,
  AH_LINKED,
  AH_2FA,
  AH_REVIEW,
  AH_RECOVERY_INFO,
  AH_AUDIT,
  AH_REPORT,
];
const AH_HIGH: TemplateStep[] = [
  AH_RECOVER,
  AH_EMAIL_FIRST,
  AH_LINKED,
  AH_2FA,
  AH_REVIEW,
  AH_IC3,
  AH_AUDIT,
  AH_REPORT,
];
const AH_MEDIUM: TemplateStep[] = [
  withPriority(AH_REVIEW, "immediate"),
  withPriority(AH_2FA, "today"),
  withPriority(AH_RECOVERY_INFO, "today"),
  withPriority(AH_AUDIT, "this_week"),
  withPriority(AH_REPORT, "this_week"),
];
const AH_LOW: TemplateStep[] = [
  withPriority(AH_2FA, "today"),
  withPriority(AH_AUDIT, "this_week"),
  withPriority(AH_REPORT, "this_week"),
];

const IP_REPORT = step(
  "Report the impersonation account directly on the platform using their abuse/report flow.",
  "immediate",
  "Impersonation reports with screenshots of the fake profile are reviewed faster than text-only reports.",
  ["res_ic3"],
);
const IP_SCREENSHOT = step(
  "Screenshot the fake profile including the URL, profile picture, bio, and any posts before reporting.",
  "immediate",
  "Capture the full profile and any messages sent in your name before the account is removed — you may need them for reports.",
);
const IP_NOTIFY = step(
  "Notify your friends, family, and classmates directly that there is a fake account — a simple post or message is sufficient.",
  "immediate",
  "A short warning stops people from trusting the fake account with money, information, or personal content.",
);
const IP_FTC_IC3 = step(
  "File a report with the FTC and IC3 referencing the platform, the fake account URL, and the content.",
  "today",
  "Impersonation used for fraud is a federal crime. Reports from victims are how these accounts get attributed.",
  ["res_ftc_fraud", "res_ic3"],
);
const IP_TRUST_SAFETY = step(
  "Contact the platform's trust and safety team directly (email/form) in addition to the in-app report — escalates faster.",
  "today",
  "A direct trust-and-safety contact with your ID and screenshots verifies you are the real person.",
);
const IP_LAWYER = step(
  "If financial harm or threats occurred via the impersonation, consult a lawyer about cease-and-desist options.",
  "this_week",
  "Cease-and-desist letters and platform legal requests can stop ongoing impersonation campaigns.",
);
const IP_MONITOR = step(
  "Monitor your name periodically via Google Alerts to catch any new fake accounts or posts.",
  "this_week",
  "Set alerts for your name and common variations so new impersonation accounts surface quickly.",
);
const IP_MEDIUM_STEPS: TemplateStep[] = [
  IP_SCREENSHOT,
  withPriority(IP_REPORT, "today"),
  withPriority(IP_NOTIFY, "today"),
  withPriority(IP_FTC_IC3, "this_week"),
  IP_MONITOR,
];
const IP_LOW_STEPS: TemplateStep[] = [
  IP_SCREENSHOT,
  withPriority(IP_MONITOR, "today"),
  withPriority(IP_LAWYER, "this_week"),
];

const NS_INSTINCT = step(
  "Trust your instinct — if something feels wrong, stop engaging with the person or situation until you understand it better.",
  "immediate",
  "Pausing contact costs you nothing and protects you while you figure out what is happening.",
);
const NS_NO_SEND = step(
  "Do not send any money, gift cards, passwords, or private images until you know exactly who you are dealing with.",
  "immediate",
  "Legitimate people and organizations will not pressure you into sending money or private content quickly.",
);
const NS_SAVE = step(
  "Save all messages, screenshots, and contact details in case this escalates.",
  "today",
  "If this turns out to be a scam, your saved evidence is what platforms and law enforcement will ask for.",
);
const NS_SCAN = step(
  "Paste the full message text into SHIELD's Scan Mode for a detailed scam analysis.",
  "today",
  "Scan Mode compares the message against thousands of known scam patterns on your device.",
);
const NS_TELL = step(
  "Tell one person you trust about what is happening.",
  "today",
  "Scams thrive on secrecy and urgency. Saying it out loud to a trusted person breaks both.",
);
const NS_REPORT = step(
  "If you receive a request for money or private content, it is almost certainly a scam — report to the FTC.",
  "this_week",
  "Reporting takes about five minutes and helps protect the next person targeted.",
  ["res_ftc_fraud"],
);
const NS_UNSAFE = step(
  "If you feel threatened or unsafe, contact campus security or local police.",
  "this_week",
  "You do not have to wait for proof before asking for help staying safe.",
  ["res_988"],
);
const NS_MEDIUM_STEPS: TemplateStep[] = [NS_INSTINCT, NS_NO_SEND, NS_SAVE, NS_SCAN, NS_TELL, NS_REPORT, NS_UNSAFE];
const NS_HIGH_STEPS: TemplateStep[] = [NS_INSTINCT, NS_NO_SEND, NS_SAVE, withPriority(NS_TELL, "immediate"), NS_SCAN, NS_REPORT, NS_UNSAFE];
const NS_LOW_STEPS: TemplateStep[] = [withPriority(NS_SAVE, "today"), NS_SCAN, withPriority(NS_TELL, "today"), withPriority(NS_REPORT, "this_week")];

const EVIDENCE_SX = [
  "Screenshot every message and threat, including the sender's username and timestamps — do not crop or edit.",
  "Screenshot their profile (username, display name, photo, bio) before blocking.",
  "Save payment receipts or transaction IDs if money was exchanged.",
  "Back up screenshots to cloud storage or email them to yourself.",
  "Write down dates, times, and platforms involved while you remember them.",
];
const EVIDENCE_GENERAL = [
  "Screenshot messages, posts, and profiles including usernames, URLs, and timestamps — do not crop or edit.",
  "Save receipts, transaction IDs, and confirmation numbers for any payments.",
  "Back up screenshots to cloud storage or email them to yourself immediately.",
  "Write down the date, time, platform, and a brief description of what happened.",
  "Keep originals unedited — edited images can be challenged in reports.",
];

function plan(
  steps: TemplateStep[],
  evidenceGuide: string[],
  defaultResources: string[],
): SeverityPlanTemplate {
  return { steps, evidenceGuide, defaultResources };
}

export const actionPlanTemplates: Record<CrisisScenario, ScenarioTemplate> = {
  sextortion: {
    scenario: "sextortion",
    severityPlans: {
      critical: plan(SX_CRITICAL, EVIDENCE_SX, ["res_take_it_down", "res_stop_ncii", "res_ncmec_tip", "res_ic3", "res_988", "res_crisis_text"]),
      high: plan(SX_HIGH, EVIDENCE_SX, ["res_take_it_down", "res_stop_ncii", "res_ncmec_tip", "res_ic3"]),
      // No active exposure/payment: removal tools are not the priority yet.
      medium: plan(SX_MEDIUM, EVIDENCE_SX, ["res_ncmec_tip", "res_ic3"]),
      low: plan(SX_LOW, EVIDENCE_SX, ["res_ncmec_tip"]),
    },
  },
  deepfake: {
    scenario: "deepfake",
    severityPlans: {
      critical: plan(
        [DF_NO_ENGAGE, DF_SCREENSHOT, DF_TIP, DF_REMOVE, DF_PLATFORM_REPORT, DF_IC3, DF_SCHOOL, DF_LEGAL, DF_COUNSELOR],
        EVIDENCE_SX,
        ["res_take_it_down", "res_stop_ncii", "res_ncmec_tip", "res_ic3", "res_cyber_civil_rights", "res_988", "res_crisis_text"],
      ),
      high: plan(
        [DF_SCREENSHOT, DF_REMOVE, DF_PLATFORM_REPORT, DF_IC3, DF_SCHOOL, DF_LEGAL, DF_COUNSELOR],
        EVIDENCE_SX,
        ["res_take_it_down", "res_stop_ncii", "res_ic3", "res_cyber_civil_rights"],
      ),
      medium: plan(DF_MEDIUM_STEPS, EVIDENCE_GENERAL, ["res_ic3", "res_cyber_civil_rights"]),
      low: plan(DF_LOW_STEPS, EVIDENCE_GENERAL, ["res_ic3"]),
    },
  },
  money_sent: {
    scenario: "money_sent",
    severityPlans: {
      critical: plan(MS_CRITICAL, EVIDENCE_GENERAL, ["res_ftc_fraud", "res_ic3", "res_better_business", "res_consumer_finance"]),
      high: plan(MS_HIGH, EVIDENCE_GENERAL, ["res_ftc_fraud", "res_ic3", "res_ftc_identity"]),
      medium: plan(MS_MEDIUM, EVIDENCE_GENERAL, ["res_ftc_fraud", "res_ic3", "res_better_business"]),
      low: plan(MS_LOW, EVIDENCE_GENERAL, ["res_ftc_fraud", "res_ftc_identity"]),
    },
  },
  account_hacked: {
    scenario: "account_hacked",
    severityPlans: {
      critical: plan(AH_CRITICAL, EVIDENCE_GENERAL, ["res_ic3", "res_google_phishing", "res_stalkerware"]),
      high: plan(AH_HIGH, EVIDENCE_GENERAL, ["res_ic3"]),
      medium: plan(AH_MEDIUM, EVIDENCE_GENERAL, ["res_ic3"]),
      low: plan(AH_LOW, EVIDENCE_GENERAL, ["res_ic3"]),
    },
  },
  impersonation: {
    scenario: "impersonation",
    severityPlans: {
      // Spec only defines `high` in detail; critical = high + fast escalation.
      critical: plan(
        [IP_SCREENSHOT, IP_REPORT, IP_NOTIFY, IP_FTC_IC3, IP_TRUST_SAFETY, IP_LAWYER, IP_MONITOR],
        EVIDENCE_GENERAL,
        ["res_ncmec_tip", "res_ftc_fraud", "res_ic3", "res_better_business"],
      ),
      high: plan(
        [IP_REPORT, IP_SCREENSHOT, IP_NOTIFY, IP_FTC_IC3, IP_TRUST_SAFETY, IP_LAWYER, IP_MONITOR],
        EVIDENCE_GENERAL,
        ["res_ftc_fraud", "res_ic3", "res_better_business"],
      ),
      medium: plan(IP_MEDIUM_STEPS, EVIDENCE_GENERAL, ["res_ftc_fraud", "res_ic3"]),
      low: plan(IP_LOW_STEPS, EVIDENCE_GENERAL, ["res_ic3"]),
    },
  },
  not_sure: {
    scenario: "not_sure",
    severityPlans: {
      critical: plan(NS_HIGH_STEPS, EVIDENCE_GENERAL, ["res_ftc_fraud", "res_988", "res_crisis_text"]),
      high: plan(NS_HIGH_STEPS, EVIDENCE_GENERAL, ["res_ftc_fraud", "res_988", "res_crisis_text"]),
      medium: plan(NS_MEDIUM_STEPS, EVIDENCE_GENERAL, ["res_ftc_fraud"]),
      low: plan(NS_LOW_STEPS, EVIDENCE_GENERAL, ["res_988", "res_crisis_text"]),
    },
  },
};

const resourceById = new Map(resourceLinks.map((r) => [r.id, r]));

/**
 * Build a `PlanResponse`-shaped fallback from the static templates (§6.9
 * step 7). Age-gating mirrors the backend: minors get Take It Down only,
 * adults StopNCII only; `null` (no age gate) keeps both where applicable.
 */
export function buildFallbackPlan(
  scenario: CrisisScenario,
  severity: TriageSeverity,
  isMinor: boolean | null,
): PlanResponse {
  const template = actionPlanTemplates[scenario].severityPlans[severity];

  const stepLinks = template.steps.flatMap((s) => s.links);
  const ids = [...new Set([...template.defaultResources, ...stepLinks])];

  const resources = ids
    .map((id) => resourceById.get(id))
    .filter((r) => r !== undefined)
    // Drop removal tools the age gate excludes (also when not applicable).
    .filter((r) => {
      if (r.id === "res_take_it_down") {
        if (isMinor === false) return false;
        return r.applicable_scenarios.includes(scenario);
      }
      if (r.id === "res_stop_ncii") {
        if (isMinor === true) return false;
        return r.applicable_scenarios.includes(scenario);
      }
      return true;
    })
    .map((r) => ({
      name: r.name,
      url: r.url,
      description: r.description,
      ageRestricted:
        r.age_gate === "minor_only"
          ? "under_18"
          : r.age_gate === "adult_only"
            ? "18_plus"
            : null,
    }));

  const isImageScenario = scenario === "sextortion" || scenario === "deepfake";
  const crisisLines = isImageScenario
    ? [
        {
          name: "988 Suicide & Crisis Lifeline",
          contact: "Call or text 988",
          url: "https://988lifeline.org",
        },
        {
          name: "Crisis Text Line",
          contact: "Text HOME to 741741",
          url: "https://www.crisistextline.org",
        },
      ]
    : [];

  return {
    steps: template.steps.map((s, i) => ({
      order: i + 1,
      text: s.text,
      priority: s.priority,
      detail: s.detail,
    })),
    resources,
    evidenceGuide: template.evidenceGuide.join("\n"),
    // Backend sets these from `is_minor` (§2.8). With no age gate we send
    // `false` for isMinor-driven flags and let ResourceLinks (client-side,
    // §6.6) show both removal tools — the UI does not rely on these alone.
    showTakeItDown: isMinor ?? false,
    showStopncii: !(isMinor ?? false),
    crisisLines,
  };
}
