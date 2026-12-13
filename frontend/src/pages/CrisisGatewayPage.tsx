import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, Phone } from "lucide-react";
import nocImg from "../assets/noc.jpg";
import { Legend } from "../components/domain/Legend";
import { Badge, type BadgeVariant } from "../components/shared/Badge";
import { triageFlows } from "../data/triageFlows";
import { useShieldStore } from "../store/shield";
import type { CrisisScenario } from "../types/shield";

/** Crisis gateway page: noc.jpg band over the real gateway component. */

const ease: [number, number, number, number] = [0.16, 1, 0.3, 1];

const ROW_META: Record<CrisisScenario, { description: string; badgeVariant: BadgeVariant; badgeLabel: string }> = {
  sextortion: {
    description: "Someone is threatening to share intimate images of you",
    badgeVariant: "danger",
    badgeLabel: "Urgent",
  },
  deepfake: {
    description: "Fake images or videos of you have been created using AI",
    badgeVariant: "danger",
    badgeLabel: "Urgent",
  },
  money_sent: {
    description: "You were tricked into sending money or gift cards",
    badgeVariant: "danger",
    badgeLabel: "Urgent",
  },
  account_hacked: {
    description: "Someone has taken over your account or changed your login",
    badgeVariant: "suspicious",
    badgeLabel: "Act fast",
  },
  impersonation: {
    description: "Someone is pretending to be you to contact others",
    badgeVariant: "suspicious",
    badgeLabel: "Time-sensitive",
  },
  not_sure: {
    description: "Something feels wrong but you're not sure what it is",
    badgeVariant: "uncertain",
    badgeLabel: "Let's find out",
  },
};

const SCENARIO_ORDER: CrisisScenario[] = [
  "sextortion",
  "deepfake",
  "money_sent",
  "account_hacked",
  "impersonation",
  "not_sure",
];

const DOT_CLASS: Record<BadgeVariant, string> = {
  danger: "bg-danger",
  suspicious: "bg-amber",
  uncertain: "bg-signal",
  safe: "bg-safe",
};

export default function CrisisGatewayPage() {
  const navigate = useNavigate();
  const setScenario = useShieldStore((s) => s.setScenario);

  const handleSelectScenario = (scenario: CrisisScenario) => {
    setScenario(scenario);
    navigate(`/crisis/${scenario}`);
  };

  const maxQuestions = Math.max(
    ...SCENARIO_ORDER.map((s) => triageFlows[s].questions.length),
  );

  return (
    <div>
      {/* ===================== BAND ===================== */}
      <section className="relative overflow-hidden border-b border-hair bg-band">
        <img src={nocImg} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover object-center opacity-[0.5]" />
        <div className="absolute inset-0 bg-gradient-to-t from-band via-band/85 to-band/55" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-band/95 via-band/55 to-band/20" />

        <div className="relative mx-auto max-w-[1400px] px-4 pb-14 pt-14 sm:px-6 lg:pb-20 lg:pt-20">
          <Legend index="02" right="One question at a time" tone="band">
            Crisis gateway
          </Legend>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease }}
            className="mt-7 max-w-[15ch] font-display font-bold uppercase text-band-ink"
            style={{ fontSize: "clamp(38px, 6.6vw, 78px)", lineHeight: 0.94, letterSpacing: "-0.042em" }}
          >
            {SCENARIO_ORDER.length} ways in<span className="text-band-legend">.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease, delay: 0.08 }}
            className="mt-7 max-w-[56ch] text-[15px] leading-[1.72] text-band-body sm:text-[16px]"
          >
            Pick the situation that is actually happening. At most {maxQuestions}{" "}
            questions, answered honestly and one at a time — then a staged plan
            with the real hotline for it. Nothing here is stored.
          </motion.p>

          <div className="mt-9 flex max-w-[720px] flex-wrap items-center gap-4 rounded-lg border border-danger/45 bg-black/70 px-5 py-4 backdrop-blur-sm">
            <Phone size={15} strokeWidth={1.8} className="shrink-0 text-danger" />
            <p className="text-[13px] leading-relaxed text-band-body">
              If there is immediate danger to life, stop here and call{" "}
              <a href="tel:911" className="font-mono tnum text-band-ink underline decoration-danger/70 underline-offset-4 hover:text-danger">
                911
              </a>
              . If you are in crisis, call{" "}
              <a href="tel:988" className="font-mono tnum text-band-ink underline decoration-danger/70 underline-offset-4 hover:text-danger">
                988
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
            <Legend index="03" right="Select to begin triage">
              Scenario selector
            </Legend>
          </div>

          <ul className="mt-4 pb-4">
            {SCENARIO_ORDER.map((scenario, i) => {
              const meta = ROW_META[scenario];
              const flow = triageFlows[scenario];
              return (
                <motion.li
                  key={scenario}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.45, ease, delay: i * 0.06 }}
                  className="border-t border-hair last:border-b"
                >
                  <button
                    type="button"
                    onClick={() => handleSelectScenario(scenario)}
                    className="group grid w-full items-start gap-x-6 gap-y-3 rounded-lg px-2 py-7 text-left transition-colors duration-300 hover:bg-[var(--c-hover-2)] sm:grid-cols-[72px_1fr_auto]"
                  >
                    <span className="flex items-center gap-3 sm:block">
                      <span className="font-mono tnum text-[26px] font-medium leading-none text-[var(--c-ghost)] transition-colors duration-300 group-hover:text-ink">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span aria-hidden className={`h-1.5 w-1.5 rounded-full sm:mt-3 sm:block ${DOT_CLASS[meta.badgeVariant]}`} />
                    </span>

                    <span className="block min-w-0">
                      <span className="block font-display text-[23px] font-semibold leading-tight tracking-[-0.025em] text-ink transition-colors duration-300 group-hover:text-shield sm:text-[27px]">
                        {flow.displayName}
                      </span>
                      <span className="mt-2.5 block max-w-[58ch] text-[14px] leading-relaxed text-body">
                        {meta.description}
                      </span>
                      <span className="mt-3 block">
                        <Badge variant={meta.badgeVariant} label={meta.badgeLabel} size="sm" />
                      </span>
                    </span>

                    <span className="flex items-center gap-5 sm:justify-end sm:pt-2">
                      <span className="text-right">
                        <span className="legend block">Questions</span>
                        <span className="mt-1.5 block font-mono tnum text-[15px] leading-none text-ink">
                          {String(flow.questions.length).padStart(2, "0")}
                        </span>
                      </span>
                      <span className="flex h-9 w-9 items-center justify-center border border-hair text-legend transition-all duration-300 group-hover:border-ink/60 group-hover:text-ink">
                        <ArrowUpRight size={15} strokeWidth={1.8} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </span>
                  </button>
                </motion.li>
              );
            })}
          </ul>

          <p className="mx-auto mt-2 max-w-md pb-10 text-center text-xs text-legend">
            Not sure which applies? Choose &ldquo;Not Sure&rdquo; — we&apos;ll help
            you identify the situation. All responses are private and never stored.
          </p>
        </div>
      </section>

    </div>
  );
}
