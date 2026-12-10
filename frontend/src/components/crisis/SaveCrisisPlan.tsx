import { useEffect, useRef, useState } from "react";
import { Camera, Copy, Download, Printer } from "lucide-react";
import { Button } from "../shared/Button";
import {
  copyCrisisPlan,
  crisisPlanFileName,
  printCrisisPlan,
  saveCrisisPlan,
} from "../../lib/exportPlan";
import type { CrisisScenario, PlanResponse } from "../../types/shield";

/**
 * Crisis plan export bar (Phase 6 §6.8): Save as Text, Copy, Print,
 * Screenshot (lazy html2canvas of `#crisis-plan-content`).
 */

export interface SaveCrisisPlanProps {
  plan: PlanResponse;
  scenario: CrisisScenario;
  severity: string;
}

export function SaveCrisisPlan({ plan, scenario, severity }: SaveCrisisPlanProps) {
  const [copied, setCopied] = useState(false);
  const [screenshotBusy, setScreenshotBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) clearTimeout(timer.current);
    };
  }, []);

  const handleCopy = async () => {
    const ok = await copyCrisisPlan(plan, scenario, severity);
    if (ok) {
      setCopied(true);
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } else {
      setError("Copy failed — select Save as Text instead.");
    }
  };

  const handleScreenshot = async () => {
    const target = document.getElementById("crisis-plan-content");
    if (target === null) {
      setError("Plan area not found for screenshot.");
      return;
    }
    setScreenshotBusy(true);
    setError(null);
    try {
      const { default: html2canvas } = await import("html2canvas");
      const canvas = await html2canvas(target, {
        backgroundColor: "#0F0C29",
        scale: 2,
      });
      const anchor = document.createElement("a");
      anchor.href = canvas.toDataURL("image/png");
      anchor.download = crisisPlanFileName().replace(/\.txt$/, ".png");
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } catch {
      setError("Screenshot failed in this browser — try Save as Text or Print.");
    } finally {
      setScreenshotBusy(false);
    }
  };

  return (
    <div className="no-print">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<Download size={14} aria-hidden="true" />}
          onClick={() => saveCrisisPlan(plan, scenario, severity)}
        >
          Save as Text
        </Button>
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<Copy size={14} aria-hidden="true" />}
          onClick={() => void handleCopy()}
        >
          {copied ? "Copied! ✓" : "Copy"}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<Printer size={14} aria-hidden="true" />}
          onClick={() => printCrisisPlan()}
        >
          Print
        </Button>
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<Camera size={14} aria-hidden="true" />}
          isLoading={screenshotBusy}
          onClick={() => void handleScreenshot()}
        >
          Screenshot
        </Button>
      </div>
      {error !== null && (
        <p role="alert" className="text-xs text-shield-dangerRed mt-2">
          {error}
        </p>
      )}
    </div>
  );
}

export default SaveCrisisPlan;
