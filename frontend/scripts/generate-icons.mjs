#!/usr/bin/env node
/**
 * Phase 8 §8.1 — PWA icon, maskable icon, and iOS splash-screen generation.
 *
 * The spec calls for `sharp` + `tsx`. Neither is available in this repo (no
 * native image toolchain), so this script rasterizes the SHIELD logo geometry
 * from `assets/src/logo.svg` directly — same approach as the Phase 7 extension
 * icons, but using signed-distance anti-aliasing so it stays fast at 2048px
 * splash sizes (one sample per pixel instead of 4x supersampling).
 *
 * Outputs (committed to git, not regenerated per build):
 *   public/icons/icon-{72,96,128,144,152,192,384,512}.png
 *   public/icons/icon-{192,512}-maskable.png
 *   public/splashscreens/apple-splash-{w}x{h}.png   (6 iOS sizes)
 *
 * Usage: node scripts/generate-icons.mjs
 */

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const VIEWBOX = 256;
const dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(dirname, "../public");

const ICON_SIZES = [72, 96, 128, 144, 152, 192, 384, 512];
const MASKABLE_SIZES = [192, 512];
const SPLASH_SIZES = [
  [2048, 2732], // 12.9" iPad
  [1668, 2388], // 11" iPad
  [1536, 2048], // 9.7" iPad
  [1125, 2436], // iPhone X/XS
  [828, 1792], // iPhone XR
  [750, 1334], // iPhone 8
];

// ── geometry (assets/src/logo.svg, viewBox 0 0 256 256) ────────────────────

function cubic(p0, c1, c2, p1, steps = 28) {
  const pts = [];
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const mt = 1 - t;
    const a = mt * mt * mt;
    const b = 3 * mt * mt * t;
    const c = 3 * mt * t * t;
    const d = t * t * t;
    pts.push([
      a * p0[0] + b * c1[0] + c * c2[0] + d * p1[0],
      a * p0[1] + b * c1[1] + c * c2[1] + d * p1[1],
    ]);
  }
  return pts;
}

const SHIELD = [
  [128, 28],
  [210, 60],
  [210, 126],
  ...cubic([210, 126], [210, 176], [174, 212], [128, 232]),
  ...cubic([128, 232], [82, 212], [46, 176], [46, 126]),
  [46, 60],
];

const PULSE = [
  [82, 130],
  [106, 130],
  [118, 102],
  [136, 158],
  [150, 128],
  [176, 128],
];

// ── helpers ────────────────────────────────────────────────────────────────

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

function inPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / lenSq;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function distToPolyline(px, py, pts, closed) {
  let best = Infinity;
  const n = pts.length;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const d = distToSegment(px, py, a[0], a[1], b[0], b[1]);
    if (d < best) best = d;
  }
  return best;
}

function roundedRectSdf(px, py, w, h, r) {
  const qx = Math.abs(px - w / 2) - (w / 2 - r);
  const qy = Math.abs(py - h / 2) - (h / 2 - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function over(dst, src, alpha) {
  const sa = clamp01(alpha);
  if (sa <= 0) return dst;
  const da = dst[3];
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return [0, 0, 0, 0];
  return [
    (src[0] * sa + dst[0] * da * (1 - sa)) / outA,
    (src[1] * sa + dst[1] * da * (1 - sa)) / outA,
    (src[2] * sa + dst[2] * da * (1 - sa)) / outA,
    outA,
  ];
}

// ── palette ────────────────────────────────────────────────────────────────

const BG_A = [15, 12, 41]; // #0F0C29
const BG_B = [36, 27, 84]; // #241B54
const BORDER = [79, 70, 229]; // #4F46E5
const FILL_A = [6, 182, 212]; // #06B6D4
const FILL_B = [124, 58, 237]; // #7C3AED
const STROKE_A = [34, 211, 238]; // #22D3EE
const STROKE_B = [129, 140, 248]; // #818CF8
const DOT = [248, 250, 252]; // #F8FAFC

/**
 * Render one image.
 *
 * @param {number} width
 * @param {number} height
 * @param {object} opts
 * @param {"icon"|"maskable"|"splash"} opts.mode
 */
function render(width, height, opts) {
  const { mode } = opts;
  const out = Buffer.alloc(width * height * 4);

  // Logo box: the 256-unit viewBox is mapped into a centred square.
  const logoFraction = mode === "maskable" ? 0.6 : mode === "splash" ? 0.28 : 1;
  const boxSize = Math.min(width, height) * logoFraction;
  const boxX = (width - boxSize) / 2;
  const boxY = (height - boxSize) / 2;
  const scale = boxSize / VIEWBOX;

  const shieldPoly = SHIELD.map(([x, y]) => [boxX + x * scale, boxY + y * scale]);
  const pulsePoly = PULSE.map(([x, y]) => [boxX + x * scale, boxY + y * scale]);

  const shieldStroke = Math.max(6 * scale, 1.1);
  const pulseStroke = Math.max(9 * scale, 1.2);
  const borderStroke = Math.max(2 * scale, 0.8);
  const dotRadius = Math.max(4 * scale, 1);
  const cornerRadius = mode === "icon" ? Math.min(width, height) * 0.219 : 0;

  for (let py = 0; py < height; py += 1) {
    for (let px = 0; px < width; px += 1) {
      const x = px + 0.5;
      const y = py + 0.5;
      const t = clamp01((x / width + y / height) / 2);
      let c = [0, 0, 0, 0];

      // Background: rounded rect for icons, full-bleed solid for maskable/splash.
      if (mode === "icon") {
        const d = roundedRectSdf(x, y, width, height, cornerRadius);
        c = over(c, mix(BG_A, BG_B, t), clamp01(0.5 - d));
        c = over(c, BORDER, clamp01(borderStroke / 2 + 0.5 - Math.abs(d)) * 0.5);
      } else {
        c = over(c, BG_A, 1);
      }

      // Shield fill (translucent gradient) with SDF anti-aliasing.
      const dShield = distToPolyline(x, y, shieldPoly, true);
      const inside = inPolygon(x, y, shieldPoly);
      const fillCoverage = clamp01(0.5 - (inside ? -dShield : dShield));
      c = over(c, mix(FILL_A, FILL_B, t), fillCoverage * 0.35);

      // Shield outline.
      c = over(c, mix(STROKE_A, STROKE_B, t), clamp01(shieldStroke / 2 + 0.5 - dShield));

      // Heartbeat line.
      const dPulse = distToPolyline(x, y, pulsePoly, false);
      c = over(c, STROKE_A, clamp01(pulseStroke / 2 + 0.5 - dPulse));

      // Centre dot.
      const dDot = Math.hypot(x - (boxX + 128 * scale), y - (boxY + 130 * scale));
      c = over(c, DOT, clamp01(dotRadius + 0.5 - dDot));

      const o = (py * width + px) * 4;
      out[o] = Math.round(c[0]);
      out[o + 1] = Math.round(c[1]);
      out[o + 2] = Math.round(c[2]);
      out[o + 3] = Math.round(c[3] * 255);
    }
  }
  return out;
}

// ── minimal PNG encoder ────────────────────────────────────────────────────

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(rgba, width, height) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function write(file, width, height, mode) {
  const png = encodePng(render(width, height, { mode }), width, height);
  writeFileSync(file, png);
  console.log(`${path.basename(file).padEnd(34)} ${width}x${height}  ${png.length} bytes`);
}

// ── main ──────────────────────────────────────────────────────────────────

const iconsDir = path.join(publicDir, "icons");
const splashDir = path.join(publicDir, "splashscreens");
mkdirSync(iconsDir, { recursive: true });
mkdirSync(splashDir, { recursive: true });

for (const size of ICON_SIZES) {
  write(path.join(iconsDir, `icon-${size}.png`), size, size, "icon");
}
for (const size of MASKABLE_SIZES) {
  write(path.join(iconsDir, `icon-${size}-maskable.png`), size, size, "maskable");
}
for (const [w, h] of SPLASH_SIZES) {
  write(path.join(splashDir, `apple-splash-${w}x${h}.png`), w, h, "splash");
}

console.log(`\nWrote ${ICON_SIZES.length + MASKABLE_SIZES.length} icons and ${SPLASH_SIZES.length} splash screens.`);
