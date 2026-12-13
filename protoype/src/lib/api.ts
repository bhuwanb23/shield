import ky, { HTTPError, TimeoutError } from "ky";
import {
  AnalyzeResponseSchema,
  PlanResponseSchema,
  ShieldError,
  TriageResponseSchema,
  type AnalyzeResponse,
  type EngineKind,
  type PlanResponse,
  type ScenarioKey,
  type TriageResponse,
} from "./schemas";
import { classifyText, stripPii, type Classification } from "./localEngine";
import { CONTACTS, getScenario, severityFromScore } from "./scenarios";

/* ==========================================================================
   Typed API client (Phase 4.8).
   Every response is Zod-parsed before it is handed to a component, and every
   failure mode — network, 429, 500, malformed body — surfaces as a typed
   ShieldError rather than a raw string.
   ========================================================================== */

export const API_BASE = "/api";

export const http = ky.create({
  prefixUrl: API_BASE,
  timeout: 12_000,
  retry: {
    limit: 1,
    methods: ["get"],
    statusCodes: [408, 429, 500, 502, 503, 504],
  },
  headers: { accept: "application/json" },
});

export function toShieldError(err: unknown): ShieldError {
  if (err instanceof ShieldError) return err;
  if (err instanceof TimeoutError) {
    return new ShieldError("network", "Request timed out after 12s.", null);
  }
  if (err instanceof HTTPError) {
    const s = err.response.status;
    if (s === 404) return new ShieldError("not-found", "Endpoint not found.", s);
    if (s === 429)
      return new ShieldError(
        "rate-limit",
        "Rate limited. Wait a moment and retry.",
        s,
      );
    if (s >= 500)
      return new ShieldError("server", "Upstream returned a server error.", s);
    return new ShieldError("server", `Request rejected (${s}).`, s);
  }
  if (err instanceof Error) {
    return new ShieldError("network", err.message || "Network unreachable.");
  }
  return new ShieldError("unknown", "Unexpected client failure.");
}

export type ApiResult<T> = {
  data: T;
  /** non-null when we had to fall back to the on-device engine */
  degraded: ShieldError | null;
};

const nowIso = () => new Date().toISOString();
const uid = (p: string) =>
  `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/* ----------------------------- analyse ---------------------------------- */

export type Classifier = (text: string) => Classification | Promise<Classification>;

/**
 * Analyse a message. Attempts the backend first; if it is unreachable the
 * device engine takes over and `degraded` carries the reason, so the UI can
 * say so instead of lying about where the verdict came from.
 */
export async function analyzeText(
  raw: string,
  classify: Classifier = classifyText,
  source: EngineKind = "local",
): Promise<ApiResult<AnalyzeResponse>> {
  const started = performance.now();
  const { text, count } = stripPii(raw);

  try {
    const json = await http.post("analyze", { json: { text } }).json();
    const data = AnalyzeResponseSchema.parse(json);
    return { data, degraded: null };
  } catch (err) {
    const degraded = toShieldError(err);
    const c = await classify(text);
    const data: AnalyzeResponse = {
      id: uid("an"),
      verdict: c.verdict,
      confidence: c.confidence,
      score: c.score,
      summary: c.summary,
      signals: c.signals,
      piiRedacted: count,
      patterns: c.patterns,
      chars: raw.length,
      latencyMs: Math.round(performance.now() - started),
      engine: source,
      analyzedAt: nowIso(),
    };
    return { data, degraded };
  }
}

/* ------------------------------ triage ---------------------------------- */

export async function submitTriage(
  scenario: ScenarioKey,
  answers: boolean[],
): Promise<ApiResult<TriageResponse>> {
  const sc = getScenario(scenario);
  if (!sc) throw new ShieldError("not-found", "Unknown crisis scenario.");

  try {
    const json = await http
      .post(`crisis/${scenario}/triage`, { json: { answers } })
      .json();
    return { data: TriageResponseSchema.parse(json), degraded: null };
  } catch (err) {
    const degraded = toShieldError(err);

    let raw = 0;
    let max = 0;
    const flagged: string[] = [];
    sc.questions.forEach((q, i) => {
      const a = answers[i];
      if (a === undefined) return;
      max += q.weight;
      const raised = a === q.raiseOn;
      if (raised) {
        raw += q.weight;
        flagged.push(q.prompt);
      }
    });

    const score = max > 0 ? Math.round((raw / max) * 100) : 0;
    const severity = severityFromScore(score);
    const conclusion =
      severity === "critical"
        ? "Immediate risk. A trained human should be with you in the next few minutes."
        : severity === "high"
          ? "Elevated risk. Act on the plan today, not tomorrow."
          : severity === "moderate"
            ? "Real but manageable risk. Structure and one trusted contact are the next moves."
            : "Lower risk on these answers. Keep the plan below as a reference.";

    return {
      data: {
        scenario,
        severity,
        score,
        flagged,
        conclusion,
      },
      degraded,
    };
  }
}

/* ------------------------------- plan ----------------------------------- */

export async function generatePlan(
  scenario: ScenarioKey,
  triage: TriageResponse,
): Promise<ApiResult<PlanResponse>> {
  const sc = getScenario(scenario);
  if (!sc) throw new ShieldError("not-found", "Unknown crisis scenario.");

  try {
    const json = await http
      .post(`crisis/${scenario}/plan`, { json: { triage } })
      .json();
    return { data: PlanResponseSchema.parse(json), degraded: null };
  } catch (err) {
    const degraded = toShieldError(err);
    const built = sc.plan(triage.severity);
    return {
      data: {
        scenario,
        severity: triage.severity,
        headline: built.headline,
        brief: built.brief,
        stages: built.stages,
        contacts: CONTACTS,
        disclaimer:
          "SHIELD is not a medical service and does not replace emergency care. If there is immediate danger to life, call 911.",
        generatedAt: nowIso(),
      },
      degraded,
    };
  }
}
