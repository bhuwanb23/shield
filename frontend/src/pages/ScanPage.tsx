import { useEffect, useRef, useState } from "react";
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
import { Legend } from "../components/domain/Legend";
import { Readout } from "../components/domain/Readout";
import { Badge } from "../components/shared/Badge";
import { Button } from "../components/shared/Button";
import { Spinner } from "../components/shared/Spinner";
import { mergeLayerScores, useAnalyze } from "../hooks/useAnalyze";
import { useWasmEngine } from "../hooks/useWasmEngine";
import { useShieldStore } from "../store/shield";
import { cn } from "../lib/utils";
import type { CrisisScenario } from "../types/shield";

/**
 * Scan page: prototype instrument layout over the real 3-layer engine.
 * Left cell holds the input (sticky on desktop); right cell shows the
 * verdict, confidence, explanation, red flags, action steps, and the
 * crisis bridge as they become available.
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

const SAMPLES = [
  {
    tag: "Smishing",
    text: "FINAL NOTICE: Your account will be suspended within 24 hours. Verify your identity immediately at http://secure-login.verify-acct.co or legal action will be taken.",
  },
  {
    tag: "Windfall",
    text: "CONGRATULATIONS! You've been selected as a winner of a $500 Apple gift card. Claim your reward within 30 minutes: bit.ly/claim-now — keep this between us.",
  },
  {
    tag: "Benign",
    text: "hey, are we still on for dinner tomorrow? I'll bring the wine — see you at 7, and thanks again for Tuesday.",
  },
  {
    tag: "Crisis",
    text: "i can't go on anymore. there's no reason to live and i've thought about how i'd do it. please don't tell anyone.",
  },
];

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
  const startedAtRef = useRef<number | null>(null);
  const [lastLatencyMs, setLastLatencyMs] = useState<number | null>(null);
  const [sampleFill, setSampleFill] = useState<{ text: string; nonce: number } | null>(null);
  const sampleNonceRef = useRef(0);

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
    if (startedAtRef.current !== null) {
      setLastLatencyMs(Math.round(performance.now() - startedAtRef.current));
      startedAtRef.current = null;
    }
    if (window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT_PX - 1}px)`).matches) {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [phase]);

  const handleSubmit = (text: string) => {
    lastTextRef.current = text;
    startedAtRef.current = performance.now();
    setLastLatencyMs(null);
    void analyze(text);
  };

  const handleRetry = () => {
    if (lastTextRef.current !== "") void analyze(lastTextRef.current);
  };

  const loadSample = (text: string) => {
    reset();
    sampleNonceRef.current += 1;
    setSampleFill({ text, nonce: sampleNonceRef.current });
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
    <div className="mx-auto max-w-[1400px] px-4 pb-16 sm:px-6">
      <div className="pt-10">
        <Legend
          index="01"
          right={wasmReady ? "engine · on-device ML ready" : "engine · standby"}
        >
          Signal input
        </Legend>
        <h1 className="mt-6 max-w-[18ch] font-display text-[34px] font-semibold leading-[1.02] tracking-[-0.035em] text-ink sm:text-[46px]">
          Put the message under the lens.
        </h1>
        <p className="mt-4 max-w-[58ch] text-[15px] leading-relaxed text-body">
          Paste any suspicious message, link, or QR code text below. Analysis
          runs on your device first — personal details are stripped before
          anything is sent.
        </p>
      </div>

      {/* samples */}
      <div className="mt-7 flex flex-wrap items-center gap-2">
        <span className="legend mr-1">Load sample</span>
        {SAMPLES.map((s) => (
          <button
            key={s.tag}
            type="button"
            onClick={() => loadSample(s.text)}
            className="border border-hair px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-legend transition-colors duration-200 hover:border-hair-2 hover:bg-panel-3 hover:text-ink"
          >
            {s.tag}
          </button>
        ))}
      </div>

      {!wasmReady && (
        <p className="mt-4 flex items-center gap-2 text-sm text-legend">
          <Spinner size="xs" color="cyan" label="Loading ML engine" />
          Loading ML engine... (on-device checks will be available shortly)
        </p>
      )}

      {/* ============ hairline instrument grid ============ */}
      <div className="mt-6 grid gap-px overflow-hidden rounded-xl bg-hair lg:grid-cols-12">
        {/* input well */}
        <div className="bg-panel p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="legend">01 — Input well</span>
            <span className={cn("flex items-center gap-2")}>
              <span className={cn("h-1.5 w-1.5 rounded-full", wasmReady ? "bg-safe" : "bg-legend/50")} aria-hidden />
              <span className="legend">{wasmReady ? "ML ready" : "Loading"}</span>
            </span>
          </div>

          <div className="mt-4">
            <ScanInput
              onSubmit={handleSubmit}
              isAnalyzing={isAnalyzing}
              onClear={reset}
              externalText={sampleFill}
            />
          </div>

          {finalResult !== null && (
            <div className="mt-4">
              <SavePlan result={finalResult} />
            </div>
          )}
          <div className="lg:sticky lg:top-24" aria-hidden />
        </div>

        {/* signal output */}
        <div ref={resultsRef} className="relative overflow-hidden bg-panel p-5 sm:p-6 lg:col-span-7">
          {isAnalyzing && (
            <div aria-hidden className="pointer-events-none absolute inset-0 z-20">
              <div className="absolute inset-y-0 left-0 w-full overflow-hidden">
                <div className="h-full w-1/3 animate-sweep bg-gradient-to-r from-transparent via-signal/25 to-transparent" />
              </div>
              <div className="absolute inset-0 bg-panel/40" />
            </div>
          )}

          <div className="relative z-10 flex items-center justify-between">
            <span className="legend">02 — Signal output</span>
            {finalResult !== null && !isAnalyzing ? (
              <Badge variant={finalResult.verdict} pulse />
            ) : (
              <span className="flex items-center gap-2">
                <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", isAnalyzing ? "animate-pulse-glow bg-signal" : "bg-legend/50")} />
                <span className="legend">{isAnalyzing ? "Scanning" : "Idle"}</span>
              </span>
            )}
          </div>

          <div className="relative z-10 mt-6 flex flex-col gap-6">
            {phase === "error" && error !== null && (
              <div className="border border-danger/40 bg-danger/10 p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle size={20} className="mt-0.5 shrink-0 text-danger" aria-hidden />
                  <div className="flex flex-1 flex-col gap-3">
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        We couldn't complete the analysis
                      </p>
                      <p className="mt-1 text-sm text-body">{error.message}</p>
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
              </div>
            )}

            {showEmptyState && (
              <div className="flex min-h-[380px] flex-col items-center justify-center text-center">
                <ScanSearch size={40} className="text-legend" aria-hidden />
                <p className="mt-6 font-display text-[20px] font-medium tracking-[-0.01em] text-ink">
                  No scan yet
                </p>
                <p className="mt-3 max-w-[38ch] text-[13px] leading-relaxed text-legend">
                  Paste a suspicious message on the left and tap Analyze. Your
                  verdict, red flags, and a step-by-step action plan will appear
                  here.
                </p>
              </div>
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
                <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
                  <Readout label="Duration" value={lastLatencyMs !== null ? lastLatencyMs : "—"} {...(lastLatencyMs !== null ? { unit: "ms" } : {})} />
                  <Readout label="Layers" value={scanOffline ? "02" : "03"} tone="signal" />
                  <Readout label="Red flags" value={String(finalResult.redFlags.length).padStart(2, "0")} />
                  <Readout label="Confidence" value={finalResult.confidence} unit="%" tone="ink" />
                </div>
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
      </div>
    </div>
  );
}
