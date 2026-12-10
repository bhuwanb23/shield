# 🆘 PHASE 6 — CRISIS MODE: Complete Specification

---

## 6.1 — Data Files

### `src/data/triageFlows.json`

**Structure:** A JSON object with a top-level key `"flows"` containing an object keyed by each `CrisisScenario` string. Each scenario value is a flow object with the following shape:

- `scenario`: string — matches the key
- `display_name`: string — human-readable scenario label
- `entry_message`: string — the first thing the user reads upon entering this path; trauma-informed, calm, non-judgmental, 2–3 sentences maximum
- `questions`: array of question objects
- `severity_matrix`: object mapping answer combination keys to severity strings

**Question object shape:**

- `id`: string — `"[scenario_abbrev]_q[number]"` e.g. `"sx_q1"`
- `index`: number — 0-based position in the default sequence
- `text`: string — the question text, plain English, yes/no answerable, no jargon, no victim-blaming framing
- `subtext`: string | null — optional one-sentence clarification beneath the question text in smaller type
- `yes_label`: string — custom label for the affirmative button (default `"Yes"` unless specified)
- `no_label`: string — custom label for the negative button (default `"No"` unless specified)
- `skip_if`: object | null — conditional skip logic (defined below)
- `triggers_age_gate`: boolean — true only on the question that asks about age at time of content creation
- `is_age_gate`: boolean — true on the age gate question itself
- `category`: `"urgency" | "exposure" | "financial" | "account" | "identity" | "support"` — used to weight severity

**`skip_if` object shape:** `{ question_id: string; answer: boolean }` — means "skip this question if the answer to `question_id` was `answer`". Only one skip condition per question (branching is linear with single-condition skips, not a full decision tree, to keep the state machine simple).

**`severity_matrix` specification:** An object where each key is a string of `"0"` and `"1"` characters representing the binary answer array (e.g. `"1101"` = yes, yes, no, yes for a 4-question flow). Value is `"critical" | "high" | "moderate" | "low"`. Not all combinations need to be specified — the severity calculator uses a fallback counting algorithm (defined in Section 6.4) when a combination is not in the matrix.

---

**Complete flow specifications for all 6 scenarios:**

---

**Scenario: `sextortion`**

`display_name`: "Sextortion"

`entry_message`: "You reached out for help, and that took courage. This is never your fault. We're going to help you figure out what to do — one step at a time. Take a breath. You're not alone in this."

Questions (5):

`sx_q1`: "Has the person already sent or posted the images anywhere?" Subtext: "This includes social media, messaging apps, or websites." yes_label: "Yes, they have" no_label: "Not yet / I don't know". Category: `exposure`. No skip_if. Not age gate.

`sx_q2`: "Have you paid them any money so far?" Subtext: null. yes_label: "Yes, I paid them" no_label: "No, I haven't paid". Category: `financial`. No skip_if.

`sx_q3`: "Were you under 18 when this content was created?" Subtext: "This determines which removal tools we recommend. It doesn't change how we help you." yes_label: "Yes, I was under 18" no_label: "No, I was 18 or older". `triggers_age_gate`: true. `is_age_gate`: true. Category: `identity`.

`sx_q4`: "Are you in contact with the person right now — messages, calls, or social media?" Subtext: null. yes_label: "Yes, we're in contact" no_label: "No, I've blocked them". Category: `urgency`. skip_if: null.

`sx_q5`: "Do you have screenshots or other evidence saved?" Subtext: "We'll help you save it safely if not." yes_label: "Yes, I have some" no_label: "No, I need help with that". Category: `support`.

Severity matrix representative entries: `"11---"` patterns with active exposure + payment = `"critical"`. Exposure without payment = `"high"`. No exposure, no payment = `"moderate"`. All no = `"low"`. (5-bit combos; specify 8 most likely; fallback covers remainder.)

---

**Scenario: `deepfake`**

`display_name`: "Deepfake / AI Images"

`entry_message`: "Finding out that fake images or videos of you exist is a serious violation, and it's not your fault. AI tools have made this increasingly common, and there are real steps you can take. We'll guide you through what to do."

Questions (4):

`df_q1`: "Have you seen the fake content yourself?" Subtext: "On social media, a website, or sent directly to you." yes_label: "Yes, I've seen it" no_label: "Someone told me about it". Category: `exposure`.

`df_q2`: "Has anyone else seen it, or has it been shared publicly?" Subtext: null. yes_label: "Yes, it has been shared" no_label: "I don't think so". Category: `exposure`. skip_if: null.

`df_q3`: "Were you under 18 in the images or videos?" Subtext: "This determines which removal services apply to your situation." yes_label: "Yes" no_label: "No". `triggers_age_gate`: true. `is_age_gate`: true. Category: `identity`.

`df_q4`: "Do you know who created the content?" Subtext: null. yes_label: "Yes, I know who did this" no_label: "No, I'm not sure". Category: `identity`.

Severity matrix: seen + shared publicly = `"critical"`. Seen + not shared = `"high"`. Not seen personally + shared = `"high"`. Not seen + not shared = `"moderate"`.

---

**Scenario: `money_sent`**

`display_name`: "I Sent Money"

`entry_message`: "Being tricked into sending money can feel overwhelming and embarrassing — but this happens to thousands of students every year, and it's not a reflection of your intelligence. Some of this money can be recovered. Let's figure out your best next steps."

Questions (4):

`ms_q1`: "How did you send the money?" Subtext: "Select the closest match." yes_label: "Bank transfer, Zelle, or wire" no_label: "Gift card, crypto, or cash app". Category: `financial`.

`ms_q2`: "Did this happen within the last 24 hours?" Subtext: "Recovery chances are higher when reported quickly." yes_label: "Yes, it was recent" no_label: "No, it was more than a day ago". Category: `urgency`.

`ms_q3`: "Do you still have contact with the scammer?" Subtext: "This includes their number, email, or social media profile." yes_label: "Yes, I have their info" no_label: "No, they've disappeared". Category: `support`.

`ms_q4`: "Has your bank or the platform been contacted yet?" Subtext: null. yes_label: "Yes, I've already called them" no_label: "Not yet". Category: `financial`. skip_if: null.

Severity matrix: bank transfer + within 24h + not contacted bank = `"critical"`. Gift card + any timing = `"high"` (gift cards are rarely recoverable). Bank transfer + older than 24h = `"high"`. All steps taken = `"moderate"`.

---

**Scenario: `account_hacked`**

`display_name`: "Account Hacked"

`entry_message`: "Account takeovers can feel violating and scary. If you act quickly, there's a good chance you can get your account back and limit the damage. We'll walk you through exactly what to do."

Questions (4):

`ah_q1`: "Have you lost access to the account — meaning you can't log in?" Subtext: "Or has it been locked out or the password changed?" yes_label: "Yes, I'm locked out" no_label: "I still have access but suspect intrusion". Category: `account`.

`ah_q2`: "Is this a financial account such as a bank, Venmo, or PayPal?" Subtext: null. yes_label: "Yes, financial account" no_label: "No, social media or email". Category: `financial`.

`ah_q3`: "Have you noticed any unauthorized activity — posts, messages, or charges?" Subtext: null. yes_label: "Yes, there's been activity" no_label: "Not that I can see". Category: `exposure`.

`ah_q4`: "Have you already changed your password on this or related accounts?" Subtext: null. yes_label: "Yes, I've changed passwords" no_label: "Not yet". Category: `support`. skip_if: `{ question_id: "ah_q1", answer: true }` — if locked out, skip this question since they cannot change the password themselves.

Severity matrix: locked out + financial + unauthorized activity = `"critical"`. Locked out + non-financial = `"high"`. Still has access + financial = `"high"`. Still has access + no activity + passwords changed = `"low"`.

---

**Scenario: `impersonation`**

`display_name`: "Impersonation"

`entry_message`: "Someone pretending to be you can damage your reputation and relationships. This is a recognized crime in most places, and you have options. Here's what we'll help you figure out."

Questions (3):

`ip_q1`: "Are they using your real name, photos, or personal information?" Subtext: "On a fake social media profile, messaging app, or website." yes_label: "Yes, using my real identity" no_label: "Partially — a variation of my identity". Category: `identity`.

`ip_q2`: "Have they contacted your friends, family, or classmates while pretending to be you?" Subtext: null. yes_label: "Yes, they've contacted people I know" no_label: "Not that I'm aware of". Category: `exposure`.

`ip_q3`: "Have you reported the fake account to the platform yet?" Subtext: null. yes_label: "Yes, reported" no_label: "Not yet". Category: `support`. skip_if: null.

Severity matrix: real identity + contacted others = `"high"`. Partial identity + contacted others = `"high"`. Not reported yet + any = `"moderate"` minimum. Already reported = `"low"` (action in progress).

---

**Scenario: `not_sure`**

`display_name`: "Not Sure"

`entry_message`: "It's completely okay not to know exactly what's happening. Something felt off, and you came here — that instinct matters. Answer a few quick questions and we'll help you figure out what you might be dealing with."

Questions (4):

`ns_q1`: "Has someone asked you for money, gift cards, or financial information?" Subtext: null. yes_label: "Yes" no_label: "No". Category: `financial`.

`ns_q2`: "Has someone asked you to share private images, passwords, or account access?" Subtext: null. yes_label: "Yes" no_label: "No". Category: `identity`.

`ns_q3`: "Do you feel pressured, threatened, or like you can't say no?" Subtext: "This includes feeling afraid of what happens if you don't respond." yes_label: "Yes, I feel pressured" no_label: "No, it doesn't feel that way". Category: `urgency`.

`ns_q4`: "Is this happening with someone you've never met in person?" Subtext: null. yes_label: "Yes, never met in person" no_label: "No, I know them". Category: `exposure`.

Severity matrix: money + images + pressured = `"critical"`. Money + pressured = `"high"`. Images + pressured = `"high"`. Single yes = `"moderate"`. All no = `"low"` (but still provide general safety guidance).

**Output:** Valid JSON. All 6 scenarios present. Total question count: 24 questions across all scenarios. All question texts are non-judgmental. All `skip_if` references point to valid `question_id` values within the same scenario.

---

### `src/data/actionPlanTemplates.json`

**Purpose:** Static fallback action plan templates used when the `/api/plan` call fails (circuit breaker, network error, or rate limit). These are also used as the system-side scaffold that the LLM enriches — the backend sends these templates as context in the system prompt to ensure the action plan structure matches the expected format.

**Structure:** A JSON object with top-level key `"templates"` containing an object keyed by `CrisisScenario`. Each value is a template object:

- `scenario`: string
- `severity_plans`: object keyed by `"critical" | "high" | "moderate" | "low"`, each containing:
  - `action_steps`: array of action step objects
  - `evidence_guide`: string[] — ordered evidence preservation instructions
  - `default_resources`: string[] — array of `resource_id` values from `resourceLinks.json`

**Action step object shape:**

- `id`: string — `"[scenario]_[severity]_step_[number]"`
- `text`: string — the instruction, plain English, imperative voice, one sentence
- `priority`: `"immediate" | "today" | "this_week"` — drives the category display in the UI
- `detail`: string — 2–3 sentences of additional context, shown when step is expanded
- `links`: `string[]` — array of `resource_id` values relevant to this specific step (may be empty)

---

**Complete template specifications — representative steps per scenario and severity:**

**`sextortion` / `critical`** (5 immediate + 3 today + 2 this_week):

Immediate steps: "Do not pay any additional money — payment does not stop them and signals you will pay again." Detail: "Scammers who receive payment almost always return with higher demands. Paying once virtually guarantees ongoing extortion. This is not negotiable." Links: [].

"Stop all communication with the person and block them on every platform you are in contact on." Detail: "Blocking removes their leverage over direct contact. Do not send a final message — silence communicates nothing they can use." Links: [].

"Screenshot every message, threat, and their profile before blocking." Detail: "Screenshots must include the sender's username, the message text, and a timestamp. Take them in a systematic order — most recent last — so they can be presented chronologically. Do not edit or crop." Links: `["res_national_center"]`.

"If you are under 18, go to takeitdown.ncmec.org immediately to generate a hash and request removal." Detail: "Take It Down creates a digital fingerprint of the image without you uploading the image itself. This fingerprint is shared with participating platforms to prevent the image from spreading. No one sees the content." Links: `["res_take_it_down"]`.

"If you are 18 or older, go to stopncii.org to register your image hashes for cross-platform removal." Detail: "StopNCII works identically for adults. The hash never leaves your device; only the fingerprint is shared with partner platforms." Links: `["res_stop_ncii"]`.

Today steps: "File a report with the NCMEC CyberTipline at cybertipline.org." Detail: "NCMEC reports trigger active follow-up from federal partners including the FBI." Links: `["res_ncmec_tip"]`.

"File a complaint with the FBI Internet Crime Complaint Center at ic3.gov." Detail: "Include every screenshot, the platform where contact occurred, and any payment receipts. This creates an official record." Links: `["res_ic3"]`.

"Tell one trusted adult — a parent, counselor, or school official — what is happening." Detail: "You do not have to handle this alone. Adults with authority can help advocate, contact platforms, and escalate to law enforcement if needed. This is not about getting in trouble." Links: [].

This_week steps: "Contact your school's counselor or Title IX coordinator if the person is connected to your school." Detail: "Schools have legal obligations to respond to these situations. Title IX protections extend to online threats related to sexual content." Links: [].

"If suicidal thoughts arise, call 988 or text HOME to 741741 immediately." Detail: "Sextortion is documented to significantly increase suicidality risk. These feelings are a normal response to an abnormal violation. Help is available right now." Links: `["res_988", "res_crisis_text"]`.

**`sextortion` / `high`, `moderate`, `low`**: Follow the same step structure but with fewer immediate steps and more "today" and "this_week" steps reflecting the lower urgency. `low` severity (no images shared, no payment) focuses on prevention and documentation.

**`deepfake` / `critical`** (4 immediate + 3 today + 2 this_week):

Immediate steps: "Do not interact with or respond to the person who created the content." "Screenshot the content and the account that posted it, including the URL and timestamp." "If you are under 18 and the content is sexual in nature, report immediately via NCMEC CyberTipline." "Use Take It Down (under 18) or StopNCII (18+) to generate image hashes for cross-platform removal."

Today steps: "Report the specific post, video, or profile on the platform using the platform's abuse reporting system." "File an IC3 complaint with the FBI." "Contact your school's administration if the content is being shared by other students."

This_week steps: "Consult the Cyber Civil Rights Initiative for legal options around non-consensual image creation." "Consider speaking with a counselor — having fake images made of you is a recognized trauma."

**`money_sent` / `critical`** (5 immediate + 2 today + 2 this_week):

Immediate steps: "Call your bank or the payment platform right now and report the transaction as fraud." Detail: "For bank wire transfers, the recall window is typically 24–72 hours. The sooner you call, the better." Links: []. "Ask explicitly for a 'fraud recall' or 'wire reversal' — use those exact words." "Do not send any additional money even if the scammer promises to return what you sent." "Save every message, receipt, and account detail related to the scammer." "Change your bank login password and enable two-factor authentication now if you haven't already."

Today steps: "File a report with the FTC at reportfraud.ftc.gov — include all amounts, dates, and payment methods." Links: `["res_ftc_fraud"]`. "File an IC3 complaint at ic3.gov with all evidence."

This_week steps: "If the scammer impersonated a job or company, report to the BBB Scam Tracker." "Contact your state attorney general's consumer protection office if the amount is significant."

**`account_hacked` / `critical`** (4 immediate + 3 today + 2 this_week):

Immediate steps: "Go to the platform's official account recovery page and start the account recovery process now." "If this is a financial account, call your bank's fraud line immediately — the number is on the back of your card." "Change the password on your email account first — it is often used to recover everything else." "Check if any linked accounts (email, phone number, backup codes) have also been changed by the attacker."

Today steps: "Enable two-factor authentication (2FA) on every recovered account using an authenticator app, not SMS." "Review recent account activity for unauthorized actions — posts, purchases, messages sent on your behalf." "Check whether the attacker changed your recovery email or phone — reset them if so."

This_week steps: "Run a password audit across all accounts — use a password manager and ensure no two accounts share a password." "Report to the platform's trust and safety team to flag the takeover for their records."

**`impersonation` / `high`** (3 immediate + 2 today + 2 this_week):

Immediate steps: "Report the impersonation account directly on the platform using their abuse/report flow." Links: platform-specific resources. "Screenshot the fake profile including the URL, profile picture, bio, and any posts before reporting." "Notify your friends, family, and classmates directly that there is a fake account — a simple post or message is sufficient."

Today steps: "File a report with the FTC and IC3 referencing the platform, the fake account URL, and the content." "Contact the platform's trust and safety team directly (email/form) in addition to the in-app report — escalates faster."

This_week steps: "If financial harm or threats occurred via the impersonation, consult a lawyer about cease-and-desist options." "Monitor your name periodically via Google Alerts to catch any new fake accounts or posts."

**`not_sure` / `moderate`** (2 immediate + 3 today + 2 this_week — conservative guidance for uncertain situations):

Immediate steps: "Trust your instinct — if something feels wrong, stop engaging with the person or situation until you understand it better." "Do not send any money, gift cards, passwords, or private images until you know exactly who you are dealing with."

Today steps: "Save all messages, screenshots, and contact details in case this escalates." "Paste the full message text into SHIELD's Scan Mode for a detailed scam analysis." "Tell one person you trust about what is happening."

This_week steps: "If you receive a request for money or private content, it is almost certainly a scam — report to the FTC." "If you feel threatened or unsafe, contact campus security or local police."

**Output:** Valid JSON. All 6 scenarios present. All 4 severity levels present per scenario. All `resource_id` values reference valid entries in `resourceLinks.json`. `priority` values are only `"immediate"`, `"today"`, or `"this_week"`. All step text is imperative, one sentence, plain English.

---

## 6.2 — Triage Flow Data Design

This section formalizes the data contracts and behavioral rules that govern all triage interactions. The components in Sections 6.3–6.4 implement these rules.

**Question sequence algorithm:**

The triage engine maintains an `activeQuestions: Question[]` array computed at the start of each scenario by filtering the full question list from `triageFlows.json`. This filtering applies `skip_if` rules eagerly — but because skip conditions reference prior answers, the active question list is recomputed after every answer.

Specifically:

1. On scenario start: set `activeQuestions` to all questions in the scenario's `questions` array, ordered by `index`.
2. After each answer: recompute `activeQuestions` by filtering out any question whose `skip_if` condition is satisfied by the current `triageAnswers` array. The filtered list becomes the new sequence. If the user is currently on a question index that no longer exists in the new list, advance to the next valid question.
3. `triagePage` tracks the index into `activeQuestions`, not the original `questions` array. This means the progress indicator is always accurate (`triagePage + 1` of `activeQuestions.length`).

**Age gate handling (deterministic, not LLM):**

When a question with `is_age_gate: true` is answered:
- Extract the answer (true = under 18, false = 18+).
- Store `isMinor: boolean` in the Zustand store (new field: `isMinor: boolean | null`, default `null`).
- This value is passed to `generatePlan()` in `src/lib/api.ts` and drives the resource display logic in `ResourceLinks` (Section 6.6) entirely client-side.
- The age gate is answered by the user exactly once per crisis session. It is never inferred, assumed, or derived from any other data.
- If the scenario has no age gate question (money_sent, account_hacked, impersonation, not_sure), `isMinor` remains `null` and the resource display defaults to showing both Take It Down and StopNCII with an `"age-based resource — select what applies to you"` label rather than hiding either.

**Severity calculation:**

After the final question is answered, severity is computed as follows:

1. Build the answer key: join `triageAnswers` as `"0"` (false) and `"1"` (true) into a string, using only the answers for the final `activeQuestions` sequence (not the full question list).
2. Look up the key in the scenario's `severity_matrix`.
3. If found: use that severity.
4. If not found (combination not explicitly mapped): use the fallback counting algorithm — count the number of `true` answers. 0 = `"low"`, 1 = `"moderate"`, 2 = `"high"`, 3+ = `"critical"`. For 5-question scenarios, 4+ = `"critical"`.

The computed severity is stored in Zustand as `triageSeverity: "critical" | "high" | "moderate" | "low" | null` (new store field, default `null`).

**Output:** These rules are implemented by `useTriageFlow` hook (Section 6.4). No UI logic lives in the data layer. Data files are read-only at runtime.

---

## 6.3 — Crisis Gateway Component

**File:** `src/components/crisis/CrisisGateway.tsx`

**Props interface:**

- `onSelectScenario: (scenario: CrisisScenario) => void`

This component is used inside `CrisisGatewayPage.tsx` and replaces the placeholder from Phase 4.

**Page-level trauma-informed header specification:**

Rendered above the scenario grid as a distinct section, not inside any card.

Heading: `<h1 className="text-3xl font-bold text-shield-foreground text-center">Get Crisis Help</h1>`.

Subheading: `<p className="text-shield-muted text-center max-w-xl mx-auto mt-2 text-base leading-relaxed">You did the right thing by being here. Everything here is private and free. We'll guide you through what to do — one step at a time.</p>`.

Emergency banner: A non-card full-width strip immediately below the subheading with class `bg-shield-supportTeal/10 border border-shield-supportTeal/30 rounded-2xl px-5 py-3 flex items-center justify-between gap-4 mt-4`. Left side: `<span className="text-sm text-shield-supportTeal font-medium">If you are in immediate danger right now</span>`. Right side: `<a href="tel:988" className="text-shield-supportTeal font-bold text-sm hover:underline flex items-center gap-1.5"><Phone size={14} />Call 988</a>`. This banner is always visible above the scenario grid and cannot be dismissed.

**Scenario grid specification:**

`<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">` — 3-column on large, 2-column on tablet, 1-column on mobile.

Each scenario renders as a `<Card as="article" onClick={() => onSelectScenario(scenario)} padding="md" glow="none">` that gains `hover:border-shield-shieldPurple/60 hover:glow-purple` on hover. The card is keyboard-navigable (inherits from Card's `tabIndex={0}` when `onClick` is provided).

**Per-scenario card content specification:**

Each card contains a top icon section, a heading, a description, and a visual urgency indicator.

Icon section: A `<div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4">` with scenario-specific background tint and Lucide icon:

- `sextortion`: background `bg-shield-dangerRed/15`, icon `ShieldAlert` in `text-shield-dangerRed`, size 24.
- `deepfake`: background `bg-shield-electricViolet/15`, icon `Bot` in `text-shield-electricViolet`, size 24.
- `money_sent`: background `bg-shield-warningAmber/15`, icon `Banknote` in `text-shield-warningAmber`, size 24.
- `account_hacked`: background `bg-shield-cyberCyan/15`, icon `Lock` in `text-shield-cyberCyan`, size 24.
- `impersonation`: background `bg-shield-shieldPurple/15`, icon `UserX` in `text-shield-shieldPurple`, size 24.
- `not_sure`: background `bg-shield-muted/15`, icon `HelpCircle` in `text-shield-muted`, size 24.

Heading: `<h2 className="text-base font-semibold text-shield-foreground mb-1">{display_name}</h2>`.

Description (the exact strings, not truncated): `<p className="text-sm text-shield-muted leading-snug">{description}</p>`.

Descriptions per scenario:
- `sextortion`: "Someone is threatening to share intimate images of you"
- `deepfake`: "Fake images or videos of you have been created using AI"
- `money_sent`: "You were tricked into sending money or gift cards"
- `account_hacked`: "Someone has taken over your account or changed your login"
- `impersonation`: "Someone is pretending to be you to contact others"
- `not_sure`: "Something feels wrong but you're not sure what it is"

Urgency indicator: a small `Badge` in the bottom-right of the card:
- `sextortion`, `deepfake`, `money_sent` (if recent) → `variant="danger" label="Urgent" size="sm"`.
- `account_hacked` → `variant="suspicious" label="Act fast" size="sm"`.
- `impersonation` → `variant="suspicious" label="Time-sensitive" size="sm"`.
- `not_sure` → `variant="uncertain" label="Let's find out" size="sm"`.

**Footer note below the grid:**

`<p className="text-xs text-shield-muted text-center mt-6 max-w-md mx-auto">Not sure which applies? Choose "Not Sure" — we'll help you identify the situation. All responses are private and never stored.</p>`

**Output:** 6 scenario cards render in a responsive grid. Emergency 988 banner is always visible. Clicking any card calls `onSelectScenario`. Keyboard navigation works. Cards animate on hover.

---

## 6.4 — Triage Flow Component

**File:** `src/components/crisis/TriageFlow.tsx`

**Props interface:**

- `scenario: CrisisScenario`
- `onComplete: (answers: boolean[], severity: string, isMinor: boolean | null) => void`
- `onBack: () => void` — navigates back to the crisis gateway

**Internal hook: `useTriageFlow`**

Create `src/hooks/useTriageFlow.ts`. This hook encapsulates all triage state and logic so the component is purely presentational.

**`useTriageFlow` specification:**

Input parameters: `scenario: CrisisScenario`.

Internal state:
- `rawQuestions: Question[]` — loaded from `triageFlows.json[scenario].questions` on mount via `useMemo`
- `answers: boolean[]` — grows with each answered question; index matches the answered question's position in `activeQuestions` at the time of answering
- `currentIndex: number` — index into `activeQuestions`, starts at 0
- `isMinor: boolean | null` — extracted from the age gate answer if applicable

Derived `activeQuestions: Question[]` — recomputed via `useMemo` on `[rawQuestions, answers]`. Filter rule: exclude any question where `skip_if` is non-null and `answers[indexOf(skip_if.question_id)]` equals `skip_if.answer`. The `indexOf` lookup maps `question_id` to its index in `rawQuestions` (not `activeQuestions`) since it references a prior question by ID.

Returns:
- `currentQuestion: Question` — `activeQuestions[currentIndex]`
- `totalQuestions: number` — `activeQuestions.length`
- `progress: number` — `(currentIndex / totalQuestions) * 100`, used by `ProgressBar`
- `canGoBack: boolean` — `currentIndex > 0`
- `isLastQuestion: boolean` — `currentIndex === activeQuestions.length - 1`
- `entryMessage: string` — from `triageFlows.json[scenario].entry_message`
- `answerQuestion: (answer: boolean) => void`
- `goBack: () => void`

`answerQuestion(answer: boolean)`:
1. If current question `is_age_gate: true`: set `isMinor` to `answer` and call `setIsMinor(answer)` on the Zustand store.
2. Append `answer` to `answers` at position `currentIndex`.
3. Recompute `activeQuestions` given the new `answers`.
4. If `isLastQuestion` (checked after answer append): compute severity via severity matrix or fallback counting. Call `onComplete(answers, severity, isMinor)`.
5. Otherwise: increment `currentIndex` by 1.

`goBack()`: Decrement `currentIndex`. Remove the last answer from `answers`. Recompute `activeQuestions`. If the restored question was the age gate, also reset `isMinor` to `null`.

**Component structure:**

**Entry message (shown only on first render of this scenario — `currentIndex === 0`):**

A `<Card padding="md" glow="purple">` containing the scenario `entryMessage` text in `text-sm text-shield-muted leading-relaxed`. Below it: `<p className="text-xs text-shield-supportTeal mt-2">If you're in crisis right now — call 988 or text HOME to 741741</p>`. Animated via Framer Motion `initial={{ opacity: 0, y: 8 }}` → `animate={{ opacity: 1, y: 0 }}` with `transition={{ duration: 0.3 }}`.

After the first answer is submitted, this entry card stays mounted but fades to `opacity-50` scale `0.98` to signal it's context, not the current action.

**Progress indicator:**

`<div className="flex items-center justify-between mb-2">`. Left: `<span className="text-xs text-shield-muted">Step {currentIndex + 1} of {totalQuestions}</span>`. Right: `<span className="text-xs text-shield-muted">{scenarioDisplayName}</span>`. Below: `<ProgressBar value={progress} animate={true} height="xs" colorScale="static" />`.

**Question card (Framer Motion animated):**

Wrap the question card in a Framer Motion `AnimatePresence mode="wait"`. Use `key={currentQuestion.id}` on the motion div so React unmounts and remounts on question change.

Enter animation: `initial={{ opacity: 0, x: 40 }}` → `animate={{ opacity: 1, x: 0 }}` → `transition={{ duration: 0.25, ease: "easeOut" }}`. Exit animation: `exit={{ opacity: 0, x: -40 }}` → `transition={{ duration: 0.2, ease: "easeIn" }}`. This creates the "slides from right, exits to left" behavior.

Inside the motion div: a `<Card padding="lg" glow="none">`.

Question text: `<p className="text-lg font-semibold text-shield-foreground leading-snug mb-2">{currentQuestion.text}</p>`.

Subtext (if non-null): `<p className="text-sm text-shield-muted mb-6">{currentQuestion.subtext}</p>`.

**Yes/No button row:**

`<div className="flex flex-col gap-3 sm:flex-row sm:gap-4">`. Each button: `<Button variant="secondary" size="lg" className="flex-1 py-4 text-base font-semibold"`. Yes button: label `{currentQuestion.yes_label}`, `onClick={() => answerQuestion(true)}`. No button: label `{currentQuestion.no_label}`, `onClick={() => answerQuestion(false)}`.

On the Yes button: `leftIcon={<CheckCircle size={18} className="text-shield-safeGreen" />}`.
On the No button: `leftIcon={<XCircle size={18} className="text-shield-muted" />}`.

Both buttons must be large tap targets — the `py-4` padding ensures a minimum 48px height per touch target on mobile, meeting WCAG 2.1 success criterion 2.5.5.

**Age gate question visual callout:** When `currentQuestion.is_age_gate === true`, render an additional notice above the Yes/No buttons: `<div className="flex items-start gap-2 bg-shield-supportTeal/10 border border-shield-supportTeal/20 rounded-xl p-3 mb-4"><Info size={14} className="text-shield-supportTeal flex-shrink-0 mt-0.5" /><p className="text-xs text-shield-muted">Your answer determines which removal tools are recommended. Both options have strong support.</p></div>`.

**Back and Exit row (below Yes/No buttons):**

`<div className="flex justify-between mt-4">`. Left: when `canGoBack`, render ghost `Button` size `sm` label `"← Back"` `onClick={goBack}`. When not `canGoBack`, render ghost `Button` size `sm` label `"← Change Scenario"` `onClick={onBack}`. Right: ghost `Button` size `sm` label `"Exit"` `onClick={onBack}`.

**Loading state (while `useTriageFlow` initializes from JSON):**

If `rawQuestions.length === 0` (JSON not yet loaded), render a skeleton: a `Card` with two shimmer bars for the question text and two shimmer buttons.

**Output:** Questions animate in from right and exit left. Progress bar updates. Yes/No buttons are large tap targets. Back/forward navigation works. Age gate shows informational callout. Skip logic removes irrelevant questions from the sequence. Final answer triggers `onComplete`.

---

## 6.5 — Action Plan Component

**File:** `src/components/crisis/ActionPlan.tsx`

**Props interface:**

- `plan: PlanResponse`
- `scenario: CrisisScenario`
- `severity: "critical" | "high" | "moderate" | "low"`

**Step prioritization header banner:**

When `severity === "critical"`: render a full-width `<Card padding="sm" glow="red">` above the step list: `<div className="flex items-center gap-2"><AlertTriangle size={18} className="text-shield-dangerRed animate-pulse" /><p className="text-sm font-semibold text-shield-dangerRed">This situation is urgent — start with the steps marked "Do Immediately."</p></div>`.

When `severity === "high"`: same card without `glow="red"`, amber coloring, no pulse: `<AlertCircle className="text-shield-warningAmber" />`, text in `text-shield-warningAmber`.

**Step grouping:**

Group the `plan.action_steps` array into three buckets by their `priority` field:

- `"immediate"` → group label `"🔴 Do Immediately"`, group description `"Start with these before anything else"`
- `"today"` → group label `"🟡 Do Today"`, group description `"Complete these within the next few hours"`
- `"this_week"` → group label `"🟢 Do This Week"`, group description `"Follow-up actions for ongoing recovery"`

Render each non-empty group as its own section with the group label as an `<h3>` and the description as a `<p>`.

**Individual step specification:**

Each step renders as a `<div className="flex gap-3 items-start">` inside an `<ol>` with global sequential numbering (not reset per group — step 4 in group 2 is labeled "4", not "1").

Left: sequential number badge — same circle style as Phase 5 ActionSteps, but with priority-mapped color: `immediate → bg-shield-dangerRed/20 border-shield-dangerRed/40 text-shield-dangerRed`, `today → bg-shield-warningAmber/20 border-shield-warningAmber/40 text-shield-warningAmber`, `this_week → bg-shield-safeGreen/20 border-shield-safeGreen/40 text-shield-safeGreen`.

Center: `<div className="flex flex-col gap-1 flex-1">`.

Top row: step text in `text-sm text-shield-foreground font-medium`.

Visual checkbox: same spec as Phase 5 — purely local `useState<Set<number>>`. Checked state applies `line-through opacity-50` to step text. Never persisted.

Expandable detail: a disclosure button `<button onClick={() => toggleExpanded(stepId)} className="text-xs text-shield-muted hover:text-shield-foreground flex items-center gap-1 mt-0.5">`. Label: when collapsed `"More detail ↓"`, when expanded `"Less ↑"`. On expand: Framer Motion height animation `initial={{ height: 0, opacity: 0 }}` → `animate={{ height: "auto", opacity: 1 }}` → `transition={{ duration: 0.2 }}`. Content: `<p className="text-xs text-shield-muted leading-relaxed mt-1">{step.detail}</p>`.

Inline resource links: if `step.links` is non-empty, render after the detail text: `<div className="flex flex-wrap gap-2 mt-2">` with each linked resource as `<a href={resource.url} target="_blank" rel="noopener noreferrer" className="text-xs text-shield-cyberCyan hover:underline flex items-center gap-1"><ExternalLink size={10} />{resource.name}</a>`.

**"All done" state:** When all steps are checked (all `step.id` values are in the checked `Set`), render below the step list: `<Card padding="md" glow="green">` with `CheckCircle2` icon and text `"You've completed your action plan. Take care of yourself — this was hard, and you handled it. If you need anything else, we're here."`. This is a moment of genuine affirmation — the copy must not be clinical.

**Output:** Steps grouped by priority. Sequential numbering across groups. Each step expands for detail. Visual checkboxes function locally. Priority colors match urgency. "All done" affirming state triggers when all checked.

---

## 6.6 — Resource Links Component

**File:** `src/components/crisis/ResourceLinks.tsx`

**Props interface:**

- `scenario: CrisisScenario`
- `isMinor: boolean | null`
- `planResources: ResourceLink[]` — from `PlanResponse.resources`

**Age-gating display logic (fully deterministic, no API call):**

This logic runs client-side only, using the `isMinor` value from the Zustand store (set by the age gate triage question).

Rule set:

- `isMinor === true`: Find `res_take_it_down` in resources. Render it first with a `variant="danger"` Badge labeled `"Primary — Use This First"`. Find `res_stop_ncii` and exclude it entirely from the render (do not show). Add an explanatory line: `"Take It Down is specifically designed for people under 18 — no account required."`.

- `isMinor === false`: Find `res_stop_ncii` and render it first with the same primary badge. Find `res_take_it_down` and exclude it. Add explanatory line: `"StopNCII works for adults 18+ — no images leave your device."`.

- `isMinor === null` (no age gate in this scenario): Render both `res_take_it_down` and `res_stop_ncii` side-by-side if applicable to the scenario, without a "primary" badge on either. Add a note: `"Select the option that matches your situation."`. If neither applies to the scenario (e.g., `money_sent` — no image content), neither renders.

**Resource card specification:**

Each resource renders as a `<Card as="article" padding="md" glow="none">` with `hover:border-shield-cyberCyan/40` on hover.

Top row: `<div className="flex items-start justify-between gap-4">`. Left: resource `name` in `text-sm font-semibold text-shield-foreground`. Right: when `is_primary === true`, the primary badge; when `is_crisis_line === true`, a `variant="safe" size="sm" label="24/7"` badge.

Middle: `<p className="text-xs text-shield-muted leading-relaxed mt-1 mb-3">{resource.description}</p>`.

Bottom: `<a href={resource.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-shield-cyberCyan hover:underline"><ExternalLink size={14} />Visit {resource.name} →</a>`.

For crisis lines (`is_crisis_line: true`): add an additional line below the URL: for `res_988` → `<a href="tel:988" className="..."><Phone size={12} />Or call 988 directly</a>`. For `res_crisis_text` → `<span className="text-xs text-shield-muted">Or text HOME to 741741</span>`.

**Platform-specific report links subsection:**

Below the main resource cards, render a collapsible section: `<button onClick={() => setShowPlatforms(!showPlatforms)}>Platform Reporting Links <ChevronDown /></button>`.

When expanded (Framer Motion height animation): render platform cards for Instagram, Snapchat, Discord, TikTok, WhatsApp, Telegram, Twitter in a `grid grid-cols-2 sm:grid-cols-3 gap-2`. Each is a small chip: `<a href={resource.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-3 py-2 rounded-xl border border-shield-border hover:border-shield-shieldPurple/40 text-xs text-shield-muted hover:text-shield-foreground transition-colors">{platform_name} <ExternalLink size={10} /></a>`.

**Section header:** `<h3 className="text-sm font-semibold text-shield-foreground uppercase tracking-wide mb-4">Support & Reporting Resources</h3>`.

**Output:** Age-gating correctly shows/hides Take It Down vs StopNCII based on `isMinor`. Primary resource highlighted. Platform links in collapsible subsection. All URLs open in new tab. Crisis lines show direct call and text options.

---

## 6.7 — Evidence Preservation Guide

**File:** `src/components/crisis/EvidenceGuide.tsx`

**Props interface:**

- `scenario: CrisisScenario`
- `defaultExpanded: boolean` — optional, default `false`. Set to `true` for `sextortion` and `deepfake` scenarios.

**Do NOT delete warning (always visible, never inside the collapsible):**

Render as a fixed-position notice above the collapsible section. `<div className="flex items-center gap-3 bg-shield-dangerRed/10 border border-shield-dangerRed/30 rounded-2xl px-4 py-3">`. `<AlertTriangle size={18} className="text-shield-dangerRed flex-shrink-0" />`. `<p className="text-sm font-semibold text-shield-foreground">Do NOT delete the messages or content yet — screenshots and evidence are critical for reports and legal action.</p>`.

This warning renders regardless of expanded/collapsed state and is always the first element in this component.

**Collapsible section:**

Header button: `<button onClick={() => setExpanded(!expanded)} className="flex items-center justify-between w-full mt-4 px-4 py-3 rounded-xl border border-shield-border hover:border-shield-shieldPurple/40 transition-colors">`. Left: `<span className="text-sm font-semibold text-shield-foreground">How to Preserve Evidence</span>`. Right: `ChevronDown` rotating via `transform: rotate(${expanded ? 180 : 0}deg)` with `transition: transform 200ms`.

Framer Motion height animation on the content panel.

**Content specification:**

**Step-by-step instructions (platform-agnostic, ordered list):**

Render as a numbered `<ol className="flex flex-col gap-3 mt-4">`. Each step is `<li className="flex gap-2 items-start text-sm text-shield-foreground">` with a number circle on the left.

Steps:

1. "Before taking screenshots, make sure your device has enough storage. Clear space if needed — you may need to capture many screens."
2. "On iPhone: press the Side Button + Volume Up simultaneously. The screenshot appears in the bottom-left corner — tap it to annotate. Find it in Photos → Recents."
3. "On Android: press the Power Button + Volume Down simultaneously. Screenshot saves to Gallery or Photos."
4. "Screenshot the sender's full profile: their username, display name, profile picture, bio, and follower count."
5. "Screenshot every message in the conversation — scroll to the top first, then capture downward. Make sure timestamps are visible in each screenshot."
6. "Screenshot the content itself — the images, videos, posts, or demands — before reporting. Platforms may remove content after a report."
7. "Screenshot any payment receipts, transaction IDs, or confirmation numbers if money was involved."
8. "Back up all screenshots to a cloud service or email them to yourself immediately — do not rely only on your phone."
9. "Write down the date, time, platform, and a brief description of what happened — your own notes can support a report."
10. "Save the screenshots in a folder named with the date — this makes them easier to submit to law enforcement or platforms."

**Platform-specific accordion (iOS and Android tabs):**

Render a tab switcher: two buttons `"iPhone / iOS"` and `"Android"` with active state underline. Active tab's content renders via Framer Motion `AnimatePresence`.

iOS content: 3 additional tips for iOS-specific behavior — iCloud auto-backup, AirDrop to Mac, finding screenshots in Files app.

Android content: 3 additional tips — Google Photos auto-backup, selecting screenshots folder, sharing via Google Drive.

**Output:** Warning always visible. Collapsible by default (except sextortion/deepfake auto-expanded). 10 platform-agnostic evidence steps. iOS/Android tab switcher for platform-specific tips. No evidence preservation instructions assume the user has a laptop.

---

## 6.8 — Save Crisis Plan Feature

**File:** `src/lib/exportPlan.ts` — extend with `saveCrisisPlan()` and `copyCrisisPlan()`

**`generateCrisisPlanText(plan: PlanResponse, scenario: CrisisScenario, severity: string): string` — internal function:**

Section order:

```
Section 1 — Header:
"SHIELD — Crisis Action Plan"
"Generated: [local date/time]"
"Scenario: [scenario display name]"
"Severity: [CRITICAL | HIGH | MODERATE | LOW]"
"This plan was generated on your device. Your responses were not stored."
"─────────────────────────────────────────"

Section 2 — Immediate steps (priority: "immediate"):
"DO IMMEDIATELY:"
Numbered list

Section 3 — Today steps (priority: "today"):
"DO TODAY:"
Numbered list (continuing from immediate numbering)

Section 4 — This Week steps (priority: "this_week"):
"DO THIS WEEK:"
Numbered list (continuing)

Section 5 — Resources:
"SUPPORT & REPORTING RESOURCES:"
Bulleted list: "• [resource.name]: [resource.url]"
Crisis lines always last:
"• 988 Suicide & Crisis Lifeline: https://988lifeline.org | Call or text 988"
"• Crisis Text Line: https://crisistextline.org | Text HOME to 741741"
"─────────────────────────────────────────"

Section 6 — Evidence reminder:
"EVIDENCE NOTE: Do NOT delete messages or content until you have saved screenshots
and filed all reports. See evidence preservation guide in SHIELD for step-by-step
instructions."
"─────────────────────────────────────────"

Section 7 — Disclaimer:
"IMPORTANT: This plan provides guidance only. SHIELD cannot guarantee outcomes
and does not replace law enforcement, emergency services, or professional counseling.
If you are in immediate danger, call 911."
"─────────────────────────────────────────"
```

**`saveCrisisPlan(plan: PlanResponse, scenario: CrisisScenario, severity: string): void`:**

Same Blob/anchor pattern as `saveAsText()` from Phase 5. Filename: `"SHIELD-crisis-plan-${new Date().toISOString().slice(0, 10)}.txt"`.

**`copyCrisisPlan(plan: PlanResponse, scenario: CrisisScenario, severity: string): Promise<boolean>`:**

Same clipboard pattern as `copyToClipboard()` from Phase 5.

**Print functionality:**

Add a `printCrisisPlan(): void` function that calls `window.print()`. CSS print styles are defined in `src/styles/globals.css` inside `@media print { }`:

- `header, footer, nav, .no-print { display: none !important }` — hides nav and chrome.
- `body { background: white; color: black; font-family: serif; }` — readable on paper.
- `a { color: black; text-decoration: underline; }` — URLs legible.
- `a[href]::after { content: " (" attr(href) ")"; font-size: 10px; }` — prints full URLs after link text.
- `main { max-width: 100%; padding: 0; margin: 0; }`.
- `@page { margin: 2cm; }` — standard page margins.

Add a `no-print` CSS class used on the following UI elements that should not appear in a printed plan: Header, Footer, Scan input, the Yes/No triage buttons, the SHIELD navigation.

**`SaveCrisisPlan` component (`src/components/crisis/SaveCrisisPlan.tsx`):**

Props: `plan: PlanResponse`, `scenario: CrisisScenario`, `severity: string`.

Renders four buttons in a responsive flex row (2×2 grid on mobile, 4-across on desktop):

1. `"Save as Text"` — secondary Button sm, `leftIcon={<Download size={14} />}`, calls `saveCrisisPlan()`.
2. `"Copy"` — ghost Button sm, `leftIcon={<Copy size={14} />}`, calls `copyCrisisPlan()`. Shows "Copied! ✓" for 2s on success.
3. `"Print"` — ghost Button sm, `leftIcon={<Printer size={14} />}`, calls `printCrisisPlan()`.
4. `"Screenshot"` — ghost Button sm, `leftIcon={<Camera size={14} />}`, calls `html2canvas(document.getElementById("crisis-plan-content")!, { backgroundColor: "#0F0C29", scale: 2 })` then creates a download link for the resulting PNG. Filename: `"SHIELD-crisis-plan-${date}.png"`. Install `html2canvas` as a runtime dependency (`pnpm add html2canvas`). Import lazily (dynamic `import()`) inside the click handler to avoid adding it to the initial bundle.

The `crisis-plan-content` id must be applied to the wrapper `<div>` in `ActionPlanPage.tsx` that contains `ActionPlan`, `ResourceLinks`, and `EvidenceGuide`.

**Output:** Four export methods. Text download, clipboard copy, browser print, and PNG screenshot all functional. Print CSS hides navigation chrome. Screenshot captures the full plan area.

---

## 6.9 — Crisis Mode Assembly & Test

### `src/pages/CrisisGatewayPage.tsx` — Full Assembly

**Component tree:**

```
<CrisisGatewayPage>
  └─ <Layout>
       └─ <CrisisGateway onSelectScenario={handleSelectScenario} />
```

`handleSelectScenario(scenario: CrisisScenario)`: call `setScenario(scenario)` on the store (which resets all triage fields per Phase 4 spec), then `navigate(/crisis/${scenario})`.

No additional state needed — `CrisisGateway` is self-contained.

---

### `src/pages/TriagePage.tsx` — Full Assembly

**On mount guard:** Use `useEffect` with `[scenario]` dependency. If `scenario` from `useParams()` is not a valid `CrisisScenario` value, call `navigate("/crisis")` immediately. Valid values: `["sextortion","deepfake","money_sent","account_hacked","impersonation","not_sure"]`. Use `Array.includes()` with a typed cast.

**Component tree:**

```
<TriagePage>
  └─ <Layout>
       ├─ scenario heading (derived from display_name)
       └─ <TriageFlow
            scenario={scenario}
            onComplete={handleTriageComplete}
            onBack={() => navigate("/crisis")}
          />
```

`handleTriageComplete(answers: boolean[], severity: string, isMinor: boolean | null)`:

1. Call `setTriageSeverity(severity)` on the store (new Zustand action corresponding to new `triageSeverity` field).
2. Call `setIsMinor(isMinor)` on the store (new Zustand action corresponding to new `isMinor` field).
3. Store triage answers via `addTriageAnswer` are already written question-by-question during the flow — no need to re-write here.
4. Set `scanStatus` to `"loading"` while the plan loads — reuse `setScanStatus` or add a separate `planStatus` field. Use separate: add `planStatus: 'idle' | 'loading' | 'success' | 'error'` and `setPlanStatus` to the Zustand store.
5. Call `generatePlan(scenario, answers, isMinor ?? false)` from `src/lib/api.ts`.
6. On success: call `setActionPlan(plan)`, call `setPlanStatus("success")`, navigate to `/crisis/${scenario}/plan`.
7. On error: call `setPlanStatus("error")`. Render an inline error banner inside `TriagePage`: `"We couldn't generate your plan — showing our best guidance instead."` with a ghost Button `"Try again"` that re-calls `generatePlan()`. On second failure: load from `actionPlanTemplates.json` for the scenario and severity (the static fallback). Call `setActionPlan(fallbackPlan)` and navigate to plan.

**Loading overlay:** While `planStatus === "loading"`, render a full-page overlay above the triage content: `<div className="fixed inset-0 bg-shield-deepNavy/80 backdrop-blur-sm flex flex-col items-center justify-center gap-4 z-50">`. Contents: `<Spinner size="lg" color="cyan" />`, `<p className="text-shield-foreground font-medium">Building your action plan...</p>`, `<p className="text-shield-muted text-sm">This takes about 5 seconds</p>`.

---

### `src/pages/ActionPlanPage.tsx` — Full Assembly

**On mount guard:** If `actionPlan === null` or `activeScenario === null`, navigate to `/crisis` immediately via `useEffect`.

**Component tree:**

```
<ActionPlanPage>
  └─ <Layout>
       ├─ Back link: "← Back to Crisis Help" ghost Button → navigate("/crisis")
       ├─ Page heading: "Your Crisis Action Plan"
       ├─ Scenario + severity pill row
       ├─ <div id="crisis-plan-content">  ← screenshot target
       │    ├─ <ActionPlan plan={actionPlan} scenario={activeScenario} severity={triageSeverity} />
       │    ├─ <ResourceLinks scenario={activeScenario} isMinor={isMinor} planResources={actionPlan.resources} />
       │    └─ <EvidenceGuide scenario={activeScenario} defaultExpanded={isSextortionOrDeepfake} />
       └─ <SaveCrisisPlan plan={actionPlan} scenario={activeScenario} severity={triageSeverity} />
```

Where `isSextortionOrDeepfake = activeScenario === "sextortion" || activeScenario === "deepfake"`.

Scenario + severity pill row: `<div className="flex items-center gap-3 mt-2 mb-6">`. First pill: `<Badge variant={...} label={scenarioDisplayName} />` using verdict-equivalent mapping: `critical → danger`, `high → suspicious`, `moderate → uncertain`, `low → safe`. Second pill: `<Badge variant="uncertain" label={severity.toUpperCase()} size="sm" />` using the actual severity string.

**"Start over" link:** At the very bottom of the page, below `SaveCrisisPlan`: ghost `Button` label `"← Start a New Scenario"` `onClick={() => { resetCrisis(); navigate("/crisis"); }}`. Separated from save buttons by a horizontal `<hr className="border-shield-border my-6" />`.

**New Zustand store fields (additions to Phase 4 spec):**

Add to the store shape in `src/store/shield.ts`:
- `isMinor: boolean | null` — default `null`
- `triageSeverity: "critical" | "high" | "moderate" | "low" | null` — default `null`
- `planStatus: 'idle' | 'loading' | 'success' | 'error'` — default `"idle"`

Add corresponding actions:
- `setIsMinor(isMinor: boolean | null): void`
- `setTriageSeverity(severity: "critical" | "high" | "moderate" | "low"): void`
- `setPlanStatus(status: 'idle' | 'loading' | 'success' | 'error'): void`

Update `resetCrisis()` to also reset `isMinor`, `triageSeverity`, and `planStatus` to their defaults.

---

## Phase 6 — Validation Checklist

Before proceeding to Phase 7, all of the following must pass:

**Data files:**
- `triageFlows.json` loads and parses without errors; all 6 scenarios present; all `skip_if` references resolve to valid `question_id` values within the same scenario
- `actionPlanTemplates.json` loads; all 6 scenarios × 4 severity levels have at least 3 action steps each; all `resource_id` values in steps exist in `resourceLinks.json`

**Crisis Gateway:**
- 6 scenario cards render in responsive grid (3-col desktop, 2-col tablet, 1-col mobile)
- 988 emergency banner is visible on the gateway page at all screen sizes
- Clicking each card sets `activeScenario` in the store and navigates to `/crisis/[scenario]`
- Keyboard navigation between scenario cards works (tab + enter)

**Triage Flow:**
- All 6 scenario paths complete without errors
- Skip logic: in `sextortion`, if `sx_q1 = false` (content not yet shared), verify no questions are skipped (no skip_if on that path); confirm all 5 questions appear
- In `account_hacked`, if `ah_q1 = true` (locked out), verify `ah_q4` (password change question) is skipped
- Back button on question 2+ restores the previous question and removes the last answer; re-answering changes the subsequent path correctly
- Age gate question (`triggers_age_gate: true`) correctly sets `isMinor` in the Zustand store: "Yes" → `true`, "No" → `false`
- Progress indicator reads "Step 1 of [N]" through "Step [N] of [N]" matching `activeQuestions.length`
- Question slide animation: each new question slides in from right, previous exits to left

**Age-gating logic:**
- `sextortion` path, age gate = Yes (under 18): `ResourceLinks` renders Take It Down prominently, StopNCII hidden entirely
- `sextortion` path, age gate = No (18+): StopNCII renders prominently, Take It Down hidden entirely
- `money_sent` path (no age gate): both Take It Down and StopNCII absent (not applicable); no removal tools shown
- `not_sure` path: neither age gate nor removal tools shown (not scenario-relevant)

**Severity calculation:**
- `sextortion`, all Yes answers → `severity === "critical"` via matrix or counting fallback
- `not_sure`, all No answers → `severity === "low"`
- An unmapped combination falls back to counting algorithm and produces correct severity

**Action Plan:**
- `ActionPlan` renders all steps grouped correctly into Immediate / Today / This Week sections
- Steps with `links` show inline resource links that open correctly
- Expanding a step reveals `detail` text via height animation
- Checking all steps triggers the affirmation "All done" state
- `EvidenceGuide` auto-expands for `sextortion` and `deepfake`; collapsed for all other scenarios

**Export:**
- "Save as Text" downloads a `.txt` file with all 7 sections present, correct scenario name and severity, all crisis line URLs
- "Copy" shows "Copied! ✓" for 2 seconds; clipboard contains full plan text
- "Print" opens browser print dialog; navigation chrome hidden via print CSS; URLs printed after link text
- "Screenshot" downloads a `.png` of the `#crisis-plan-content` div; filename includes today's date

**Fallback:**
- Simulate `/api/plan` returning a 500 error → triage page shows inline error banner → clicking "Try again" retries once → second failure loads static template from `actionPlanTemplates.json` → plan page renders with template data

**Navigation guards:**
- Navigating directly to `/crisis/sextortion/plan` without completing triage redirects to `/crisis`
- Navigating to `/crisis/invalid-scenario` redirects to `/crisis`
- "Start a New Scenario" clears all crisis store fields and returns to the gateway

---

**Phase 6 is fully specified. Say "go" or "Phase 7" when ready to proceed to the Chrome Extension implementation.**