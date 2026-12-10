import { ExternalLink, Shield } from "lucide-react";
import { extensionPageUrl, openTab } from "../shared/runtime";

const VERSION = "1.0.0";

/** §7.1 — minimal options page: full-tab link + version only. */
export function OptionsPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-6 px-6">
      <div className="flex items-center gap-2">
        <Shield size={22} className="text-shield-cyberCyan" aria-hidden="true" />
        <span className="text-gradient text-xl font-bold tracking-tight">SHIELD</span>
      </div>

      <p className="text-center text-sm text-shield-muted">
        Student Safety Companion — scam detection and crisis guidance.
      </p>

      <button
        type="button"
        onClick={() => openTab(extensionPageUrl("popup.html", "fullscreen=true"))}
        className="flex items-center gap-2 rounded-xl bg-shield-shieldPurple px-4 py-2.5 text-sm font-semibold text-shield-foreground transition-colors hover:bg-shield-electricViolet"
      >
        <ExternalLink size={14} aria-hidden="true" />
        Open SHIELD in full tab
      </button>

      <p className="text-xs text-shield-muted">Version {VERSION}</p>
    </main>
  );
}
