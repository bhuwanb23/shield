import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "../components/shared/Button";
import { Card } from "../components/shared/Card";
import { ProgressBar } from "../components/shared/ProgressBar";
import { useShieldStore } from "../store/shield";
import { CRISIS_SCENARIOS, type CrisisScenario } from "../types/shield";

function isValidScenario(value: string | undefined): value is CrisisScenario {
  return value !== undefined && (CRISIS_SCENARIOS as readonly string[]).includes(value);
}

export default function TriagePage() {
  const navigate = useNavigate();
  const { scenario } = useParams<{ scenario: string }>();
  const activeScenario = useShieldStore((s) => s.activeScenario);
  const triagePage = useShieldStore((s) => s.triagePage);
  const setScenario = useShieldStore((s) => s.setScenario);

  const valid = isValidScenario(scenario);

  useEffect(() => {
    if (!valid) {
      navigate("/crisis", { replace: true });
      return;
    }
    // Keep the store in sync with the URL (covers direct links / refresh).
    if (activeScenario === null) {
      setScenario(scenario);
    }
  }, [valid, scenario, activeScenario, setScenario, navigate]);

  // Approximate progress — final question count is known in Phase 6 (§4.9).
  const progress = Math.min(100, (triagePage / 5) * 100);

  return (
    <div className="space-y-6">
      <ProgressBar value={progress} colorScale="confidence" aria-label="Triage progress" />
      <Card>
        {/* TriageQuestion component — Phase 6 */}
        <p className="text-shield-muted">Guided questions land in Phase 6.</p>
      </Card>
      <div className="flex gap-3">
        <Button variant="primary" disabled onClick={() => {}}>
          Yes
        </Button>
        <Button variant="secondary" disabled onClick={() => {}}>
          No
        </Button>
      </div>
    </div>
  );
}
