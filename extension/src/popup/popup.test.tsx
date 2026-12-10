import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AnalyzeResponse } from "@shield/types/shield";
import { PopupCrisisGateway } from "./PopupCrisisGateway";
import { PopupFooter } from "./PopupFooter";
import { PopupHeader } from "./PopupHeader";
import { PopupLoadingState } from "./PopupLoadingState";
import { PopupResult } from "./PopupResult";
import { PopupScanInput } from "./PopupScanInput";

afterEach(() => {
  cleanup();
});

function makeResult(overrides: Partial<AnalyzeResponse> = {}): AnalyzeResponse {
  return {
    score: 88,
    verdict: "danger",
    confidence: 91,
    explanation: "This message pressures you to pay a deposit before any work exists.",
    redFlags: [
      { name: "Upfront payment", severity: "high", explanation: "Real jobs never charge." },
      { name: "Urgency", severity: "medium", explanation: "Pressure tactic." },
    ],
    actionSteps: ["Do not send money.", "Report the listing.", "Block the sender."],
    category: "task_job",
    layerScores: { onDeviceRf: 80, ragMatch: 90, llm: 88, finalWeighted: 88 },
    ...overrides,
  };
}

describe("PopupHeader (§7.2)", () => {
  it("shows the wordmark on the scan view", () => {
    render(<PopupHeader currentView="scan" onBack={vi.fn()} onOpenFullTab={vi.fn()} />);
    expect(screen.getByText("SHIELD")).toBeInTheDocument();
    expect(screen.queryByLabelText("Back")).not.toBeInTheDocument();
  });

  it("shows a back control on non-scan views", async () => {
    const onBack = vi.fn();
    render(<PopupHeader currentView="result" onBack={onBack} onOpenFullTab={vi.fn()} />);
    await userEvent.click(screen.getByLabelText("Back"));
    expect(onBack).toHaveBeenCalledOnce();
    expect(screen.getByText("Results")).toBeInTheDocument();
  });

  it("disables back while scanning", () => {
    render(<PopupHeader currentView="scanning" onBack={vi.fn()} onOpenFullTab={vi.fn()} />);
    expect(screen.getByLabelText("Back")).toBeDisabled();
  });

  it("triggers the full-tab action", async () => {
    const onOpen = vi.fn();
    render(<PopupHeader currentView="scan" onBack={vi.fn()} onOpenFullTab={onOpen} />);
    await userEvent.click(screen.getByLabelText("Open in full tab"));
    expect(onOpen).toHaveBeenCalledOnce();
  });
});

describe("PopupFooter (§7.2)", () => {
  it("always exposes both crisis lines", () => {
    render(<PopupFooter />);
    const lifeline = screen.getByText("988 Lifeline").closest("a");
    const textLine = screen.getByText("741741").closest("a");
    expect(lifeline).toHaveAttribute("href", "https://988lifeline.org");
    expect(textLine).toHaveAttribute("href", "https://crisistextline.org");
    expect(lifeline).toHaveAttribute("rel", "noopener noreferrer");
  });
});

describe("PopupScanInput (§7.2)", () => {
  it("disables Analyze below 20 characters and enables above", async () => {
    render(
      <PopupScanInput onSubmit={vi.fn()} onSwitchToCrisis={vi.fn()} isAnalyzing={false} />,
    );
    const analyze = screen.getByRole("button", { name: /Analyze/ });
    expect(analyze).toBeDisabled();

    await userEvent.type(screen.getByLabelText("Message to analyze"), "short text");
    expect(analyze).toBeDisabled();

    await userEvent.type(
      screen.getByLabelText("Message to analyze"),
      " and a good deal more text to pass the limit",
    );
    expect(analyze).toBeEnabled();
  });

  it("submits PII-stripped text", async () => {
    const onSubmit = vi.fn();
    render(
      <PopupScanInput onSubmit={onSubmit} onSwitchToCrisis={vi.fn()} isAnalyzing={false} />,
    );
    await userEvent.type(
      screen.getByLabelText("Message to analyze"),
      "contact me at sam@example.com about the job offer",
    );
    await userEvent.click(screen.getByRole("button", { name: /Analyze/ }));

    expect(onSubmit).toHaveBeenCalledOnce();
    const sent = onSubmit.mock.calls[0]?.[0] as string;
    expect(sent).toContain("[EMAIL]");
    expect(sent).not.toContain("sam@example.com");
  });

  it("shows the anonymization notice when PII is present", async () => {
    render(
      <PopupScanInput onSubmit={vi.fn()} onSwitchToCrisis={vi.fn()} isAnalyzing={false} />,
    );
    await userEvent.type(screen.getByLabelText("Message to analyze"), "call 555-123-4567 now");
    expect(screen.getByText(/Privacy: 1 token anonymized/)).toBeInTheDocument();
  });

  it("switches to the crisis tab", async () => {
    const onSwitch = vi.fn();
    render(
      <PopupScanInput onSubmit={vi.fn()} onSwitchToCrisis={onSwitch} isAnalyzing={false} />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Crisis Help" }));
    expect(onSwitch).toHaveBeenCalledOnce();
  });

  it("renders an error banner", () => {
    render(
      <PopupScanInput
        onSubmit={vi.fn()}
        onSwitchToCrisis={vi.fn()}
        isAnalyzing={false}
        error={{ code: "RATE_LIMITED", message: "Too many scans.", retryable: true }}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Too many scans.");
  });
});

describe("PopupLoadingState (§7.2)", () => {
  it("renders the analyzing copy", () => {
    render(<PopupLoadingState />);
    expect(screen.getByText(/Analyzing/)).toBeInTheDocument();
    expect(screen.getByText("This takes a few seconds")).toBeInTheDocument();
  });
});

describe("PopupResult (§7.2)", () => {
  it("renders the verdict strip with score and confidence", () => {
    render(
      <PopupResult
        result={makeResult()}
        onCrisisClick={vi.fn()}
        onRescan={vi.fn()}
        onOpenFullResults={vi.fn()}
      />,
    );
    expect(screen.getByText("DANGER")).toBeInTheDocument();
    expect(screen.getByText("88/100")).toBeInTheDocument();
    expect(screen.getByText("91% confident")).toBeInTheDocument();
  });

  it("truncates a long explanation behind a more toggle", async () => {
    const long = `${"a".repeat(240)} END`;
    render(
      <PopupResult
        result={makeResult({ explanation: long })}
        onCrisisClick={vi.fn()}
        onRescan={vi.fn()}
        onOpenFullResults={vi.fn()}
      />,
    );
    expect(screen.queryByText(/END/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "more" }));
    expect(screen.getByText(/END/)).toBeInTheDocument();
  });

  it("collapses red flags and steps beyond three", async () => {
    const flags = Array.from({ length: 5 }, (_, i) => ({
      name: `Flag ${i + 1}`,
      severity: "high",
      explanation: "why",
    }));
    const steps = Array.from({ length: 5 }, (_, i) => `Step ${i + 1}`);

    render(
      <PopupResult
        result={makeResult({ redFlags: flags, actionSteps: steps })}
        onCrisisClick={vi.fn()}
        onRescan={vi.fn()}
        onOpenFullResults={vi.fn()}
      />,
    );

    expect(screen.getByText("Flag 3")).toBeInTheDocument();
    expect(screen.queryByText("Flag 4")).not.toBeInTheDocument();
    expect(screen.getByText("+2 more")).toBeInTheDocument();

    await userEvent.click(screen.getByText("+2 more"));
    expect(screen.getByText("Flag 5")).toBeInTheDocument();

    expect(screen.queryByText("Step 4")).not.toBeInTheDocument();
    await userEvent.click(screen.getByText("+2 more steps"));
    expect(screen.getByText("Step 5")).toBeInTheDocument();
  });

  it("shows the empty red-flag state", () => {
    render(
      <PopupResult
        result={makeResult({ verdict: "safe", redFlags: [] })}
        onCrisisClick={vi.fn()}
        onRescan={vi.fn()}
        onOpenFullResults={vi.fn()}
      />,
    );
    expect(screen.getByText("None detected")).toBeInTheDocument();
  });

  it("renders the crisis bridge for danger and hides it for safe", () => {
    const { unmount } = render(
      <PopupResult
        result={makeResult()}
        onCrisisClick={vi.fn()}
        onRescan={vi.fn()}
        onOpenFullResults={vi.fn()}
      />,
    );
    expect(screen.getByText("This looks serious")).toBeInTheDocument();
    unmount();

    render(
      <PopupResult
        result={makeResult({ verdict: "safe" })}
        onCrisisClick={vi.fn()}
        onRescan={vi.fn()}
        onOpenFullResults={vi.fn()}
      />,
    );
    expect(screen.queryByText("This looks serious")).not.toBeInTheDocument();
  });

  it("maps the scam category when the crisis button is pressed", async () => {
    const onCrisisClick = vi.fn();
    render(
      <PopupResult
        result={makeResult()}
        onCrisisClick={onCrisisClick}
        onRescan={vi.fn()}
        onOpenFullResults={vi.fn()}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /Help/ }));
    expect(onCrisisClick).toHaveBeenCalledWith("money_sent");
  });

  it("wires the footer actions", async () => {
    const onRescan = vi.fn();
    const onOpenFullResults = vi.fn();
    render(
      <PopupResult
        result={makeResult()}
        onCrisisClick={vi.fn()}
        onRescan={onRescan}
        onOpenFullResults={onOpenFullResults}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /Scan Again/ }));
    await userEvent.click(screen.getByRole("button", { name: /Open Full Results/ }));
    expect(onRescan).toHaveBeenCalledOnce();
    expect(onOpenFullResults).toHaveBeenCalledOnce();
  });
});

describe("PopupCrisisGateway (§7.2)", () => {
  it("renders all six scenarios and the 988 banner", () => {
    render(<PopupCrisisGateway onSelectScenario={vi.fn()} onOpenFullTab={vi.fn()} />);
    expect(screen.getByText("In danger right now?")).toBeInTheDocument();
    expect(screen.getByText("Call 988")).toBeInTheDocument();
    for (const name of [
      "Sextortion",
      "Deepfake / AI Images",
      "I Sent Money",
      "Account Hacked",
      "Impersonation",
      "Not Sure",
    ]) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
  });

  it("reports the selected scenario", async () => {
    const onSelect = vi.fn();
    render(<PopupCrisisGateway onSelectScenario={onSelect} onOpenFullTab={vi.fn()} />);
    await userEvent.click(screen.getByText("Account Hacked"));
    expect(onSelect).toHaveBeenCalledWith("account_hacked");
  });

  it("offers the full-tab promotion", async () => {
    const onOpen = vi.fn();
    render(<PopupCrisisGateway onSelectScenario={vi.fn()} onOpenFullTab={onOpen} />);
    await userEvent.click(screen.getByText(/Open SHIELD in full tab/));
    expect(onOpen).toHaveBeenCalledOnce();
  });
});
