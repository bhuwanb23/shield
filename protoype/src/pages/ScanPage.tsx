import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Eraser, Radar, ShieldAlert, TriangleAlert } from "lucide-react";
import { Legend } from "@/components/domain/Legend";
import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { ProgressBar } from "@/components/shared/ProgressBar";
import { Spinner } from "@/components/shared/Spinner";
import { Readout } from "@/components/domain/Readout";
import { useShield } from "@/store/shield";
import { useWasmEngine } from "@/hooks/useWasmEngine";
import { analyzeText } from "@/lib/api";
import { ShieldError } from "@/lib/schemas";
import { cn } from "@/utils/cn";
import type { Verdict } from "@/lib/schemas";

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

const TONE: Record<Verdict, "safe" | "amber" | "danger" | "signal"> = {
  safe: "safe",
  suspicious: "amber",
  danger: "danger",
  uncertain: "signal",
};

const WORD: Record<Verdict, string> = {
  safe: "Clear",
  suspicious: "Suspicious",
  danger: "Danger",
  uncertain: "Uncertain",
};

const ease = [0.16, 1, 0.3, 1] as const;

export function ScanPage() {
  const inputText = useShield((s) => s.inputText);
  const setInput = useShield((s) => s.setInput);
  const scanResult = useShield((s) => s.scanResult);
  const scanStatus = useShield((s) => s.scanStatus);
  const scanError = useShield((s) => s.scanError);
  const scanDegraded = useShield((s) => s.scanDegraded);
  const setScanResult = useShield((s) => s.setScanResult);
  const setScanStatus = useShield((s) => s.setScanStatus);
  const clearScan = useShield((s) => s.clearScan);

  const engine = useWasmEngine();
  const [localError, setLocalError] = useState<string | null>(null);

  const loading = scanStatus === "loading";
  const ready = inputText.trim().length >= 8;

  const run = useCallback(async () => {
    if (!ready || loading) return;
    setLocalError(null);
    setScanStatus("loading");
    try {
      // give the sweep time to traverse — this is the instrument settling
      await new Promise((r) => window.setTimeout(r, 760));
      const { data, degraded } = await analyzeText(
        inputText,
        engine.classifyText,
        engine.source === "worker" ? "wasm" : "local",
      );
      setScanResult(data, degraded);
    } catch (err) {
      const msg =
        err instanceof ShieldError ? err.message : "Analysis failed unexpectedly.";
      setScanStatus("error", msg);
      setLocalError(msg);
    }
  }, [ready, loading, inputText, engine.classifyText, setScanResult, setScanStatus]);

  const crisisHit =
    scanResult?.signals.some((s) => s.id.startsWith("crisis")) ?? false;

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-16 sm:px-6">
      <div className="pt-10">
        <Legend
          index="03"
          right={
            engine.isReady
              ? engine.degraded
                ? "engine · main thread"
                : "engine · wasm worker"
              : "engine · standby"
          }
        >
          Signal input
        </Legend>
        <h1 className="mt-6 max-w-[18ch] font-display text-[34px] font-semibold leading-[1.02] tracking-[-0.035em] text-ink sm:text-[46px]">
          Put the message under the lens.
        </h1>
        <p className="mt-4 max-w-[58ch] text-[15px] leading-relaxed text-body">
          Nothing you paste here is stored or sent anywhere it does not have to
          go. Personal details are masked before the text leaves this tab.
        </p>
      </div>

      {/* samples */}
      <div className="mt-7 flex flex-wrap items-center gap-2">
        <span className="legend mr-1">Load sample</span>
        {SAMPLES.map((s) => (
          <button
            key={s.tag}
            type="button"
            onClick={() => {
              setInput(s.text);
              clearScan();
            }}
            className={cn(
              "border border-hair px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-legend",
              "transition-colors duration-200 hover:border-hair-2 hover:bg-panel-3 hover:text-ink",
            )}
          >
            {s.tag}
          </button>
        ))}
      </div>

      {/* ================ hairline instrument grid ================ */}
      <div className="mt-6 grid gap-px overflow-hidden rounded-xl bg-hair lg:grid-cols-12">
        {/* ---------------- input well ---------------- */}
        <div className="bg-panel p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="legend">01 — Input well</span>
            <span className="font-mono tnum text-[10px] tracking-[0.14em] text-legend">
              {String(inputText.length).padStart(4, "0")} ch
            </span>
          </div>

          <div className="relative mt-4">
            <textarea
              value={inputText}
              onChange={(e) => {
                setInput(e.target.value);
                if (scanStatus !== "idle") setScanStatus("idle");
              }}
              spellCheck={false}
              rows={11}
              placeholder="Paste the message here — an SMS, an email, a DM, a comment."
              className="w-full resize-y rounded-lg border border-hair bg-panel-3/70 p-4 font-mono text-[13px] leading-[1.75] text-ink placeholder:text-legend focus:border-signal focus:outline-none"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-signal/50 to-transparent"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              onClick={() => void run()}
              disabled={!ready || loading}
              size="lg"
              className="min-w-[168px]"
              icon={<Radar size={14} strokeWidth={1.8} />}
            >
              {loading ? "Analysing" : "Analyze"}
            </Button>
            <Button
              onClick={() => {
                clearScan();
                setLocalError(null);
              }}
              variant="ghost"
              size="lg"
              icon={<Eraser size={14} strokeWidth={1.8} />}
            >
              Clear
            </Button>
          </div>

          {!ready && !loading && (
            <p className="mt-4 border-t border-hair pt-3 text-[12px] leading-relaxed text-legend">
              Enter at least 8 characters to arm the analyzer.
            </p>
          )}

          {(scanError || localError) && scanStatus === "error" && (
            <div className="mt-4 border border-danger/40 bg-danger/8 p-4">
              <div className="flex items-center gap-2 text-danger">
                <TriangleAlert size={13} strokeWidth={1.9} />
                <span className="legend text-danger">Analysis failed</span>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-body">
                {scanError ?? localError}
              </p>
            </div>
          )}
        </div>

        {/* ---------------- output instrument ---------------- */}
        <div className="relative overflow-hidden bg-panel p-5 sm:p-6 lg:col-span-7">
          {/* calibration sweep while analysing */}
          <AnimatePresence>
            {loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none absolute inset-0 z-20"
              >
                <div className="absolute inset-y-0 left-0 w-full overflow-hidden">
                  <div className="h-full w-1/3 animate-sweep bg-gradient-to-r from-transparent via-signal/25 to-transparent" />
                </div>
                <div className="absolute inset-0 bg-panel/40" />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative z-10 flex items-center justify-between">
            <span className="legend">02 — Signal output</span>
            {scanResult && !loading ? (
              <Badge variant={scanResult.verdict} pulse />
            ) : (
              <span className="flex items-center gap-2">
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    loading
                      ? "animate-pulse-glow bg-signal"
                      : "bg-legend/50",
                  )}
                />
                <span className="legend">
                  {loading ? "Scanning" : "Idle"}
                </span>
              </span>
            )}
          </div>

          {/* ---- empty state ---- */}
          {!scanResult && !loading && scanStatus !== "error" && (
            <div className="relative z-10 flex min-h-[380px] flex-col items-center justify-center text-center">
              <div className="ticks h-3 w-40 opacity-50" />
              <p className="mt-6 font-display text-[20px] font-medium tracking-[-0.01em] text-legend">
                Awaiting input
              </p>
              <p className="mt-3 max-w-[36ch] text-[13px] leading-relaxed text-legend">
                The instrument is powered but unarmed. Paste a message or load
                one of the samples to take a reading.
              </p>
            </div>
          )}

          {/* ---- loading state ---- */}
          {loading && (
            <div className="relative z-10 mt-8 min-h-[340px]">
              <Spinner label="Matching rules" className="text-signal" />
              <div className="mt-8 space-y-5">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="border-t border-hair pt-3">
                    <div
                      className="h-2.5 animate-pulse rounded-full bg-panel-3"
                      style={{ width: `${68 - i * 11}%`, animationDelay: `${i * 90}ms` }}
                    />
                    <div
                      className="mt-2.5 h-2 animate-pulse rounded-full bg-panel-3/70"
                      style={{ width: `${44 - i * 7}%`, animationDelay: `${i * 90 + 60}ms` }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ---- result ---- */}
          {scanResult && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease }}
              className="relative z-10"
            >
              <div className="mt-7 flex flex-wrap items-end justify-between gap-6">
                <div>
                  <div className="legend">Verdict</div>
                  <div
                    className={cn(
                      "mt-3 font-display text-[46px] font-bold uppercase leading-none tracking-[-0.04em] sm:text-[58px]",
                      TONE[scanResult.verdict] === "safe" && "text-safe",
                      TONE[scanResult.verdict] === "amber" && "text-amber",
                      TONE[scanResult.verdict] === "danger" && "text-danger",
                      TONE[scanResult.verdict] === "signal" && "text-signal",
                    )}
                  >
                    {WORD[scanResult.verdict]}
                  </div>
                </div>
                <div className="text-right">
                  <div className="legend">Threat score</div>
                  <div className="mt-3 font-mono tnum text-[34px] font-medium leading-none text-ink">
                    {String(scanResult.score).padStart(3, "0")}
                    <span className="text-[13px] text-legend">/100</span>
                  </div>
                </div>
              </div>

              <div className="mt-7">
                <ProgressBar
                  value={Math.round(scanResult.confidence * 100)}
                  tone={TONE[scanResult.verdict]}
                  label="Confidence"
                />
              </div>

              <p className="mt-6 border-t border-hair pt-4 text-[15px] leading-[1.7] text-body">
                {scanResult.summary}
              </p>

              {crisisHit && (
                <div className="mt-5 flex flex-wrap items-center gap-4 border border-danger/45 bg-danger/8 p-4">
                  <ShieldAlert size={16} strokeWidth={1.8} className="text-danger" />
                  <p className="min-w-[24ch] flex-1 text-[13px] leading-relaxed text-body">
                    This reads like a person in distress rather than an attack.
                    Scanning is the wrong tool now.
                  </p>
                  <Link to="/crisis">
                    <Button variant="danger" size="sm" iconRight={<ArrowRight size={13} strokeWidth={1.8} />}>
                      Crisis gateway
                    </Button>
                  </Link>
                </div>
              )}

              {/* signals */}
              <div className="mt-8">
                <div className="flex items-center justify-between pb-2">
                  <span className="legend">
                    Evidence · {String(scanResult.signals.length).padStart(2, "0")} fired
                  </span>
                  <span className="legend">Weight</span>
                </div>

                {scanResult.signals.length === 0 ? (
                  <div className="border-t border-hair py-6 text-center text-[13px] text-legend">
                    No rule matched. The engine will not manufacture certainty.
                  </div>
                ) : (
                  <ul>
                    {scanResult.signals.map((sig, i) => (
                      <motion.li
                        key={sig.id}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.34, ease, delay: 0.05 + i * 0.05 }}
                        className="grid grid-cols-[auto_1fr_auto] items-start gap-x-4 border-t border-hair py-3.5"
                      >
                        <span className="font-mono tnum pt-[3px] text-[10px] text-legend">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-display text-[15px] font-medium tracking-[-0.01em] text-ink">
                            {sig.label}
                          </span>
                          <span className="mt-1.5 block text-[13px] leading-relaxed text-legend">
                            {sig.detail}
                          </span>
                          <span className="mt-2 inline-block max-w-full truncate border border-hair bg-panel-3/60 px-2 py-1 font-mono text-[11px] text-signal">
                            “{sig.matched}”
                          </span>
                        </span>
                        <span className="w-[74px] pt-1">
                          <span className="block h-1.5 w-full overflow-hidden rounded-full bg-panel-3">
                            <span
                              className="block h-full"
                              style={{
                                width: `${Math.round(Math.min(1, sig.weight) * 100)}%`,
                                background:
                                  TONE[scanResult.verdict] === "danger"
                                    ? "var(--c-danger)"
                                    : TONE[scanResult.verdict] === "amber"
                                      ? "var(--c-amber)"
                                      : TONE[scanResult.verdict] === "safe"
                                        ? "var(--c-safe)"
                                        : "var(--c-signal)",
                              }}
                            />
                          </span>
                          <span className="mt-1.5 block text-right font-mono tnum text-[10px] text-legend">
                            {(sig.weight * 100).toFixed(0)}%
                          </span>
                        </span>
                      </motion.li>
                    ))}
                  </ul>
                )}
              </div>

              {/* meta readouts */}
              <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
                <Readout label="Characters" value={scanResult.chars} />
                <Readout label="PII redacted" value={String(scanResult.piiRedacted).padStart(2, "0")} tone="signal" />
                <Readout label="Latency" value={scanResult.latencyMs} unit="ms" />
                <Readout label="Engine" value={scanResult.engine.toUpperCase()} tone="shield" />
              </div>

              {scanDegraded && (
                <p className="mt-6 border-t border-hair pt-4 text-[12px] leading-relaxed text-amber">
                  Backend unreachable — verdict produced on-device. ({scanDegraded})
                </p>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
