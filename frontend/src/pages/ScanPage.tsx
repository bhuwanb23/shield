import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, ScanSearch } from "lucide-react";
import { ActionSteps } from "../components/scan/ActionSteps";
import { ConfidenceMeter } from "../components/scan/ConfidenceMeter";
import { CrisisBridge } from "../components/scan/CrisisBridge";
import { ExplanationPanel } from "../components/scan/ExplanationPanel";
import { RedFlagsList } from "../components/scan/RedFlagsList";
import { SavePlan } from "../components/scan/SavePlan";
import { ScanInput } from "../components/scan/ScanInput";
import { VerdictDisplay } from "../components/scan/VerdictDisplay";
import { Button } from "../components/shared/Button";
import { Card } from "../components/shared/Card";
import { Spinner } from "../components/shared/Spinner";
import { mergeLayerScores, useAnalyze } from "../hooks/useAnalyze";
import { useWasmEngine } from "../hooks/useWasmEngine";
import { useShieldStore } from "../store/shield";
import type { CrisisScenario } from "../types/shield";

/**
 * Scan page (Phase 5 §5.11): two-column layout on desktop, stacked on
 * mobile. Left column holds the input (sticky on desktop); right column
 * shows the verdict, confidence, explanation, red flags, action steps,
 * and the crisis bridge as they become available.
 */

const MOBILE_BREAKPOINT_PX = 1024;

const CATEGORY_TO_SCENARIO: Partial<Record<string, CrisisScenario>> = {
  phishing: "account_hacked",
  task_job: "money_sent",
  impersonation: "impersonation",
  qr_quishing: "account_hacked",
  investment_crypto: "money_sent",
  romance_social: "not_sure",
};

export default function ScanPage() {
  const navigate = useNavigate();
  const setScenario = useShieldStore((s) => s.setScenario);
  const scanOffline = useShieldStore((s) => s.scanOffline);
  const { isReady: wasmReady } = useWasmEngine();

  const {
    layer1Result,
    layer3Result,
    finalResult,
    phase,
    error,
    analyze,
    reset,
  } = useAnalyze();

  const resultsRef = useRef<HTMLDivElement | null>(null);
  const lastTextRef = useRef<string>("");
  const prevPhaseRef = useRef<string>("idle");

  const isAnalyzing =
    phase === "stripping" ||
    phase === "local_analysis" ||
    phase === "api_call" ||
    phase === "merging";
  const showingPartial =
    finalResult === null &&
    layer1Result !== null &&
    (phase === "local_analysis" || phase === "api_call" || phase === "merging");

  // Mobile: scroll results into view when a scan completes.
  useEffect(() => {
    const justCompleted = phase === "complete" && prevPhaseRef.current !== "complete";
    prevPhaseRef.current = phase;
    if (!justCompleted) return;
    if (window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT_PX - 1}px)`).matches) {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [phase]);

  const handleSubmit = (text: string) => {
    lastTextRef.current = text;
    void analyze(text);
  };

  const handleRetry = () => {
    if (lastTextRef.current !== "") void analyze(lastTextRef.current);
  };

  const handleCrisisNavigate = (scenario: CrisisScenario | null) => {
    if (scenario !== null) {
      setScenario(scenario);
      navigate(`/crisis/${scenario}`);
    } else {
      navigate("/crisis");
    }
  };

  // Provisional partial result from local layers while the API is in flight.
  const partial =
    showingPartial && (layer1Result !== null || layer3Result !== null)
      ? mergeLayerScores({
          s1: layer1Result?.score ?? null,
          s2: null,
          s3: layer3Result?.score ?? null,
        })
      : null;

  const partialSourceLayers =
    partial !== null
      ? [
          ...(layer1Result !== null ? ["On-device ML"] : []),
          ...(layer3Result !== null ? ["Pattern Match"] : []),
        ]
      : [];

  const weightsLabel =
    finalResult !== null
      ? scanOffline
        ? `L1 57% · L3 43% (offline, final ${finalResult.score})`
        : `L1 40% · L2 30% · L3 30% (final ${finalResult.score})`
      : "L1 40% · L2 30% · L3 30%";

  const showEmptyState =
    phase === "idle" && finalResult === null && !showingPartial;

  // Explanation skeleton while the API (Layer 2) is still in flight.
  const layer2Pending =
    finalResult === null &&
    (phase === "local_analysis" || phase === "api_call");

  return (
    <div className="lg:grid lg:grid-cols-2 gap-8 items-start">
      {/* Left column — header, input, save actions */}
      <div className="lg:sticky lg:top-24 flex flex-col gap-4">
        <section>
          <h1 className="text-3xl font-bold tracking-tight">Scan for Scams</h1>
          <p className="text-shield-muted mt-2">
            Paste any suspicious message, link, or QR code text below. Analysis
            runs on your device first — personal details are stripped before
            anything is sent.
          </p>
        </section>

        {!wasmReady && (
          <p className="flex items-center gap-2 text-sm text-shield-muted">
            <Spinner size="xs" color="cyan" label="Loading ML engine" />
            Loading ML engine... (on-device checks will be available shortly)
          </p>
        )}

        <Card>
          <ScanInput
            onSubmit={handleSubmit}
            isAnalyzing={isAnalyzing}
            onClear={reset}
          />
        </Card>

        {finalResult !== null && <SavePlan result={finalResult} />}
      </div>

      {/* Right column — results */}
      <div ref={resultsRef} className="mt-8 lg:mt-0 flex flex-col gap-6">
        {phase === "error" && error !== null && (
          <Card glow="red" padding="md">
            <div className="flex items-start gap-3">
              <AlertCircle
                size={20}
                className="text-shield-dangerRed flex-shrink-0 mt-0.5"
                aria-hidden
              />
              <div className="flex flex-col gap-3 flex-1">
                <div>
                  <p className="text-sm font-semibold text-shield-foreground">
                    We couldn't complete the analysis
                  </p>
                  <p className="text-sm text-shield-muted mt-1">{error.message}</p>
                </div>
                {error.retryable && lastTextRef.current !== "" && (
                  <div>
                    <Button variant="secondary" size="sm" onClick={handleRetry}>
                      Retry
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </Card>
        )}

        {showEmptyState && (
          <Card padding="lg">
            <div className="flex flex-col items-center text-center gap-3 py-6">
              <ScanSearch size={40} className="text-shield-muted" aria-hidden />
              <p className="font-semibold text-shield-foreground">
                No scan yet
              </p>
              <p className="text-sm text-shield-muted max-w-sm">
                Paste a suspicious message on the left and tap Analyze. Your
                verdict, red flags, and a step-by-step action plan will appear
                here.
              </p>
            </div>
          </Card>
        )}

        {partial !== null && (
          <>
            <VerdictDisplay
              verdict={partial.verdict}
              score={partial.score}
              scamCategory={null}
              sourceLayers={partialSourceLayers}
              isPartial
            />
            <ConfidenceMeter confidence={partial.confidence} isPartial />
          </>
        )}

        {finalResult !== null && (
          <>
            <VerdictDisplay
              verdict={finalResult.verdict}
              score={finalResult.score}
              scamCategory={finalResult.category}
              sourceLayers={["On-device ML", "GPT-4o", "Pattern Match"]}
              isPartial={false}
            />
            <ConfidenceMeter confidence={finalResult.confidence} isPartial={false} />
          </>
        )}

        <ExplanationPanel
          explanation={finalResult?.explanation ?? null}
          isLoading={layer2Pending}
          layer1Result={layer1Result}
          layer3Result={layer3Result}
          layer2Score={finalResult?.layerScores.llm ?? null}
          finalScore={finalResult?.score ?? null}
          weightsLabel={weightsLabel}
          offline={scanOffline}
        />

        {finalResult !== null && (
          <>
            <RedFlagsList redFlags={finalResult.redFlags} isPartial={false} />
            <ActionSteps
              steps={finalResult.actionSteps}
              verdict={finalResult.verdict}
              scamCategory={finalResult.category}
              onCrisisClick={() =>
                handleCrisisNavigate(
                  finalResult.category === "none"
                    ? null
                    : (CATEGORY_TO_SCENARIO[finalResult.category] ?? null),
                )
              }
            />
            <CrisisBridge
              verdict={finalResult.verdict}
              scamCategory={finalResult.category}
              onCrisisNavigate={handleCrisisNavigate}
            />
          </>
        )}
      </div>
    </div>
  );
}
