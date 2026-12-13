import { classifyText, matchPatterns, stripPii } from "@/lib/localEngine";

/* ==========================================================================
   Off-main-thread engine. Keeps classification off the UI thread so long
   pastes never drop a frame. Inlined into the bundle by Vite (`?worker&inline`)
   so the single-file build stays single-file.
   ========================================================================== */

export type EngineRequest =
  | { id: number; type: "ping" }
  | { id: number; type: "classify"; text: string }
  | { id: number; type: "strip"; text: string }
  | { id: number; type: "match"; text: string };

export type EngineResponse =
  | { id: number; ok: true; type: "ping"; data: { ready: true } }
  | { id: number; ok: true; type: "classify"; data: ReturnType<typeof classifyText> }
  | { id: number; ok: true; type: "strip"; data: ReturnType<typeof stripPii> }
  | { id: number; ok: true; type: "match"; data: ReturnType<typeof matchPatterns> }
  | { id: number; ok: false; error: string };

const scope = self as unknown as {
  onmessage: ((e: { data: EngineRequest }) => void) | null;
  postMessage: (m: EngineResponse) => void;
};

scope.onmessage = (event) => {
  const req = event.data;
  try {
    switch (req.type) {
      case "ping":
        scope.postMessage({ id: req.id, ok: true, type: "ping", data: { ready: true } });
        break;
      case "classify":
        scope.postMessage({
          id: req.id,
          ok: true,
          type: "classify",
          data: classifyText(req.text),
        });
        break;
      case "strip":
        scope.postMessage({
          id: req.id,
          ok: true,
          type: "strip",
          data: stripPii(req.text),
        });
        break;
      case "match":
        scope.postMessage({
          id: req.id,
          ok: true,
          type: "match",
          data: matchPatterns(req.text),
        });
        break;
      default: {
        const never: never = req;
        throw new Error(`Unhandled request ${JSON.stringify(never)}`);
      }
    }
  } catch (err) {
    scope.postMessage({
      id: req.id,
      ok: false,
      error: err instanceof Error ? err.message : "engine failure",
    });
  }
};
