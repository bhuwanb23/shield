import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

/**
 * §9.1 "useAnalyze PII strip order" — the executable proof that user text is
 * de-identified *before* it reaches the on-device classifiers or the network.
 * The raw text must never appear in a `classifyText`, `matchPatterns` or
 * `analyzeText` call.
 */

const mocks = vi.hoisted(() => ({
  stripPii: vi.fn(),
  classifyText: vi.fn(),
  matchPatterns: vi.fn(),
  analyzeText: vi.fn(),
}));

vi.mock("./useWasmEngine", () => ({
  useWasmEngine: () => ({
    stripPii: mocks.stripPii,
    classifyText: mocks.classifyText,
    matchPatterns: mocks.matchPatterns,
    isReady: true,
    error: null,
  }),
}));

vi.mock("../lib/api", () => ({
  analyzeText: mocks.analyzeText,
}));

// Imported after the mocks so the hook picks up the stubs.
const { useAnalyze } = await import("./useAnalyze");
const { useShieldStore } = await import("../store/shield");

const RAW = "hi, my email is student@school.edu and my phone is 555-123-4567";
const STRIPPED = "hi, my email is [EMAIL] and my phone is [PHONE]";

const API_RESPONSE = {
  score: 72,
  verdict: "danger" as const,
  confidence: 90,
  explanation: "This looks like a phishing attempt.",
  redFlags: [{ name: "Urgency", severity: "high", explanation: "Creates panic." }],
  actionSteps: ["Do not reply"],
  category: "phishing" as const,
  layerScores: { onDeviceRf: 60, ragMatch: 65, llm: 88, finalWeighted: 72 },
};

beforeEach(() => {
  vi.clearAllMocks();
  useShieldStore.setState({ scanResult: null, scanStatus: "idle", scanError: null });
  mocks.stripPii.mockResolvedValue(STRIPPED);
  mocks.classifyText.mockResolvedValue({
    score: 60,
    contributingFlags: [],
    layer: 1,
    processingMs: 1,
    source: "on_device_rf",
  });
  mocks.matchPatterns.mockResolvedValue({
    score: 65,
    matchedPatterns: [],
    matchCount: 0,
    layer: 3,
    source: "rag_pattern_match",
  });
  mocks.analyzeText.mockResolvedValue(API_RESPONSE);
});

describe("useAnalyze PII strip order (§9.1)", () => {
  it("strips before classifying, matching patterns, and calling the API", async () => {
    const { result } = renderHook(() => useAnalyze());

    await act(async () => {
      await result.current.analyze(RAW);
    });

    // 1. The stripper saw the original text.
    expect(mocks.stripPii).toHaveBeenCalledWith(RAW);

    // 2. Everything downstream saw only the stripped text.
    expect(mocks.classifyText).toHaveBeenCalledWith(STRIPPED);
    expect(mocks.matchPatterns).toHaveBeenCalledWith(STRIPPED);
    expect(mocks.analyzeText).toHaveBeenCalledWith(STRIPPED, expect.anything());

    // 3. No call ever received the raw PII.
    const forwarded = [
      ...mocks.classifyText.mock.calls,
      ...mocks.matchPatterns.mock.calls,
      ...mocks.analyzeText.mock.calls,
    ].map((call) => call[0] as string);
    expect(forwarded).toHaveLength(3);
    for (const value of forwarded) {
      expect(value).not.toContain("student@school.edu");
      expect(value).not.toContain("555-123-4567");
    }
  });

  it("completes the scan using the stripped text", async () => {
    const { result } = renderHook(() => useAnalyze());

    await act(async () => {
      await result.current.analyze(RAW);
    });

    expect(result.current.phase).toBe("complete");
    expect(result.current.finalResult?.score).toBe(72);
    expect(useShieldStore.getState().scanResult?.verdict).toBe("danger");
  });

  it("falls back to the raw text when the WASM engine cannot strip", async () => {
    // WASM unavailable: stripPii returns null. The backend PII guard is the
    // enforcement point on this path (documented in SECURITY.md).
    mocks.stripPii.mockResolvedValue(null);
    const { result } = renderHook(() => useAnalyze());

    await act(async () => {
      await result.current.analyze(RAW);
    });

    expect(mocks.classifyText).toHaveBeenCalledWith(RAW);
    expect(mocks.analyzeText).toHaveBeenCalledWith(RAW, expect.anything());
  });

  it("drops the result when a newer scan starts mid-flight", async () => {
    const { result } = renderHook(() => useAnalyze());
    mocks.stripPii.mockImplementation(
      () => new Promise<string>((resolve) => setTimeout(() => resolve(STRIPPED), 20)),
    );

    await act(async () => {
      const first = result.current.analyze(RAW);
      result.current.reset();
      await first;
    });

    expect(mocks.analyzeText).not.toHaveBeenCalled();
    expect(result.current.finalResult).toBeNull();
  });
});
