import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  OFFLINE_CONFIDENCE_CAP,
  OFFLINE_EXPLANATION,
  buildOfflineResult,
} from "../hooks/useAnalyze";
import type { Layer1Result, Layer3Result } from "../types/shield";

const root = process.cwd();

interface ManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose: string;
}
interface ManifestShortcut {
  name: string;
  url: string;
}
interface ManifestScreenshot {
  src: string;
  sizes: string;
  form_factor: string;
}
interface WebManifest {
  name: string;
  short_name: string;
  description: string;
  theme_color: string;
  background_color: string;
  display: string;
  display_override: string[];
  start_url: string;
  scope: string;
  lang: string;
  icons: ManifestIcon[];
  shortcuts: ManifestShortcut[];
  screenshots: ManifestScreenshot[];
}

const manifest = JSON.parse(
  readFileSync(path.join(root, "public/manifest.json"), "utf8"),
) as WebManifest;

/** Reads width/height straight from the PNG IHDR chunk. */
function pngSize(file: string): { width: number; height: number } {
  const buf = readFileSync(file);
  expect(buf.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

describe("web app manifest (§8.1)", () => {
  it("declares the required installability fields", () => {
    expect(manifest.name).toBe("SHIELD — Student Safety Companion");
    expect(manifest.short_name.length).toBeLessThanOrEqual(12);
    expect(manifest.description.length).toBeGreaterThan(50);
    expect(manifest.display).toBe("standalone");
    expect(manifest.display_override).toContain("standalone");
    expect(manifest.start_url).toBe("/?source=pwa");
    expect(manifest.scope).toBe("/");
    expect(manifest.theme_color).toBe("#0F0C29");
    expect(manifest.background_color).toBe("#0F0C29");
    expect(manifest.lang).toBe("en-US");
  });

  it("ships 8 any-purpose icons plus 2 maskable, all present at the declared size", () => {
    const anyIcons = manifest.icons.filter((icon) => icon.purpose === "any");
    const maskable = manifest.icons.filter((icon) => icon.purpose === "maskable");

    expect(anyIcons).toHaveLength(8);
    expect(maskable).toHaveLength(2);
    expect(anyIcons.map((i) => i.sizes)).toEqual([
      "72x72",
      "96x96",
      "128x128",
      "144x144",
      "152x152",
      "192x192",
      "384x384",
      "512x512",
    ]);
    expect(maskable.map((i) => i.sizes)).toEqual(["192x192", "512x512"]);

    for (const icon of manifest.icons) {
      const file = path.join(root, "public", icon.src);
      const [w, h] = icon.sizes.split("x").map(Number) as [number, number];
      expect(pngSize(file)).toEqual({ width: w, height: h });
      expect(icon.type).toBe("image/png");
    }
  });

  it("declares a scan shortcut and a crisis shortcut", () => {
    expect(manifest.shortcuts).toHaveLength(2);
    const urls = manifest.shortcuts.map((s) => s.url);
    expect(urls).toContain("/scan?source=shortcut");
    expect(urls).toContain("/crisis?source=shortcut");
  });

  it("declares wide and narrow screenshots that exist at the declared size", () => {
    expect(manifest.screenshots).toHaveLength(2);
    expect(manifest.screenshots.map((s) => s.form_factor).sort()).toEqual(["narrow", "wide"]);

    for (const shot of manifest.screenshots) {
      const file = path.join(root, "public", shot.src);
      const [w, h] = shot.sizes.split("x").map(Number) as [number, number];
      expect(pngSize(file)).toEqual({ width: w, height: h });
    }
    expect(manifest.screenshots[0]?.src).toBe("screenshots/scan-mode.png");
    expect(manifest.screenshots[1]?.src).toBe("screenshots/crisis-mode.png");
  });
});

describe("index.html PWA wiring (§8.1)", () => {
  const html = readFileSync(path.join(root, "index.html"), "utf8");

  it("links the manifest and sets iOS standalone mode", () => {
    expect(html).toMatch(/<link rel="manifest" href="\/manifest\.json" \/>/);
    expect(html).toContain('<meta name="apple-mobile-web-app-capable" content="yes" />');
    expect(html).toContain('<meta name="apple-mobile-web-app-title" content="SHIELD" />');
    expect(html).toContain('rel="apple-touch-icon" href="/icons/icon-192.png"');
  });

  it("sets theme-color and Microsoft tile meta", () => {
    expect(html.match(/name="theme-color" content="#0F0C29"/g)?.length).toBe(2);
    expect(html).toContain('name="msapplication-TileColor" content="#0F0C29"');
  });

  it("references splash screens that exist on disk", () => {
    const hrefs = [...html.matchAll(/rel="apple-touch-startup-image" href="([^"]+)"/g)].map(
      (m) => m[1] as string,
    );
    expect(hrefs).toHaveLength(6);
    for (const href of hrefs) {
      const file = path.join(root, "public", href);
      expect(pngSize(file).width).toBeGreaterThan(0);
    }
  });
});

describe("buildOfflineResult (§8.2)", () => {
  const l1: Layer1Result = { score: 80, confidence: 0.9, contributingFlags: [] } as unknown as Layer1Result;
  const l3: Layer3Result = {
    score: 60,
    matchCount: 1,
    matchedPatterns: [
      { name: "Urgency pressure", severity: "high", explanation: "Creates false time pressure." },
    ],
  } as unknown as Layer3Result;

  it("renormalizes both local layers 57/43 and caps confidence at 75", () => {
    const result = buildOfflineResult(l1, l3);
    // 80 * 0.57 + 60 * 0.43 = 45.6 + 25.8 = 71.4 → 71
    expect(result.score).toBe(71);
    expect(result.layerScores.onDeviceRf).toBe(80);
    expect(result.layerScores.ragMatch).toBe(60);
    expect(result.layerScores.finalWeighted).toBe(71);
    expect(result.confidence).toBeLessThanOrEqual(OFFLINE_CONFIDENCE_CAP);
    expect(result.explanation).toBe(OFFLINE_EXPLANATION);
    expect(result.category).toBe("none");
    expect(result.actionSteps).toHaveLength(3);
  });

  it("surfaces Layer 3 patterns as red flags", () => {
    const result = buildOfflineResult(l1, l3);
    expect(result.redFlags).toHaveLength(1);
    expect(result.redFlags[0]?.name).toBe("Urgency pressure");
    expect(result.redFlags[0]?.severity).toBe("high");
  });

  it("degrades to a single layer without inventing confidence", () => {
    const result = buildOfflineResult(null, l3);
    expect(result.score).toBe(60);
    expect(result.layerScores.onDeviceRf).toBeNull();
    expect(result.redFlags).toHaveLength(1);

    const onlyL1 = buildOfflineResult(l1, null);
    expect(onlyL1.score).toBe(80);
    expect(onlyL1.redFlags).toHaveLength(0);
  });

  it("never reports more than 75 confidence for any verdict band", () => {
    for (const [a, b] of [
      [100, 100],
      [0, 0],
      [95, 10],
    ]) {
      const result = buildOfflineResult(
        { ...l1, score: a } as Layer1Result,
        { ...l3, score: b } as Layer3Result,
      );
      expect(result.confidence).toBeLessThanOrEqual(OFFLINE_CONFIDENCE_CAP);
    }
  });
});
