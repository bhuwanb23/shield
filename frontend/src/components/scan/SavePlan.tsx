import { useEffect, useRef, useState } from "react";
import { Copy, Download } from "lucide-react";
import { copyToClipboard, saveAsText } from "../../lib/exportPlan";
import type { AnalyzeResponse } from "../../types/shield";
import { Button } from "../shared/Button";

/** Save / copy report buttons (Phase 5 §5.10). Copy feedback lasts 2s. */

export interface SavePlanProps {
  result: AnalyzeResponse;
}

export function SavePlan({ result }: SavePlanProps) {
  const [copyLabel, setCopyLabel] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const flash = (label: string) => {
    setCopyLabel(label);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopyLabel(null), 2000);
  };

  const handleCopy = async () => {
    const ok = await copyToClipboard(result);
    flash(ok ? "Copied! ✓" : "Copy failed — use Save instead");
  };

  return (
    <div className="flex flex-row gap-2">
      <Button
        variant="secondary"
        size="sm"
        leftIcon={<Download size={14} />}
        onClick={() => saveAsText(result)}
      >
        Save as Text
      </Button>
      <Button
        variant="ghost"
        size="sm"
        leftIcon={<Copy size={14} />}
        onClick={() => void handleCopy()}
      >
        {copyLabel ?? "Copy"}
      </Button>
    </div>
  );
}

export default SavePlan;
