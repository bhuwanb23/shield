import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { Legend } from "../components/domain/Legend";
import { Readout } from "../components/domain/Readout";
import { Button } from "../components/shared/Button";
import { ProgressBar } from "../components/shared/ProgressBar";
import {
  PRACTICE_STORIES,
  scorePercent,
  scoreVerdict,
  type PracticeReply,
  type PracticeStory,
} from "../data/practiceStories";
import { cn } from "../lib/utils";

interface PickRecord {
  storyStep: number;
  reply: PracticeReply;
}

type Phase = "stories" | "playing" | "done";

export default function PracticePage() {
  const [phase, setPhase] = useState<Phase>("stories");
  const [story, setStory] = useState<PracticeStory | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [picked, setPicked] = useState<PracticeReply | null>(null);
  const [history, setHistory] = useState<PickRecord[]>([]);

  const safeCount = useMemo(
    () => history.filter((h) => h.reply.safe).length,
    [history],
  );
  const percent = story ? scorePercent(safeCount, story.steps.length) : 0;

  function startStory(next: PracticeStory) {
    setStory(next);
    setStepIndex(0);
    setPicked(null);
    setHistory([]);
    setPhase("playing");
  }

  function pick(reply: PracticeReply) {
    if (picked) return;
    setPicked(reply);
    setHistory((prev) => [...prev, { storyStep: stepIndex, reply }]);
  }

  function nextStep() {
    if (!story) return;
    setPicked(null);
    if (stepIndex + 1 >= story.steps.length) {
      setPhase("done");
    } else {
      setStepIndex((i) => i + 1);
    }
  }

  const currentStep = story ? story.steps[stepIndex] : undefined;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:px-10">
      <Legend index="04" right="Fake chat · Pick your reply · Offline game">
        Practice Room
      </Legend>

      <h1 className="mt-5 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
        Beat the scammer{" "}
        <span className="text-shield">before it is real.</span>
      </h1>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-body sm:text-base">
        This is a safe practice game. Every chat is fake. No real person is
        talking to you. Nothing you pick here is saved or sent anywhere. You
        read the scammer message, you pick a reply, and you learn why it was
        safe or risky.
      </p>

      {phase === "stories" && (
        <div className="mt-8 grid gap-px overflow-hidden rounded-xl bg-hair sm:grid-cols-3">
          {PRACTICE_STORIES.map((s, i) => (
            <div key={s.id} className="flex flex-col bg-panel p-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-legend">
                  {`Story 0${i + 1}`}
                </span>
                <span className="rounded-full border border-hair-2 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-signal">
                  {s.tag}
                </span>
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold text-ink">
                {s.title}
              </h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-body">
                {s.intro}
              </p>
              <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.14em] text-legend">
                {`${s.steps.length} moments · about 1 minute`}
              </p>
              <Button
                className="mt-4"
                onClick={() => startStory(s)}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Start practice
              </Button>
            </div>
          ))}
        </div>
      )}

      {phase === "playing" && story && currentStep && (
        <div className="mt-8 grid gap-px overflow-hidden rounded-xl bg-hair lg:grid-cols-12">
          <section className="bg-panel p-5 sm:p-6 lg:col-span-7" aria-label="Fake chat">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-legend">
                  {story.tag}
                </p>
                <h2 className="mt-1 font-display text-lg font-semibold text-ink">
                  {story.title}
                </h2>
              </div>
              <span className="rounded-full border border-safe/45 bg-safe/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-safe">
                Fake chat
              </span>
            </div>

            <div className="mt-5 space-y-3" aria-live="polite">
              <AnimatePresence initial={false}>
                {story.steps.slice(0, stepIndex + 1).map((step, i) => {
                  const record = history.find((h) => h.storyStep === i);
                  return (
                    <motion.div
                      key={`${story.id}-${i}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-3"
                    >
                      <div className="flex">
                        <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-panel-2 px-4 py-3 text-sm leading-relaxed text-body">
                          <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-legend">
                            Scammer
                          </span>
                          {step.scammer}
                        </div>
                      </div>
                      {record && (
                        <div className="flex justify-end">
                          <div
                            className={cn(
                              "max-w-[85%] rounded-2xl rounded-br-md px-4 py-3 text-sm leading-relaxed",
                              record.reply.safe
                                ? "bg-shield text-white"
                                : "bg-danger text-white",
                            )}
                          >
                            <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-white/80">
                              You
                            </span>
                            {record.reply.text}
                          </div>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </section>

          <aside className="bg-panel p-5 sm:p-6 lg:col-span-5" aria-label="Your reply">
            <ProgressBar
              value={((stepIndex + (picked ? 1 : 0)) / story.steps.length) * 100}
              tone="shield"
              showValue={false}
            />
            <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.16em] text-legend">
              {`Moment ${stepIndex + 1} of ${story.steps.length} · Safe picks ${safeCount}`}
            </p>

            <h3 className="mt-5 font-display text-base font-semibold text-ink">
              What do you reply?
            </h3>
            <div className="mt-3 space-y-2">
              {currentStep.replies.map((reply) => (
                <button
                  key={reply.text}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => pick(reply)}
                  aria-pressed={picked?.text === reply.text}
                  className={cn(
                    "w-full rounded-xl border px-4 py-3 text-left text-sm leading-relaxed transition-colors",
                    picked?.text === reply.text
                      ? reply.safe
                        ? "border-safe bg-safe/15 text-ink"
                        : "border-danger bg-danger/10 text-ink"
                      : "border-hair-2 bg-panel-2 text-body hover:border-shield hover:text-ink",
                    picked && picked.text !== reply.text && "opacity-60",
                  )}
                >
                  {reply.text}
                </button>
              ))}
            </div>

            <AnimatePresence>
              {picked && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  role="status"
                  className={cn(
                    "mt-4 rounded-xl border px-4 py-3",
                    picked.safe
                      ? "border-safe/45 bg-safe/10"
                      : "border-danger/50 bg-danger/10",
                  )}
                >
                  <p
                    className={cn(
                      "flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]",
                      picked.safe ? "text-safe" : "text-danger",
                    )}
                  >
                    {picked.safe ? (
                      <ShieldCheck className="h-4 w-4" />
                    ) : (
                      <ShieldAlert className="h-4 w-4" />
                    )}
                    {picked.safe ? "Safe reply" : "Risky reply"}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-body">
                    {picked.reason}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {picked && (
              <Button className="mt-4 w-full" onClick={nextStep}>
                {stepIndex + 1 >= story.steps.length
                  ? "See my score"
                  : "Next message"}
              </Button>
            )}
          </aside>
        </div>
      )}

      {phase === "done" && story && (
        <div className="mt-8">
          <div className="grid gap-px overflow-hidden rounded-xl bg-hair lg:grid-cols-12">
            <section className="bg-panel p-6 lg:col-span-5">
              <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-legend">
                <Trophy className="h-4 w-4 text-signal" />
                Your score card
              </p>
              <div className="mt-5 grid grid-cols-2 gap-4">
                <Readout
                  label="Score"
                  value={percent}
                  unit="/ 100"
                  size="lg"
                  tone={percent >= 66 ? "safe" : percent >= 34 ? "amber" : "danger"}
                />
                <Readout
                  label="Safe picks"
                  value={`${safeCount}/${story.steps.length}`}
                  size="lg"
                  tone="safe"
                />
              </div>
              <div className="mt-5">
                <ProgressBar
                  value={percent}
                  tone={percent >= 66 ? "safe" : percent >= 34 ? "amber" : "danger"}
                  showValue={false}
                />
              </div>
              <p className="mt-4 font-display text-lg font-semibold text-ink">
                {scoreVerdict(percent)}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-body">
                {story.lesson}
              </p>
            </section>

            <section className="bg-panel p-6 lg:col-span-7" aria-label="Your answers">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-legend">
                How you did
              </p>
              <ul className="mt-4 space-y-3">
                {history.map((record) => (
                  <li
                    key={record.storyStep}
                    className="flex items-start gap-3 rounded-xl border border-hair bg-panel-2 px-4 py-3"
                  >
                    {record.reply.safe ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-safe" />
                    ) : (
                      <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-ink">
                        {record.reply.text}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-body">
                        {record.reply.reason}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              onClick={() => startStory(story)}
              leftIcon={<RotateCcw className="h-4 w-4" />}
            >
              Try this story again
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setPhase("stories");
                setStory(null);
                setHistory([]);
                setPicked(null);
                setStepIndex(0);
              }}
            >
              Other stories
            </Button>
            <Link to="/scan">
              <Button variant="ghost" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Now try a real scan
              </Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
