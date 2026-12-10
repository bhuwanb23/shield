import { describe, expect, it } from "vitest";
import { analyzeText } from "./api";
import type { ShieldError } from "../types/shield";

describe("analyzeText validation", () => {
  it("throws VALIDATION for empty input without a network call", async () => {
    await expect(analyzeText("")).rejects.toMatchObject({
      code: "VALIDATION",
      message: "Input text is required.",
      retryable: false,
    } satisfies ShieldError);
  });

  it("throws VALIDATION for whitespace-only input", async () => {
    await expect(analyzeText("   \n\t  ")).rejects.toMatchObject({
      code: "VALIDATION",
    });
  });

  it("throws VALIDATION when text exceeds 2000 characters", async () => {
    await expect(analyzeText("a".repeat(2001))).rejects.toMatchObject({
      code: "VALIDATION",
      message: "Text exceeds 2000 character limit.",
    });
  });
});
