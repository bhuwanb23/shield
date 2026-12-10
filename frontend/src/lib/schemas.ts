import { z } from "zod";

/**
 * Runtime validation for Phase 2 backend responses (camelCase wire format,
 * `backend/src/models.rs`). Mirrors the frontend types in `types/shield.ts`.
 */

export const VerdictSchema = z.enum(["safe", "suspicious", "danger", "uncertain"]);

export const ScamCategorySchema = z.enum([
  "phishing",
  "task_job",
  "impersonation",
  "qr_quishing",
  "investment_crypto",
  "romance_social",
  "none",
]);

export const RedFlagSchema = z.object({
  name: z.string(),
  severity: z.string(),
  explanation: z.string(),
});

export const LayerScoresSchema = z.object({
  onDeviceRf: z.number().int().min(0).max(100).nullable(),
  ragMatch: z.number().int().min(0).max(100).nullable(),
  llm: z.number().int().min(0).max(100),
  finalWeighted: z.number().int().min(0).max(100),
});

export const AnalyzeResponseSchema = z.object({
  score: z.number().int().min(0).max(100),
  verdict: VerdictSchema,
  confidence: z.number().int().min(0).max(100),
  explanation: z.string(),
  redFlags: z.array(RedFlagSchema).max(10),
  actionSteps: z.array(z.string()).max(8),
  category: ScamCategorySchema,
  layerScores: LayerScoresSchema,
});

export const TriageSeveritySchema = z.enum(["low", "medium", "high", "critical"]);

export const TriageQuestionSchema = z.object({
  index: z.number().int().min(0),
  text: z.string(),
  yesLabel: z.string(),
  noLabel: z.string(),
  isSensitive: z.boolean(),
});

export const TriageResponseSchema = z.object({
  isComplete: z.boolean(),
  severity: TriageSeveritySchema.optional(),
  nextQuestion: TriageQuestionSchema.optional(),
  progress: z.number().int().min(0).max(100),
});

export const ActionStepSchema = z.object({
  order: z.number().int().min(1),
  text: z.string(),
  priority: z.string(),
  detail: z.string().nullable().optional(),
});

export const ResourceLinkSchema = z.object({
  name: z.string(),
  url: z.string(),
  description: z.string(),
  ageRestricted: z.string().nullable().optional(),
});

export const CrisisLineLinkSchema = z.object({
  name: z.string(),
  contact: z.string(),
  url: z.string(),
});

export const PlanResponseSchema = z.object({
  steps: z.array(ActionStepSchema),
  resources: z.array(ResourceLinkSchema),
  evidenceGuide: z.string(),
  showTakeItDown: z.boolean(),
  showStopncii: z.boolean(),
  crisisLines: z.array(CrisisLineLinkSchema),
});
