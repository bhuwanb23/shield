#!/usr/bin/env node
/**
 * Phase 7 §7.4 — post-build normalisation.
 *
 * CRXJS v2 emits the service worker as `service-worker-loader.js` plus a
 * hashed chunk under `assets/`, and rewrites the manifest to point at the
 * loader. The Phase 7 validation checklist expects `dist/background.js`, so
 * this renames the loader (same directory, so its relative import still
 * resolves) and repoints the manifest.
 */

import { readFileSync, renameSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(dirname, "../dist");

const loader = path.join(dist, "service-worker-loader.js");
const target = path.join(dist, "background.js");
const manifestPath = path.join(dist, "manifest.json");

if (!existsSync(loader)) {
  console.error("postbuild: service-worker-loader.js not found — did the build run?");
  process.exit(1);
}

renameSync(loader, target);

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
manifest.background.service_worker = "background.js";
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

console.log("postbuild: service worker → dist/background.js (manifest repointed)");
