import { create } from "zustand";
import type {
  AnalyzeResponse,
  PlanResponse,
  ScenarioKey,
  ShieldError,
  TriageResponse,
} from "@/lib/schemas";

/* ==========================================================================
   4.6 — Zustand store. One strictly-typed shape for scan mode, crisis mode
   and UI state. Every mutation is an explicit action.
   ========================================================================== */

export type ScanStatus = "idle" | "loading" | "success" | "error";
export type PlanStatus = "idle" | "loading" | "success" | "error";
export type ActiveMode = "scan" | "crisis";
export type Theme = "dark" | "light";

/** Read the pre-paint value main.tsx put on <html>. */
export function readTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.getAttribute("data-theme") === "light"
    ? "light"
    : "dark";
}

export type ShieldState = {
  /* ---- scan mode ---- */
  inputText: string;
  scanResult: AnalyzeResponse | null;
  scanStatus: ScanStatus;
  scanError: string | null;
  scanDegraded: string | null;

  /* ---- crisis mode ---- */
  activeScenario: ScenarioKey | null;
  triageAnswers: boolean[];
  triagePage: number;
  triageResult: TriageResponse | null;
  triageStatus: ScanStatus;
  actionPlan: PlanResponse | null;
  planStatus: PlanStatus;

  /* ---- ui ---- */
  activeMode: ActiveMode;
  theme: Theme;
  commandOpen: boolean;

  /* ---- actions ---- */
  setInput: (v: string) => void;
  setScanResult: (r: AnalyzeResponse, degraded?: ShieldError | null) => void;
  setScanStatus: (s: ScanStatus, message?: string) => void;
  clearScan: () => void;

  setMode: (m: ActiveMode) => void;
  setScenario: (s: ScenarioKey | null) => void;
  addTriageAnswer: (page: number, answer: boolean) => void;
  setTriagePage: (p: number) => void;
  setTriageResult: (r: TriageResponse, status?: ScanStatus) => void;
  setPlan: (p: PlanResponse | null, status?: PlanStatus) => void;
  resetCrisis: () => void;
  setCommandOpen: (open: boolean) => void;
  setTheme: (t: Theme) => void;
};

export const useShield = create<ShieldState>()((set) => ({
  inputText: "",
  scanResult: null,
  scanStatus: "idle",
  scanError: null,
  scanDegraded: null,

  activeScenario: null,
  triageAnswers: [],
  triagePage: 0,
  triageResult: null,
  triageStatus: "idle",
  actionPlan: null,
  planStatus: "idle",

  activeMode: "scan",
  theme: readTheme(),
  commandOpen: false,

  setInput: (v) => set({ inputText: v }),

  setScanResult: (r, degraded = null) =>
    set({
      scanResult: r,
      scanStatus: "success",
      scanError: null,
      scanDegraded: degraded ? `${degraded.kind}: ${degraded.message}` : null,
    }),

  setScanStatus: (s, message) =>
    set({
      scanStatus: s,
      scanError: s === "error" ? (message ?? "Analysis failed.") : null,
      ...(s === "loading" ? { scanResult: null, scanError: null } : {}),
    }),

  clearScan: () =>
    set({
      inputText: "",
      scanResult: null,
      scanStatus: "idle",
      scanError: null,
      scanDegraded: null,
    }),

  setMode: (m) => set({ activeMode: m }),

  setScenario: (s) =>
    set({
      activeScenario: s,
      triageAnswers: [],
      triagePage: 0,
      triageResult: null,
      triageStatus: "idle",
      actionPlan: null,
      planStatus: "idle",
    }),

  addTriageAnswer: (page, answer) =>
    set((st) => {
      const next = [...st.triageAnswers];
      next[page] = answer;
      return { triageAnswers: next };
    }),

  setTriagePage: (p) => set({ triagePage: Math.max(0, p) }),

  setTriageResult: (r, status = "success") =>
    set({ triageResult: r, triageStatus: status }),

  setPlan: (p, status = p ? "success" : "idle") =>
    set({ actionPlan: p, planStatus: status }),

  resetCrisis: () =>
    set({
      activeScenario: null,
      triageAnswers: [],
      triagePage: 0,
      triageResult: null,
      triageStatus: "idle",
      actionPlan: null,
      planStatus: "idle",
    }),

  setCommandOpen: (open) => set({ commandOpen: open }),

  setTheme: (t) => {
    document.documentElement.setAttribute("data-theme", t);
    try {
      localStorage.setItem("shield-theme", t);
    } catch {
      /* private mode — theme still applies for this session */
    }
    set({ theme: t });
  },
}));

/* selectors */
export const selectMode = (s: ShieldState) => s.activeMode;
export const selectScanReady = (s: ShieldState) =>
  s.inputText.trim().length >= 8 && s.scanStatus !== "loading";
