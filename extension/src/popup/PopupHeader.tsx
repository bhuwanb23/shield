import { ChevronLeft, ExternalLink, Shield } from "lucide-react";
import type { PopupView } from "./PopupApp";

export interface PopupHeaderProps {
  onOpenFullTab: () => void;
  currentView: PopupView;
  onBack: () => void;
}

const VIEW_LABEL: Record<PopupView, string> = {
  scan: "Scan",
  scanning: "Scanning",
  result: "Results",
  crisis_gateway: "Crisis Help",
};

export function PopupHeader({ onOpenFullTab, currentView, onBack }: PopupHeaderProps) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-shield-border bg-shield-deepNavy px-3">
      <div className="flex min-w-0 items-center gap-1">
        {currentView === "scan" ? (
          <span className="flex items-center gap-1.5">
            <Shield size={14} className="text-shield-cyberCyan" aria-hidden="true" />
            <span className="text-gradient text-sm font-bold tracking-tight">SHIELD</span>
          </span>
        ) : (
          <button
            type="button"
            onClick={onBack}
            disabled={currentView === "scanning"}
            className="flex items-center gap-0.5 rounded-lg p-1 text-shield-muted transition-colors hover:bg-white/5 hover:text-shield-foreground disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Back"
          >
            <ChevronLeft size={16} />
            <span className="text-popup-xs">Back</span>
          </button>
        )}
      </div>

      <span className="text-popup-xs text-shield-muted">{VIEW_LABEL[currentView]}</span>

      <button
        type="button"
        onClick={onOpenFullTab}
        className="rounded-lg p-1.5 text-shield-muted transition-colors hover:bg-white/5 hover:text-shield-foreground"
        title="Open in full tab"
        aria-label="Open in full tab"
      >
        <ExternalLink size={14} />
      </button>
    </header>
  );
}
