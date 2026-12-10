import type { AnalyzeResponse, CrisisScenario, PlanResponse } from "../types/shield";
import { triageFlows } from "../data/triageFlows";

/**
 * Plain-text scan report export (Phase 5 §5.10). Entirely client-side —
 * nothing is sent to a server. Section order is fixed by the spec.
 */

const SEPARATOR = "─────────────────────────────────────────";

const CATEGORY_LABELS: Record<string, string> = {
  phishing: "Phishing",
  task_job: "Task / Job Scam",
  impersonation: "Impersonation",
  qr_quishing: "QR Code Scam",
  investment_crypto: "Investment / Crypto",
  romance_social: "Romance Scam",
  none: "Not classified",
};

export function generateReportText(result: AnalyzeResponse): string {
  const generated = new Date().toLocaleString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const lines: string[] = [
    "SHIELD — Student Safety Report",
    `Generated: ${generated}`,
    "This report was created on your device. It was not sent to any server.",
    SEPARATOR,
    `VERDICT: ${result.verdict.toUpperCase()}`,
    `Risk Score: ${result.score} / 100`,
    `Confidence: ${result.confidence}%`,
    `Scam Category: ${CATEGORY_LABELS[result.category] ?? result.category}`,
    SEPARATOR,
    "WHAT SHIELD FOUND",
    result.explanation,
    SEPARATOR,
    `RED FLAGS (${result.redFlags.length}):`,
    ...(result.redFlags.length === 0
      ? ["No specific red flags detected."]
      : result.redFlags.map((flag, i) => `${i + 1}. ${flag.name}`)),
    SEPARATOR,
    "YOUR ACTION PLAN:",
    ...result.actionSteps.map((step, i) => `${i + 1}. ${step}`),
    SEPARATOR,
    "HELPFUL RESOURCES:",
    "• FTC ReportFraud: https://reportfraud.ftc.gov",
    "• FBI IC3: https://www.ic3.gov",
    "• 988 Lifeline: https://988lifeline.org",
    "• Crisis Text Line: Text HOME to 741741",
    SEPARATOR,
    "IMPORTANT: SHIELD cannot guarantee detection of all scams. This report is for",
    "informational purposes only and does not replace law enforcement, emergency",
    "services, or professional counseling.",
    SEPARATOR,
  ];

  return lines.join("\n");
}

export function reportFileName(date: Date = new Date()): string {
  return `SHIELD-report-${date.toISOString().slice(0, 10)}.txt`;
}

/** Trigger a browser download of the report as a .txt file. */
export function saveAsText(result: AnalyzeResponse): void {
  const reportText = generateReportText(result);
  const blob = new Blob([reportText], { type: "text/plain;charset=utf-8" });
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = reportFileName();
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(href);
}

/** Copy the report to the clipboard. Returns false if unavailable/denied. */
export async function copyToClipboard(
  result: AnalyzeResponse,
): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(generateReportText(result));
    return true;
  } catch {
    return false;
  }
}

// ─── Crisis plan export (Phase 6 §6.8) ─────────────────────────────────────

function stepsByPriority(plan: PlanResponse, priority: string): PlanResponse["steps"] {
  return plan.steps.filter((s) => s.priority === priority).sort((a, b) => a.order - b.order);
}

/**
 * Plain-text crisis plan (§6.8): 7 fixed sections. Step numbering continues
 * across the priority groups; crisis lines always come last in resources.
 */
export function generateCrisisPlanText(
  plan: PlanResponse,
  scenario: CrisisScenario,
  severity: string,
): string {
  const generated = new Date().toLocaleString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const displayName = triageFlows[scenario].displayName;
  const severityLabel = severity.toUpperCase() === "MEDIUM" ? "MODERATE" : severity.toUpperCase();

  let n = 0;
  const numbered = (steps: PlanResponse["steps"]): string[] =>
    steps.map((s) => `${++n}. ${s.text}`);

  const resourceLines = plan.resources.map((r) => `• ${r.name}: ${r.url}`);
  const crisisSectionLines = [
    "• 988 Suicide & Crisis Lifeline: https://988lifeline.org | Call or text 988",
    "• Crisis Text Line: https://www.crisistextline.org | Text HOME to 741741",
  ];
  const lines: string[] = [
    "SHIELD — Crisis Action Plan",
    `Generated: ${generated}`,
    `Scenario: ${displayName}`,
    `Severity: ${severityLabel}`,
    "This plan was generated on your device. Your responses were not stored.",
    SEPARATOR,
    "DO IMMEDIATELY:",
    ...numbered(stepsByPriority(plan, "immediate")),
    SEPARATOR,
    "DO TODAY:",
    ...numbered(stepsByPriority(plan, "today")),
    SEPARATOR,
    "DO THIS WEEK:",
    ...numbered(stepsByPriority(plan, "this_week")),
    SEPARATOR,
    "SUPPORT & REPORTING RESOURCES:",
    ...resourceLines,
    ...crisisSectionLines,
    SEPARATOR,
    "EVIDENCE NOTE: Do NOT delete messages or content until you have saved screenshots and filed all reports. See evidence preservation guide in SHIELD for step-by-step instructions.",
    SEPARATOR,
    "IMPORTANT: This plan provides guidance only. SHIELD cannot guarantee outcomes and does not replace law enforcement, emergency services, or professional counseling. If you are in immediate danger, call 911.",
    SEPARATOR,
  ];
  return lines.join("\n");
}

export function crisisPlanFileName(date: Date = new Date()): string {
  return `SHIELD-crisis-plan-${date.toISOString().slice(0, 10)}.txt`;
}

/** Trigger a browser download of the crisis plan as a .txt file (§6.8). */
export function saveCrisisPlan(
  plan: PlanResponse,
  scenario: CrisisScenario,
  severity: string,
): void {
  const text = generateCrisisPlanText(plan, scenario, severity);
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = crisisPlanFileName();
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(href);
}

/** Copy the crisis plan to the clipboard. Returns false if unavailable/denied. */
export async function copyCrisisPlan(
  plan: PlanResponse,
  scenario: CrisisScenario,
  severity: string,
): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(generateCrisisPlanText(plan, scenario, severity));
    return true;
  } catch {
    return false;
  }
}

/** Open the browser print dialog (print CSS lives in globals.css, §6.8). */
export function printCrisisPlan(): void {
  window.print();
}
