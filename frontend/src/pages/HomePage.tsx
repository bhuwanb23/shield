import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Gamepad2, ScanLine, ShieldAlert } from "lucide-react";
import panelImg from "../assets/panel.jpg";
import { resourceLinks } from "../data/resourceLinks";
import { TRIAGE_QUESTION_COUNT, triageFlows } from "../data/triageFlows";
import { Legend } from "../components/domain/Legend";
import { DataRow } from "../components/domain/Readout";
import { ShieldMark } from "../components/domain/ShieldMark";
import { Button } from "../components/shared/Button";
import { Card } from "../components/shared/Card";
import { ProgressBar } from "../components/shared/ProgressBar";

const PIPELINE = [
  { n: "01", t: "Ingest", d: "Paste or type. Nothing is written to disk." },
  { n: "02", t: "Strip PII", d: "Emails, numbers, cards and paths are masked first." },
  { n: "03", t: "Match", d: "On-device patterns plus a server check are tested." },
  { n: "04", t: "Weight", d: "Three layers combine into one score out of 100." },
  { n: "05", t: "Verdict", d: "Four states. The engine will not invent certainty." },
];

const SPEC: Array<[string, string, string]> = [
  ["Engine", "On-device WASM → API", "Analysis degrades offline instead of failing."],
  ["Verdicts", "safe · suspicious · danger · uncertain", "Uncertain is a first-class answer, not an error."],
  ["PII", "Redacted before egress", "Masks for email, phone, SSN, card, IP, paths."],
  ["Storage", "Nothing persisted", "No scan history, no telemetry, no model training."],
  ["Crisis lines", "988 · 741741 · 911", "Pinned to the footer of every single route."],
  ["Validation", "Checked at the boundary", "Every response is parsed before a component sees it."],
];

const ease: [number, number, number, number] = [0.16, 1, 0.3, 1];

export default function HomePage() {
  const scenarioCount = Object.keys(triageFlows).length;
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div>
      {/* ============================ HERO ============================ */}
      <section className="relative border-b border-hair">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="grid gap-12 pb-16 pt-12 lg:grid-cols-12 lg:gap-10 lg:pb-24 lg:pt-20">
            <div className="lg:col-span-7">
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}>
                <Legend index="01">Signal intelligence console</Legend>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease, delay: 0.06 }}
                className="mt-7 font-display font-bold uppercase text-ink"
                style={{ fontSize: "clamp(40px, 8.2vw, 104px)", lineHeight: 0.92, letterSpacing: "-0.04em" }}
              >
                Signal,
                <br />
                not panic<span className="text-ink">.</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease, delay: 0.14 }}
                className="mt-8 max-w-[54ch] text-[16px] leading-[1.72] text-body"
              >
                SHIELD reads a message the way an analyst does — layer by layer —
                then shows you exactly which signals fired. When the text is a
                person rather than a scam, it hands you to Crisis mode and a
                human line, in two clicks.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease, delay: 0.22 }}
                className="mt-9 flex flex-wrap items-center gap-3"
              >
                <Link to="/scan">
                  <Button size="lg" icon={<ScanLine size={14} strokeWidth={1.8} />} iconRight={<ArrowRight size={14} strokeWidth={1.8} />}>
                    Open the scanner
                  </Button>
                </Link>
                <Link to="/crisis">
                  <Button size="lg" variant="secondary" icon={<ShieldAlert size={14} strokeWidth={1.8} />}>
                    Crisis gateway
                  </Button>
                </Link>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.34 }}
                className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-hair pt-5"
              >
                {[
                  [pad(scenarioCount), "crisis scenarios"],
                  [pad(TRIAGE_QUESTION_COUNT), "triage questions"],
                  [pad(resourceLinks.length), "help resources"],
                  ["00", "bytes stored"],
                ].map(([n, l]) => (
                  <span key={l} className="flex items-baseline gap-2">
                    <span className="font-mono tnum text-[15px] font-medium text-ink">{n}</span>
                    <span className="legend">{l}</span>
                  </span>
                ))}
              </motion.div>
            </div>

            {/* instrument plate — labelled sample, not a live claim */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease, delay: 0.18 }}
              className="lg:col-span-5"
            >
              <div className="grain relative overflow-hidden rounded-xl border border-hair bg-panel-2 shadow-[0_24px_60px_-40px_rgba(18,16,38,0.7)]">
                <img src={panelImg} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-[0.45] mix-blend-luminosity" />
                <div className="absolute inset-0 bg-gradient-to-b from-panel/55 via-panel/78 to-panel/92" />
                <div className="relative p-5">
                  <div className="flex items-center justify-between">
                    <span className="legend">Example reading</span>
                    <span className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-safe" />
                      <span className="legend text-safe">Sample</span>
                    </span>
                  </div>

                  <div className="mt-5 flex items-end justify-between gap-4">
                    <div>
                      <div className="legend">Verdict</div>
                      <div className="mt-2.5 font-display text-[40px] font-bold uppercase leading-none tracking-[-0.03em] text-safe">
                        Clear
                      </div>
                    </div>
                    <div className="pb-1 text-right">
                      <div className="legend">Score</div>
                      <div className="mt-2 font-mono tnum text-[26px] font-medium leading-none text-ink">
                        08<span className="text-[12px] text-legend">/100</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6">
                    <ProgressBar value={94} tone="safe" label="Confidence" />
                  </div>

                  <svg viewBox="0 0 300 56" preserveAspectRatio="none" className="mt-6 h-14 w-full" aria-hidden>
                    <path d="M0 44 L30 44 L40 30 L52 46 L70 46 L82 18 L96 48 L120 48 L132 34 L146 47 L176 47 L188 12 L202 46 L232 46 L246 36 L262 47 L300 47" fill="none" className="stroke-safe" strokeWidth="1.6" strokeLinejoin="round" />
                    <path d="M0 52 H300" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1" />
                  </svg>

                  <div className="mt-4">
                    <DataRow label="Analysis layers" value="03" />
                    <DataRow label="PII handling" value="Masked first" />
                    <DataRow label="Network" value="Only when needed" />
                    <DataRow label="Engine" value="On-device ML" tone="signal" />
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ======================= MODE SELECTOR ======================= */}
      <section className="border-b border-hair">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="pt-12">
            <Legend index="02" right="Three instruments, one shell">
              Choose the instrument
            </Legend>
          </div>

          <div className="mt-6 grid gap-px overflow-hidden rounded-xl bg-hair pb-12 lg:grid-cols-12">
            <Link to="/scan" className="group relative bg-panel px-5 py-8 transition-colors duration-300 hover:bg-panel-2 sm:px-7 lg:col-span-4">
              <span className="absolute right-5 top-6 font-mono tnum text-[46px] font-medium leading-none text-[var(--c-ghost)] transition-colors duration-300 group-hover:text-shield/60">
                01
              </span>
              <span className="legend text-shield">Scan mode</span>
              <h2 className="mt-4 max-w-[16ch] font-display text-[30px] font-semibold leading-[1.06] tracking-[-0.03em] text-ink sm:text-[38px]">
                Is this message hostile?
              </h2>
              <p className="mt-4 max-w-[46ch] text-[14px] leading-relaxed text-body">
                Phishing, romance scams, extortion, spoofed banks. The engine
                returns four states and shows the evidence behind each one —
                including when it is not sure.
              </p>
              <span className="mt-7 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-legend transition-colors group-hover:text-ink">
                Run a scan
                <ArrowUpRight size={14} strokeWidth={1.8} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </Link>

            <Link to="/practice" className="group relative bg-panel px-5 py-8 transition-colors duration-300 hover:bg-panel-2 sm:px-7 lg:col-span-4">
              <span className="absolute right-5 top-6 font-mono tnum text-[46px] font-medium leading-none text-[var(--c-ghost)] transition-colors duration-300 group-hover:text-signal/70">
                02
              </span>
              <span className="legend text-signal">Practice Room</span>
              <h2 className="mt-4 max-w-[16ch] font-display text-[30px] font-semibold leading-[1.06] tracking-[-0.03em] text-ink sm:text-[38px]">
                Can you beat the scammer?
              </h2>
              <p className="mt-4 max-w-[42ch] text-[14px] leading-relaxed text-body">
                A safe fake-chat game. Pick your reply, see why it was safe or
                risky, and get a score card. Works offline.
              </p>
              <span className="mt-7 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-legend transition-colors group-hover:text-ink">
                <Gamepad2 size={14} strokeWidth={1.8} />
                Play the game
                <ArrowUpRight size={14} strokeWidth={1.8} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </Link>

            <Link to="/crisis" className="group relative bg-panel px-5 py-8 transition-colors duration-300 hover:bg-panel-2 sm:px-7 lg:col-span-4">
              <span className="absolute right-5 top-6 font-mono tnum text-[46px] font-medium leading-none text-[var(--c-ghost)] transition-colors duration-300 group-hover:text-ink/60">
                03
              </span>
              <span className="legend text-ink">Crisis mode</span>
              <h2 className="mt-4 max-w-[14ch] font-display text-[30px] font-semibold leading-[1.06] tracking-[-0.03em] text-ink sm:text-[38px]">
                Someone needs a person.
              </h2>
              <p className="mt-4 max-w-[42ch] text-[14px] leading-relaxed text-body">
                Six triage paths, one question at a time, ending in a staged
                plan and the real hotline for that situation.
              </p>
              <span className="mt-7 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-legend transition-colors group-hover:text-ink">
                Open gateway
                <ArrowUpRight size={14} strokeWidth={1.8} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* ========================= PIPELINE ========================= */}
      <section className="border-b border-hair">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="pt-12">
            <Legend index="03" right="Deterministic · explainable">
              How it reads a message
            </Legend>
          </div>

          <ol className="mt-6 grid gap-px overflow-hidden rounded-xl bg-hair pb-12 sm:grid-cols-2 lg:grid-cols-5">
            {PIPELINE.map((step, i) => (
              <motion.li
                key={step.n}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.45, ease, delay: i * 0.06 }}
                className="group relative bg-panel px-5 py-6"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono tnum text-[11px] tracking-[0.14em] text-shield">{step.n}</span>
                  <span aria-hidden className="h-px flex-1 bg-hair" />
                </div>
                <h3 className="mt-4 font-display text-[17px] font-semibold tracking-[-0.01em] text-ink">{step.t}</h3>
                <p className="mt-2.5 text-[13px] leading-relaxed text-legend">{step.d}</p>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      {/* ======================= SPEC TABLE ========================= */}
      <section>
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="pt-12">
            <Legend index="04" right="Operating specification">Specification</Legend>
          </div>

          <div className="mt-6 pb-16">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-hair-2">
                  <th className="legend w-[22%] py-2.5 pr-4 font-normal">Parameter</th>
                  <th className="legend w-[34%] py-2.5 pr-4 font-normal">Value</th>
                  <th className="legend hidden py-2.5 font-normal sm:table-cell">Note</th>
                </tr>
              </thead>
              <tbody>
                {SPEC.map(([k, v, n]) => (
                  <tr key={k} className="border-b border-hair transition-colors duration-200 hover:bg-[var(--c-hover-2)]">
                    <td className="py-3.5 pr-4 align-top font-mono text-[11px] uppercase tracking-[0.14em] text-legend">{k}</td>
                    <td className="py-3.5 pr-4 align-top font-mono text-[13px] tracking-[0.02em] text-ink">{v}</td>
                    <td className="hidden align-top text-[13px] leading-relaxed text-body sm:table-cell">{n}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <Card glow="shield" className="mt-10 flex flex-wrap items-center gap-4 !p-5">
              <ShieldMark size={22} className="shrink-0 text-ink" />
              <p className="min-w-[24ch] max-w-[64ch] flex-1 text-[13px] leading-relaxed text-body">
                SHIELD is a reading instrument, not a verdict machine. It shows
                its evidence and defers to a human whenever the evidence is
                thin.
              </p>
              <Link to="/scan" className="ml-auto">
                <Button variant="secondary" size="sm" iconRight={<ArrowRight size={13} strokeWidth={1.8} />}>
                  Start
                </Button>
              </Link>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
