import { Spinner } from "@shield/components/shared/Spinner";

/** §7.2 — centered spinner with a sequential three-dot progress cue. */
export function PopupLoadingState() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-12">
      <Spinner size="lg" color="cyan" />
      <div className="text-center">
        <p className="text-popup-lg font-semibold text-shield-foreground">
          Analyzing
          <span className="inline-flex w-4 justify-start" aria-hidden="true">
            <span className="animate-dot-fade" style={{ animationDelay: "0ms" }}>
              .
            </span>
            <span className="animate-dot-fade" style={{ animationDelay: "200ms" }}>
              .
            </span>
            <span className="animate-dot-fade" style={{ animationDelay: "400ms" }}>
              .
            </span>
          </span>
        </p>
        <p className="mt-1 text-popup-sm text-shield-muted">This takes a few seconds</p>
      </div>
    </div>
  );
}
