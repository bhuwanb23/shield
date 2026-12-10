/**
 * SHIELD shared types (Phase 4 §4.6), adapted to the actual Phase 2 backend
 * wire format in `backend/src/models.rs` (source of truth over the spec's
 * draft shapes): camelCase keys, object-shaped red flags, nested triage.
 */

export type CrisisScenario =
  | "sextortion"
  | "deepfake"
  | "money_sent"
  | "account_hacked"
  | "impersonation"
  | "not_sure";

export const CRISIS_SCENARIOS: readonly CrisisScenario[] = [
  "sextortion",
  "deepfake",
  "money_sent",
  "account_hacked",
  "impersonation",
  "not_sure",
] as const;

export type ScanStatus = "idle" | "loading" | "success" | "error";

/** POST /plan request lifecycle (§6.9). Same shape as `ScanStatus`. */
export type PlanStatus = "idle" | "loading" | "success" | "error";

export type ActiveMode = "scan" | "crisis";

export type Verdict = "safe" | "suspicious" | "danger" | "uncertain";

export type ScamCategory =
  | "phishing"
  | "task_job"
  | "impersonation"
  | "qr_quishing"
  | "investment_crypto"
  | "romance_social"
  | "none";

export interface RedFlag {
  name: string;
  severity: string;
  explanation: string;
}

export interface LayerScores {
  onDeviceRf: number | null;
  ragMatch: number | null;
  llm: number;
  finalWeighted: number;
}

/** POST /analyze response — mirrors backend `AnalyzeResponse` (camelCase). */
export interface AnalyzeResponse {
  score: number;
  verdict: Verdict;
  confidence: number;
  explanation: string;
  redFlags: RedFlag[];
  actionSteps: string[];
  category: ScamCategory;
  layerScores: LayerScores;
}

export type TriageSeverity = "low" | "medium" | "high" | "critical";

export interface TriageQuestion {
  index: number;
  text: string;
  yesLabel: string;
  noLabel: string;
  isSensitive: boolean;
}

/** POST /triage response — `severity` present iff complete, `nextQuestion` iff not. */
export interface TriageResponse {
  isComplete: boolean;
  severity?: TriageSeverity | undefined;
  nextQuestion?: TriageQuestion | undefined;
  progress: number;
}

/** Nested triage assessment sent inside POST /plan (backend `TriageResult`). */
export interface PlanTriageResult {
  severity: TriageSeverity;
  isMinor: boolean;
  evidenceExists: boolean;
  threatActive: boolean;
  moneyLost?: boolean | null | undefined;
}

export interface ActionStep {
  order: number;
  text: string;
  /** "immediate" | "today" | "this_week" */
  priority: string;
  detail?: string | null | undefined;
}

export interface ResourceLink {
  name: string;
  url: string;
  description: string;
  /** "under_18" | "18_plus" | null */
  ageRestricted?: string | null | undefined;
}

export interface CrisisLineLink {
  name: string;
  contact: string;
  url: string;
}

/** POST /plan response — mirrors backend `PlanResponse` (camelCase). */
export interface PlanResponse {
  steps: ActionStep[];
  resources: ResourceLink[];
  evidenceGuide: string;
  showTakeItDown: boolean;
  showStopncii: boolean;
  crisisLines: CrisisLineLink[];
}

export type ShieldErrorCode =
  | "NETWORK"
  | "RATE_LIMITED"
  | "SERVER_ERROR"
  | "VALIDATION"
  | "WASM_UNAVAILABLE";

export interface ShieldError {
  code: ShieldErrorCode;
  message: string;
  retryable: boolean;
}

/** On-device Layer 1 (RF) result, normalized from WASM `classify_text`. */
export interface Layer1Result {
  score: number;
  contributingFlags: string[];
  layer: number;
  processingMs: number;
  source: "on_device_rf";
}

export interface MatchedPattern {
  name: string;
  category: string;
  severity: string;
  explanation: string;
  weight: number;
}

/** On-device Layer 3 (RAG pattern) result, normalized from WASM `match_patterns`. */
export interface Layer3Result {
  score: number;
  matchedPatterns: MatchedPattern[];
  matchCount: number;
  layer: number;
  source: "rag_pattern_match";
}
