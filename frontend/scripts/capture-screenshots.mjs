#!/usr/bin/env node
/**
 * Phase 8 §8.1 — regenerates the manifest screenshots from the real UI.
 *
 * Why not `chrome --screenshot`: headless Chrome enforces a minimum window
 * width (~500px), so a `--window-size=390,844` run is a cropped 500px
 * viewport, not a phone layout. This script drives the DevTools Protocol and
 * applies `Emulation.setDeviceMetricsOverride`, which gives a genuine
 * 390x844 mobile viewport (and respects the `<meta viewport>` tag).
 *
 * Prerequisites: a production build being served, e.g.
 *   pnpm build && pnpm preview --port 4173
 *
 * Usage:
 *   node scripts/capture-screenshots.mjs [baseUrl]
 */

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const baseUrl = process.argv[2] ?? "http://localhost:4173";
const port = 9333;
const dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(dirname, "../public/screenshots");

const SHOTS = [
  {
    url: "/scan",
    out: "scan-mode.png",
    width: 1280,
    height: 800,
    mobile: false,
    waitMs: 5000,
  },
  {
    url: "/crisis",
    out: "crisis-mode.png",
    width: 390,
    height: 844,
    mobile: true,
    waitMs: 3500,
  },
];

const CHROME_CANDIDATES = [
  process.env["CHROME_PATH"],
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].filter((candidate) => typeof candidate === "string" && candidate.length > 0);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function connect(url) {
  const ws = new WebSocket(url);
  let nextId = 0;
  const pending = new Map();
  const listeners = new Map();

  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id !== undefined && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(JSON.stringify(message.error)));
      else resolve(message.result);
      return;
    }
    if (message.method !== undefined) {
      for (const cb of listeners.get(message.method) ?? []) cb(message.params);
    }
  });

  const ready = new Promise((resolve, reject) => {
    ws.addEventListener("open", () => resolve());
    ws.addEventListener("error", () => reject(new Error(`WebSocket failed: ${url}`)));
  });

  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = (nextId += 1);
      pending.set(id, { resolve, reject });
      const payload = { id, method, params };
      if (sessionId !== undefined) payload.sessionId = sessionId;
      ws.send(JSON.stringify(payload));
    });

  const once = (method) =>
    new Promise((resolve) => {
      const current = listeners.get(method) ?? [];
      const handler = (params) => {
        listeners.set(
          method,
          (listeners.get(method) ?? []).filter((cb) => cb !== handler),
        );
        resolve(params);
      };
      listeners.set(method, [...current, handler]);
    });

  return { ws, ready, send, once };
}

async function waitForDevTools() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (response.ok) return await response.json();
    } catch {
      // Not up yet.
    }
    await sleep(250);
  }
  throw new Error("Chrome DevTools endpoint never became ready");
}

const chromePath = CHROME_CANDIDATES.find((candidate) => existsSync(candidate));
if (chromePath === undefined) throw new Error("Chrome not found; set CHROME_PATH");

const profileDir = path.join(os.tmpdir(), `shield-shot-profile-${Date.now()}`);
const chrome = spawn(
  chromePath,
  [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profileDir}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

let connection;
try {
  const { webSocketDebuggerUrl } = await waitForDevTools();
  connection = connect(webSocketDebuggerUrl);
  await connection.ready;
  mkdirSync(outDir, { recursive: true });

  for (const shot of SHOTS) {
    const { targetId } = await connection.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await connection.send("Target.attachToTarget", {
      targetId,
      flatten: true,
    });

    await connection.send("Page.enable", {}, sessionId);
    await connection.send(
      "Emulation.setDeviceMetricsOverride",
      {
        width: shot.width,
        height: shot.height,
        deviceScaleFactor: 1,
        mobile: shot.mobile,
      },
      sessionId,
    );

    const loaded = connection.once("Page.loadEventFired");
    await connection.send("Page.navigate", { url: `${baseUrl}${shot.url}` }, sessionId);
    await loaded;
    await sleep(shot.waitMs);

    const { data } = await connection.send(
      "Page.captureScreenshot",
      { format: "png", captureBeyondViewport: false },
      sessionId,
    );
    const file = path.join(outDir, shot.out);
    writeFileSync(file, Buffer.from(data, "base64"));
    console.log(`${shot.out.padEnd(18)} ${shot.width}x${shot.height}  ${path.dirname(file)}`);

    await connection.send("Target.closeTarget", { targetId });
  }
} finally {
  connection?.ws.close();
  chrome.kill();
  await sleep(300);
  rmSync(profileDir, { recursive: true, force: true });
}
