#!/usr/bin/env node
/**
 * Phase 7 §7.1 — icon production.
 *
 * Chrome rejects the extension if any of the four manifest icons is missing,
 * and there is no image toolchain (sharp / ImageMagick / resvg) in this repo.
 * So this script rasterizes the SHIELD logo geometry from `assets/src/logo.svg`
 * directly: rounded-rect background, shield silhouette (cubic beziers
 * flattened to a polygon), heartbeat polyline, and the centre dot.
 *
 * Output: extension/public/icons/icon-{16,32,48,128}.png
 *
 * Rendering is 4x supersampled with binary coverage, then box-downsampled for
 * clean anti-aliased edges. No runtime or build-time dependency.
 */

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SIZES = [16, 32, 48, 128];
const SS = 4; // supersample factor
const VIEWBOX = 256;

const dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(dirname, "../public/icons");

// ── geometry (from assets/src/logo.svg, viewBox 0 0 256 256) ───────────────

/** Flatten a cubic bezier into `steps` line segments. */
function cubic(p0, c1, c2, p1, steps = 24) {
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

/** Shield outline: M128 28 L210 60 V126 C… C… V60 Z */
const SHIELD = [
  [128, 28],
  [210, 60],
  [210, 126],
  ...cubic([210, 126], [210, 176], [174, 212], [128, 232]),
  ...cubic([128, 232], [82, 212], [46, 176], [46, 126]),
  [46, 60],
];

/** Heartbeat polyline: M82 130 H106 L118 102 L136 158 L150 128 H176 */
const PULSE = [
  [82, 130],
  [106, 130],
  [118, 102],
  [136, 158],
  [150, 128],
  [176, 128],
];

// ── raster helpers ────────────────────────────────────────────────────────

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Even-odd point-in-polygon. */
function inPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/** Distance from a point to a segment. */
function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / lenSq;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

/** Minimum distance from a point to a closed/open polyline. */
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

/** Signed distance to a rounded rectangle boundary (negative inside). */
function roundedRectSdf(px, py, x, y, w, h, r) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const qx = Math.abs(px - cx) - (w / 2 - r);
  const qy = Math.abs(py - cy) - (h / 2 - r);
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return outside + inside - r;
}

/** Linear gradient along the top-left → bottom-right diagonal. */
function gradientT(x, y) {
  return clamp01((x / VIEWBOX + y / VIEWBOX) / 2);
}

function mix(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

/** "over" compositing of a straight-alpha source onto a straight-alpha dest. */
function over(dst, src, alpha) {
  if (alpha <= 0) return dst;
  const sa = clamp01(alpha);
  const da = dst[3];
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return [0, 0, 0, 0];
  const out = [0, 0, 0, 0];
  for (let c = 0; c < 3; c += 1) {
    out[c] = (src[c] * sa + dst[c] * da * (1 - sa)) / outA;
  }
  out[3] = outA;
  return out;
}

// ── render one size ───────────────────────────────────────────────────────

function render(size) {
  const hi = size * SS;
  const scale = hi / VIEWBOX;
  const buf = new Float32Array(hi * hi * 4); // straight RGBA, 0..255

  // Stroke widths in device pixels, with a legibility floor for tiny sizes.
  const shieldStroke = Math.max(6 * scale, 1.15);
  const pulseStroke = Math.max(9 * scale, 1.3);
  const borderStroke = Math.max(2 * scale, 0.9);

  const shieldPoly = SHIELD.map(([x, y]) => [x * scale, y * scale]);
  const pulsePoly = PULSE.map(([x, y]) => [x * scale, y * scale]);

  const bgA = [15, 12, 41]; // #0F0C29
  const bgB = [36, 27, 84]; // #241B54
  const border = [79, 70, 229]; // #4F46E5
  const fillA = [6, 182, 212]; // #06B6D4
  const fillB = [124, 58, 237]; // #7C3AED
  const strokeA = [34, 211, 238]; // #22D3EE
  const strokeB = [129, 140, 248]; // #818CF8
  const dot = [248, 250, 252]; // #F8FAFC

  for (let py = 0; py < hi; py += 1) {
    for (let px = 0; px < hi; px += 1) {
      const x = px + 0.5;
      const y = py + 0.5;
      const t = gradientT(x / scale, y / scale);
      let px4 = [0, 0, 0, 0];

      // 1. rounded-rect background
      const bgSdf = roundedRectSdf(x, y, 0, 0, hi, hi, 56 * scale);
      if (bgSdf <= 0) px4 = over(px4, mix(bgA, bgB, t), 1);

      // 2. 1px-ish brand border
      if (Math.abs(bgSdf) <= borderStroke / 2) px4 = over(px4, border, 0.5);

      // 3. shield fill (translucent gradient over the background)
      if (inPolygon(x, y, shieldPoly)) px4 = over(px4, mix(fillA, fillB, t), 0.35);

      // 4. shield outline
      if (distToPolyline(x, y, shieldPoly, true) <= shieldStroke / 2) {
        px4 = over(px4, mix(strokeA, strokeB, t), 1);
      }

      // 5. heartbeat line
      if (distToPolyline(x, y, pulsePoly, false) <= pulseStroke / 2) {
        px4 = over(px4, strokeA, 1);
      }

      // 6. centre dot
      if (Math.hypot(x - 128 * scale, y - 130 * scale) <= Math.max(4 * scale, 1)) {
        px4 = over(px4, dot, 1);
      }

      const o = (py * hi + px) * 4;
      buf[o] = px4[0];
      buf[o + 1] = px4[1];
      buf[o + 2] = px4[2];
      buf[o + 3] = px4[3] * 255;
    }
  }

  // Box-downsample SS×SS → final RGBA bytes.
  const out = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < SS; sy += 1) {
        for (let sx = 0; sx < SS; sx += 1) {
          const o = ((y * SS + sy) * hi + (x * SS + sx)) * 4;
          const sa = buf[o + 3] / 255;
          r += buf[o] * sa;
          g += buf[o + 1] * sa;
          b += buf[o + 2] * sa;
          a += sa;
        }
      }
      const n = SS * SS;
      const o = (y * size + x) * 4;
      if (a > 0) {
        out[o] = Math.round(r / a);
        out[o + 1] = Math.round(g / a);
        out[o + 2] = Math.round(b / a);
      }
      out[o + 3] = Math.round((a / n) * 255);
    }
  }
  return out;
}

// ── minimal PNG encoder ───────────────────────────────────────────────────

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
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

function encodePng(rgba, size) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type: RGBA
  ihdr[10] = 0; // deflate
  ihdr[11] = 0; // adaptive filtering
  ihdr[12] = 0; // no interlace

  // Raw scanlines with filter byte 0.
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y += 1) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * size * 4, (y + 1) * size * 4);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ── main ──────────────────────────────────────────────────────────────────

mkdirSync(outDir, { recursive: true });
for (const size of SIZES) {
  const png = encodePng(render(size), size);
  const file = path.join(outDir, `icon-${size}.png`);
  writeFileSync(file, png);
  console.log(`icon-${size}.png  ${png.length} bytes`);
}
console.log(`\nWrote ${SIZES.length} icons to ${path.relative(process.cwd(), outDir)}`);
