import { beforeEach, describe, expect, it } from "vitest";
import { useShieldStore } from "./shield";
import type { AnalyzeResponse } from "../types/shield";

const fakeResult: AnalyzeResponse = {
  score: 82,
  verdict: "danger",
  confidence: 91,
  explanation: "Looks risky.",
  redFlags: [],
  actionSteps: ["Do not click"],
  category: "phishing",
  layerScores: { onDeviceRf: null, ragMatch: null, llm: 82, finalWeighted: 82 },
};

beforeEach(() => {
  const s = useShieldStore.getState();
  s.clearScan();
  s.resetCrisis();
});

describe("useShieldStore defaults", () => {
  it("starts with the §4.6 default state", () => {
    const s = useShieldStore.getState();
    expect(s.inputText).toBe("");
    expect(s.scanResult).toBeNull();
    expect(s.scanStatus).toBe("idle");
    expect(s.scanError).toBeNull();
    expect(s.activeScenario).toBeNull();
    expect(s.triageAnswers).toEqual([]);
    expect(s.triagePage).toBe(0);
    expect(s.activeMode).toBe("scan");
    expect(s.wasmReady).toBe(false);
  });
});

describe("scan actions", () => {
  it("setScanResult flips status to success and clears error", () => {
    const s = useShieldStore.getState();
    s.setScanError({ code: "NETWORK", message: "down", retryable: false });
    expect(useShieldStore.getState().scanStatus).toBe("error");
    s.setScanResult(fakeResult);
    const after = useShieldStore.getState();
    expect(after.scanStatus).toBe("success");
    expect(after.scanError).toBeNull();
    expect(after.scanResult?.verdict).toBe("danger");
  });
});

describe("crisis actions", () => {
  it("setScenario resets triage fields; addTriageAnswer appends and advances", () => {
    const s = useShieldStore.getState();
    s.setScenario("sextortion");
    s.addTriageAnswer(true);
    s.addTriageAnswer(false);
    let state = useShieldStore.getState();
    expect(state.activeScenario).toBe("sextortion");
    expect(state.triageAnswers).toEqual([true, false]);
    expect(state.triagePage).toBe(2);

    s.setScenario("deepfake");
    state = useShieldStore.getState();
    expect(state.activeScenario).toBe("deepfake");
    expect(state.triageAnswers).toEqual([]);
    expect(state.triagePage).toBe(0);
  });
});
