import { useCallback, useEffect, useMemo, useState } from "react";
import type { CrisisScenario } from "@shield/types/shield";
import { PopupCrisisGateway } from "./PopupCrisisGateway";
import { PopupFooter } from "./PopupFooter";
import { PopupHeader } from "./PopupHeader";
import { PopupLoadingState } from "./PopupLoadingState";
import { PopupResult } from "./PopupResult";
import { PopupScanInput } from "./PopupScanInput";
import { usePopupAnalyze } from "./usePopupAnalyze";
import { extensionPageUrl, openTab } from "../shared/runtime";
import { scenarioByKey } from "../shared/scenarios";

export type PopupView = "scan" | "result" | "crisis_gateway" | "scanning";

/** §7.3 — deployed PWA origin used when a crisis path must open in full. */
const PWA_URL = (import.meta.env["VITE_PWA_URL"] as string | undefined) ?? "";

interface PopupParams {
  fullscreen: boolean;
  crisis: CrisisScenario | null;
  restoreResult: boolean;
}

function readParams(): PopupParams {
  if (typeof window === "undefined") {
    return { fullscreen: false, crisis: null, restoreResult: false };
  }
  const params = new URLSearchParams(window.location.search);
  const crisisRaw = params.get("crisis");
  const crisis =
    crisisRaw !== null && crisisRaw.length > 0 ? (crisisRaw as CrisisScenario) : null;
  return {
    fullscreen: params.get("fullscreen") === "true",
    crisis,
    restoreResult: params.get("result") === "true",
  };
}

export function PopupApp() {
  const params = useMemo(readParams, []);
  const { analyze, result, status, error, reset } = usePopupAnalyze();

  const [view, setView] = useState<PopupView>(params.crisis !== null ? "crisis_gateway" : "scan");
  const [initialText, setInitialText] = useState<string>("");
  const [crisisNotice, setCrisisNotice] = useState<string | null>(null);

  // §7.3 — pre-fill the textarea from session storage on reopen.
  useEffect(() => {
    if (typeof chrome === "undefined" || chrome.storage?.session === undefined) return;
    let cancelled = false;
    void chrome.storage.session.get("last_text").then((items) => {
      const stored = items["last_text"];
      if (!cancelled && typeof stored === "string") setInitialText(stored);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Restored result (popup reopened, or ?result=true in the full tab).
  useEffect(() => {
    if (status === "success" && result !== null && view === "scan") {
      setView("result");
    }
  }, [status, result, view]);

  // Drive the scanning → result/scan transitions.
  useEffect(() => {
    if (view !== "scanning") return;
    if (status === "success") setView("result");
    if (status === "error") setView("scan");
  }, [status, view]);

  const handleOpenFullTab = useCallback(() => {
    openTab(extensionPageUrl("popup.html", "fullscreen=true"));
  }, []);

  const handleOpenFullResults = useCallback(() => {
    openTab(extensionPageUrl("popup.html", "fullscreen=true&result=true"));
  }, []);

  const handleBack = useCallback(() => {
    if (view === "scanning") return;
    setView("scan");
  }, [view]);

  const handleSubmit = useCallback(
    (text: string) => {
      setView("scanning");
      void analyze(text);
    },
    [analyze],
  );

  const handleSwitchToCrisis = useCallback(() => setView("crisis_gateway"), []);

  const handleScenarioSelect = useCallback((scenario: CrisisScenario) => {
    const name = scenarioByKey(scenario).displayName;
    setCrisisNotice(`Crisis guidance opens in a full tab — ${name}`);

    // §7.2: crisis triage needs more vertical space than 400px allows, so it
    // always routes to the full-tab experience.
    setTimeout(() => {
      if (PWA_URL.length > 0) {
        openTab(`${PWA_URL.replace(/\/+$/, "")}/crisis/${scenario}`);
        return;
      }
      openTab(extensionPageUrl("popup.html", `fullscreen=true&crisis=${scenario}`));
    }, 500);
  }, []);

  const handleRescan = useCallback(() => {
    reset();
    setView("scan");
  }, [reset]);

  const handleCrisisFromResult = useCallback(
    (scenario: CrisisScenario | null) => {
      if (scenario === null) {
        setView("crisis_gateway");
        return;
      }
      handleScenarioSelect(scenario);
    },
    [handleScenarioSelect],
  );

  const body = (() => {
    if (view === "scanning") return <PopupLoadingState />;
    if (view === "result" && result !== null) {
      return (
        <PopupResult
          result={result}
          onCrisisClick={handleCrisisFromResult}
          onRescan={handleRescan}
          onOpenFullResults={handleOpenFullResults}
        />
      );
    }
    if (view === "crisis_gateway") {
      return (
        <PopupCrisisGateway
          onSelectScenario={handleScenarioSelect}
          onOpenFullTab={handleOpenFullTab}
        />
      );
    }
    return (
      <PopupScanInput
        onSubmit={handleSubmit}
        onSwitchToCrisis={handleSwitchToCrisis}
        isAnalyzing={status === "loading"}
        initialText={initialText}
        error={error}
      />
    );
  })();

  // §7.2: 400px is set inline because Chrome reads the rendered body width.
  const frameStyle = params.fullscreen
    ? { minHeight: "100vh", backgroundColor: "#0F0C29" }
    : { width: "400px", minHeight: "400px", maxHeight: "600px", backgroundColor: "#0F0C29" };

  return (
    <div style={frameStyle} className="flex flex-col overflow-hidden">
      <PopupHeader currentView={view} onBack={handleBack} onOpenFullTab={handleOpenFullTab} />

      {crisisNotice !== null ? (
        <div
          role="status"
          className="border-b border-shield-cyberCyan/30 bg-shield-cyberCyan/10 px-3 py-1.5 text-popup-xs text-shield-cyberCyan"
        >
          {crisisNotice}
        </div>
      ) : null}

      <div className="max-h-[516px] flex-1 overflow-y-auto">{body}</div>

      <PopupFooter />
    </div>
  );
}
