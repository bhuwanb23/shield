import type {
  Contact,
  ScenarioKey,
  Severity,
  TriageQuestion,
} from "./schemas";

/* ==========================================================================
   Crisis scenarios — real triage content and real US crisis lines.
   ========================================================================== */

export type Scenario = {
  key: ScenarioKey;
  index: string;
  title: string;
  blurb: string;
  who: string;
  questions: TriageQuestion[];
  plan: (severity: Severity) => {
    headline: string;
    brief: string;
    stages: Array<{ horizon: string; window: string; items: string[] }>;
  };
};

export const CONTACTS: Contact[] = [
  {
    name: "988 Suicide & Crisis Lifeline",
    number: "988",
    channel: "Call or text · 24/7",
    note: "Free, confidential, US. Press 1 for the Veterans Crisis Line.",
  },
  {
    name: "Crisis Text Line",
    number: "Text HOME to 741741",
    channel: "SMS · 24/7",
    note: "For when speaking out loud is not safe where you are.",
  },
  {
    name: "SAMHSA National Helpline",
    number: "1-800-662-4357",
    channel: "Call · 24/7",
    note: "Treatment referral and information for substance use.",
  },
  {
    name: "National Domestic Violence Hotline",
    number: "1-800-799-7233",
    channel: "Call · text START to 88788",
    note: "Confidential safety planning, US. 240+ languages supported.",
  },
  {
    name: "Emergency services",
    number: "911",
    channel: "Call",
    note: "Use when there is immediate danger to life.",
  },
];

const GENERIC_STAGES = (sev: Severity) => [
  {
    horizon: "Now",
    window: "first 5 minutes",
    items:
      sev === "critical" || sev === "high"
        ? [
            "Move to a room with a door and another person, or a public place.",
            "Put physical distance between yourself and the source of danger.",
            "Call 911 if anyone is being hurt right now — you do not need permission.",
            "Keep your phone charged and your location on for one trusted contact.",
          ]
        : [
            "Stop and name what is happening out loud — to yourself or to one person.",
            "Put down the device for five minutes; the decision can wait that long.",
            "Drink water and sit down. Body first, then reasoning.",
          ],
  },
  {
    horizon: "Next",
    window: "within 30 minutes",
    items: [
      "Contact one human being from the list below — a voice, not a message.",
      "Write down what happened in three lines while it is still fresh.",
      "Remove the immediate trigger from reach: the substance, the thread, the app.",
    ],
  },
  {
    horizon: "Today",
    window: "before you sleep",
    items: [
      "Book or schedule a real appointment — primary care, therapist, or a clinic.",
      "Tell one person a full, unedited version of how you are doing.",
      "Set a specific time tomorrow when you will check in with yourself again.",
    ],
  },
];

export const SCENARIOS: Scenario[] = [
  {
    key: "self-harm",
    index: "01",
    title: "Self-harm ideation",
    blurb:
      "Thoughts of ending your life, or of hurting yourself. Six questions, roughly ninety seconds.",
    who: "For you, or for someone you are worried about",
    questions: [
      {
        id: "sh-1",
        prompt: "Are you having thoughts of suicide or of hurting yourself right now?",
        hint: "A yes is not a failure. It is the single most useful thing you can tell us.",
        raiseOn: true,
        weight: 1,
      },
      {
        id: "sh-2",
        prompt: "Have you thought about how you would do it?",
        hint: "A specific method raises urgency. Nothing you say here is used against you.",
        raiseOn: true,
        weight: 1,
      },
      {
        id: "sh-3",
        prompt: "Do you have access to the means right now?",
        hint: "Distance from means is the most effective single step there is.",
        raiseOn: true,
        weight: 0.9,
      },
      {
        id: "sh-4",
        prompt: "Have you told anyone how you are feeling in the last 24 hours?",
        hint: "Isolation is the multiplier. One person changes the arithmetic.",
        raiseOn: false,
        weight: 0.5,
      },
      {
        id: "sh-5",
        prompt: "Are you able to stay with someone, or have someone stay with you tonight?",
        hint: "Company is protective. It does not have to be a professional.",
        raiseOn: false,
        weight: 0.5,
      },
      {
        id: "sh-6",
        prompt: "Is there a previous attempt in your history?",
        hint: "Past attempts are the strongest single predictor. Answer honestly.",
        raiseOn: true,
        weight: 0.85,
      },
    ],
    plan: (sev) => ({
      headline:
        sev === "critical" || sev === "high"
          ? "Stay on the line. Do not be alone tonight."
          : "Build the next 24 hours before you need them.",
      brief:
        sev === "critical" || sev === "high"
          ? "Your answers indicate immediate risk. A trained counsellor should be on the phone with you in the next few minutes — not later today."
          : "There is real risk here, but it is workable. The steps below are ordered so that the hardest one comes first, while you still have momentum.",
      stages: GENERIC_STAGES(sev),
    }),
  },
  {
    key: "panic",
    index: "02",
    title: "Panic attack",
    blurb:
      "Chest tightness, racing heart, the sense of dying or losing control. Five questions, about a minute.",
    who: "For you, or for someone mid-episode",
    questions: [
      {
        id: "pa-1",
        prompt: "Are you experiencing chest pain, pressure, or difficulty breathing right now?",
        hint: "New, crushing, or radiating to the arm means call 911 — panic and cardiac look alike.",
        raiseOn: true,
        weight: 1,
      },
      {
        id: "pa-2",
        prompt: "Did the symptoms start suddenly and peak within ten minutes?",
        hint: "A sharp ramp is characteristic of panic. A slow build is not.",
        raiseOn: true,
        weight: 0.7,
      },
      {
        id: "pa-3",
        prompt: "Have you had this before and survived it every time?",
        hint: "Every previous episode that ended is evidence this one will too.",
        raiseOn: false,
        weight: 0.6,
      },
      {
        id: "pa-4",
        prompt: "Are you able to slow your breathing to a count of four right now?",
        hint: "If paced breathing is impossible, the episode is still peaking.",
        raiseOn: false,
        weight: 0.6,
      },
      {
        id: "pa-5",
        prompt: "Have you taken any substance — including caffeine, stimulants or new medication?",
        hint: "Stimulants and withdrawal both produce this exact picture.",
        raiseOn: true,
        weight: 0.7,
      },
    ],
    plan: (sev) => ({
      headline:
        sev === "critical" || sev === "high"
          ? "Rule out the body first, then calm the mind."
          : "This ends. It always ends — here is how to help it end faster.",
      brief:
        sev === "critical" || sev === "high"
          ? "Some of your answers could describe a medical emergency rather than a panic episode. Get checked before you manage it."
          : "Panic is a false alarm, not a false feeling. The plan below shortens it and reduces the odds of the next one.",
      stages: [
        {
          horizon: "Now",
          window: "first 5 minutes",
          items: [
            "Breathe in for 4, hold for 4, out for 6 — longer exhale than inhale.",
            "Cold water on the wrists and the back of the neck; it resets the dive reflex.",
            "Name five things you can see. Anchor to the room, not the sensation.",
            "Stop checking your pulse. Reassurance-seeking extends the episode.",
          ],
        },
        ...GENERIC_STAGES(sev).slice(1),
      ],
    }),
  },
  {
    key: "abuse",
    index: "03",
    title: "Abuse at home",
    blurb:
      "Violence, control, or coercion where you live. Six questions, about two minutes.",
    who: "Answerable in private — your history is not stored",
    questions: [
      {
        id: "ab-1",
        prompt: "Has your partner or a family member physically hurt you recently?",
        hint: "Any escalation in frequency or severity counts as recent.",
        raiseOn: true,
        weight: 1,
      },
      {
        id: "ab-2",
        prompt: "Are you afraid of them when they are at home?",
        hint: "Fear is the accurate measure. Not the amount of force used.",
        raiseOn: true,
        weight: 1,
      },
      {
        id: "ab-3",
        prompt: "Do they control your money, phone, transport, or who you see?",
        hint: "Coercive control is abuse even where there is no violence.",
        raiseOn: true,
        weight: 0.85,
      },
      {
        id: "ab-4",
        prompt: "Are there children or other dependents in the household?",
        hint: "This changes the safety plan, not the blame.",
        raiseOn: true,
        weight: 0.7,
      },
      {
        id: "ab-5",
        prompt: "Do you have somewhere safe to go tonight?",
        hint: "A bag, a key, and one contact are the minimum viable plan.",
        raiseOn: false,
        weight: 0.7,
      },
      {
        id: "ab-6",
        prompt: "Is there a protection order or an open case already?",
        hint: "Existing orders change what law enforcement can do on arrival.",
        raiseOn: false,
        weight: 0.4,
      },
    ],
    plan: (sev) => ({
      headline:
        sev === "critical" || sev === "high"
          ? "Get to safety first. Document second. Decide third."
          : "Prepare quietly, on your own timeline.",
      brief:
        sev === "critical" || sev === "high"
          ? "Your answers describe an escalating situation. Safety planning should happen now, and it should happen without the other person in the room."
          : "Nothing needs to happen tonight unless you want it to. The steps below are preparation, and preparation is not the same as leaving.",
      stages: [
        {
          horizon: "Now",
          window: "first 5 minutes",
          items: [
            "If you are in immediate danger, call 911. Say the words 'I am not safe at home'.",
            "Go to a room with a door and a window, or outside to a neighbour.",
            "Do not confront or announce — escalation peaks at the moment of leaving.",
            "Keep your phone off silent and your charger with you.",
          ],
        },
        {
          horizon: "Next",
          window: "within 30 minutes",
          items: [
            "Call the National Domestic Violence Hotline: 1-800-799-7233 for safety planning.",
            "Text START to 88788 if speaking aloud would put you at risk.",
            "Tell one person outside the household where you are.",
          ],
        },
        {
          horizon: "Today",
          window: "before you sleep",
          items: [
            "Assemble documents: ID, medication, bank details, keys — in a bag you control.",
            "Note what happened with dates while memory is exact. It matters later.",
            "Save one discreet emergency contact under an innocuous name.",
          ],
        },
      ],
    }),
  },
  {
    key: "relapse",
    index: "04",
    title: "Substance relapse",
    blurb:
      "Slipping after a period of sobriety, or the urge arriving again. Five questions, about ninety seconds.",
    who: "For you, or for someone you are supporting",
    questions: [
      {
        id: "re-1",
        prompt: "Have you used since your last period of sobriety?",
        hint: "A relapse is data, not a verdict. It tells us where the plan broke.",
        raiseOn: true,
        weight: 0.85,
      },
      {
        id: "re-2",
        prompt: "Are you at risk of withdrawal — shakes, sweating, hallucination?",
        hint: "Alcohol and benzodiazepine withdrawal can be medically dangerous.",
        raiseOn: true,
        weight: 1,
      },
      {
        id: "re-3",
        prompt: "Have you used more than you intended to, or for longer?",
        hint: "The gap between intention and behaviour is the clearest signal.",
        raiseOn: true,
        weight: 0.7,
      },
      {
        id: "re-4",
        prompt: "Do you have someone you can call before you use again?",
        hint: "One named person with a number beats any amount of resolve.",
        raiseOn: false,
        weight: 0.6,
      },
      {
        id: "re-5",
        prompt: "Are you in contact with a sponsor, clinician, or support meeting?",
        hint: "Continuing contact after a slip is the strongest predictor of recovery.",
        raiseOn: false,
        weight: 0.55,
      },
    ],
    plan: (sev) => ({
      headline:
        sev === "critical" || sev === "high"
          ? "Medical risk first. Shame never."
          : "One decision, made now, beats a plan made later.",
      brief:
        sev === "critical" || sev === "high"
          ? "Some of these answers describe a situation where withdrawal itself is dangerous. That is a medical problem and it is treatable tonight."
          : "A relapse narrows your options but does not close them. The steps below are ordered to restore one day of clarity.",
      stages: [
        {
          horizon: "Now",
          window: "first 5 minutes",
          items: [
            "If withdrawal symptoms include confusion, hallucination or seizure risk, call 911.",
            "Pour out what is in reach. Friction beats willpower.",
            "Call your sponsor, your sponsor's sponsor, or anyone who will answer.",
          ],
        },
        ...GENERIC_STAGES(sev).slice(1),
      ],
    }),
  },
];

export function getScenario(key: string | undefined): Scenario | undefined {
  if (!key) return undefined;
  return SCENARIOS.find((s) => s.key === key);
}

export function severityFromScore(score: number): Severity {
  if (score >= 78) return "critical";
  if (score >= 55) return "high";
  if (score >= 30) return "moderate";
  return "low";
}
