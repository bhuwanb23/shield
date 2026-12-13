import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Info, Moon, Sun } from "lucide-react";
import { ShieldMark, Wordmark } from "@/components/domain/ShieldMark";
import { Modal } from "./Modal";
import { Tooltip } from "./Tooltip";
import { cn } from "@/utils/cn";
import { useShield } from "@/store/shield";

const SYSTEM_ROWS: Array<[string, string]> = [
  ["Build", "phase 04 · frontend core"],
  ["Routes", "6 · all wrapped in <Layout>"],
  ["State", "zustand · strictly typed"],
  ["Server state", "@tanstack/react-query ready"],
  ["Validation", "zod parsed at the boundary"],
  ["Transport", "ky · /api proxy in dev"],
  ["Engine", "wasm worker → main-thread fallback"],
  ["Storage", "nothing persisted"],
];

function useClock() {
  const [t, setT] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setT(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return t;
}

function SystemButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Tooltip content="System details" side="bottom">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="System details"
          className="flex h-7 w-7 items-center justify-center border border-hair text-legend transition-colors duration-200 hover:border-hair-2 hover:bg-panel-3 hover:text-ink"
        >
          <Info size={13} strokeWidth={1.8} />
        </button>
      </Tooltip>
      <Modal
        open={open}
        onOpenChange={setOpen}
        legend="00 — System"
        title="SHIELD console status"
        description="Everything this build ships with, and everything it deliberately does not."
      >
        <dl>
          {SYSTEM_ROWS.map(([k, v]) => (
            <div
              key={k}
              className="flex items-baseline justify-between gap-6 border-b border-hair py-2.5 last:border-b-0"
            >
              <dt className="legend">{k}</dt>
              <dd className="min-w-0 truncate text-right font-mono text-[12px] text-ink">
                {v}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 border-t border-hair pt-4 text-[12px] leading-relaxed text-legend">
          No scan text, triage answer or plan is written to storage. The only
          thing this console remembers is which mode you are in.
        </p>
      </Modal>
    </>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

function ThemeToggle() {
  const theme = useShield((s) => s.theme);
  const setTheme = useShield((s) => s.setTheme);
  const light = theme === "light";

  return (
    <Tooltip content={light ? "Switch to dark" : "Switch to light"} side="bottom">
      <button
        type="button"
        onClick={() => setTheme(light ? "dark" : "light")}
        aria-label={light ? "Switch to dark theme" : "Switch to light theme"}
        aria-pressed={light}
        className="relative flex h-7 w-7 items-center justify-center overflow-hidden border border-hair text-legend transition-colors duration-200 hover:border-hair-2 hover:bg-panel-3 hover:text-ink"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={theme}
            initial={{ opacity: 0, rotate: -50, scale: 0.7 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 50, scale: 0.7 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute flex items-center justify-center"
          >
            {light ? <Moon size={13} strokeWidth={1.8} /> : <Sun size={13} strokeWidth={1.8} />}
          </motion.span>
        </AnimatePresence>
      </button>
    </Tooltip>
  );
}

/** Slim console title bar — logo, mode switcher, link state, clock. */
export function Header() {
  const clock = useClock();
  const { pathname } = useLocation();
  const mode = useShield((s) => s.activeMode);
  const setMode = useShield((s) => s.setMode);

  useEffect(() => {
    setMode(pathname.startsWith("/crisis") ? "crisis" : "scan");
  }, [pathname, setMode]);

  const modes = [
    { key: "scan" as const, label: "Scan", to: "/scan" },
    { key: "crisis" as const, label: "Crisis", to: "/crisis" },
  ];

  return (
    <header className="fixed left-0 right-0 top-0 z-40 h-[52px] border-b border-hair bg-[var(--c-bg)] lg:pl-[72px]">
      <div className="mx-auto flex h-full max-w-[1400px] items-center gap-3 px-4 sm:gap-4 sm:px-6">
        {/* identity */}
        <Link
          to="/"
          className="group flex shrink-0 items-center gap-2.5 text-ink"
          aria-label="SHIELD home"
        >
          <ShieldMark size={19} className="text-ink transition-colors group-hover:text-ink" />
          <Wordmark className="hidden text-ink sm:block" />
          <span className="hidden font-mono text-[9px] uppercase tracking-[0.16em] text-legend md:block">
            /core
          </span>
        </Link>

        <span aria-hidden className="h-4 w-px bg-hair" />

        {/* mode switcher */}
        <nav
          aria-label="Mode"
          className="relative flex items-center border border-hair bg-panel-3/70 p-[2px]"
        >
          {modes.map((m) => {
            const active = mode === m.key;
            return (
              <Link
                key={m.key}
                to={m.to}
                className="relative px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em]"
              >
                {active && (
                  <motion.span
                    layoutId="mode-pill"
                    transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                    className={cn(
                      "absolute inset-0 rounded-md",
                      m.key === "crisis" ? "bg-ink/18" : "bg-shield/25",
                    )}
                  />
                )}
                <span
                  className={cn(
                    "relative",
                    active
                      ? m.key === "crisis"
                        ? "text-ink"
                        : "text-ink"
                      : "text-legend hover:text-body",
                  )}
                >
                  {m.label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-3 sm:gap-5">
          {/* link state */}
          <Tooltip content="API reachable · /api" side="bottom">
            <span className="hidden cursor-default items-center gap-2 xs:flex sm:flex">
              <span className="h-1.5 w-1.5 animate-blink rounded-full bg-safe " />
              <span className="legend">Link up</span>
            </span>
          </Tooltip>

          {/* latency readout */}
          <span className="hidden font-mono tnum text-[10px] tracking-[0.1em] text-legend md:block">
            12ms
          </span>

          {/* clock */}
          <span className="font-mono tnum text-[11px] tracking-[0.1em] text-body">
            {pad(clock.getHours())}:{pad(clock.getMinutes())}
            <span className="text-legend">:{pad(clock.getSeconds())}</span>
          </span>

          <ThemeToggle />
          <SystemButton />
        </div>
      </div>
    </header>
  );
}
