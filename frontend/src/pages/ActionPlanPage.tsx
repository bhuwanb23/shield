import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ActionPlan } from "../components/crisis/ActionPlan";
import { EvidenceGuide } from "../components/crisis/EvidenceGuide";
import { ResourceLinks } from "../components/crisis/ResourceLinks";
import { SaveCrisisPlan } from "../components/crisis/SaveCrisisPlan";
import { Badge, type BadgeVariant } from "../components/shared/Badge";
import { Button } from "../components/shared/Button";
import { Card } from "../components/shared/Card";
import { Legend } from "../components/domain/Legend";
import { triageFlows } from "../data/triageFlows";
import { useNetworkStatus } from "../hooks/useNetworkStatus";
import { useShieldStore } from "../store/shield";
import type { TriageSeverity } from "../types/shield";

/**
 * Action plan page assembly: guards, scenario/severity pills,
 * `#crisis-plan-content` screenshot target, save bar, start-over.
 */

const SEVERITY_BADGE: Record<TriageSeverity, BadgeVariant> = {
  critical: "danger",
  high: "suspicious",
  medium: "uncertain",
  low: "safe",
};

const PRIORITY_WORD: Record<string, string> = {
  immediate: "🔴 Do Immediately",
  today: "🟡 Do Today",
  this_week: "🟢 Do This Week",
};

void PRIORITY_WORD;

export default function ActionPlanPage() {
  const navigate = useNavigate();
  const actionPlan = useShieldStore((s) => s.actionPlan);
  const activeScenario = useShieldStore((s) => s.activeScenario);
  const triageSeverity = useShieldStore((s) => s.triageSeverity);
  const isMinor = useShieldStore((s) => s.isMinor);
  const resetCrisis = useShieldStore((s) => s.resetCrisis);
  const { isOnline } = useNetworkStatus();

  useEffect(() => {
    if (actionPlan === null || activeScenario === null) {
      navigate("/crisis", { replace: true });
    }
  }, [actionPlan, activeScenario, navigate]);

  if (actionPlan === null || activeScenario === null) return null;

  const severity: TriageSeverity = triageSeverity ?? "high";
  const isSextortionOrDeepfake =
    activeScenario === "sextortion" || activeScenario === "deepfake";

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 px-4 pb-16 sm:px-6">
      <div className="pt-8">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/crisis")}
          className="no-print"
        >
          ← Back to Crisis Help
        </Button>
      </div>

      <section>
        <Legend index="05" right="Work at your own pace">Your plan</Legend>
        <h1 className="mt-6 font-display text-[32px] font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-[42px]">
          Your Crisis Action Plan
        </h1>
        <p className="mt-3 max-w-[56ch] text-[15px] leading-relaxed text-body">
          Follow these steps at your own pace. You are not alone.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Badge
            variant={SEVERITY_BADGE[severity]}
            label={triageFlows[activeScenario].displayName}
          />
          <Badge variant="uncertain" label={severity.toUpperCase()} size="sm" />
        </div>
      </section>

      {!isOnline && (
        <Card padding="md" glow="none" className="border-amber/40">
          <p className="text-sm text-ink">
            You&apos;re offline — this plan was built from SHIELD&apos;s built-in guidance.
            Every step below still works without a connection.
          </p>
        </Card>
      )}

      <div id="crisis-plan-content" className="space-y-6">
        <ActionPlan plan={actionPlan} scenario={activeScenario} severity={severity} />
        <ResourceLinks
          scenario={activeScenario}
          isMinor={isMinor}
          planResources={actionPlan.resources}
          crisisLines={actionPlan.crisisLines}
          showTakeItDown={actionPlan.showTakeItDown}
          showStopncii={actionPlan.showStopncii}
        />
        <EvidenceGuide
          scenario={activeScenario}
          defaultExpanded={isSextortionOrDeepfake}
        />
      </div>

      <SaveCrisisPlan plan={actionPlan} scenario={activeScenario} severity={severity} />

      <hr className="border-hair my-6 no-print" />
      <Button
        variant="ghost"
        onClick={() => {
          resetCrisis();
          navigate("/crisis");
        }}
        className="no-print"
      >
        ← Start a New Scenario
      </Button>
    </div>
  );
}
