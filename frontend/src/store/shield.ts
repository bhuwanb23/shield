import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type {
  ActiveMode,
  AnalyzeResponse,
  CrisisScenario,
  PlanResponse,
  PlanStatus,
  ScanStatus,
  ShieldError,
  TriageResponse,
  TriageSeverity,
} from "../types/shield";

/**
 * SHIELD client store (Phase 4 §4.6). Session-only by design — no persist
 * middleware: on refresh everything resets to defaults (privacy-first).
 */

export type Theme = "dark" | "light";

/** Read the pre-paint value main.tsx put on <html> (session-only, never persisted). */
export function readTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
}

/** Apply a theme to <html>: data-theme drives the --c-* tokens; the dark
 *  class keeps Tailwind `dark:` utilities in sync. Session-only by design. */
export function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export interface ShieldState {
  inputText: string;
  scanResult: AnalyzeResponse | null;
  scanStatus: ScanStatus;
  scanError: ShieldError | null;
  activeScenario: CrisisScenario | null;
  triageAnswers: boolean[];
  triagePage: number;
  triageResult: TriageResponse | null;
  actionPlan: PlanResponse | null;
  /** Age-gate answer (§6.2): true = under 18, false = 18+, null = no age gate. */
  isMinor: boolean | null;
  /** Client-computed triage severity (§6.2). Vocab is backend's `medium` (§2.7). */
  triageSeverity: TriageSeverity | null;
  planStatus: PlanStatus;
  activeMode: ActiveMode;
  /** Session-only display theme (prototype skin). Never written to storage. */
  theme: Theme;
  wasmReady: boolean;
  /** §8.3 — true after the first successful scan; gates the install prompt. */
  hasCompletedFirstScan: boolean;
  /** §8.2 — true when the last scan ran without the Layer 2 API call. */
  scanOffline: boolean;
}

export interface ShieldActions {
  setInputText: (text: string) => void;
  setScanStatus: (status: ScanStatus) => void;
  setScanResult: (result: AnalyzeResponse) => void;
  setScanError: (error: ShieldError) => void;
  clearScan: () => void;
  setScenario: (scenario: CrisisScenario) => void;
  addTriageAnswer: (answer: boolean) => void;
  /** Bulk-set answers (crisis hook mirrors/backtracks); triagePage follows length. */
  setTriageAnswers: (answers: boolean[]) => void;
  setTriageResult: (result: TriageResponse) => void;
  setActionPlan: (plan: PlanResponse) => void;
  setIsMinor: (isMinor: boolean | null) => void;
  setTriageSeverity: (severity: TriageSeverity) => void;
  setPlanStatus: (status: PlanStatus) => void;
  resetCrisis: () => void;
  setActiveMode: (mode: ActiveMode) => void;
  setTheme: (theme: Theme) => void;
  setWasmReady: (ready: boolean) => void;
  setCompletedFirstScan: () => void;
  setScanOffline: (offline: boolean) => void;
}

export type ShieldStore = ShieldState & ShieldActions;

const initialState: ShieldState = {
  inputText: "",
  scanResult: null,
  scanStatus: "idle",
  scanError: null,
  activeScenario: null,
  triageAnswers: [],
  triagePage: 0,
  triageResult: null,
  actionPlan: null,
  isMinor: null,
  triageSeverity: null,
  planStatus: "idle",
  activeMode: "scan",
  theme: readTheme(),
  wasmReady: false,
  hasCompletedFirstScan: false,
  scanOffline: false,
};

const crisisDefaults = {
  activeScenario: null,
  triageAnswers: [] as boolean[],
  triagePage: 0,
  triageResult: null,
  actionPlan: null,
  isMinor: null,
  triageSeverity: null,
  planStatus: "idle",
} satisfies Partial<ShieldState>;

export const useShieldStore = create<ShieldStore>()(
  devtools(
    (set) => ({
      ...initialState,

      setInputText: (text) => set({ inputText: text }, false, "setInputText"),

      setScanStatus: (status) => set({ scanStatus: status }, false, "setScanStatus"),

      setScanResult: (result) =>
        set(
          {
            scanResult: result,
            scanStatus: "success",
            scanError: null,
            // §8.3: the install prompt unlocks after the first real result.
            hasCompletedFirstScan: true,
          },
          false,
          "setScanResult",
        ),

      setScanError: (error) =>
        set({ scanError: error, scanStatus: "error" }, false, "setScanError"),

      clearScan: () =>
        set(
          {
            inputText: "",
            scanResult: null,
            scanStatus: "idle",
            scanError: null,
            scanOffline: false,
          },
          false,
          "clearScan",
        ),

      setScenario: (scenario) =>
        set(
          { ...crisisDefaults, activeScenario: scenario },
          false,
          "setScenario",
        ),

      addTriageAnswer: (answer) =>
        set(
          (state) => ({
            triageAnswers: [...state.triageAnswers, answer],
            triagePage: state.triagePage + 1,
          }),
          false,
          "addTriageAnswer",
        ),

      setTriageAnswers: (answers) =>
        set(
          { triageAnswers: answers, triagePage: answers.length },
          false,
          "setTriageAnswers",
        ),

      setTriageResult: (result) => set({ triageResult: result }, false, "setTriageResult"),

      setActionPlan: (plan) => set({ actionPlan: plan }, false, "setActionPlan"),

      setIsMinor: (isMinor) => set({ isMinor }, false, "setIsMinor"),

      setTriageSeverity: (severity) =>
        set({ triageSeverity: severity }, false, "setTriageSeverity"),

      setPlanStatus: (status) => set({ planStatus: status }, false, "setPlanStatus"),

      resetCrisis: () => set({ ...crisisDefaults }, false, "resetCrisis"),

      setActiveMode: (mode) => set({ activeMode: mode }, false, "setActiveMode"),

      setTheme: (theme) => {
        applyTheme(theme);
        set({ theme }, false, "setTheme");
      },

      setWasmReady: (ready) => set({ wasmReady: ready }, false, "setWasmReady"),

      setCompletedFirstScan: () =>
        set({ hasCompletedFirstScan: true }, false, "setCompletedFirstScan"),

      setScanOffline: (offline) => set({ scanOffline: offline }, false, "setScanOffline"),
    }),
    { name: "SHIELD", enabled: import.meta.env.DEV },
  ),
);
