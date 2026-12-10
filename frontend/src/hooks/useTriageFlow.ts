import { useCallback, useMemo, useState } from "react";
import {
  triageFlows,
  type TriageFlow,
  type TriageFlowQuestion,
} from "../data/triageFlows";
import { useShieldStore } from "../store/shield";
import type { CrisisScenario, TriageSeverity } from "../types/shield";

/**
 * Triage state machine (Phase 6 §6.4) + severity calculation (§6.2).
 * Pure helpers (`computeActiveQuestions`, `computeSeverity`) are exported
 * for unit tests; the hook wires them to component state and mirrors
 * answers/isMinor into the Zustand store (§6.9 step 3).
 */

/** Filter out questions whose `skipIf` matches the answered-by-id map. */
export function computeActiveQuestions(
  rawQuestions: readonly TriageFlowQuestion[],
  answerById: ReadonlyMap<string, boolean>,
): TriageFlowQuestion[] {
  return rawQuestions.filter((question) => {
    if (question.skipIf === null) return true;
    return answerById.get(question.skipIf.questionId) !== question.skipIf.answer;
  });
}

/**
 * Severity (§6.2): matrix lookup on the binary key over ACTIVE answers,
 * else counting fallback (0=low, 1=medium, 2=high, 3+=critical).
 */
export function computeSeverity(
  flow: TriageFlow,
  activeAnswers: readonly boolean[],
): TriageSeverity {
  const key = activeAnswers.map((a) => (a ? "1" : "0")).join("");
  const mapped = flow.severityMatrix[key];
  if (mapped !== undefined) return mapped;
  const yesCount = activeAnswers.filter(Boolean).length;
  if (yesCount === 0) return "low";
  if (yesCount === 1) return "medium";
  if (yesCount === 2) return "high";
  return "critical";
}

export interface UseTriageFlowResult {
  flow: TriageFlow;
  currentQuestion: TriageFlowQuestion;
  currentIndex: number;
  totalQuestions: number;
  progress: number;
  canGoBack: boolean;
  isLastQuestion: boolean;
  entryMessage: string;
  displayName: string;
  answeredCount: number;
  isMinor: boolean | null;
  answerQuestion: (answer: boolean) => void;
  goBack: () => void;
}

export function useTriageFlow(
  scenario: CrisisScenario,
  onComplete: (answers: boolean[], severity: TriageSeverity, isMinor: boolean | null) => void,
): UseTriageFlowResult {
  const flow = useMemo(() => triageFlows[scenario], [scenario]);
  const rawQuestions = useMemo(() => flow.questions, [flow]);

  const [answers, setAnswers] = useState<boolean[]>([]);
  /** Question ids parallel to `answers` — needed for skip_if lookups. */
  const [answeredIds, setAnsweredIds] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMinor, setIsMinor] = useState<boolean | null>(null);

  const setStoreIsMinor = useShieldStore((s) => s.setIsMinor);
  const setStoreAnswers = useShieldStore((s) => s.setTriageAnswers);

  const answerById = useMemo(() => {
    const map = new Map<string, boolean>();
    answeredIds.forEach((id, i) => {
      const answer = answers[i];
      if (answer !== undefined) map.set(id, answer);
    });
    return map;
  }, [answeredIds, answers]);

  const activeQuestions = useMemo(
    () => computeActiveQuestions(rawQuestions, answerById),
    [rawQuestions, answerById],
  );

  const totalQuestions = activeQuestions.length;
  const currentQuestion = activeQuestions[currentIndex] ?? activeQuestions[totalQuestions - 1];
  const isLastQuestion = currentIndex >= totalQuestions - 1;

  const answerQuestion = useCallback(
    (answer: boolean) => {
      if (currentQuestion === undefined) return;

      let nextIsMinor = isMinor;
      if (currentQuestion.isAgeGate) {
        nextIsMinor = answer;
        setIsMinor(answer);
        setStoreIsMinor(answer);
      }

      const nextAnswers = [...answers];
      nextAnswers[currentIndex] = answer;
      const nextIds = [...answeredIds];
      nextIds[currentIndex] = currentQuestion.id;

      setAnswers(nextAnswers);
      setAnsweredIds(nextIds);
      setStoreAnswers(nextAnswers);

      const nextById = new Map<string, boolean>();
      nextIds.forEach((id, i) => {
        const a = nextAnswers[i];
        if (a !== undefined) nextById.set(id, a);
      });
      const nextActive = computeActiveQuestions(rawQuestions, nextById);

      if (currentIndex >= nextActive.length - 1) {
        // Final question answered. Severity key uses ACTIVE answers only —
        // trim to the questions still active (skipped ones included none).
        const activeKeyAnswers = nextActive.map((question) => {
          const a = nextById.get(question.id);
          return a ?? false;
        });
        const severity = computeSeverity(flow, activeKeyAnswers);
        onComplete(activeKeyAnswers, severity, nextIsMinor);
        return;
      }
      setCurrentIndex(currentIndex + 1);
    },
    [
      currentQuestion,
      answers,
      answeredIds,
      currentIndex,
      isMinor,
      flow,
      onComplete,
      rawQuestions,
      setStoreAnswers,
      setStoreIsMinor,
    ],
  );

  const goBack = useCallback(() => {
    if (currentIndex <= 0) return;
    const removedIndex = currentIndex - 1;
    const removedQuestion = activeQuestions[removedIndex];
    const nextAnswers = answers.slice(0, removedIndex);
    const nextIds = answeredIds.slice(0, removedIndex);
    setAnswers(nextAnswers);
    setAnsweredIds(nextIds);
    setStoreAnswers(nextAnswers);
    if (removedQuestion?.isAgeGate === true) {
      setIsMinor(null);
      setStoreIsMinor(null);
    }
    setCurrentIndex(removedIndex);
  }, [
    activeQuestions,
    answeredIds,
    answers,
    currentIndex,
    setStoreAnswers,
    setStoreIsMinor,
  ]);

  // Fallback only reachable if data is broken (empty flow); component
  // renders a skeleton in that case.
  const safeQuestion: TriageFlowQuestion = currentQuestion ?? {
    id: "missing",
    index: 0,
    text: "",
    subtext: null,
    yesLabel: "Yes",
    noLabel: "No",
    skipIf: null,
    triggersAgeGate: false,
    isAgeGate: false,
    category: "support",
  };

  return {
    flow,
    currentQuestion: safeQuestion,
    currentIndex,
    totalQuestions,
    progress: totalQuestions === 0 ? 0 : (currentIndex / totalQuestions) * 100,
    canGoBack: currentIndex > 0,
    isLastQuestion,
    entryMessage: flow.entryMessage,
    displayName: flow.displayName,
    answeredCount: answers.length,
    isMinor,
    answerQuestion,
    goBack,
  };
}
