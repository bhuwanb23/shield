#!/usr/bin/env node
/**
 * Phase 7 §7.4 — automated form of the "Extension Build & Test" checklist.
 * Verifies the packed extension is structurally loadable by Chrome.
 */

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dirname, "..");
const dist = path.join(root, "dist");

const failures = [];
const checks = [];

function check(label, condition, detail = "") {
  checks.push({ label, ok: Boolean(condition), detail });
  if (!condition) failures.push(`${label}${detail.length > 0 ? ` — ${detail}` : ""}`);
}

function sizeOf(file) {
  return statSync(file).size;
}

function dirSize(dir) {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    total += entry.isDirectory() ? dirSize(full) : sizeOf(full);
  }
  return total;
}

// ── required files ────────────────────────────────────────────────────────
const required = [
  "manifest.json",
  "popup.html",
  "options.html",
  "background.js",
  "icons/icon-16.png",
  "icons/icon-32.png",
  "icons/icon-48.png",
  "icons/icon-128.png",
];

for (const rel of required) {
  check(`dist/${rel} exists`, existsSync(path.join(dist, rel)));
}

if (failures.length > 0) {
  report();
  process.exit(1);
}

// ── manifest integrity ────────────────────────────────────────────────────
const manifest = JSON.parse(readFileSync(path.join(dist, "manifest.json"), "utf8"));
const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));

check("manifest_version is 3", manifest.manifest_version === 3, String(manifest.manifest_version));
check(
  "manifest version matches package.json",
  manifest.version === pkg.version,
  `${manifest.version} vs ${pkg.version}`,
);
check("background.type is module", manifest.background?.type === "module");
check(
  "background.service_worker resolves",
  existsSync(path.join(dist, manifest.background?.service_worker ?? "")),
  manifest.background?.service_worker,
);
check(
  "action.default_popup resolves",
  existsSync(path.join(dist, manifest.action?.default_popup ?? "")),
  manifest.action?.default_popup,
);
check(
  "options_page resolves",
  existsSync(path.join(dist, manifest.options_page ?? "")),
  manifest.options_page,
);
check(
  "permissions are the minimal three",
  JSON.stringify(manifest.permissions) === JSON.stringify(["activeTab", "scripting", "storage"]),
  JSON.stringify(manifest.permissions),
);
check(
  "host_permissions is empty",
  Array.isArray(manifest.host_permissions) && manifest.host_permissions.length === 0,
);
check(
  "CSP has no unsafe-inline",
  !String(manifest.content_security_policy?.extension_pages ?? "").includes("unsafe-inline"),
);
check(
  "CSP allows wasm-unsafe-eval",
  String(manifest.content_security_policy?.extension_pages ?? "").includes("wasm-unsafe-eval"),
);

for (const [size, rel] of Object.entries(manifest.icons ?? {})) {
  check(`icon ${size} resolves`, existsSync(path.join(dist, rel)), rel);
}

// ── size budgets (§7.4) ───────────────────────────────────────────────────
// The loader is a one-line import; the real worker lives in assets/.
const swBytes = readdirSync(path.join(dist, "assets"))
  .filter((name) => name.startsWith("service-worker"))
  .reduce((sum, name) => sum + sizeOf(path.join(dist, "assets", name)), 0);
check("service worker under 20KB", swBytes < 20 * 1024, `${(swBytes / 1024).toFixed(1)}KB`);

const totalBytes = dirSize(dist);
check("dist under 2MB", totalBytes < 2 * 1024 * 1024, `${(totalBytes / 1024).toFixed(0)}KB`);

// ── no sourcemaps leaked (§7.1) ───────────────────────────────────────────
const maps = [];
(function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith(".map")) maps.push(full);
  }
})(dist);
check("no sourcemaps emitted", maps.length === 0, maps.join(", "));

report();

function report() {
  for (const { label, ok, detail } of checks) {
    const suffix = detail.length > 0 ? `  (${detail})` : "";
    console.log(`${ok ? "PASS" : "FAIL"}  ${label}${suffix}`);
  }
  console.log(`\n${checks.filter((c) => c.ok).length}/${checks.length} checks passed`);
  if (failures.length > 0) {
    console.error(`\n${failures.length} failure(s):`);
    for (const f of failures) console.error(`  - ${f}`);
  }
}
