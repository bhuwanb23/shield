import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Phase 7 §7.1/§7.4 — manifest contract tests. These run against the source
 * manifest (not dist), so a bad edit fails before the build.
 */

const root = path.resolve(__dirname, "..");
const manifest = JSON.parse(readFileSync(path.join(root, "manifest.json"), "utf8")) as Record<
  string,
  unknown
>;
const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as {
  version: string;
};

describe("manifest.json (§7.1)", () => {
  it("is MV3 with matching metadata", () => {
    expect(manifest["manifest_version"]).toBe(3);
    expect(manifest["name"]).toBe("SHIELD — Student Safety Companion");
    expect(manifest["short_name"]).toBe("SHIELD");
    expect(manifest["version"]).toBe(pkg.version);
  });

  it("declares the minimal permission set and no host permissions", () => {
    expect(manifest["permissions"]).toEqual(["activeTab", "scripting", "storage"]);
    expect(manifest["host_permissions"]).toEqual([]);
  });

  it("points the action at the popup with all three icon sizes", () => {
    const action = manifest["action"] as Record<string, unknown>;
    expect(action["default_popup"]).toBe("popup.html");
    expect(action["default_icon"]).toEqual({
      "16": "icons/icon-16.png",
      "32": "icons/icon-32.png",
      "48": "icons/icon-48.png",
    });
    expect(action["default_title"]).toBe("SHIELD — Scan for Scams");
  });

  it("declares an ES module service worker", () => {
    const background = manifest["background"] as Record<string, unknown>;
    expect(background["type"]).toBe("module");
    expect(String(background["service_worker"])).toMatch(/service-worker\.ts$/);
  });

  it("has a strict CSP that allows WASM but not inline/eval", () => {
    const csp = manifest["content_security_policy"] as Record<string, string>;
    const pages = csp["extension_pages"] ?? "";
    expect(pages).toContain("'wasm-unsafe-eval'");
    expect(pages).not.toContain("unsafe-inline");
    expect(pages).not.toContain("'unsafe-eval'");
    expect(pages).toContain("object-src 'self'");
  });

  it("exposes only icons as web-accessible resources", () => {
    const war = manifest["web_accessible_resources"] as Array<Record<string, unknown>>;
    expect(war).toHaveLength(1);
    expect(war[0]?.["resources"]).toEqual(["icons/*"]);
    expect(war[0]?.["matches"]).toEqual(["<all_urls>"]);
  });

  it("ships an options page", () => {
    expect(manifest["options_page"]).toBe("options.html");
  });

  it("has all four icon files on disk", () => {
    for (const size of [16, 32, 48, 128]) {
      expect(existsSync(path.join(root, "public/icons", `icon-${size}.png`))).toBe(true);
    }
  });

  it("has both HTML entry points on disk", () => {
    expect(existsSync(path.join(root, "popup.html"))).toBe(true);
    expect(existsSync(path.join(root, "options.html"))).toBe(true);
  });
});
