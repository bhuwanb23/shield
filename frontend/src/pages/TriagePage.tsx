import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { TriageFlow } from "../components/crisis/TriageFlow";
import { Legend } from "../components/domain/Legend";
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
 * Triage page assembly: client-side flow -> severity + age gate ->
 * POST /plan -> on failure, inline error banner + one manual retry ->
 * static template fallback. Offline goes straight to the local template.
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
  // Read before any early return: hooks must run in the same order on every render.
  const planStatus = useShieldStore((s) => s.planStatus);
  const loading = planStatus === "loading";

  const { isOnline } = useNetworkStatus();
  const [planError, setPlanError] = useState(false);
  const triageResultRef = useRef<PlanTriageResult | null>(null);
  const retriedRef = useRef(false);

  // Mount guard: invalid scenario -> gateway; keep store in sync with URL.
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

      // Offline: skip the API and go straight to the local template.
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
          // Second failure: static template fallback.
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

  const flow = triageFlows[scenario];
  const crumbIndex = String(
    ["sextortion", "deepfake", "money_sent", "account_hacked", "impersonation", "not_sure"].indexOf(scenario) + 1,
  ).padStart(2, "0");

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 px-4 pb-16 sm:px-6">
      <div className="pt-10">
        <Legend
          index={crumbIndex}
          right={`Up to ${flow.questions.length} questions · one at a time`}
        >
          Crisis triage
        </Legend>
        <h1 className="mt-6 max-w-[20ch] font-display text-[32px] font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-[42px]">
          {flow.displayName}
        </h1>
        <p className="mt-3 max-w-[56ch] text-[14px] leading-relaxed text-body">
          Answer honestly, one question at a time. There are no wrong answers
          here, and nothing you answer is stored.
        </p>
      </div>

      {planError && (
        <Card padding="md" glow="none" className="border-danger/40">
          <p className="text-sm text-ink">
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
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-[var(--c-overlay)] backdrop-blur-sm">
          <Spinner size="lg" color="cyan" />
          <p className="font-medium text-ink">
            {isOnline ? "Building your action plan..." : "Building your plan from local data..."}
          </p>
          <p className="text-sm text-legend">
            {isOnline ? "This takes about 5 seconds" : "No connection needed"}
          </p>
        </div>
      )}
    </div>
  );
}
