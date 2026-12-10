import ky, { HTTPError, TimeoutError } from "ky";
import {
  AnalyzeResponseSchema,
  PlanResponseSchema,
  TriageResponseSchema,
} from "./schemas";
import {
  CRISIS_SCENARIOS,
  type AnalyzeResponse,
  type CrisisScenario,
  type PlanResponse,
  type PlanTriageResult,
  type ShieldError,
  type TriageResponse,
} from "../types/shield";

/**
 * API client layer (Phase 4 §4.8), adapted to the real Phase 2 backend:
 * - POST /analyze  body `{ text, context?, layer1Score?, layer3Score?, matchedPatterns? }`
 * - POST /triage   body `{ scenario, answers, currentQuestionIndex }`
 * - POST /plan     body `{ scenario, triageResult { severity, isMinor, ... } }`
 * All responses are Zod-validated; all failures normalize to `ShieldError`,
 * so components never see raw ky errors.
 */

const baseUrl = import.meta.env["VITE_API_BASE_URL"] ?? "/api";

export const shieldApi = ky.create({
  prefixUrl: baseUrl,
  timeout: 30_000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  retry: {
    limit: 1,
    statusCodes: [429, 503],
    backoffLimit: 3000,
  },
});

function validationError(message: string): ShieldError {
  return { code: "VALIDATION", message, retryable: false };
}

function toShieldError(err: unknown): ShieldError {
  if (err instanceof HTTPError) {
    const status = err.response.status;
    if (status === 429) {
      return {
        code: "RATE_LIMITED",
        message: "Too many requests. Please wait a moment.",
        retryable: true,
      };
    }
    if (status >= 500) {
      return {
        code: "SERVER_ERROR",
        message: "SHIELD servers are temporarily unavailable.",
        retryable: true,
      };
    }
    if (status === 400 || status === 422) {
      return validationError("Please check your input and try again.");
    }
    return {
      code: "SERVER_ERROR",
      message: `Request failed (${status}). Please try again.`,
      retryable: status >= 500,
    };
  }
  if (err instanceof TimeoutError) {
    return {
      code: "NETWORK",
      message: "Request timed out. Check your connection.",
      retryable: true,
    };
  }
  // ZodError and everything else: treat unexpected response shape as server error.
  if (err instanceof Error && err.name === "ZodError") {
    return {
      code: "SERVER_ERROR",
      message: "Unexpected response format from server.",
      retryable: true,
    };
  }
  return {
    code: "NETWORK",
    message: "No internet connection detected.",
    retryable: false,
  };
}

export interface AnalyzeOptions {
  context?: string;
  layer1Score?: number;
  layer3Score?: number;
  matchedPatterns?: string[];
}

/** Validate text locally (no network on failure), then POST /analyze. */
export async function analyzeText(
  text: string,
  options?: AnalyzeOptions,
): Promise<AnalyzeResponse> {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    throw validationError("Input text is required.");
  }
  if (text.length > 2000) {
    throw validationError("Text exceeds 2000 character limit.");
  }
  try {
    const json = await shieldApi
      .post("analyze", {
        json: {
          text: trimmed,
          ...(options?.context !== undefined ? { context: options.context } : {}),
          ...(options?.layer1Score !== undefined
            ? { layer1Score: options.layer1Score }
            : {}),
          ...(options?.layer3Score !== undefined
            ? { layer3Score: options.layer3Score }
            : {}),
          ...(options?.matchedPatterns !== undefined
            ? { matchedPatterns: options.matchedPatterns }
            : {}),
        },
      })
      .json<unknown>();
    return AnalyzeResponseSchema.parse(json);
  } catch (err) {
    throw toShieldError(err);
  }
}

/** POST /triage — `currentStep` maps to backend `currentQuestionIndex` (0–4). */
export async function submitTriage(
  scenario: CrisisScenario,
  answers: boolean[],
  currentStep: number,
): Promise<TriageResponse> {
  if (!CRISIS_SCENARIOS.includes(scenario)) {
    throw validationError("Please choose a scenario first.");
  }
  if (!answers.every((a) => typeof a === "boolean")) {
    throw validationError("Triage answers must be yes/no values.");
  }
  if (!Number.isInteger(currentStep) || currentStep < 0) {
    throw validationError("Invalid triage step.");
  }
  try {
    const json = await shieldApi
      .post("triage", {
        json: { scenario, answers, currentQuestionIndex: currentStep },
      })
      .json<unknown>();
    return TriageResponseSchema.parse(json);
  } catch (err) {
    throw toShieldError(err);
  }
}

/**
 * POST /plan — backend requires the full nested `triageResult`
 * (spec's draft `{ triage_answers, is_minor }` shape does not exist server-side).
 */
export async function generatePlan(
  scenario: CrisisScenario,
  triageResult: PlanTriageResult,
): Promise<PlanResponse> {
  if (!CRISIS_SCENARIOS.includes(scenario)) {
    throw validationError("Please choose a scenario first.");
  }
  try {
    const json = await shieldApi
      .post("plan", { json: { scenario, triageResult } })
      .json<unknown>();
    return PlanResponseSchema.parse(json);
  } catch (err) {
    throw toShieldError(err);
  }
}
