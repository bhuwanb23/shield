#!/usr/bin/env bash
# SHIELD ml-engine — Phase 1.6 WASM build & optimization.
#
#   wasm-pack build --target web --release   (ESM glue + .wasm + .d.ts)
#   wasm-opt -O3 --enable-simd --strip-debug --zero-filled-memory
#   size report vs budget (<400KB raw, <150KB gzip), copy pkg/ -> frontend/src/wasm/
#
# Requires: wasm-pack + wasm-opt (Binaryen) on PATH, wasm32-unknown-unknown target.
# Run in Git Bash / WSL / Linux / macOS. On Windows PowerShell, use Git Bash.
set -euo pipefail
cd "$(dirname "$0")"

# --- Toolchain selection -----------------------------------------------------
# Prefer the rustup pinned toolchain (rust-toolchain.toml, 1.82) so PATH
# shadowing by a non-rustup Rust install (e.g. C:\Program Files\Rust stable
# MSVC) can't break the wasm32 build with E0463 "can't find crate for core".
for tc in 1.82-x86_64-pc-windows-msvc stable-x86_64-pc-windows-msvc; do
  CAND="$HOME/.rustup/toolchains/$tc/bin"
  if [ -x "$CAND/cargo.exe" ] || [ -x "$CAND/cargo" ]; then
    export PATH="$CAND:$PATH"
    export RUSTC="$CAND/rustc.exe"; [ -x "$RUSTC" ] || RUSTC="$CAND/rustc"
    echo "Using toolchain bin: $CAND"
    break
  fi
done

command -v wasm-pack >/dev/null || { echo "ERROR: wasm-pack not on PATH (see docs/plans/phase_1.md 1.6)"; exit 1; }

rustup target add wasm32-unknown-unknown >/dev/null 2>&1 || true

# --- Build -------------------------------------------------------------------
# --target web  → ESM module for direct browser import (no bundler/nodejs).
# SIMD128 comes from .cargo/config.toml ([target.wasm32-unknown-unknown]).
wasm-pack build --target web --release

# --- Optimize ---------------------------------------------------------------
# wasm-pack already runs wasm-opt once; this is the spec's explicit -O3 pass.
WASM_FILE=$(ls pkg/*.wasm | head -1)
echo "Optimizing $WASM_FILE ..."
if command -v wasm-opt >/dev/null; then
  wasm-opt -O3 --enable-simd --strip-debug --zero-filled-memory "$WASM_FILE" -o "$WASM_FILE"
else
  echo "WARNING: wasm-opt not found — skipping -O3 pass (size budget may miss)."
fi

# --- Size report (budget: <400KB raw, <150KB gzip) ---------------------------
RAW=$(stat -c%s "$WASM_FILE" 2>/dev/null || stat -f%z "$WASM_FILE")
GZ=$(gzip -c "$WASM_FILE" | wc -c)
echo "wasm size: $RAW bytes raw / $GZ bytes gzip (budget 400KB raw / 150KB gzip)"
[ "$RAW" -lt 409600 ] || echo "WARNING: raw size over 400KB budget — see phase_1.md 1.6 fallbacks (f16 quantize / 50 trees)."
[ "$GZ" -lt 153600 ] || echo "WARNING: gzip size over 150KB target."

# --- Copy to frontend ---------------------------------------------------------
# gitignored (regenerated artifact); spec 1.6: copy pkg/ to frontend/src/wasm/.
DEST="../frontend/src/wasm"
mkdir -p "$DEST"
cp pkg/*.wasm pkg/*.js pkg/*.d.ts "$DEST"/ 2>/dev/null || cp pkg/* "$DEST"/
echo "Copied build output -> $DEST (pkg/ also kept in ml-engine/pkg/)"
ls -lh pkg/
