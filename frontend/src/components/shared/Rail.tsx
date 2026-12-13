import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import { Gamepad2, HeartPulse, House, ScanLine } from "lucide-react";
import { ShieldMark } from "../domain/ShieldMark";
import { cn } from "../../lib/utils";

const NAV = [
  { to: "/", label: "Home", icon: House, end: true },
  { to: "/scan", label: "Scan", icon: ScanLine, end: false },
  { to: "/practice", label: "Practice", icon: Gamepad2, end: false },
  { to: "/crisis", label: "Crisis", icon: HeartPulse, end: false },
];

/** Fixed left instrument rail — icon-only nav with per-item LED. */
export function Rail() {
  return (
    <nav
      aria-label="Primary"
      className="fixed left-0 top-0 z-40 hidden h-screen w-[72px] flex-col items-center justify-between border-r border-hair bg-[var(--c-bg)] lg:flex"
    >
      <div className="flex w-full flex-col items-center">
        <div className="flex h-[52px] w-full items-center justify-center border-b border-hair">
          <ShieldMark size={20} className="text-ink" />
        </div>

        <ul className="mt-4 flex w-full flex-col items-center gap-1">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <li key={to} className="w-full px-2">
              <NavLink to={to} end={end} title={label}>
                {({ isActive }) => (
                  <span
                    className={cn(
                      "group relative flex h-12 w-full flex-col items-center justify-center gap-1 rounded-md transition-colors duration-200",
                      isActive
                        ? "bg-shield/10 text-ink"
                        : "text-legend hover:bg-panel-3 hover:text-body",
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="rail-led"
                        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute left-0 top-1/2 h-7 w-[2px] -translate-y-1/2 bg-shield"
                      />
                    )}
                    <Icon size={16} strokeWidth={1.6} />
                    <span className="font-mono text-[8px] uppercase tracking-[0.1em]">
                      {label}
                    </span>
                  </span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex w-full flex-col items-center gap-3 pb-4">
        <span
          aria-hidden
          className="h-8 w-px bg-gradient-to-b from-transparent via-hair-2 to-transparent"
        />
        <span
          className="font-mono text-[9px] uppercase tracking-[0.3em] text-legend"
          style={{ writingMode: "vertical-rl" }}
        >
          Shield
        </span>
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-safe" />
      </div>
    </nav>
  );
}

/** Mobile: the rail collapses into a bottom status bar. */
export function MobileNav() {
  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 left-0 right-0 z-40 flex border-t border-hair bg-[var(--c-bg)] lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className="flex-1">
          {({ isActive }) => (
            <span
              className={cn(
                "relative flex h-14 flex-col items-center justify-center gap-1",
                isActive ? "text-ink" : "text-legend",
              )}
            >
              {isActive && (
                <span className="absolute inset-x-4 top-0 h-[2px] bg-shield" />
              )}
              <Icon size={16} strokeWidth={1.6} />
              <span className="font-mono text-[8px] uppercase tracking-[0.14em]">
                {label}
              </span>
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

export default Rail;
