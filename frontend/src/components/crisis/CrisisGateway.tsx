import {
  Banknote,
  Bot,
  HelpCircle,
  Lock,
  Phone,
  ShieldAlert,
  UserX,
  type LucideIcon,
} from "lucide-react";
import { Badge, type BadgeVariant } from "../shared/Badge";
import { Card } from "../shared/Card";
import { triageFlows } from "../../data/triageFlows";
import type { CrisisScenario } from "../../types/shield";

/**
 * Crisis gateway (Phase 6 §6.3): trauma-informed header, always-visible
 * 988 banner, and the 6-scenario responsive grid.
 */

interface ScenarioCardMeta {
  scenario: CrisisScenario;
  description: string;
  Icon: LucideIcon;
  iconBgClass: string;
  iconTextClass: string;
  badgeVariant: BadgeVariant;
  badgeLabel: string;
}

const SCENARIO_CARDS: ScenarioCardMeta[] = [
  {
    scenario: "sextortion",
    description: "Someone is threatening to share intimate images of you",
    Icon: ShieldAlert,
    iconBgClass: "bg-shield-dangerRed/15",
    iconTextClass: "text-shield-dangerRed",
    badgeVariant: "danger",
    badgeLabel: "Urgent",
  },
  {
    scenario: "deepfake",
    description: "Fake images or videos of you have been created using AI",
    Icon: Bot,
    iconBgClass: "bg-shield-electricViolet/15",
    iconTextClass: "text-shield-electricViolet",
    badgeVariant: "danger",
    badgeLabel: "Urgent",
  },
  {
    scenario: "money_sent",
    description: "You were tricked into sending money or gift cards",
    Icon: Banknote,
    iconBgClass: "bg-shield-warningAmber/15",
    iconTextClass: "text-shield-warningAmber",
    badgeVariant: "danger",
    badgeLabel: "Urgent",
  },
  {
    scenario: "account_hacked",
    description: "Someone has taken over your account or changed your login",
    Icon: Lock,
    iconBgClass: "bg-shield-cyberCyan/15",
    iconTextClass: "text-shield-cyberCyan",
    badgeVariant: "suspicious",
    badgeLabel: "Act fast",
  },
  {
    scenario: "impersonation",
    description: "Someone is pretending to be you to contact others",
    Icon: UserX,
    iconBgClass: "bg-shield-shieldPurple/15",
    iconTextClass: "text-shield-shieldPurple",
    badgeVariant: "suspicious",
    badgeLabel: "Time-sensitive",
  },
  {
    scenario: "not_sure",
    description: "Something feels wrong but you're not sure what it is",
    Icon: HelpCircle,
    iconBgClass: "bg-shield-muted/15",
    iconTextClass: "text-shield-muted",
    badgeVariant: "uncertain",
    badgeLabel: "Let's find out",
  },
];

export interface CrisisGatewayProps {
  onSelectScenario: (scenario: CrisisScenario) => void;
}

export function CrisisGateway({ onSelectScenario }: CrisisGatewayProps) {
  return (
    <div>
      <section>
        <h1 className="text-3xl font-bold text-shield-foreground text-center">
          Get Crisis Help
        </h1>
        <p className="text-shield-muted text-center max-w-xl mx-auto mt-2 text-base leading-relaxed">
          You did the right thing by being here. Everything here is private and
          free. We&apos;ll guide you through what to do — one step at a time.
        </p>

        <div className="bg-shield-supportTeal/10 border border-shield-supportTeal/30 rounded-2xl px-5 py-3 flex items-center justify-between gap-4 mt-4">
          <span className="text-sm text-shield-supportTeal font-medium">
            If you are in immediate danger right now
          </span>
          <a
            href="tel:988"
            className="text-shield-supportTeal font-bold text-sm hover:underline flex items-center gap-1.5"
          >
            <Phone size={14} aria-hidden="true" />
            Call 988
          </a>
        </div>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
        {SCENARIO_CARDS.map(
          ({ scenario, description, Icon, iconBgClass, iconTextClass, badgeVariant, badgeLabel }) => (
            <Card
              key={scenario}
              as="article"
              onClick={() => onSelectScenario(scenario)}
              padding="md"
              glow="none"
              className="relative hover:border-shield-shieldPurple/60 hover:glow-purple"
            >
              <div
                className={`${iconBgClass} w-12 h-12 rounded-2xl flex items-center justify-center mb-4`}
              >
                <Icon size={24} className={iconTextClass} aria-hidden="true" />
              </div>
              <h2 className="text-base font-semibold text-shield-foreground mb-1">
                {triageFlows[scenario].displayName}
              </h2>
              {/* pr-20 keeps the text clear of the absolutely positioned
                  badge at narrow widths instead of running underneath it. */}
              <p className="text-sm text-shield-muted leading-snug pr-20">{description}</p>
              <div className="absolute bottom-4 right-4">
                <Badge variant={badgeVariant} label={badgeLabel} size="sm" />
              </div>
            </Card>
          ),
        )}
      </div>

      <p className="text-xs text-shield-muted text-center mt-6 max-w-md mx-auto">
        Not sure which applies? Choose &ldquo;Not Sure&rdquo; — we&apos;ll help
        you identify the situation. All responses are private and never stored.
      </p>
    </div>
  );
}

export default CrisisGateway;
