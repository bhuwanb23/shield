import { MessageSquare, Phone } from "lucide-react";

/**
 * §7.2 — minimum-footprint version of the persistent crisis-line requirement.
 * Even in a 400px popup, crisis lines must always be reachable.
 */
export function PopupFooter() {
  return (
    <footer className="flex h-9 shrink-0 items-center justify-center gap-4 border-t border-shield-border bg-shield-deepNavy px-3">
      <a
        href="https://988lifeline.org"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1 text-[10px] text-shield-supportTeal hover:underline"
      >
        <Phone size={10} aria-hidden="true" />
        988 Lifeline
      </a>
      <span className="text-[10px] text-shield-border" aria-hidden="true">
        |
      </span>
      <a
        href="https://crisistextline.org"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1 text-[10px] text-shield-supportTeal hover:underline"
      >
        <MessageSquare size={10} aria-hidden="true" />
        741741
      </a>
    </footer>
  );
}
