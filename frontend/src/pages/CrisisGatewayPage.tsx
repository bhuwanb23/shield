import { useNavigate } from "react-router-dom";
import {
  Camera,
  HelpCircle,
  ImageOff,
  ShieldAlert,
  UserX,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Card } from "../components/shared/Card";
import { useShieldStore } from "../store/shield";
import type { CrisisScenario } from "../types/shield";

interface ScenarioCard {
  scenario: CrisisScenario;
  name: string;
  description: string;
  Icon: LucideIcon;
}

const SCENARIOS: ScenarioCard[] = [
  {
    scenario: "sextortion",
    name: "Sextortion",
    description: "Someone is threatening to share intimate images",
    Icon: ShieldAlert,
  },
  {
    scenario: "deepfake",
    name: "Deepfake / AI Images",
    description: "Fake images or videos made to look like you",
    Icon: ImageOff,
  },
  {
    scenario: "money_sent",
    name: "I Sent Money",
    description: "You were tricked into sending money or gift cards",
    Icon: Wallet,
  },
  {
    scenario: "account_hacked",
    name: "Account Hacked",
    description: "Someone got access to your accounts",
    Icon: Camera,
  },
  {
    scenario: "impersonation",
    name: "Impersonation",
    description: "Someone is pretending to be you or someone you trust",
    Icon: UserX,
  },
  {
    scenario: "not_sure",
    name: "Not Sure",
    description: "Something feels wrong but I'm not certain what",
    Icon: HelpCircle,
  },
];

export default function CrisisGatewayPage() {
  const navigate = useNavigate();
  const setScenario = useShieldStore((s) => s.setScenario);

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl font-bold tracking-tight">Get Crisis Help</h1>
        <p className="text-shield-muted mt-2">
          Choose what's happening. Everything here is private and confidential.
        </p>
      </section>

      <div className="grid gap-4 xs:grid-cols-1 sm:grid-cols-2">
        {SCENARIOS.map(({ scenario, name, description, Icon }) => (
          <Card
            key={scenario}
            onClick={() => {
              setScenario(scenario);
              navigate(`/crisis/${scenario}`);
            }}
          >
            <div className="flex flex-col items-start gap-2">
              <Icon className="h-8 w-8 opacity-60 text-shield-shieldPurple" aria-hidden="true" />
              <h2 className="text-lg font-semibold">{name}</h2>
              <p className="text-sm text-shield-muted">{description}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
