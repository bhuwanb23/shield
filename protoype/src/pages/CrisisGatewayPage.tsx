import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, Phone } from "lucide-react";
import nocImg from "@/assets/noc.jpg";
import { Legend } from "@/components/domain/Legend";
import { SCENARIOS } from "@/lib/scenarios";
import { useShield } from "@/store/shield";

const ease = [0.16, 1, 0.3, 1] as const;

export function CrisisGatewayPage() {
  const setScenario = useShield((s) => s.setScenario);

  return (
    <div>
      {/* ===================== BAND ===================== */}
      <section className="relative overflow-hidden border-b border-hair bg-band">
        <img
          src={nocImg}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover object-center opacity-[0.5]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-band via-band/85 to-band/55" />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-r from-band/95 via-band/55 to-band/20"
        />

        <div className="relative mx-auto max-w-[1400px] px-4 pb-14 pt-14 sm:px-6 lg:pb-20 lg:pt-20">
          <Legend index="04" right="One question at a time" tone="band">
            Crisis gateway
          </Legend>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease }}
            className="mt-7 max-w-[15ch] font-display font-bold uppercase text-band-ink"
            style={{
              fontSize: "clamp(38px, 6.6vw, 78px)",
              lineHeight: 0.94,
              letterSpacing: "-0.042em",
            }}
          >
            Four ways in<span className="text-band-legend">.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease, delay: 0.08 }}
            className="mt-7 max-w-[56ch] text-[15px] leading-[1.72] text-band-body sm:text-[16px]"
          >
            Pick the situation that is actually happening. Six questions at most,
            answered honestly and one at a time — then a staged plan with the
            real hotline for it. Nothing here is stored.
          </motion.p>

          <div className="mt-9 flex max-w-[720px] flex-wrap items-center gap-4 rounded-lg border border-[#EF4444]/45 bg-[#0B0A16]/70 px-5 py-4 backdrop-blur-sm">
            <Phone size={15} strokeWidth={1.8} className="shrink-0 text-[#F87171]" />
            <p className="text-[13px] leading-relaxed text-band-body">
              If there is immediate danger to life, stop here and call{" "}
              <a
                href="tel:911"
                className="font-mono tnum text-band-ink underline decoration-[#F87171]/70 underline-offset-4 hover:text-[#F87171]"
              >
                911
              </a>
              . You do not need permission and you do not need to be certain.
            </p>
          </div>
        </div>
      </section>

      {/* ===================== SCENARIO ROWS ===================== */}
      <section>
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="pt-12">
            <Legend index="05" right="Select to begin triage">
              Scenario selector
            </Legend>
          </div>

          <ul className="mt-4 pb-16">
            {SCENARIOS.map((s, i) => (
              <motion.li
                key={s.key}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.45, ease, delay: i * 0.06 }}
                className="border-t border-hair last:border-b"
              >
                <Link
                  to={`/crisis/${s.key}`}
                  onClick={() => setScenario(s.key)}
                  className="group grid items-start gap-x-6 gap-y-3 rounded-lg px-2 py-7 transition-colors duration-300 hover:bg-[var(--c-hover-2)] sm:grid-cols-[72px_1fr_auto]"
                >
                  {/* index */}
                  <span className="flex items-center gap-3 sm:block">
                    <span className="font-mono tnum text-[26px] font-medium leading-none text-[var(--c-ghost)] transition-colors duration-300 group-hover:text-ink">
                      {s.index}
                    </span>
                    <span
                      aria-hidden
                      className="h-1.5 w-1.5 rounded-full bg-ink/30 transition-all duration-300 group-hover:bg-ink  sm:mt-3 sm:block"
                    />
                  </span>

                  {/* body */}
                  <span className="block min-w-0">
                    <span className="block font-display text-[23px] font-semibold leading-tight tracking-[-0.025em] text-ink transition-colors duration-300 group-hover:text-shield sm:text-[27px]">
                      {s.title}
                    </span>
                    <span className="mt-2.5 block max-w-[58ch] text-[14px] leading-relaxed text-body">
                      {s.blurb}
                    </span>
                    <span className="legend mt-3 block">{s.who}</span>
                  </span>

                  {/* meta */}
                  <span className="flex items-center gap-5 sm:justify-end sm:pt-2">
                    <span className="text-right">
                      <span className="legend block">Questions</span>
                      <span className="mt-1.5 block font-mono tnum text-[15px] leading-none text-ink">
                        {String(s.questions.length).padStart(2, "0")}
                      </span>
                    </span>
                    <span className="hidden text-right sm:block">
                      <span className="legend block">Est.</span>
                      <span className="mt-1.5 block font-mono tnum text-[15px] leading-none text-ink">
                        {s.key === "abuse" ? "2:00" : s.key === "panic" ? "1:00" : "1:30"}
                      </span>
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center border border-hair text-legend transition-all duration-300 group-hover:border-ink/60 group-hover:text-ink">
                      <ArrowUpRight
                        size={15}
                        strokeWidth={1.8}
                        className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </span>
                  </span>
                </Link>
              </motion.li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
