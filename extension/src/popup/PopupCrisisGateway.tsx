import { ChevronRight, ExternalLink, Phone } from "lucide-react";
import type { CrisisScenario } from "@shield/types/shield";
import { POPUP_SCENARIOS } from "../shared/scenarios";

export interface PopupCrisisGatewayProps {
  onSelectScenario: (scenario: CrisisScenario) => void;
  onOpenFullTab: () => void;
}

/** §7.2 — single-column scenario list; 400px is too narrow for a grid. */
export function PopupCrisisGateway({ onSelectScenario, onOpenFullTab }: PopupCrisisGatewayProps) {
  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between border-b border-shield-supportTeal/20 bg-shield-supportTeal/10 px-4 py-2">
        <span className="text-popup-xs text-shield-supportTeal">In danger right now?</span>
        <a
          href="tel:988"
          className="flex items-center gap-1 text-popup-sm font-bold text-shield-supportTeal"
        >
          <Phone size={12} aria-hidden="true" />
          Call 988
        </a>
      </div>

      <div className="flex flex-col divide-y divide-shield-border">
        {POPUP_SCENARIOS.map((entry) => {
          const Icon = entry.icon;
          return (
            <button
              key={entry.scenario}
              type="button"
              onClick={() => onSelectScenario(entry.scenario)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/5"
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${entry.tint}`}
              >
                <Icon size={16} className={entry.iconColor} aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-popup-base font-semibold text-shield-foreground">
                  {entry.displayName}
                </p>
                <p className="truncate text-popup-xs text-shield-muted">{entry.description}</p>
              </div>
              <ChevronRight size={14} className="shrink-0 text-shield-muted" aria-hidden="true" />
            </button>
          );
        })}
      </div>

      <div className="border-t border-shield-border bg-shield-surface/30 px-4 py-3">
        <p className="text-center text-popup-xs text-shield-muted">
          For the full crisis guidance experience
        </p>
        <button
          type="button"
          onClick={onOpenFullTab}
          className="mt-1 flex w-full items-center justify-center gap-1 text-center text-popup-xs text-shield-cyberCyan hover:underline"
        >
          <ExternalLink size={10} aria-hidden="true" />
          Open SHIELD in full tab
        </button>
      </div>
    </div>
  );
}
