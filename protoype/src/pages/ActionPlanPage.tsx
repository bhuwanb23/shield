import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Clock, ExternalLink, ShieldCheck } from "lucide-react";
import { Legend } from "@/components/domain/Legend";
import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { Spinner } from "@/components/shared/Spinner";
import { getScenario } from "@/lib/scenarios";
import { generatePlan } from "@/lib/api";
import type { Severity } from "@/lib/schemas";
import { useShield } from "@/store/shield";
import { cn } from "@/utils/cn";

const ease = [0.16, 1, 0.3, 1] as const;

const SEV_BADGE: Record<Severity, "safe" | "suspicious" | "danger" | "uncertain"> = {
  low: "safe",
  moderate: "uncertain",
  high: "suspicious",
  critical: "danger",
};

export function ActionPlanPage() {
  const { scenario } = useParams();
  const sc = getScenario(scenario);

  const plan = useShield((s) => s.actionPlan);
  const triage = useShield((s) => s.triageResult);
  const setPlan = useShield((s) => s.setPlan);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sc || plan || !triage || busy) return;
    setBusy(true);
    generatePlan(sc.key, triage)
      .then(({ data }) => setPlan(data))
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : "Could not build the plan."),
      )
      .finally(() => setBusy(false));
  }, [sc, plan, triage, busy, setPlan]);

  if (!sc) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-[30px] text-ink">Unknown scenario</h1>
        <Link to="/crisis" className="mt-6 inline-block">
          <Button variant="secondary">Back to gateway</Button>
        </Link>
      </div>
    );
  }

  /* ---------- empty state: no triage yet ---------- */
  if (!triage && !plan && !busy) {
    return (
      <div className="mx-auto max-w-[760px] px-4 py-20 sm:px-6">
        <Legend index={sc.index}>{sc.title} · action plan</Legend>
        <div className="mt-8 border border-hair bg-panel-2/60 p-8 text-center">
          <ShieldCheck size={26} strokeWidth={1.5} className="mx-auto text-legend" />
          <h1 className="mt-5 font-display text-[26px] font-semibold tracking-[-0.02em] text-ink">
            No triage on record
          </h1>
          <p className="mx-auto mt-3 max-w-[46ch] text-[14px] leading-relaxed text-body">
            A plan is built from your answers. Run the triage first — it takes
            about ninety seconds and nothing is stored.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to={`/crisis/${sc.key}`}>
              <Button iconRight={<ArrowLeft size={14} strokeWidth={1.8} />}>
                Start triage
              </Button>
            </Link>
            <Link to="/crisis">
              <Button variant="ghost">All scenarios</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (busy && !plan) {
    return (
      <div className="mx-auto max-w-[760px] px-4 py-28 text-center sm:px-6">
        <Spinner label="Composing plan" className="justify-center text-shield" />
        <div className="mx-auto mt-10 max-w-[420px] space-y-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse bg-panel-2"
              style={{ animationDelay: `${i * 120}ms` }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !plan) {
    return (
      <div className="mx-auto max-w-[760px] px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-[26px] text-ink">Plan unavailable</h1>
        <p className="mt-3 text-[14px] text-body">{error ?? "No plan was returned."}</p>
        <Link to={`/crisis/${sc.key}`} className="mt-6 inline-block">
          <Button variant="secondary">Retry triage</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-20 sm:px-6">
      <div className="pt-10">
        <Legend index={sc.index} right={`Generated ${new Date(plan.generatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}>
          {sc.title} · action plan
        </Legend>
      </div>

      {/* ---------- header plate ---------- */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }}
        className={cn(
          "mt-6 border p-6 sm:p-8",
          plan.severity === "critical" || plan.severity === "high"
            ? "border-danger/45 bg-danger/[0.06]"
            : "border-hair bg-panel-2/60",
        )}
      >
        <div className="flex flex-wrap items-center gap-4">
          <Badge variant={SEV_BADGE[plan.severity]} pulse />
          <span className="legend">Severity · {plan.severity}</span>
          <span aria-hidden className="hidden h-px flex-1 bg-hair sm:block" />
          <span className="font-mono tnum text-[13px] text-legend">
            score {String(triage?.score ?? 0).padStart(3, "0")}/100
          </span>
        </div>

        <h1 className="mt-6 max-w-[20ch] font-display text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] text-ink sm:text-[42px]">
          {plan.headline}
        </h1>
        <p className="mt-5 max-w-[64ch] text-[15px] leading-[1.72] text-body">
          {plan.brief}
        </p>
      </motion.div>

      {/* ---------- stages + contacts ---------- */}
      <div className="mt-10 grid gap-px overflow-hidden rounded-xl bg-hair lg:grid-cols-12">
        {/* timeline */}
        <div className="bg-panel p-5 sm:p-7 lg:col-span-7">
          <span className="legend">Staged plan</span>

          <ol className="relative mt-7 pl-9">
            <span
              aria-hidden
              className="absolute left-[11px] top-2 bottom-2 w-px bg-gradient-to-b from-ink/70 via-hair-2 to-transparent"
            />
            {plan.stages.map((stage, i) => (
              <motion.li
                key={stage.horizon}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, ease, delay: 0.1 + i * 0.09 }}
                className="relative pb-9 last:pb-0"
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute -left-9 top-1 flex h-[23px] w-[23px] items-center justify-center border bg-panel font-mono text-[9px]",
                    i === 0
                      ? "border-ink/70 text-ink"
                      : "border-hair text-legend",
                  )}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>

                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <h2 className="font-display text-[20px] font-semibold tracking-[-0.02em] text-ink">
                    {stage.horizon}
                  </h2>
                  <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-legend">
                    <Clock size={11} strokeWidth={1.8} />
                    {stage.window}
                  </span>
                </div>

                <ul className="mt-4 space-y-2.5">
                  {stage.items.map((item) => (
                    <li
                      key={item}
                      className="flex gap-3 text-[14px] leading-[1.65] text-body"
                    >
                      <span
                        aria-hidden
                        className="mt-[9px] h-1 w-1 shrink-0 bg-ink"
                      />
                      <span className="min-w-0">{item}</span>
                    </li>
                  ))}
                </ul>
              </motion.li>
            ))}
          </ol>
        </div>

        {/* contacts */}
        <div className="bg-panel p-5 sm:p-7 lg:col-span-5">
          <span className="legend">Who to call</span>

          <ul className="mt-5">
            {plan.contacts.map((c, i) => (
              <motion.li
                key={c.name}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease, delay: 0.16 + i * 0.07 }}
                className="border-t border-hair py-4 first:border-t-0 first:pt-0"
              >
                <div className="flex items-start justify-between gap-4">
                  <span className="min-w-0">
                    <span className="block font-display text-[15px] font-medium leading-snug tracking-[-0.01em] text-ink">
                      {c.name}
                    </span>
                    <span className="legend mt-1.5 block">{c.channel}</span>
                  </span>
                  <a
                    href={
                      c.number.startsWith("Text")
                        ? `sms:741741?body=HOME`
                        : `tel:${c.number.replace(/[^0-9+]/g, "")}`
                    }
                    className="shrink-0 text-right font-mono tnum text-[15px] font-medium leading-tight text-ink transition-colors hover:text-signal"
                  >
                    {c.number}
                  </a>
                </div>
                <p className="mt-2.5 text-[13px] leading-relaxed text-legend">
                  {c.note}
                </p>
              </motion.li>
            ))}
          </ul>

          <div className="mt-6 border border-hair bg-panel-2/60 p-4">
            <p className="text-[12px] leading-relaxed text-legend">
              {plan.disclaimer}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link to={`/crisis/${sc.key}`}>
              <Button variant="secondary" size="sm" icon={<ArrowLeft size={13} strokeWidth={1.8} />}>
                Redo triage
              </Button>
            </Link>
            <Link to="/crisis">
              <Button variant="ghost" size="sm" icon={<ExternalLink size={13} strokeWidth={1.8} />}>
                Other scenarios
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
