import {
  Banknote,
  Bot,
  HelpCircle,
  Lock,
  ShieldAlert,
  UserX,
  type LucideIcon,
} from "lucide-react";
import type { CrisisScenario, ScamCategory } from "@shield/types/shield";

/**
 * Phase 7 §7.2 — compact crisis-gateway metadata for the popup.
 *
 * Deliberately a small local table rather than importing the full 24-question
 * `triageFlows` dataset: the popup only needs names, one-line descriptions and
 * icon tints, and the extension bundle should stay lean.
 */

export interface PopupScenario {
  scenario: CrisisScenario;
  displayName: string;
  description: string;
  icon: LucideIcon;
  /** Icon container tint classes. */
  tint: string;
  /** Icon stroke colour class. */
  iconColor: string;
}

export const POPUP_SCENARIOS: readonly PopupScenario[] = [
  {
    scenario: "sextortion",
    displayName: "Sextortion",
    description: "Someone is threatening to share intimate images",
    icon: ShieldAlert,
    tint: "bg-shield-dangerRed/15",
    iconColor: "text-shield-dangerRed",
  },
  {
    scenario: "deepfake",
    displayName: "Deepfake / AI Images",
    description: "Fake images or videos of me have been created",
    icon: Bot,
    tint: "bg-shield-electricViolet/15",
    iconColor: "text-shield-electricViolet",
  },
  {
    scenario: "money_sent",
    displayName: "I Sent Money",
    description: "I sent money to a scammer",
    icon: Banknote,
    tint: "bg-shield-warningAmber/15",
    iconColor: "text-shield-warningAmber",
  },
  {
    scenario: "account_hacked",
    displayName: "Account Hacked",
    description: "My account has been taken over",
    icon: Lock,
    tint: "bg-shield-cyberCyan/15",
    iconColor: "text-shield-cyberCyan",
  },
  {
    scenario: "impersonation",
    displayName: "Impersonation",
    description: "Someone is pretending to be me",
    icon: UserX,
    tint: "bg-shield-shieldPurple/15",
    iconColor: "text-shield-shieldPurple",
  },
  {
    scenario: "not_sure",
    displayName: "Not Sure",
    description: "I'm not sure what's happening",
    icon: HelpCircle,
    tint: "bg-shield-supportTeal/15",
    iconColor: "text-shield-supportTeal",
  },
];

export function scenarioByKey(scenario: CrisisScenario): PopupScenario {
  const found = POPUP_SCENARIOS.find((entry) => entry.scenario === scenario);
  // Exhaustive over CrisisScenario, so this is unreachable in practice.
  return found ?? POPUP_SCENARIOS[POPUP_SCENARIOS.length - 1]!;
}

/**
 * §7.2 — map a scan's scam category onto the most relevant crisis path so the
 * result view's "Help" button lands somewhere useful.
 */
export function mapCategoryToScenario(category: ScamCategory | undefined): CrisisScenario | null {
  switch (category) {
    case "phishing":
      return "account_hacked";
    case "impersonation":
      return "impersonation";
    case "task_job":
    case "investment_crypto":
    case "qr_quishing":
      return "money_sent";
    case "romance_social":
      return "not_sure";
    default:
      return null;
  }
}
