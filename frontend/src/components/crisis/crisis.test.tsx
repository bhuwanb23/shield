import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CrisisGateway } from "./CrisisGateway";
import { TriageFlow } from "./TriageFlow";
import { ActionPlan } from "./ActionPlan";
import { ResourceLinks } from "./ResourceLinks";
import { EvidenceGuide } from "./EvidenceGuide";
import {
  buildFallbackPlan,
  actionPlanTemplates,
} from "../../data/actionPlanTemplates";
import { resourceLinks } from "../../data/resourceLinks";
import {
  TRIAGE_QUESTION_COUNT,
  triageFlows,
} from "../../data/triageFlows";
import {
  computeActiveQuestions,
  computeSeverity,
} from "../../hooks/useTriageFlow";
import { generateCrisisPlanText } from "../../lib/exportPlan";
import { useShieldStore } from "../../store/shield";
import type {
  CrisisScenario,
  PlanResponse,
} from "../../types/shield";

const SCENARIOS: CrisisScenario[] = [
  "sextortion",
  "deepfake",
  "money_sent",
  "account_hacked",
  "impersonation",
  "not_sure",
];

function fakePlan(overrides: Partial<PlanResponse> = {}): PlanResponse {
  return {
    steps: [
      { order: 1, text: "Stop contact now.", priority: "immediate", detail: "Blocking removes leverage." },
      { order: 2, text: "Screenshot everything.", priority: "today", detail: "Keep timestamps." },
      { order: 3, text: "Tell a trusted adult.", priority: "this_week" },
    ],
    resources: [
      { name: "Take It Down", url: "https://takeitdown.ncmec.org", description: "Minor removal.", ageRestricted: "under_18" },
      { name: "StopNCII.org", url: "https://stopncii.org", description: "Adult removal.", ageRestricted: "18_plus" },
      { name: "FBI IC3", url: "https://www.ic3.gov", description: "Report crime." },
    ],
    evidenceGuide: "Screenshot everything.",
    showTakeItDown: true,
    showStopncii: false,
    crisisLines: [],
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  const s = useShieldStore.getState();
  s.clearScan();
  s.resetCrisis();
});

describe("triage data integrity (§6.1/§6.2)", () => {
  it("has all 6 scenarios and 24 questions", () => {
    expect(Object.keys(triageFlows).sort()).toEqual([...SCENARIOS].sort());
    expect(TRIAGE_QUESTION_COUNT).toBe(24);
    expect(triageFlows.sextortion.questions).toHaveLength(5);
    expect(triageFlows.impersonation.questions).toHaveLength(3);
  });

  it("resolves every skip_if to a question in the same scenario", () => {
    for (const scenario of SCENARIOS) {
      const flow = triageFlows[scenario];
      const ids = new Set(flow.questions.map((q) => q.id));
      for (const question of flow.questions) {
        if (question.skipIf !== null) {
          expect(ids.has(question.skipIf.questionId)).toBe(true);
        }
      }
    }
  });

  it("has exactly the two age gates (sx_q3, df_q3)", () => {
    const gates: string[] = [];
    for (const scenario of SCENARIOS) {
      for (const question of triageFlows[scenario].questions) {
        if (question.isAgeGate) gates.push(question.id);
        if (question.isAgeGate) expect(question.triggersAgeGate).toBe(true);
      }
    }
    expect(gates.sort()).toEqual(["df_q3", "sx_q3"]);
  });
});

describe("computeActiveQuestions / skip logic (§6.2)", () => {
  it("sextortion skips nothing when sx_q1 is false", () => {
    const flow = triageFlows.sextortion;
    const active = computeActiveQuestions(flow.questions, new Map([["sx_q1", false]]));
    expect(active.map((q) => q.id)).toEqual(["sx_q1", "sx_q2", "sx_q3", "sx_q4", "sx_q5"]);
  });

  it("account_hacked skips ah_q4 when ah_q1 is true", () => {
    const flow = triageFlows.account_hacked;
    const active = computeActiveQuestions(flow.questions, new Map([["ah_q1", true]]));
    expect(active.map((q) => q.id)).toEqual(["ah_q1", "ah_q2", "ah_q3"]);
  });

  it("account_hacked keeps ah_q4 when ah_q1 is false", () => {
    const flow = triageFlows.account_hacked;
    const active = computeActiveQuestions(flow.questions, new Map([["ah_q1", false]]));
    expect(active.map((q) => q.id)).toHaveLength(4);
  });
});

describe("computeSeverity (§6.2)", () => {
  it("sextortion all-yes is critical", () => {
    expect(computeSeverity(triageFlows.sextortion, [true, true, true, true, true])).toBe("critical");
  });

  it("not_sure all-no is low", () => {
    expect(computeSeverity(triageFlows.not_sure, [false, false, false, false])).toBe("low");
  });

  it("unmapped combination falls back to counting", () => {
    // sextortion matrix has no "00101" (age gate + urgency only).
    expect(triageFlows.sextortion.severityMatrix["00101"]).toBeUndefined();
    expect(computeSeverity(triageFlows.sextortion, [false, false, true, false, true])).toBe("high");
    expect(computeSeverity(triageFlows.sextortion, [false, true, false, false, false])).toBe("medium");
    expect(computeSeverity(triageFlows.sextortion, [false, false, false, false, false])).toBe("low");
  });

  it("money_sent gift-card answer is high regardless of other answers", () => {
    expect(computeSeverity(triageFlows.money_sent, [false, true, false, false])).toBe("high");
    expect(computeSeverity(triageFlows.money_sent, [true, true, false, false])).toBe("critical");
  });

  it("account_hacked uses 3-bit keys when ah_q4 is skipped", () => {
    expect(computeSeverity(triageFlows.account_hacked, [true, true, true])).toBe("critical");
    expect(computeSeverity(triageFlows.account_hacked, [true, false, false])).toBe("high");
    expect(computeSeverity(triageFlows.account_hacked, [false, false, false, true])).toBe("low");
  });
});

describe("action plan templates (§6.1)", () => {
  it("has all 6 scenarios × 4 severities with ≥3 steps each", () => {
    for (const scenario of SCENARIOS) {
      const template = actionPlanTemplates[scenario];
      for (const severity of ["critical", "high", "medium", "low"] as const) {
        const plan = template.severityPlans[severity];
        expect(plan.steps.length, `${scenario}/${severity}`).toBeGreaterThanOrEqual(3);
        for (const step of plan.steps) {
          expect(["immediate", "today", "this_week"]).toContain(step.priority);
        }
      }
    }
  });

  it("every referenced resource_id exists in resourceLinks", () => {
    const ids = new Set(resourceLinks.map((r) => r.id));
    for (const scenario of SCENARIOS) {
      for (const severityPlan of Object.values(actionPlanTemplates[scenario].severityPlans)) {
        for (const id of severityPlan.defaultResources) expect(ids.has(id)).toBe(true);
        for (const step of severityPlan.steps) {
          for (const id of step.links) expect(ids.has(id)).toBe(true);
        }
      }
    }
  });

  it("buildFallbackPlan emits the real PlanResponse shape", () => {
    const plan = buildFallbackPlan("sextortion", "critical", true);
    expect(plan.steps.length).toBeGreaterThanOrEqual(3);
    expect(plan.steps[0]?.priority).toBe("immediate");
    expect(plan.showTakeItDown).toBe(true);
    expect(plan.showStopncii).toBe(false);
    const names = plan.resources.map((r) => r.name);
    expect(names).toContain("Take It Down");
    expect(names).not.toContain("StopNCII.org");
    expect(plan.crisisLines).toHaveLength(2);
  });

  it("buildFallbackPlan never adds removal tools to money_sent", () => {
    const plan = buildFallbackPlan("money_sent", "high", null);
    const names = plan.resources.map((r) => r.name);
    expect(names).not.toContain("Take It Down");
    expect(names).not.toContain("StopNCII.org");
  });
});

describe("CrisisGateway (§6.3)", () => {
  it("renders 6 cards, 988 banner, and calls onSelectScenario", async () => {
    const onSelect = vi.fn();
    render(<CrisisGateway onSelectScenario={onSelect} />);
    expect(screen.getByText("Call 988")).toBeInTheDocument();
    expect(screen.getByText("Sextortion")).toBeInTheDocument();
    expect(screen.getByText("Deepfake / AI Images")).toBeInTheDocument();
    expect(screen.getByText("I Sent Money")).toBeInTheDocument();
    expect(screen.getByText("Account Hacked")).toBeInTheDocument();
    await userEvent.click(screen.getByText("Sextortion"));
    expect(onSelect).toHaveBeenCalledWith("sextortion");
  });
});

describe("TriageFlow (§6.4)", () => {
  it("account_hacked: locked out skips ah_q4, completes with critical", async () => {
    const onComplete = vi.fn();
    render(
      <TriageFlow scenario="account_hacked" onComplete={onComplete} onBack={vi.fn()} />,
    );
    expect(screen.getByText(/Step 1 of 4/)).toBeInTheDocument();
    await userEvent.click(await screen.findByRole("button", { name: /Yes, I'm locked out/ }));
    await userEvent.click(await screen.findByRole("button", { name: /Yes, financial account/ }));
    await userEvent.click(await screen.findByRole("button", { name: /Yes, there's been activity/ }));
    expect(onComplete).toHaveBeenCalledOnce();
    const [answers, severity, isMinor] = onComplete.mock.calls[0] as [
      boolean[],
      string,
      boolean | null,
    ];
    expect(answers).toEqual([true, true, true]);
    expect(severity).toBe("critical");
    expect(isMinor).toBeNull();
  });

  it("sextortion: age gate Yes sets isMinor and shows the callout", async () => {
    const onComplete = vi.fn();
    render(<TriageFlow scenario="sextortion" onComplete={onComplete} onBack={vi.fn()} />);
    expect(screen.getByText(/Step 1 of 5/)).toBeInTheDocument();
    await userEvent.click(await screen.findByRole("button", { name: /Not yet \/ I don't know/ }));
    await userEvent.click(await screen.findByRole("button", { name: /No, I haven't paid/ }));
    expect(
      await screen.findByText(/Your answer determines which removal tools/),
    ).toBeInTheDocument();
    await userEvent.click(await screen.findByRole("button", { name: /Yes, I was under 18/ }));
    expect(useShieldStore.getState().isMinor).toBe(true);
    await userEvent.click(await screen.findByRole("button", { name: /No, I've blocked them/ }));
    await userEvent.click(await screen.findByRole("button", { name: /No, I need help with that/ }));
    const [, severity, isMinor] = onComplete.mock.calls[0] as [
      boolean[],
      string,
      boolean | null,
    ];
    expect(severity).toBe("medium"); // 00100: no exposure, no payment = moderate per §6.1 (only age gate is yes)
    expect(isMinor).toBe(true);
  });

  it("back button restores the previous question and drops the last answer", async () => {
    const onComplete = vi.fn();
    render(<TriageFlow scenario="not_sure" onComplete={onComplete} onBack={vi.fn()} />);
    await userEvent.click(await screen.findByRole("button", { name: /^Yes$/ }));
    expect(await screen.findByText(/Step 2 of 4/)).toBeInTheDocument();
    await userEvent.click(await screen.findByRole("button", { name: /← Back/ }));
    expect(screen.getByText(/Step 1 of 4/)).toBeInTheDocument();
    expect(
      await screen.findByText(/Has someone asked you for money/),
    ).toBeInTheDocument();
  });
});

describe("ActionPlan (§6.5)", () => {
  it("groups steps, expands detail, and shows all-done when all checked", async () => {
    render(<ActionPlan plan={fakePlan()} scenario="sextortion" severity="critical" />);
    expect(screen.getByText(/🔴 Do Immediately/)).toBeInTheDocument();
    expect(screen.getByText(/🟡 Do Today/)).toBeInTheDocument();
    expect(screen.getByText(/🟢 Do This Week/)).toBeInTheDocument();

    await userEvent.click(screen.getAllByText(/More detail/)[0]!);
    expect(screen.getByText("Blocking removes leverage.")).toBeInTheDocument();

    for (const id of ["crisis-step-1", "crisis-step-2", "crisis-step-3"]) {
      await userEvent.click(document.getElementById(id)!);
    }
    expect(screen.getByText(/You've completed your action plan/)).toBeInTheDocument();
  });
});

describe("ResourceLinks age-gating (§6.6)", () => {
  it("minor: Take It Down primary, StopNCII hidden", () => {
    render(
      <ResourceLinks
        scenario="sextortion"
        isMinor={true}
        planResources={fakePlan().resources}
        showTakeItDown
        showStopncii={false}
      />,
    );
    expect(screen.getByText("Take It Down")).toBeInTheDocument();
    expect(screen.getByText(/Primary — Use This First/)).toBeInTheDocument();
    expect(screen.queryByText("StopNCII.org")).not.toBeInTheDocument();
  });

  it("adult: StopNCII primary, Take It Down hidden", () => {
    render(
      <ResourceLinks
        scenario="sextortion"
        isMinor={false}
        planResources={fakePlan().resources}
        showTakeItDown={false}
        showStopncii
      />,
    );
    expect(screen.getByText("StopNCII.org")).toBeInTheDocument();
    expect(screen.queryByText("Take It Down")).not.toBeInTheDocument();
  });

  it("money_sent with no removal tools shows neither", () => {
    const plan = buildFallbackPlan("money_sent", "high", null);
    render(
      <ResourceLinks scenario="money_sent" isMinor={null} planResources={plan.resources} />,
    );
    expect(screen.queryByText("Take It Down")).not.toBeInTheDocument();
    expect(screen.queryByText("StopNCII.org")).not.toBeInTheDocument();
  });
});

describe("EvidenceGuide (§6.7)", () => {
  it("warning always visible; sextortion auto-expanded, money_sent collapsed", () => {
    const { unmount } = render(<EvidenceGuide scenario="sextortion" />);
    expect(screen.getByText(/Do NOT delete the messages/)).toBeInTheDocument();
    expect(screen.getByText(/How to Preserve Evidence/)).toBeInTheDocument();
    expect(screen.getByText(/Clear space if needed/)).toBeInTheDocument();
    unmount();

    render(<EvidenceGuide scenario="money_sent" defaultExpanded={false} />);
    expect(screen.queryByText(/Clear space if needed/)).not.toBeInTheDocument();
    expect(screen.getByText(/Do NOT delete the messages/)).toBeInTheDocument();
  });
});

describe("generateCrisisPlanText (§6.8)", () => {
  it("produces all 7 sections with crisis lines last in resources", () => {
    const text = generateCrisisPlanText(fakePlan(), "sextortion", "critical");
    expect(text).toContain("SHIELD — Crisis Action Plan");
    expect(text).toContain("Scenario: Sextortion");
    expect(text).toContain("Severity: CRITICAL");
    expect(text).toContain("DO IMMEDIATELY:");
    expect(text).toContain("DO TODAY:");
    expect(text).toContain("DO THIS WEEK:");
    expect(text).toContain("SUPPORT & REPORTING RESOURCES:");
    expect(text).toContain("EVIDENCE NOTE:");
    expect(text).toContain("call 911");
    const lines = text.split("\n");
    const crisisTextIdx = lines.findIndex((l) => l.includes("Crisis Text Line"));
    const ic3Idx = lines.findIndex((l) => l.includes("FBI IC3"));
    expect(crisisTextIdx).toBeGreaterThan(ic3Idx);
  });

  it("keeps continuous numbering across groups", () => {
    const text = generateCrisisPlanText(fakePlan(), "money_sent", "high");
    expect(text).toContain("1. Stop contact now.");
    expect(text).toContain("2. Screenshot everything.");
    expect(text).toContain("3. Tell a trusted adult.");
  });
});

describe("store crisis fields (§6.9)", () => {
  it("resetCrisis clears isMinor, triageSeverity, planStatus", () => {
    const s = useShieldStore.getState();
    s.setScenario("sextortion");
    s.setIsMinor(true);
    s.setTriageSeverity("critical");
    s.setPlanStatus("error");
    s.resetCrisis();
    const after = useShieldStore.getState();
    expect(after.activeScenario).toBeNull();
    expect(after.isMinor).toBeNull();
    expect(after.triageSeverity).toBeNull();
    expect(after.planStatus).toBe("idle");
  });

  it("setTriageAnswers mirrors page count", () => {
    const s = useShieldStore.getState();
    s.setScenario("deepfake");
    s.setTriageAnswers([true, false]);
    expect(useShieldStore.getState().triagePage).toBe(2);
  });
});
