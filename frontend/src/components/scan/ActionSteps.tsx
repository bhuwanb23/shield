import { useMemo, useState } from "react";
import { ExternalLink, ShieldAlert } from "lucide-react";
import type { ScamCategory, Verdict } from "../../types/shield";
import { Button } from "../shared/Button";
import { Card } from "../shared/Card";
import { cn } from "../../lib/utils";

/**
 * Action steps (Phase 5 §5.8): ordered list with purely local visual
 * checkboxes, danger crisis banner, FTC step auto-injection, and extra
 * task_job guidance steps when missing.
 */

const FTC_STEP =
  "Report this scam to the FTC at reportfraud.ftc.gov — takes 5 minutes and helps protect others";
const TASK_JOB_STEPS = [
  "Block the sender immediately on the platform they used to contact you",
  "Search the company name + 'scam' or 'review' before any further contact",
];

export interface ActionStepsProps {
  steps: string[];
  verdict: Verdict;
  scamCategory: ScamCategory | null;
  onCrisisClick: () => void;
}

export function ActionSteps({
  steps,
  verdict,
  scamCategory,
  onCrisisClick,
}: ActionStepsProps) {
  const [checked, setChecked] = useState<ReadonlySet<number>>(new Set());

  const displaySteps = useMemo(() => {
    const out = [...steps];
    if (verdict === "danger") {
      const hasFtc = out.some((s) => /ftc|reportfraud/i.test(s));
      if (!hasFtc) out.push(FTC_STEP);
    }
    if (scamCategory === "task_job") {
      for (const extra of TASK_JOB_STEPS) {
        const key = extra.split(" ").slice(0, 2).join(" ").toLowerCase();
        if (!out.some((s) => s.toLowerCase().includes(key))) {
          out.push(extra);
        }
      }
    }
    return out;
  }, [steps, verdict, scamCategory]);

  const toggle = (index: number) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  if (displaySteps.length === 0 && verdict !== "danger") {
    return null;
  }

  return (
    <section aria-label="Action plan">
      {verdict === "danger" && (
        <Card glow="red" padding="sm" className="mb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm font-medium text-shield-foreground">
              <ShieldAlert size={18} className="text-shield-dangerRed" aria-hidden />
              This looks serious — get immediate crisis guidance
            </span>
            <Button variant="danger" size="sm" onClick={onCrisisClick}>
              Get Crisis Help
            </Button>
          </div>
        </Card>
      )}

      <h3 className="text-sm font-semibold text-shield-foreground uppercase tracking-wide">
        Your Action Plan{" "}
        <span className="text-shield-muted font-normal normal-case tracking-normal">
          ({displaySteps.length} steps)
        </span>
      </h3>

      <ol className="flex flex-col gap-3 mt-4">
        {displaySteps.map((step, index) => {
          const isChecked = checked.has(index);
          const isFtc = step === FTC_STEP;
          return (
            <li key={`${index}-${step.slice(0, 24)}`} className="flex gap-3 items-start">
              <label htmlFor={`step-${index}`} className="flex gap-3 items-start cursor-pointer flex-1 min-w-0">
                <span className="flex-shrink-0 w-7 h-7 rounded-full bg-shield-shieldPurple/20 border border-shield-shieldPurple/40 flex items-center justify-center text-xs font-bold text-shield-shieldPurple">
                  {index + 1}
                </span>
                <span className="flex flex-col gap-1 min-w-0">
                  <span
                    className={cn(
                      "text-sm text-shield-foreground",
                      isChecked && "line-through opacity-50",
                    )}
                  >
                    {step}
                    {isFtc && (
                      <ExternalLink
                        size={12}
                        className="inline ml-1 text-shield-cyberCyan"
                        aria-label="External link"
                      />
                    )}
                  </span>
                </span>
                <input
                  type="checkbox"
                  id={`step-${index}`}
                  className="sr-only"
                  checked={isChecked}
                  onChange={() => toggle(index)}
                />
              </label>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export default ActionSteps;
