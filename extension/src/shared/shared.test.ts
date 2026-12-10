import { describe, expect, it, vi } from "vitest";
import type { AnalyzeResponse } from "@shield/types/shield";
import {
  ANALYZE_TIMEOUT_MS,
  DEFAULT_API_BASE,
  buildAnalyzeUrl,
  mapFetchError,
  requestAnalysis,
  resolveApiBase,
} from "./api";
import {
  COLLAPSED_ITEM_LIMIT,
  EXPLANATION_LIMIT,
  collapseItems,
  countAnonymizedTokens,
  tokenLabel,
  truncateExplanation,
} from "./format";
import { SESSION_KEYS, isBackgroundMessage, isScannableUrl } from "./messages";
import { containsPii, stripPii } from "./pii";
import { POPUP_SCENARIOS, mapCategoryToScenario, scenarioByKey } from "./scenarios";

const sampleResult: AnalyzeResponse = {
  score: 88,
  verdict: "danger",
  confidence: 91,
  explanation: "This message pressures you to pay a deposit before any work exists.",
  redFlags: [{ name: "Upfront payment", severity: "high", explanation: "Real jobs never charge." }],
  actionSteps: ["Do not send money.", "Report the listing."],
  category: "task_job",
  layerScores: { onDeviceRf: 80, ragMatch: 90, llm: 88, finalWeighted: 88 },
};

describe("api helpers (§7.3)", () => {
  it("falls back to the documented worker URL", () => {
    expect(resolveApiBase({})).toBe(DEFAULT_API_BASE);
    expect(resolveApiBase({ VITE_API_BASE_URL: "   " })).toBe(DEFAULT_API_BASE);
  });

  it("strips trailing slashes from the configured base", () => {
    expect(resolveApiBase({ VITE_API_BASE_URL: "https://edge.example.com/" })).toBe(
      "https://edge.example.com",
    );
  });

  it("builds the analyze URL without duplicating /api", () => {
    expect(buildAnalyzeUrl("https://edge.example.com")).toBe(
      "https://edge.example.com/api/analyze",
    );
    expect(buildAnalyzeUrl("https://edge.example.com/api")).toBe(
      "https://edge.example.com/api/analyze",
    );
    expect(buildAnalyzeUrl("https://edge.example.com/api/")).toBe(
      "https://edge.example.com/api/analyze",
    );
  });

  it("maps HTTP statuses onto ShieldError codes", () => {
    expect(mapFetchError(undefined, 429)).toMatchObject({ code: "RATE_LIMITED", retryable: true });
    expect(mapFetchError(undefined, 400)).toMatchObject({ code: "VALIDATION", retryable: false });
    expect(mapFetchError(undefined, 422)).toMatchObject({ code: "VALIDATION", retryable: false });
    expect(mapFetchError(undefined, 503)).toMatchObject({ code: "SERVER_ERROR", retryable: true });
  });

  it("maps aborts and network failures to retryable NETWORK errors", () => {
    const abort = new Error("aborted");
    abort.name = "AbortError";
    expect(mapFetchError(abort)).toMatchObject({ code: "NETWORK", retryable: true });
    expect(mapFetchError(new TypeError("Failed to fetch"))).toMatchObject({
      code: "NETWORK",
      retryable: true,
    });
  });

  it("posts to /api/analyze and returns the parsed body", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => sampleResult,
    });

    const result = await requestAnalysis("hello", {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      apiBase: "https://edge.example.com",
    });

    expect(result.score).toBe(88);
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://edge.example.com/api/analyze");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ text: "hello" });
  });

  it("throws a normalized ShieldError on a non-ok response", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: false, status: 429, json: async () => ({}) });

    await expect(
      requestAnalysis("hello", {
        fetchImpl: fetchImpl as unknown as typeof fetch,
        apiBase: "https://edge.example.com",
      }),
    ).rejects.toMatchObject({ code: "RATE_LIMITED" });
  });

  it("uses a 30 second timeout by default", () => {
    expect(ANALYZE_TIMEOUT_MS).toBe(30_000);
  });
});

describe("format helpers (§7.2)", () => {
  it("does not truncate short explanations", () => {
    expect(truncateExplanation("short text")).toEqual({ text: "short text", truncated: false });
  });

  it("truncates at 200 characters and flags it", () => {
    const long = "a".repeat(EXPLANATION_LIMIT + 50);
    const out = truncateExplanation(long);
    expect(out.truncated).toBe(true);
    expect(out.text.endsWith("...")).toBe(true);
    expect(out.text.length).toBeLessThanOrEqual(EXPLANATION_LIMIT + 3);
  });

  it("collapses lists beyond three items", () => {
    const items = ["a", "b", "c", "d", "e"];
    const out = collapseItems(items);
    expect(out.visible).toHaveLength(COLLAPSED_ITEM_LIMIT);
    expect(out.hiddenCount).toBe(2);
    expect(collapseItems(["a"]).hiddenCount).toBe(0);
  });

  it("pluralizes the anonymized token label", () => {
    expect(tokenLabel(1)).toBe("1 token");
    expect(tokenLabel(3)).toBe("3 tokens");
  });

  it("counts anonymization placeholders", () => {
    expect(countAnonymizedTokens("mail [EMAIL] and [PHONE]")).toBe(2);
    expect(countAnonymizedTokens("nothing here")).toBe(0);
  });
});

describe("pii stripping (§7.2)", () => {
  it("replaces emails, phones and credentials", () => {
    const out = stripPii("Email me at sam@example.com or call 555-123-4567, ssn 123-45-6789");
    expect(out).toContain("[EMAIL]");
    expect(out).toContain("[PHONE]");
    expect(out).toContain("[CREDENTIAL]");
    expect(out).not.toContain("sam@example.com");
    expect(out).not.toContain("123-45-6789");
  });

  it("redacts password assignments", () => {
    const out = stripPii("my password is hunter2");
    expect(out).toContain("[CREDENTIAL]");
    expect(out).not.toContain("hunter2");
  });

  it("leaves clean text untouched", () => {
    const clean = "You have won a prize, click the link to claim it";
    expect(stripPii(clean)).toBe(clean);
    expect(containsPii(clean)).toBe(false);
  });

  it("detects PII presence", () => {
    expect(containsPii("reach me at a@b.co")).toBe(true);
  });
});

describe("message contract (§7.3)", () => {
  it("narrows known message types", () => {
    expect(isBackgroundMessage({ type: "GET_TAB_URL" })).toBe(true);
    expect(isBackgroundMessage({ type: "ANALYZE_TEXT", payload: { text: "x" } })).toBe(true);
    expect(isBackgroundMessage({ type: "NOPE" })).toBe(false);
    expect(isBackgroundMessage(null)).toBe(false);
    expect(isBackgroundMessage("GET_RESULT")).toBe(false);
  });

  it("blocks chrome-internal URLs", () => {
    expect(isScannableUrl("https://example.com")).toBe(true);
    expect(isScannableUrl("chrome://extensions")).toBe(false);
    expect(isScannableUrl("chrome-extension://abc/popup.html")).toBe(false);
    expect(isScannableUrl("about:blank")).toBe(false);
    expect(isScannableUrl(undefined)).toBe(false);
    expect(isScannableUrl("")).toBe(false);
  });

  it("uses the documented session keys", () => {
    expect(SESSION_KEYS.lastResult).toBe("last_result");
    expect(SESSION_KEYS.lastText).toBe("last_text");
  });
});

describe("scenario metadata (§7.2)", () => {
  it("lists all six crisis scenarios", () => {
    expect(POPUP_SCENARIOS).toHaveLength(6);
    expect(POPUP_SCENARIOS.map((s) => s.scenario)).toEqual([
      "sextortion",
      "deepfake",
      "money_sent",
      "account_hacked",
      "impersonation",
      "not_sure",
    ]);
  });

  it("resolves a scenario by key", () => {
    expect(scenarioByKey("sextortion").displayName).toBe("Sextortion");
    expect(scenarioByKey("not_sure").displayName).toBe("Not Sure");
  });

  it("maps scam categories onto crisis paths", () => {
    expect(mapCategoryToScenario("task_job")).toBe("money_sent");
    expect(mapCategoryToScenario("phishing")).toBe("account_hacked");
    expect(mapCategoryToScenario("impersonation")).toBe("impersonation");
    expect(mapCategoryToScenario("romance_social")).toBe("not_sure");
    expect(mapCategoryToScenario("none")).toBeNull();
    expect(mapCategoryToScenario(undefined)).toBeNull();
  });
});
