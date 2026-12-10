import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import * as icons from "lucide-react";
import { mergeLayerScores, verdictForScore } from "../../hooks/useAnalyze";
import { generateReportText, reportFileName } from "../../lib/exportPlan";
import { scamPatterns } from "../../data/scamPatterns";
import { redFlagPhrases } from "../../data/redFlagPhrases";
import { resourceLinks } from "../../data/resourceLinks";
import type { AnalyzeResponse } from "../../types/shield";
import { ScanInput } from "./ScanInput";
import { RedFlagsList } from "./RedFlagsList";
import { CrisisBridge } from "./CrisisBridge";

vi.mock("../../hooks/useWasmEngine", () => ({
  useWasmEngine: () => ({
    stripPii: vi.fn(async () => null),
    classifyText: vi.fn(async () => null),
    matchPatterns: vi.fn(async () => null),
    isReady: false,
    error: null,
  }),
}));

const fixture: AnalyzeResponse = {
  score: 82,
  verdict: "danger",
  confidence: 88,
  explanation: "This is a phishing attempt.",
  redFlags: [
    { name: "Urgent threat", severity: "high", explanation: "Pressure tactic." },
    { name: "Unknown sender", severity: "medium", explanation: "Not in contacts." },
  ],
  actionSteps: ["Do not click the link", "Report to your bank"],
  category: "phishing",
  layerScores: { onDeviceRf: 80, ragMatch: 75, llm: 90, finalWeighted: 82 },
};

describe("mergeLayerScores", () => {
  it("Case A: all layers 40/30/30, conf 100", () => {
    const r = mergeLayerScores({ s1: 80, s2: 90, s3: 70 });
    expect(r.score).toBe(80);
    expect(r.confidence).toBe(100);
    expect(r.verdict).toBe("danger");
    expect(r.sourceLayers).toEqual(["On-device ML", "GPT-4o", "Pattern Match"]);
  });

  it("Case B: no L1 → 50/50, conf 80", () => {
    const r = mergeLayerScores({ s1: null, s2: 80, s3: 60 });
    expect(r.score).toBe(70);
    expect(r.confidence).toBe(80);
  });

  it("Case C: no L3 → 57/43, conf 85", () => {
    const r = mergeLayerScores({ s1: 60, s2: 80, s3: null });
    expect(r.score).toBe(69);
    expect(r.confidence).toBe(85);
    expect(r.verdict).toBe("suspicious");
  });

  it("Case D: only L2 → conf 65", () => {
    const r = mergeLayerScores({ s1: null, s2: 55, s3: null });
    expect(r.score).toBe(55);
    expect(r.confidence).toBe(65);
  });

  it("Case E: edge cache → 95 danger", () => {
    const r = mergeLayerScores({ s1: 10, s2: 10, s3: 10, edgeCache: true });
    expect(r).toMatchObject({ score: 95, verdict: "danger", confidence: 95 });
    expect(r.sourceLayers).toEqual(["Edge Cache"]);
  });

  it("L1+L3 only renormalizes, conf 50", () => {
    const r = mergeLayerScores({ s1: 60, s2: null, s3: 40 });
    expect(r.score).toBe(51);
    expect(r.confidence).toBe(50);
  });

  it("spread > 30 → uncertain, confidence -15", () => {
    const r = mergeLayerScores({ s1: 20, s2: 70, s3: 30 });
    expect(r.spread).toBe(50);
    expect(r.uncertain).toBe(true);
    expect(r.verdict).toBe("uncertain");
    expect(r.score).toBe(38);
    expect(r.confidence).toBe(85);
  });
});

describe("verdictForScore", () => {
  it("bands: <35 safe, 35-69 suspicious, 70+ danger", () => {
    expect(verdictForScore(0)).toBe("safe");
    expect(verdictForScore(34)).toBe("safe");
    expect(verdictForScore(35)).toBe("suspicious");
    expect(verdictForScore(69)).toBe("suspicious");
    expect(verdictForScore(70)).toBe("danger");
    expect(verdictForScore(100)).toBe("danger");
  });
});

describe("generateReportText", () => {
  it("contains all sections in spec order", () => {
    const text = generateReportText(fixture);
    const markers = [
      "SHIELD — Student Safety Report",
      "VERDICT: DANGER",
      "WHAT SHIELD FOUND",
      "RED FLAGS (2):",
      "YOUR ACTION PLAN:",
      "HELPFUL RESOURCES:",
      "IMPORTANT:",
    ];
    let last = -1;
    for (const m of markers) {
      const idx = text.indexOf(m);
      expect(idx, m).toBeGreaterThan(last);
      last = idx;
    }
    expect(text).toContain("1. Do not click the link");
    expect(text).toContain("https://reportfraud.ftc.gov");
  });

  it("empty flags line when none", () => {
    const text = generateReportText({ ...fixture, redFlags: [] });
    expect(text).toContain("RED FLAGS (0):");
    expect(text).toContain("No specific red flags detected.");
  });

  it("file name shape", () => {
    expect(reportFileName(new Date("2026-01-15T12:00:00Z"))).toBe(
      "SHIELD-report-2026-01-15.txt",
    );
  });
});

describe("data files", () => {
  it("300 patterns, 50 per category, no duplicates", () => {
    expect(scamPatterns).toHaveLength(300);
    const counts = new Map<string, number>();
    for (const p of scamPatterns)
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    expect(counts.size).toBe(6);
    for (const n of counts.values()) expect(n).toBe(50);
    const uniq = new Set(scamPatterns.map((p) => p.pattern.toLowerCase()));
    expect(uniq.size).toBe(300);
  });

  it("106 red-flag phrases, all icons exist in lucide-react", () => {
    expect(redFlagPhrases).toHaveLength(106);
    const iconNames = icons as unknown as Record<string, unknown>;
    for (const f of redFlagPhrases) {
      expect(iconNames[f.icon_name], f.icon_name).toBeDefined();
    }
  });

  it("22 resource links, all https", () => {
    expect(resourceLinks).toHaveLength(22);
    for (const r of resourceLinks) expect(r.url.startsWith("https://")).toBe(true);
    expect(new Set(resourceLinks.map((r) => r.id)).size).toBe(22);
  });
});

describe("ScanInput", () => {
  it("Analyze disabled under 20 chars, enabled at 20+", () => {
    const onSubmit = vi.fn();
    render(<ScanInput onSubmit={onSubmit} isAnalyzing={false} onClear={vi.fn()} />);
    const box = screen.getByLabelText("Suspicious message text");
    const btn = screen.getByRole("button", { name: /analyze/i });
    expect(btn).toBeDisabled();
    fireEvent.change(box, { target: { value: "short text" } });
    expect(btn).toBeDisabled();
    fireEvent.change(box, {
      target: { value: "12345678901234567890" },
    });
    // Button node is swapped (Tooltip branch → plain button) once enabled.
    expect(screen.getByRole("button", { name: /analyze/i })).not.toBeDisabled();
  });
});

describe("RedFlagsList / CrisisBridge", () => {
  it("empty flags shows green empty state", () => {
    render(<RedFlagsList redFlags={[]} isPartial={false} />);
    expect(screen.getByText("No specific red flags detected")).toBeInTheDocument();
  });

  it("CrisisBridge hidden for safe, visible for danger", () => {
    const { rerender } = render(
      <CrisisBridge verdict="safe" scamCategory="phishing" onCrisisNavigate={vi.fn()} />,
    );
    expect(screen.queryByText(/Need more support/)).not.toBeInTheDocument();
    rerender(
      <CrisisBridge verdict="danger" scamCategory="phishing" onCrisisNavigate={vi.fn()} />,
    );
    expect(screen.getByText(/Need more support/)).toBeInTheDocument();
    expect(screen.getByText(/988 Suicide/)).toBeInTheDocument();
  });
});
