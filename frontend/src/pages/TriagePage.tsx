import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { TriageFlow } from "../components/crisis/TriageFlow";
import { Button } from "../components/shared/Button";
import { Card } from "../components/shared/Card";
import { Spinner } from "../components/shared/Spinner";
import { buildFallbackPlan } from "../data/actionPlanTemplates";
import { triageFlows } from "../data/triageFlows";
import { useNetworkStatus } from "../hooks/useNetworkStatus";
import { generatePlan } from "../lib/api";
import { useShieldStore } from "../store/shield";
import {
  CRISIS_SCENARIOS,
  type CrisisScenario,
  type PlanTriageResult,
  type TriageSeverity,
} from "../types/shield";

/**
 * Triage page assembly (Phase 6 §6.9): client-side flow → severity +
 * age gate → POST /plan (real Phase 2 shape) → on failure, inline error
 * banner + one manual retry → static template fallback.
 */

function isValidScenario(value: string | undefined): value is CrisisScenario {
  return value !== undefined && (CRISIS_SCENARIOS as readonly string[]).includes(value);
}

export default function TriagePage() {
  const navigate = useNavigate();
  const { scenario } = useParams<{ scenario: string }>();
  const valid = isValidScenario(scenario);

  const setScenario = useShieldStore((s) => s.setScenario);
  const setTriageSeverity = useShieldStore((s) => s.setTriageSeverity);
  const setIsMinor = useShieldStore((s) => s.setIsMinor);
  const setPlanStatus = useShieldStore((s) => s.setPlanStatus);
  const setActionPlan = useShieldStore((s) => s.setActionPlan);
  // Read before any early return: hooks must run in the same order on every
  // render (§9.1 — caught by react-hooks/rules-of-hooks).
  const planStatus = useShieldStore((s) => s.planStatus);
  const loading = planStatus === "loading";

  const { isOnline } = useNetworkStatus();
  const [planError, setPlanError] = useState(false);
  const triageResultRef = useRef<PlanTriageResult | null>(null);
  const retriedRef = useRef(false);

  // Mount guard: invalid scenario → gateway; keep store in sync with URL.
  useEffect(() => {
    if (!valid) {
      navigate("/crisis", { replace: true });
      return;
    }
    if (useShieldStore.getState().activeScenario !== scenario) {
      setScenario(scenario);
    }
  }, [valid, scenario, setScenario, navigate]);

  const requestPlan = useCallback(
    async (result: PlanTriageResult, allowFallback: boolean) => {
      if (!valid) return;
      setPlanStatus("loading");
      setPlanError(false);

      // §8.2 — offline: skip the API and go straight to the local template.
      // Crisis guidance must never be blocked on connectivity.
      if (!isOnline) {
        const fallback = buildFallbackPlan(
          scenario,
          result.severity,
          result.isMinor ? true : null,
        );
        setActionPlan(fallback);
        setPlanStatus("success");
        navigate(`/crisis/${scenario}/plan`);
        return;
      }

      try {
        const plan = await generatePlan(scenario, result);
        setActionPlan(plan);
        setPlanStatus("success");
        navigate(`/crisis/${scenario}/plan`);
      } catch {
        setPlanStatus("error");
        if (allowFallback) {
          // Second failure (§6.9 step 7): static template fallback.
          const fallback = buildFallbackPlan(
            scenario,
            result.severity,
            result.isMinor ? true : null,
          );
          setActionPlan(fallback);
          setPlanStatus("success");
          navigate(`/crisis/${scenario}/plan`);
        } else {
          setPlanError(true);
        }
      }
    },
    [valid, scenario, isOnline, setActionPlan, setPlanStatus, navigate],
  );

  const handleTriageComplete = useCallback(
    (answers: boolean[], severity: TriageSeverity, isMinor: boolean | null) => {
      if (!valid) return;
      setTriageSeverity(severity);
      setIsMinor(isMinor);
      retriedRef.current = false;

      // Derive backend-only triage fields deterministically from answers.
      // Primary signal per scenario: the first question's answer.
      const first = answers[0] ?? false;
      const evidenceQ = answers[answers.length - 1] ?? false;
      const result: PlanTriageResult = {
        severity,
        isMinor: isMinor ?? false,
        evidenceExists:
          scenario === "sextortion" || scenario === "deepfake" ? evidenceQ : first,
        threatActive: first,
        moneyLost:
          scenario === "money_sent" ? true : scenario === "sextortion" ? (answers[1] ?? null) : null,
      };
      triageResultRef.current = result;
      void requestPlan(result, false);
    },
    [valid, scenario, setIsMinor, setTriageSeverity, requestPlan],
  );

  const handleRetry = useCallback(() => {
    const result = triageResultRef.current;
    if (result === null || retriedRef.current) return;
    retriedRef.current = true;
    void requestPlan(result, true);
  }, [requestPlan]);

  if (!valid) return null;

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-bold text-shield-foreground">
          {triageFlows[scenario].displayName}
        </h1>
      </section>

      {planError && (
        <Card padding="md" glow="none" className="border-shield-dangerRed/40">
          <p className="text-sm text-shield-foreground">
            We couldn&apos;t generate your plan — showing our best guidance instead.
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRetry}
            className="mt-3"
            disabled={loading}
          >
            Try again
          </Button>
        </Card>
      )}

      <TriageFlow
        scenario={scenario}
        onComplete={handleTriageComplete}
        onBack={() => navigate("/crisis")}
      />

      {loading && (
        <div className="fixed inset-0 bg-shield-deepNavy/80 backdrop-blur-sm flex flex-col items-center justify-center gap-4 z-50">
          <Spinner size="lg" color="cyan" />
          <p className="text-shield-foreground font-medium">
            {isOnline ? "Building your action plan..." : "Building your plan from local data..."}
          </p>
          <p className="text-shield-muted text-sm">
            {isOnline ? "This takes about 5 seconds" : "No connection needed"}
          </p>
        </div>
      )}
    </div>
  );
}
