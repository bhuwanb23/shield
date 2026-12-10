import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type {
  ActiveMode,
  AnalyzeResponse,
  CrisisScenario,
  PlanResponse,
  ScanStatus,
  ShieldError,
  TriageResponse,
} from "../types/shield";

/**
 * SHIELD client store (Phase 4 §4.6). Session-only by design — no persist
 * middleware: on refresh everything resets to defaults (privacy-first).
 */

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
  activeMode: ActiveMode;
  wasmReady: boolean;
}

export interface ShieldActions {
  setInputText: (text: string) => void;
  setScanStatus: (status: ScanStatus) => void;
  setScanResult: (result: AnalyzeResponse) => void;
  setScanError: (error: ShieldError) => void;
  clearScan: () => void;
  setScenario: (scenario: CrisisScenario) => void;
  addTriageAnswer: (answer: boolean) => void;
  setTriageResult: (result: TriageResponse) => void;
  setActionPlan: (plan: PlanResponse) => void;
  resetCrisis: () => void;
  setActiveMode: (mode: ActiveMode) => void;
  setWasmReady: (ready: boolean) => void;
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
  activeMode: "scan",
  wasmReady: false,
};

const crisisDefaults = {
  activeScenario: null,
  triageAnswers: [] as boolean[],
  triagePage: 0,
  triageResult: null,
  actionPlan: null,
} satisfies Partial<ShieldState>;

export const useShieldStore = create<ShieldStore>()(
  devtools(
    (set) => ({
      ...initialState,

      setInputText: (text) => set({ inputText: text }, false, "setInputText"),

      setScanStatus: (status) => set({ scanStatus: status }, false, "setScanStatus"),

      setScanResult: (result) =>
        set(
          { scanResult: result, scanStatus: "success", scanError: null },
          false,
          "setScanResult",
        ),

      setScanError: (error) =>
        set({ scanError: error, scanStatus: "error" }, false, "setScanError"),

      clearScan: () =>
        set(
          { inputText: "", scanResult: null, scanStatus: "idle", scanError: null },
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

      setTriageResult: (result) => set({ triageResult: result }, false, "setTriageResult"),

      setActionPlan: (plan) => set({ actionPlan: plan }, false, "setActionPlan"),

      resetCrisis: () => set({ ...crisisDefaults }, false, "resetCrisis"),

      setActiveMode: (mode) => set({ activeMode: mode }, false, "setActiveMode"),

      setWasmReady: (ready) => set({ wasmReady: ready }, false, "setWasmReady"),
    }),
    { name: "SHIELD", enabled: import.meta.env.DEV },
  ),
);
