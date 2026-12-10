import { HeartHandshake, MessageSquare, Phone } from "lucide-react";
import type { CrisisScenario, ScamCategory, Verdict } from "../../types/shield";
import { Button } from "../shared/Button";
import { Card } from "../shared/Card";
import { externalLinkProps } from "../../lib/links";

/**
 * Crisis bridge (Phase 5 §5.9): renders only for danger/uncertain verdicts.
 * Category→scenario mapping pre-selects the closest crisis path; the crisis
 * lines (988 / 741741) are always visible inside the bridge.
 */

export interface CrisisBridgeProps {
  verdict: Verdict;
  scamCategory: ScamCategory | null;
  onCrisisNavigate: (scenario: CrisisScenario | null) => void;
}

const CATEGORY_TO_SCENARIO: Partial<Record<ScamCategory, CrisisScenario>> = {
  phishing: "account_hacked",
  task_job: "money_sent",
  impersonation: "impersonation",
  qr_quishing: "account_hacked",
  investment_crypto: "money_sent",
  romance_social: "not_sure",
};

export function CrisisBridge({
  verdict,
  scamCategory,
  onCrisisNavigate,
}: CrisisBridgeProps) {
  if (verdict !== "danger" && verdict !== "uncertain") {
    return null;
  }

  const mappedScenario =
    scamCategory !== null && scamCategory !== "none"
      ? (CATEGORY_TO_SCENARIO[scamCategory] ?? null)
      : null;

  return (
    <Card padding="lg" glow="purple" className="border-l-4 border-l-shield-electricViolet">
      <div className="flex items-center gap-2 mb-3">
        <HeartHandshake size={20} className="text-shield-supportTeal" aria-hidden />
        <h3 className="text-sm font-semibold text-shield-foreground">
          Need more support?
        </h3>
      </div>
      <p className="text-sm text-shield-muted mb-4">
        Our step-by-step crisis guide gives you a personalized action plan —
        private, free, and built for students.
      </p>
      <Button
        variant="primary"
        size="lg"
        className="w-full"
        onClick={() => onCrisisNavigate(mappedScenario)}
      >
        Get Crisis Help →
      </Button>
      <div className="flex flex-col sm:flex-row gap-2 justify-center mt-4 pt-4 border-t border-shield-border">
        {/* Always use externalLinkProps() for external links — see SECURITY.md */}
        <a
          href="https://988lifeline.org"
          {...externalLinkProps}
          className="flex items-center gap-1.5 text-sm text-shield-supportTeal hover:underline"
        >
          <Phone size={14} aria-hidden />
          988 Suicide &amp; Crisis Lifeline
        </a>
        <a
          href="https://crisistextline.org"
          {...externalLinkProps}
          className="flex items-center gap-1.5 text-sm text-shield-supportTeal hover:underline"
        >
          <MessageSquare size={14} aria-hidden />
          Text HOME to 741741
        </a>
      </div>
    </Card>
  );
}

export default CrisisBridge;
