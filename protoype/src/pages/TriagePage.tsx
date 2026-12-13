import { useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import { Legend } from "@/components/domain/Legend";
import { Button } from "@/components/shared/Button";
import { ProgressBar } from "@/components/shared/ProgressBar";
import { Spinner } from "@/components/shared/Spinner";
import { getScenario } from "@/lib/scenarios";
import { submitTriage } from "@/lib/api";
import { useShield } from "@/store/shield";
import { cn } from "@/utils/cn";

const ease = [0.16, 1, 0.3, 1] as const;

export function TriagePage() {
  const { scenario } = useParams();
  const sc = getScenario(scenario);
  const navigate = useNavigate();

  const activeScenario = useShield((s) => s.activeScenario);
  const setScenario = useShield((s) => s.setScenario);
  const answers = useShield((s) => s.triageAnswers);
  const page = useShield((s) => s.triagePage);
  const addTriageAnswer = useShield((s) => s.addTriageAnswer);
  const setTriagePage = useShield((s) => s.setTriagePage);
  const setTriageResult = useShield((s) => s.setTriageResult);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dir, setDir] = useState<1 | -1>(1);

  useEffect(() => {
    if (sc && activeScenario !== sc.key) setScenario(sc.key);
  }, [sc, activeScenario, setScenario]);

  if (!sc) return <Navigate to="/crisis" replace />;

  const total = sc.questions.length;
  const idx = Math.min(page, total - 1);
  const q = sc.questions[idx];
  const answeredCount = answers.filter((a) => typeof a === "boolean").length;
  const current = answers[idx];
  const hasAnswer = typeof current === "boolean";
  const isLast = idx >= total - 1;
  const progress = Math.round((answeredCount / total) * 100);

  const answer = (value: boolean) => {
    setError(null);
    addTriageAnswer(idx, value);
  };

  const go = (delta: number) => {
    setDir(delta > 0 ? 1 : -1);
    setTriagePage(idx + delta);
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const { data } = await submitTriage(sc.key, answers);
      setTriageResult(data);
      navigate(`/crisis/${sc.key}/plan`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit triage.");
    } finally {
      setBusy(false);
    }
  };

  if (!q) return <Navigate to={`/crisis/${sc.key}`} replace />;

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-20 sm:px-6">
      <div className="pt-10">
        <Legend
          index={sc.index}
          right={`Question ${String(idx + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`}
        >
          {sc.title} · triage
        </Legend>
      </div>

      <div className="mt-6 grid gap-px bg-hair lg:grid-cols-12">
        {/* ---------- progress rail ---------- */}
        <aside className="bg-panel p-5 sm:p-6 lg:col-span-4 xl:col-span-3">
          <div className="lg:sticky lg:top-[76px]">
            <span className="legend">Progress</span>
            <div className="mt-4">
              <ProgressBar value={progress} tone="shield" showValue={false} />
            </div>

            <ol className="mt-6 space-y-0">
              {sc.questions.map((item, i) => {
                const a = answers[i];
                const done = typeof a === "boolean";
                const active = i === idx;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (i <= answeredCount) {
                          setDir(i > idx ? 1 : -1);
                          setTriagePage(i);
                        }
                      }}
                      disabled={i > answeredCount}
                      className={cn(
                        "flex w-full items-center gap-3 border-b border-hair py-3 text-left transition-colors duration-200",
                        active ? "text-ink" : "text-legend",
                        i <= answeredCount
                          ? "hover:text-body"
                          : "cursor-not-allowed opacity-45",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-5 w-5 shrink-0 items-center justify-center border font-mono text-[9px]",
                          done
                            ? "border-safe/50 bg-safe/12 text-safe"
                            : active
                              ? "border-signal/60 text-signal"
                              : "border-hair text-legend",
                        )}
                      >
                        {done ? <Check size={11} strokeWidth={2.4} /> : String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[13px]">
                        {item.prompt}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="mt-6 border-t border-hair pt-4">
              <span className="legend">Answered</span>
              <div className="mt-2 font-mono tnum text-[22px] leading-none text-ink">
                {String(answeredCount).padStart(2, "0")}
                <span className="text-[12px] text-legend">/{String(total).padStart(2, "0")}</span>
              </div>
            </div>
          </div>
        </aside>

        {/* ---------- question ---------- */}
        <div className="relative overflow-hidden bg-panel p-5 sm:p-8 lg:col-span-8 xl:col-span-9">
          <AnimatePresence mode="wait" initial={false} custom={dir}>
            <motion.div
              key={q.id}
              custom={dir}
              initial={{ opacity: 0, x: dir * 22 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -18 }}
              transition={{ duration: 0.28, ease }}
            >
              <div className="flex items-center gap-3">
                <span className="font-mono tnum text-[11px] tracking-[0.16em] text-ink">
                  Q{String(idx + 1).padStart(2, "0")}
                </span>
                <span aria-hidden className="h-px flex-1 bg-hair" />
                <span className="legend">Weight {(q.weight * 100).toFixed(0)}%</span>
              </div>

              <h1 className="mt-8 max-w-[24ch] font-display text-[27px] font-semibold leading-[1.16] tracking-[-0.03em] text-ink sm:text-[36px]">
                {q.prompt}
              </h1>

              <p className="mt-5 max-w-[56ch] border-l-2 border-ink/50 pl-4 text-[14px] leading-relaxed text-body">
                {q.hint}
              </p>

              {/* answer toggles */}
              <div className="mt-10 grid gap-px bg-hair sm:grid-cols-2">
                {[
                  { v: true, label: "Yes", icon: Check, on: current === true },
                  { v: false, label: "No", icon: X, on: current === false },
                ].map(({ v, label, icon: Icon, on }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => answer(v)}
                    className={cn(
                      "group relative flex items-center justify-between gap-4 px-5 py-6 text-left transition-colors duration-250",
                      on
                        ? "bg-ink/14"
                        : "bg-panel hover:bg-panel-2",
                    )}
                  >
                    <span className="flex items-center gap-4">
                      <span
                        className={cn(
                          "flex h-9 w-9 items-center justify-center border transition-colors duration-200",
                          on
                            ? "border-ink bg-ink/20 text-ink"
                            : "border-hair text-legend group-hover:border-hair-2 group-hover:text-body",
                        )}
                      >
                        <Icon size={15} strokeWidth={2} />
                      </span>
                      <span
                        className={cn(
                          "font-display text-[21px] font-semibold tracking-[-0.02em]",
                          on ? "text-ink" : "text-ink",
                        )}
                      >
                        {label}
                      </span>
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        "h-2 w-2 rounded-full transition-all duration-200",
                        on
                          ? "bg-ink "
                          : "bg-panel-3",
                      )}
                    />
                  </button>
                ))}
              </div>

              {error && (
                <p className="mt-5 border border-danger/40 bg-danger/8 px-4 py-3 text-[13px] text-body">
                  {error}
                </p>
              )}
            </motion.div>
          </AnimatePresence>

          {/* controls */}
          <div className="mt-9 flex flex-wrap items-center gap-3 border-t border-hair pt-6">
            <Button
              variant="ghost"
              size="md"
              onClick={() => go(-1)}
              disabled={idx === 0 || busy}
              icon={<ArrowLeft size={14} strokeWidth={1.8} />}
            >
              Back
            </Button>

            {isLast ? (
              <Button
                size="md"
                onClick={() => void submit()}
                disabled={!hasAnswer || busy}
                className="min-w-[176px]"
                iconRight={
                  busy ? undefined : <ArrowRight size={14} strokeWidth={1.8} />
                }
              >
                {busy ? "Submitting" : "Build my plan"}
              </Button>
            ) : (
              <Button
                size="md"
                onClick={() => go(1)}
                disabled={!hasAnswer}
                className="min-w-[132px]"
                iconRight={<ArrowRight size={14} strokeWidth={1.8} />}
              >
                Next
              </Button>
            )}

            {busy && <Spinner label="Scoring" className="ml-2 text-shield" />}
            {!hasAnswer && !busy && (
              <span className="legend ml-1">Select yes or no to continue</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
