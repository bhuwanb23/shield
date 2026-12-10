import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { Card } from "../shared/Card";
import { actionPlanTemplates } from "../../data/actionPlanTemplates";
import { resourceLinks } from "../../data/resourceLinks";
import { externalLinkProps } from "../../lib/links";
import { cn } from "../../lib/utils";
import type {
  ActionStep,
  CrisisScenario,
  PlanResponse,
  TriageSeverity,
} from "../../types/shield";

/**
 * Crisis action plan (Phase 6 §6.5), adapted to the real backend shape:
 * steps carry `order` (display id) and `priority`; detail/link data comes
 * from the API `detail` field and static templates (the wire format has
 * no per-step links / step ids).
 */

export type PlanPriority = "immediate" | "today" | "this_week";

const GROUP_ORDER: readonly PlanPriority[] = ["immediate", "today", "this_week"];

const GROUP_META: Record<PlanPriority, { label: string; description: string }> = {
  immediate: {
    label: "🔴 Do Immediately",
    description: "Start with these before anything else",
  },
  today: {
    label: "🟡 Do Today",
    description: "Complete these within the next few hours",
  },
  this_week: {
    label: "🟢 Do This Week",
    description: "Follow-up actions for ongoing recovery",
  },
};

const NUMBER_CLASSES: Record<PlanPriority, string> = {
  immediate:
    "bg-shield-dangerRed/20 border-shield-dangerRed/40 text-shield-dangerRed",
  today:
    "bg-shield-warningAmber/20 border-shield-warningAmber/40 text-shield-warningAmber",
  this_week:
    "bg-shield-safeGreen/20 border-shield-safeGreen/40 text-shield-safeGreen",
};

const resourceById = new Map(resourceLinks.map((r) => [r.id, r]));

/**
 * Inline links per step: look up the matching static template step by exact
 * text (API steps generated from the same templates usually match), then
 * resolve its resource ids. Falls back to name-matching plan resources.
 */
function stepLinksFor(
  planStep: ActionStep,
  scenario: CrisisScenario,
  severity: TriageSeverity,
): { name: string; url: string }[] {
  const plans = actionPlanTemplates[scenario].severityPlans;
  const template = plans[severity] ?? plans.high;
  const templateStep = template.steps.find((s) => s.text === planStep.text);
  if (templateStep !== undefined && templateStep.links.length > 0) {
    return templateStep.links
      .map((id) => resourceById.get(id))
      .filter((r) => r !== undefined)
      .map((r) => ({ name: r.name, url: r.url }));
  }
  return [];
}

export interface ActionPlanProps {
  plan: PlanResponse;
  scenario: CrisisScenario;
  severity: TriageSeverity;
}

export function ActionPlan({ plan, scenario, severity }: ActionPlanProps) {
  const [checked, setChecked] = useState<ReadonlySet<number>>(new Set());
  const [expanded, setExpanded] = useState<ReadonlySet<number>>(new Set());

  const toggleChecked = (order: number) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(order)) next.delete(order);
      else next.add(order);
      return next;
    });
  };

  const toggleExpanded = (order: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(order)) next.delete(order);
      else next.add(order);
      return next;
    });
  };

  const steps = [...plan.steps].sort((a, b) => a.order - b.order);
  const allChecked =
    steps.length > 0 && steps.every((s) => checked.has(s.order));

  return (
    <section aria-label="Crisis action plan">
      {severity === "critical" && (
        <Card padding="sm" glow="red" className="mb-4">
          <div className="flex items-center gap-2">
            <AlertTriangle
              size={18}
              className="text-shield-dangerRed animate-pulse"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-shield-dangerRed">
              This situation is urgent — start with the steps marked &ldquo;Do
              Immediately.&rdquo;
            </p>
          </div>
        </Card>
      )}
      {severity === "high" && (
        <Card padding="sm" glow="none" className="mb-4">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="text-shield-warningAmber" aria-hidden="true" />
            <p className="text-sm font-semibold text-shield-warningAmber">
              This situation needs prompt action — start with the steps marked
              &ldquo;Do Immediately.&rdquo;
            </p>
          </div>
        </Card>
      )}

      {GROUP_ORDER.map((priority) => {
        const groupSteps = steps.filter((s) => s.priority === priority);
        if (groupSteps.length === 0) return null;
        const meta = GROUP_META[priority];
        return (
          <section key={priority} aria-label={meta.label} className="mb-6">
            <h3 className="text-base font-semibold text-shield-foreground">{meta.label}</h3>
            <p className="text-xs text-shield-muted mb-3">{meta.description}</p>
            <ol className="flex flex-col gap-3">
              {groupSteps.map((planStep) => {
                const isChecked = checked.has(planStep.order);
                const isExpanded = expanded.has(planStep.order);
                const links = stepLinksFor(planStep, scenario, severity);
                return (
                  <li key={planStep.order} className="flex gap-3 items-start">
                    <label
                      htmlFor={`crisis-step-${planStep.order}`}
                      className="flex gap-3 items-start cursor-pointer flex-1 min-w-0"
                    >
                      <span
                        className={cn(
                          "flex-shrink-0 w-7 h-7 rounded-full border flex items-center justify-center text-xs font-bold",
                          NUMBER_CLASSES[priority],
                        )}
                      >
                        {planStep.order}
                      </span>
                      <span className="flex flex-col gap-1 flex-1 min-w-0">
                        <span
                          className={cn(
                            "text-sm text-shield-foreground font-medium",
                            isChecked && "line-through opacity-50",
                          )}
                        >
                          {planStep.text}
                        </span>
                        {planStep.detail != null && planStep.detail !== "" && (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                toggleExpanded(planStep.order);
                              }}
                              className="text-xs text-shield-muted hover:text-shield-foreground flex items-center gap-1 mt-0.5 no-print"
                              aria-expanded={isExpanded}
                            >
                              {isExpanded ? "Less ↑" : "More detail ↓"}
                            </button>
                            <AnimatePresence initial={false}>
                              {isExpanded && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: "auto", opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.2 }}
                                  className="overflow-hidden"
                                >
                                  <p className="text-xs text-shield-muted leading-relaxed mt-1">
                                    {planStep.detail}
                                  </p>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </>
                        )}
                        {links.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {links.map((link) => (
                              <a
                                key={link.url}
                                href={link.url}
                                {...externalLinkProps}
                                className="text-xs text-shield-cyberCyan hover:underline flex items-center gap-1"
                              >
                                <ExternalLink size={10} aria-hidden="true" />
                                {link.name}
                              </a>
                            ))}
                          </div>
                        )}
                      </span>
                      <input
                        type="checkbox"
                        id={`crisis-step-${planStep.order}`}
                        className="sr-only"
                        checked={isChecked}
                        onChange={() => toggleChecked(planStep.order)}
                      />
                    </label>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}

      {allChecked && (
        <Card padding="md" glow="green">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={20} className="text-shield-safeGreen flex-shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm text-shield-foreground leading-relaxed">
              You&apos;ve completed your action plan. Take care of yourself —
              this was hard, and you handled it. If you need anything else,
              we&apos;re here.
            </p>
          </div>
        </Card>
      )}
    </section>
  );
}

export default ActionPlan;
