import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../components/shared/Button";
import { Card } from "../components/shared/Card";
import { useShieldStore } from "../store/shield";

export default function ActionPlanPage() {
  const navigate = useNavigate();
  const actionPlan = useShieldStore((s) => s.actionPlan);
  const activeScenario = useShieldStore((s) => s.activeScenario);
  const resetCrisis = useShieldStore((s) => s.resetCrisis);

  useEffect(() => {
    if (actionPlan === null || activeScenario === null) {
      navigate("/crisis", { replace: true });
    }
  }, [actionPlan, activeScenario, navigate]);

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl font-bold tracking-tight">Your Action Plan</h1>
        <p className="text-shield-muted mt-2">
          Follow these steps at your own pace. You are not alone.
        </p>
      </section>

      <Card>
        {/* ActionPlanSteps component — Phase 6 */}
        <p className="text-shield-muted">Your step-by-step plan lands in Phase 6.</p>
      </Card>

      <Button
        variant="ghost"
        onClick={() => {
          resetCrisis();
          navigate("/crisis");
        }}
      >
        Start Over
      </Button>
    </div>
  );
}
