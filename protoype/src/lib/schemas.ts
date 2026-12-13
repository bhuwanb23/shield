import { z } from "zod";

/* ==========================================================================
   SHIELD — Zod schemas. Every API response is parsed before it reaches a
   component; inferred types flow through the whole app.
   ========================================================================== */

export const VerdictSchema = z.enum([
  "safe",
  "suspicious",
  "danger",
  "uncertain",
]);
export type Verdict = z.infer<typeof VerdictSchema>;

export const SignalSchema = z.object({
  id: z.string(),
  label: z.string(),
  /** -1 … +1 contribution to the threat score */
  weight: z.number(),
  detail: z.string(),
  matched: z.string(),
});
export type Signal = z.infer<typeof SignalSchema>;

export const EngineKindSchema = z.enum(["wasm", "api", "hybrid", "local"]);
export type EngineKind = z.infer<typeof EngineKindSchema>;

export const AnalyzeResponseSchema = z.object({
  id: z.string(),
  verdict: VerdictSchema,
  /** 0 … 1 */
  confidence: z.number().min(0).max(1),
  /** 0 … 100 */
  score: z.number().min(0).max(100),
  summary: z.string(),
  signals: z.array(SignalSchema),
  piiRedacted: z.number().int().min(0),
  patterns: z.array(z.string()),
  chars: z.number().int().min(0),
  latencyMs: z.number().min(0),
  engine: EngineKindSchema,
  analyzedAt: z.string(),
});
export type AnalyzeResponse = z.infer<typeof AnalyzeResponseSchema>;

/* ----------------------------- crisis ---------------------------------- */

export const ScenarioKeySchema = z.enum([
  "self-harm",
  "panic",
  "abuse",
  "relapse",
]);
export type ScenarioKey = z.infer<typeof ScenarioKeySchema>;

export const SeveritySchema = z.enum(["low", "moderate", "high", "critical"]);
export type Severity = z.infer<typeof SeveritySchema>;

export const TriageQuestionSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  hint: z.string(),
  /** the boolean answer that raises severity for this question */
  raiseOn: z.boolean(),
  weight: z.number().min(0).max(1),
});
export type TriageQuestion = z.infer<typeof TriageQuestionSchema>;

export const TriageResponseSchema = z.object({
  scenario: ScenarioKeySchema,
  severity: SeveritySchema,
  score: z.number().min(0).max(100),
  flagged: z.array(z.string()),
  conclusion: z.string(),
});
export type TriageResponse = z.infer<typeof TriageResponseSchema>;

export const PlanStageSchema = z.object({
  horizon: z.string(),
  window: z.string(),
  items: z.array(z.string()),
});
export type PlanStage = z.infer<typeof PlanStageSchema>;

export const ContactSchema = z.object({
  name: z.string(),
  number: z.string(),
  channel: z.string(),
  note: z.string(),
});
export type Contact = z.infer<typeof ContactSchema>;

export const PlanResponseSchema = z.object({
  scenario: ScenarioKeySchema,
  severity: SeveritySchema,
  headline: z.string(),
  brief: z.string(),
  stages: z.array(PlanStageSchema),
  contacts: z.array(ContactSchema),
  disclaimer: z.string(),
  generatedAt: z.string(),
});
export type PlanResponse = z.infer<typeof PlanResponseSchema>;

/* ----------------------------- errors ---------------------------------- */

export const ShieldErrorKindSchema = z.enum([
  "network",
  "rate-limit",
  "server",
  "validation",
  "not-found",
  "unknown",
]);
export type ShieldErrorKind = z.infer<typeof ShieldErrorKindSchema>;

export class ShieldError extends Error {
  readonly kind: ShieldErrorKind;
  readonly status: number | null;
  readonly retryable: boolean;

  constructor(
    kind: ShieldErrorKind,
    message: string,
    status: number | null = null,
  ) {
    super(message);
    this.name = "ShieldError";
    this.kind = kind;
    this.status = status;
    this.retryable =
      kind === "network" || kind === "rate-limit" || kind === "server";
  }
}
