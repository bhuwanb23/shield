import { Link } from "react-router-dom";
import { MessageSquare, Phone, Siren } from "lucide-react";
import { ShieldMark } from "../domain/ShieldMark";

const LINES = [
  {
    icon: Phone,
    label: "988",
    text: "Suicide & Crisis Lifeline — call or text, 24/7",
    href: "tel:988",
  },
  {
    icon: MessageSquare,
    label: "HOME → 741741",
    text: "Crisis Text Line — when speaking aloud is not safe",
    href: "sms:741741?body=HOME",
  },
  {
    icon: Siren,
    label: "911",
    text: "Emergency services — immediate danger to life",
    href: "tel:911",
  },
];

/**
 * Always-visible crisis strip (§4.5 safety commitment): crisis lines are
 * never hidden, collapsed, or lazy-loaded, on every route.
 */
export function Footer() {
  return (
    <footer className="relative z-10 border-t border-hair bg-panel-2/50 pb-16 lg:ml-[72px] lg:pb-0">
      {/* always-visible crisis strip */}
      <div className="border-b border-hair">
        <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-px bg-hair sm:grid-cols-3">
          {LINES.map(({ icon: Icon, label, text, href }) => (
            <a
              key={label}
              href={href}
              className="group flex items-start gap-3 bg-panel px-4 py-4 transition-colors duration-200 hover:bg-panel-3 sm:px-5"
            >
              <span className="mt-[2px] text-ink transition-colors group-hover:text-signal">
                <Icon size={14} strokeWidth={1.7} />
              </span>
              <span className="min-w-0">
                <span className="block font-mono tnum text-[13px] font-medium leading-none tracking-[0.08em] text-ink">
                  {label}
                </span>
                <span className="mt-1.5 block text-[12px] leading-snug text-legend">
                  {text}
                </span>
              </span>
            </a>
          ))}
        </div>
      </div>

      <p className="mt-2 text-center text-xs text-legend">Crisis help is always free.</p>

      {/* colophon */}
      <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <ShieldMark size={17} className="text-legend" />
          <span className="legend">Shield · frontend core</span>
        </div>

        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2" aria-label="Footer">
          {[
            { to: "/", label: "Home" },
            { to: "/scan", label: "Scan" },
            { to: "/crisis", label: "Crisis gateway" },
          ].map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="legend transition-colors hover:text-ink"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <p className="max-w-[46ch] text-[11px] leading-relaxed text-legend">
          SHIELD does not replace emergency services or professional counseling.
          No text you enter here is stored or transmitted for training.
        </p>
      </div>
    </footer>
  );
}

export default Footer;
