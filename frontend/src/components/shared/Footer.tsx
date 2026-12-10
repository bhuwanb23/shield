import { MessageCircle, Phone } from "lucide-react";

/**
 * Always-visible footer (§4.5 safety commitment): crisis lines are never
 * hidden, collapsed, or lazy-loaded, and the limitation disclosure is
 * present on every page.
 */
export function Footer() {
  const chipClass =
    "inline-flex items-center gap-1.5 text-xs font-medium text-shield-supportTeal hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-shield-cyberCyan rounded-sm";

  return (
    <footer className="border-t border-shield-border bg-shield-surface/50 py-4">
      <div className="max-w-4xl mx-auto px-4">
        <p className="text-xs text-shield-muted text-center">Crisis help is always free.</p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          <a
            href="https://988lifeline.org"
            target="_blank"
            rel="noopener noreferrer"
            className={chipClass}
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            988 Lifeline
          </a>
          <a
            href="https://crisistextline.org"
            target="_blank"
            rel="noopener noreferrer"
            className={chipClass}
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Text HOME to 741741
          </a>
        </div>
        <p className="text-[10px] text-shield-muted text-center mt-2">
          SHIELD does not replace emergency services or professional counseling.
        </p>
      </div>
    </footer>
  );
}

export default Footer;
