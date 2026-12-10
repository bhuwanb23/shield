/**
 * WASM worker (Phase 4 §4.7, adapted to the real Phase 1 pkg).
 *
 * The engine lives at `src/wasm/shield_ml_engine.js` (copied from
 * `ml-engine/pkg/`), exporting `strip_pii`, `classify_text`,
 * `match_patterns`, `extract_features` and a default async init.
 * Results are plain JS objects (`any` in the .d.ts); the hook normalizes
 * them into the typed Layer1/Layer3 shapes.
 */

type WasmFn = "strip_pii" | "classify_text" | "match_patterns";

interface CallMessage {
  type: "CALL";
  fn: WasmFn;
  args: [string];
}

interface EngineModule {
  strip_pii: (text: string) => string;
  classify_text: (text: string) => unknown;
  match_patterns: (text: string) => unknown;
}

let engine: EngineModule | null = null;
let loadError: string | null = null;

async function loadEngine(): Promise<void> {
  try {
    const mod = (await import("../wasm/shield_ml_engine.js")) as {
      default: () => Promise<unknown>;
      strip_pii: (text: string) => string;
      classify_text: (text: string) => unknown;
      match_patterns: (text: string) => unknown;
    };
    await mod.default();
    engine = {
      strip_pii: mod.strip_pii,
      classify_text: mod.classify_text,
      match_patterns: mod.match_patterns,
    };
    self.postMessage({ type: "READY" });
  } catch (err) {
    loadError = err instanceof Error ? err.message : "WASM failed to load";
    self.postMessage({ type: "ERROR", message: loadError });
  }
}

void loadEngine();

self.onmessage = (event: MessageEvent<CallMessage>) => {
  const port = event.ports[0];
  const reply = (payload: unknown): void => {
    if (port) {
      port.postMessage(payload);
    }
  };
  const { fn, args } = event.data;
  if (fn !== "strip_pii" && fn !== "classify_text" && fn !== "match_patterns") {
    reply({ ok: false, message: `Unknown WASM function: ${String(fn)}` });
    return;
  }
  if (!engine) {
    reply({ ok: false, message: loadError ?? "WASM engine not ready" });
    return;
  }
  try {
    const result: unknown = engine[fn](args[0]);
    reply({ ok: true, result });
  } catch (err) {
    reply({
      ok: false,
      message: err instanceof Error ? err.message : "WASM call failed",
    });
  }
};
