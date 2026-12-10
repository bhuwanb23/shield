import { describe, expect, it } from "vitest";
import { cn, formatConfidence } from "./utils";

describe("cn", () => {
  it("merges conflicting Tailwind classes keeping the last", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
    expect(cn("text-sm", false && "hidden", undefined, "font-bold")).toBe(
      "text-sm font-bold",
    );
  });
});

describe("formatConfidence", () => {
  it("formats whole percents and clamps to 0-100", () => {
    expect(formatConfidence(87.6)).toBe("88%");
    expect(formatConfidence(-5)).toBe("0%");
    expect(formatConfidence(120)).toBe("100%");
    expect(formatConfidence(0)).toBe("0%");
  });
});
