/**
 * Verified resource links (Phase 5 §5.1) — all 22 entries from the spec.
 * URLs are the exact verified destinations; nothing is invented.
 */

export type ResourceCategory =
  | "removal"
  | "reporting"
  | "crisis"
  | "identity"
  | "legal"
  | "platform";

export interface ResourceLinkEntry {
  id: string;
  name: string;
  url: string;
  description: string;
  category: ResourceCategory;
  age_gate: "minor_only" | "adult_only" | "all_ages" | null;
  applicable_scenarios: string[];
  is_crisis_line: boolean;
  platforms: string[] | null;
}

const ALL = [
  "all",
] as const;

export const resourceLinks: ResourceLinkEntry[] = [
  {
    id: "res_take_it_down",
    name: "Take It Down",
    url: "https://takeitdown.ncmec.org",
    description:
      "Free NCMEC service that helps remove intimate images of minors from participating platforms.",
    category: "removal",
    age_gate: "minor_only",
    applicable_scenarios: ["sextortion", "deepfake"],
    is_crisis_line: false,
    platforms: null,
  },
  {
    id: "res_stop_ncii",
    name: "StopNCII.org",
    url: "https://stopncii.org",
    description:
      "Removes intimate images of adults from participating platforms using on-device hashing.",
    category: "removal",
    age_gate: "adult_only",
    applicable_scenarios: ["sextortion", "deepfake"],
    is_crisis_line: false,
    platforms: null,
  },
  {
    id: "res_ncmec_tip",
    name: "NCMEC CyberTipline",
    url: "https://www.cybertipline.org",
    description: "Report online exploitation of minors to the national clearinghouse.",
    category: "reporting",
    age_gate: "all_ages",
    applicable_scenarios: ["sextortion", "deepfake", "impersonation"],
    is_crisis_line: false,
    platforms: null,
  },
  {
    id: "res_ic3",
    name: "FBI Internet Crime Complaint Center",
    url: "https://www.ic3.gov",
    description: "Report internet crime to the FBI's IC3 complaint center.",
    category: "reporting",
    age_gate: "all_ages",
    applicable_scenarios: [...ALL],
    is_crisis_line: false,
    platforms: null,
  },
  {
    id: "res_ftc_fraud",
    name: "FTC ReportFraud",
    url: "https://reportfraud.ftc.gov",
    description: "Report fraud to the Federal Trade Commission in about five minutes.",
    category: "reporting",
    age_gate: "all_ages",
    applicable_scenarios: ["money_sent", "impersonation"],
    is_crisis_line: false,
    platforms: null,
  },
  {
    id: "res_ftc_identity",
    name: "FTC IdentityTheft.gov",
    url: "https://www.identitytheft.gov",
    description:
      "Create a personalized recovery plan if your identity was stolen.",
    category: "identity",
    age_gate: "all_ages",
    applicable_scenarios: ["account_hacked", "money_sent"],
    is_crisis_line: false,
    platforms: null,
  },
  {
    id: "res_988",
    name: "988 Suicide & Crisis Lifeline",
    url: "https://988lifeline.org",
    description: "24/7 free and confidential support — call or text 988.",
    category: "crisis",
    age_gate: "all_ages",
    applicable_scenarios: ["sextortion", "deepfake", "not_sure"],
    is_crisis_line: true,
    platforms: null,
  },
  {
    id: "res_crisis_text",
    name: "Crisis Text Line",
    url: "https://www.crisistextline.org",
    description: "Text a live counselor anytime. Text HOME to 741741.",
    category: "crisis",
    age_gate: "all_ages",
    applicable_scenarios: ["sextortion", "deepfake", "not_sure"],
    is_crisis_line: true,
    platforms: null,
  },
  {
    id: "res_instagram_report",
    name: "Instagram Help — Report Content",
    url: "https://help.instagram.com/192435014247952",
    description: "Report content or contacts on Instagram.",
    category: "platform",
    age_gate: null,
    applicable_scenarios: [...ALL],
    is_crisis_line: false,
    platforms: ["Instagram"],
  },
  {
    id: "res_snapchat_report",
    name: "Snapchat Safety Center — Report",
    url: "https://support.snapchat.com/en-US/article/report-safety-concern",
    description: "Report a safety concern to Snapchat.",
    category: "platform",
    age_gate: null,
    applicable_scenarios: [...ALL],
    is_crisis_line: false,
    platforms: ["Snapchat"],
  },
  {
    id: "res_discord_report",
    name: "Discord Safety — Report",
    url: "https://discord.com/safety/360044149451-reporting-abusive-behavior-to-discord",
    description: "Report abusive behavior to Discord trust and safety.",
    category: "platform",
    age_gate: null,
    applicable_scenarios: [...ALL],
    is_crisis_line: false,
    platforms: ["Discord"],
  },
  {
    id: "res_tiktok_report",
    name: "TikTok Safety Center",
    url: "https://www.tiktok.com/safety/en/report-content",
    description: "Report content on TikTok through its safety center.",
    category: "platform",
    age_gate: null,
    applicable_scenarios: [...ALL],
    is_crisis_line: false,
    platforms: ["TikTok"],
  },
  {
    id: "res_whatsapp_report",
    name: "WhatsApp Safety",
    url: "https://www.whatsapp.com/legal/updates/security-advisories",
    description: "WhatsApp security advisories and reporting guidance.",
    category: "platform",
    age_gate: null,
    applicable_scenarios: [...ALL],
    is_crisis_line: false,
    platforms: ["WhatsApp"],
  },
  {
    id: "res_telegram_report",
    name: "Telegram Report Spam",
    url: "https://telegram.org/faq#q-how-do-i-report-spam",
    description: "How to report spam and scam accounts on Telegram.",
    category: "platform",
    age_gate: null,
    applicable_scenarios: [...ALL],
    is_crisis_line: false,
    platforms: ["Telegram"],
  },
  {
    id: "res_twitter_report",
    name: "X/Twitter Help — Report",
    url: "https://help.twitter.com/en/safety-and-security/report-a-safety-issue",
    description: "Report a safety issue on X (Twitter).",
    category: "platform",
    age_gate: null,
    applicable_scenarios: [...ALL],
    is_crisis_line: false,
    platforms: ["Twitter", "X"],
  },
  {
    id: "res_google_phishing",
    name: "Google Safe Browsing Report",
    url: "https://safebrowsing.google.com/safebrowsing/report_phish",
    description: "Report a phishing page to Google Safe Browsing.",
    category: "reporting",
    age_gate: "all_ages",
    applicable_scenarios: ["account_hacked"],
    is_crisis_line: false,
    platforms: null,
  },
  {
    id: "res_consumer_finance",
    name: "CFPB Consumer Finance",
    url: "https://www.consumerfinance.gov/complaint",
    description: "File a consumer finance complaint with the CFPB.",
    category: "legal",
    age_gate: "all_ages",
    applicable_scenarios: ["money_sent"],
    is_crisis_line: false,
    platforms: null,
  },
  {
    id: "res_better_business",
    name: "BBB Scam Tracker",
    url: "https://www.bbb.org/scamtracker",
    description: "Report a scam to the Better Business Bureau tracker.",
    category: "reporting",
    age_gate: "all_ages",
    applicable_scenarios: ["impersonation"],
    is_crisis_line: false,
    platforms: null,
  },
  {
    id: "res_national_center",
    name: "National Center for Victims of Crime",
    url: "https://victimsofcrime.org",
    description: "Support and resources for victims of crime.",
    category: "crisis",
    age_gate: "all_ages",
    applicable_scenarios: [...ALL],
    is_crisis_line: false,
    platforms: null,
  },
  {
    id: "res_stalkerware",
    name: "Coalition Against Stalkerware",
    url: "https://stopstalkerware.org",
    description: "Guidance on removing stalkerware and spying apps.",
    category: "crisis",
    age_gate: "all_ages",
    applicable_scenarios: ["account_hacked", "impersonation"],
    is_crisis_line: false,
    platforms: null,
  },
  {
    id: "res_cyber_civil_rights",
    name: "Cyber Civil Rights Initiative",
    url: "https://cybercivilrights.org",
    description: "Support and resources for victims of online abuse and image exploitation.",
    category: "crisis",
    age_gate: "all_ages",
    applicable_scenarios: ["sextortion", "deepfake"],
    is_crisis_line: false,
    platforms: null,
  },
  {
    id: "res_pacer_court",
    name: "PACER — Court Record Lookup",
    url: "https://pacer.uscourts.gov",
    description: "Look up federal court records for legal follow-up.",
    category: "legal",
    age_gate: "all_ages",
    applicable_scenarios: ["money_sent"],
    is_crisis_line: false,
    platforms: null,
  },
];
