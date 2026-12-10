import type { AnalyzeResponse } from "../types/shield";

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
