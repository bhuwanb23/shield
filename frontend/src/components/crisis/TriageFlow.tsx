import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle, Info, XCircle } from "lucide-react";
import { Button } from "../shared/Button";
import { Card } from "../shared/Card";
import { ProgressBar } from "../shared/ProgressBar";
import { useTriageFlow } from "../../hooks/useTriageFlow";
import { cn } from "../../lib/utils";
import type { CrisisScenario, TriageSeverity } from "../../types/shield";

/**
 * Triage flow UI (Phase 6 §6.4). All state/logic lives in `useTriageFlow`;
 * this component is presentational.
 */

export interface TriageFlowProps {
  scenario: CrisisScenario;
  onComplete: (answers: boolean[], severity: TriageSeverity, isMinor: boolean | null) => void;
  onBack: () => void;
}

export function TriageFlow({ scenario, onComplete, onBack }: TriageFlowProps) {
  const {
    currentQuestion,
    currentIndex,
    totalQuestions,
    progress,
    canGoBack,
    entryMessage,
    displayName,
    answeredCount,
    answerQuestion,
    goBack,
  } = useTriageFlow(scenario, onComplete);

  return (
    <div>
      {/* Entry message — context until answered, then fades */}
      <motion.div
        animate={
          answeredCount > 0 ? { opacity: 0.5, scale: 0.98 } : { opacity: 1, scale: 1 }
        }
        transition={{ duration: 0.3 }}
      >
        <Card padding="md" glow="purple">
          <p className="text-sm text-shield-muted leading-relaxed">{entryMessage}</p>
          <p className="text-xs text-shield-supportTeal mt-2">
            If you&apos;re in crisis right now — call 988 or text HOME to 741741
          </p>
        </Card>
      </motion.div>

      {/* Progress indicator */}
      <div className="flex items-center justify-between mb-2 mt-6">
        <span className="text-xs text-shield-muted">
          Step {currentIndex + 1} of {totalQuestions}
        </span>
        <span className="text-xs text-shield-muted">{displayName}</span>
      </div>
      <ProgressBar value={progress} animate={true} height="xs" colorScale="static" className="mb-6" />

      {/* Question card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentQuestion.id}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
        >
          <Card padding="lg" glow="none">
            <p className="text-lg font-semibold text-shield-foreground leading-snug mb-2">
              {currentQuestion.text}
            </p>
            {currentQuestion.subtext !== null && (
              <p className="text-sm text-shield-muted mb-6">{currentQuestion.subtext}</p>
            )}

            {currentQuestion.isAgeGate && (
              <div className="flex items-start gap-2 bg-shield-supportTeal/10 border border-shield-supportTeal/20 rounded-xl p-3 mb-4">
                <Info size={14} className="text-shield-supportTeal flex-shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-xs text-shield-muted">
                  Your answer determines which removal tools are recommended. Both
                  options have strong support.
                </p>
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
              <Button
                variant="secondary"
                size="lg"
                className="flex-1 py-4 text-base font-semibold"
                onClick={() => answerQuestion(true)}
                leftIcon={<CheckCircle size={18} className="text-shield-safeGreen" aria-hidden="true" />}
              >
                {currentQuestion.yesLabel}
              </Button>
              <Button
                variant="secondary"
                size="lg"
                className="flex-1 py-4 text-base font-semibold"
                onClick={() => answerQuestion(false)}
                leftIcon={<XCircle size={18} className="text-shield-muted" aria-hidden="true" />}
              >
                {currentQuestion.noLabel}
              </Button>
            </div>

            <div className="flex justify-between mt-4">
              {canGoBack ? (
                <Button variant="ghost" size="sm" onClick={goBack} className="no-print">
                  ← Back
                </Button>
              ) : (
                <Button variant="ghost" size="sm" onClick={onBack} className="no-print">
                  ← Change Scenario
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={onBack} className="no-print">
                Exit
              </Button>
            </div>
          </Card>
        </motion.div>
      </AnimatePresence>

      {/* Hidden accessibility aid for the faded entry card */}
      <span className={cn("sr-only")}>Entry message shown above; answer the question to continue.</span>
    </div>
  );
}

export default TriageFlow;
