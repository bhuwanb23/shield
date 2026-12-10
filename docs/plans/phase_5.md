# 🔍 PHASE 5 — SCAN MODE: Complete Specification

---

## 5.1 — Data Files

### `src/data/scamPatterns.json`

**Structure:** A JSON object with a top-level key `"patterns"` containing an array of pattern objects. Each pattern object has the following fields:

- `id`: string — unique identifier, format `"[category]_[3-digit number]"` e.g. `"phishing_001"`
- `category`: string — one of the 6 scam categories
- `pattern`: string — the matching phrase or token sequence (lowercase, no regex)
- `severity`: `"high" | "medium" | "low"`
- `confidence`: number — 0–100, representing how reliably this pattern alone indicates the category
- `weight`: number — 0.0–1.0, used by the RAG matcher for score contribution
- `description`: string — one sentence describing why this pattern is a signal

**Category breakdown and representative pattern examples (50+ per category, minimum 300 total):**

`phishing` (50 patterns): Signals include credential harvesting language, urgency around account suspension, fake verification requests, impersonation of institutional services, link obfuscation markers. Representative tokens include: `"verify your account immediately"`, `"your account has been suspended"`, `"click here to confirm"`, `"your password will expire"`, `"unusual sign-in activity"`, `"update your payment method"`, `"your session has expired"`, `"one-time verification code"`, `"secure your account now"`, `"login attempt detected"`, shortened URL indicators (`"bit.ly"`, `"tinyurl"`, `"rb.gy"`), institutional impersonation (`"university it department"`, `"financial aid office"`, `"student services alert"`).

`task_job` (50 patterns): Signals include unrealistic pay rates, upfront payment requests, vague job descriptions, reshipping language, gift card payment requests. Representative tokens: `"earn $500 per day"`, `"work from home easy money"`, `"no experience required high pay"`, `"send us a small deposit first"`, `"we will reimburse you"`, `"mystery shopper needed"`, `"package forwarding agent"`, `"$45 per hour entry level"`, `"send gift cards as payment"`, `"immediate start no interview"`, `"telegram job offer"`, `"whatsapp recruitment"`.

`impersonation` (50 patterns): Signals include authority figure spoofing, emergency pressure from family/friends, fake law enforcement, professor/admin impersonation. Representative tokens: `"this is the irs"`, `"federal agent"`, `"your professor asked me to contact you"`, `"this is an emergency"`, `"grandmother scam"` markers, `"your friend is in trouble"`, `"i'm stranded"`, `"wired bail money"`, `"your social security number has been suspended"`.

`qr_quishing` (50 patterns): Signals include QR code context combined with urgency, parking fine QR codes, package delivery QR codes, fake campus QR codes, redirects through QR decode. Representative tokens: `"scan this qr code to avoid a fine"`, `"qr code to claim your prize"`, `"scan to verify your identity"`, `"scan to track your package"`, `"qr payment required"`, combined with URL patterns containing tracking parameters or unusual TLDs.

`investment_crypto` (50 patterns): Signals include guaranteed return language, celebrity endorsement of crypto, pig butchering romance+investment hybrid, pump-and-dump, NFT scam. Representative tokens: `"guaranteed 300% return"`, `"bitcoin giveaway"`, `"elon musk crypto"`, `"limited investment opportunity"`, `"withdraw anytime"`, `"trading bot profits"`, `"seed phrase"` (combined with sharing request), `"connect your wallet"`, `"this coin will 10x"`.

`romance_social` (50 patterns): Signals include love bombing language, long-distance emergency, overly fast attachment, gift request framing, photo request combined with payment. Representative tokens: `"i feel like i've known you forever"`, `"i want to meet you but"`, `"i'm stuck overseas"`, `"my daughter is sick"`, `"send me an itunes card"`, `"i love you already"`, `"can you send me a photo"` combined with payment context, `"we were meant to be together"`.

**Edge-only subset:** Patterns with `severity: "high"` AND `confidence >= 95` are the subset loaded into Cloudflare Workers KV (Phase 3 specification). The JSON file includes all 300+ patterns; the KV population script filters client-side during deploy.

**Output:** Valid JSON. Parseable with `JSON.parse()`. Used by WASM `match_patterns()` as its pattern library (pre-bundled at build time), by the edge KV cache (filtered subset), and by the frontend for display metadata.

---

### `src/data/redFlagPhrases.json`

**Structure:** Top-level key `"red_flags"` containing an array of red flag objects. Each object:

- `id`: string — `"rf_[3-digit number]"`
- `phrase`: string — the display-facing label shown to users (not the detection token)
- `detection_tokens`: `string[]` — 2–5 lowercase tokens that trigger this flag
- `severity`: `"high" | "medium"`
- `category_hint`: `string[]` — which scam categories this flag most commonly appears in
- `user_explanation`: string — one sentence in plain English explaining why this is suspicious, written for a student audience, no jargon
- `icon_name`: string — Lucide icon name to render beside this flag (e.g. `"AlertTriangle"`, `"DollarSign"`, `"Lock"`, `"Link"`, `"Clock"`, `"User"`, `"Smartphone"`)

**100+ red flag phrases — thematic groupings:**

Urgency and pressure (15 flags): "Act within 24 hours", "Limited time offer", "Your account will be deleted", "Respond immediately", "Time-sensitive alert", "Final warning", "Last chance", "Expires tonight", "Emergency verification needed", "Do not delay", "Immediate action required", "Reply before midnight", "Offer closes soon", "Warning: inaction will result in", "Must act now".

Money and payment (20 flags): "Upfront deposit required", "Pay via gift card", "Send Bitcoin to claim", "Wire transfer requested", "Reload Moneygram", "Zelle payment to stranger", "Cash App required", "Refund requires payment first", "Processing fee to receive prize", "Pay to unlock your package", "Investment with guaranteed returns", "Withdraw anytime you want", "Double your money", "No-risk profit", "Send payment to receive job offer", "Reimbursement after you pay first", "Venmo for job training", "Buy gift card and send photo", "Crypto wallet required for job", "Unusual financial request from contact".

Credential harvesting (15 flags): "Enter your password to verify", "Login credentials requested", "Provide your SSN to confirm", "Bank login required", "Two-factor code asked for", "Security question answers requested", "Full account number needed", "Routing number requested", "Verification code sent — share it", "Password reset link from unknown sender", "Card number needed for verification", "Date of birth plus SSN combo", "Mother's maiden name requested", "PIN number requested", "Screenshot of bank account asked for".

Suspicious links (15 flags): "Shortened URL present", "Mismatched domain name", "Unusual TLD (.xyz, .tk, .cc)", "IP address as URL", "Subdomain impersonating institution", "URL with excessive parameters", "Punycode or homograph characters", "HTTP not HTTPS", "URL doesn't match sender's claimed identity", "Multiple URL redirects implied", "Domain registered recently", "Free hosting subdomain", "Typosquatted institution name", "QR code with unknown destination", "Link to Google Form requesting PII".

Sender and identity (20 flags): "No verifiable sender identity", "Contacted on unusual platform", "Claims to be authority figure", "Unsolicited contact from stranger", "Profile too perfect or new", "Contact from unknown international number", "Recruiter with no company email domain", "Claims exclusive connection to user", "Love bombing in first message", "Overly personal from first contact", "Refuses video call", "Photos reverse-search to stock images", "Claims to know user personally but can't verify", "Sender name doesn't match email domain", "Foreign number with local area code prefix", "Says they got your number from a list", "Impersonates official account with slight variation", "No physical address provided", "Uses first name immediately without introduction", "Requests silence or secrecy".

Threat and coercion (15 flags): "Legal threat if no response", "Arrest threatened", "Claims to have compromising material", "Threatens to share images", "Demands silence or else", "Blackmail language", "Says police are coming", "Account deletion threatened", "Lawsuit mentioned", "Deportation threat", "Credit score threat", "Says family will be contacted", "Criminal charges implied", "Demands ransom", "Threatens public exposure".

**Output:** Valid JSON, 100+ entries minimum. `icon_name` values correspond exactly to Lucide icon export names. `user_explanation` language is accessible to a 16–22 year old reader with no security background.

---

### `src/data/resourceLinks.json`

**Structure:** Top-level key `"resources"` containing an array of resource objects:

- `id`: string — `"res_[slug]"` e.g. `"res_take_it_down"`
- `name`: string — display name
- `url`: string — exact verified URL
- `description`: string — one sentence of what this resource does
- `category`: `"removal" | "reporting" | "crisis" | "identity" | "legal" | "platform"`
- `age_gate`: `"minor_only" | "adult_only" | "all_ages" | null`
- `applicable_scenarios`: `CrisisScenario[]` — which crisis paths this resource appears in
- `is_crisis_line`: boolean — true only for 988 and Crisis Text Line
- `platforms`: `string[] | null` — for platform-specific report links, lists the platform names

**Complete resource list (22 entries):**

`res_take_it_down`: Take It Down, `https://takeitdown.ncmec.org`, age_gate: `"minor_only"`, removal, sextortion + deepfake.

`res_stop_ncii`: StopNCII.org, `https://stopncii.org`, age_gate: `"adult_only"`, removal, sextortion + deepfake.

`res_ncmec_tip`: NCMEC CyberTipline, `https://www.cybertipline.org`, all_ages, reporting, sextortion + deepfake + impersonation.

`res_ic3`: FBI Internet Crime Complaint Center, `https://www.ic3.gov`, all_ages, reporting, all scenarios.

`res_ftc_fraud`: FTC ReportFraud, `https://reportfraud.ftc.gov`, all_ages, reporting, money_sent + task_job + impersonation.

`res_ftc_identity`: FTC IdentityTheft.gov, `https://www.identitytheft.gov`, all_ages, identity, account_hacked + money_sent.

`res_988`: 988 Suicide & Crisis Lifeline, `https://988lifeline.org`, all_ages, crisis, sextortion + deepfake + not_sure, is_crisis_line: true.

`res_crisis_text`: Crisis Text Line, `https://www.crisistextline.org`, all_ages, crisis, sextortion + deepfake + not_sure, is_crisis_line: true. Description appends "Text HOME to 741741."

`res_instagram_report`: Instagram Help — Report Content, `https://help.instagram.com/192435014247952`, platform, platforms: ["Instagram"].

`res_snapchat_report`: Snapchat Safety Center — Report, `https://support.snapchat.com/en-US/article/report-safety-concern`, platform, platforms: ["Snapchat"].

`res_discord_report`: Discord Safety — Report, `https://discord.com/safety/360044149451-reporting-abusive-behavior-to-discord`, platform, platforms: ["Discord"].

`res_tiktok_report`: TikTok Safety Center, `https://www.tiktok.com/safety/en/report-content`, platform, platforms: ["TikTok"].

`res_whatsapp_report`: WhatsApp Safety, `https://www.whatsapp.com/legal/updates/security-advisories`, platform, platforms: ["WhatsApp"].

`res_telegram_report`: Telegram Report Spam, `https://telegram.org/faq#q-how-do-i-report-spam`, platform, platforms: ["Telegram"].

`res_twitter_report`: X/Twitter Help — Report, `https://help.twitter.com/en/safety-and-security/report-a-safety-issue`, platform, platforms: ["Twitter", "X"].

`res_google_phishing`: Google Safe Browsing Report, `https://safebrowsing.google.com/safebrowsing/report_phish`, all_ages, reporting, phishing.

`res_consumer_finance`: CFPB Consumer Finance, `https://www.consumerfinance.gov/complaint`, all_ages, legal, money_sent + investment.

`res_better_business`: BBB Scam Tracker, `https://www.bbb.org/scamtracker`, all_ages, reporting, task_job + impersonation.

`res_national_center`: National Center for Victims of Crime, `https://victimsofcrime.org`, all_ages, crisis, all scenarios.

`res_stalkerware`: Coalition Against Stalkerware, `https://stopstalkerware.org`, all_ages, crisis, account_hacked + impersonation.

`res_cyber_civil_rights`: Cyber Civil Rights Initiative, `https://cybercivilrights.org`, all_ages, crisis, sextortion + deepfake.

`res_pacer_court`: PACER — Court record lookup (for legal followup), `https://pacer.uscourts.gov`, all_ages, legal, money_sent.

**Output:** Valid JSON. All URLs verified against the resource database defined in prior phases. No invented URLs. All 22 entries present.

---

## 5.2 — Scan Input Component

**File:** `src/components/scan/ScanInput.tsx`

**Props interface:**

- `onSubmit: (text: string) => void` — called with the PII-stripped text when analysis is triggered
- `isAnalyzing: boolean` — disables all interaction during analysis
- `onClear: () => void` — called when user confirms clear action

**Internal state (React `useState`, not Zustand — input is ephemeral):**

- `rawText: string` — the actual textarea content, unstripped
- `strippedPreview: string | null` — result of WASM `stripPii()`, shown as preview
- `showClearConfirm: boolean` — toggle for clear confirmation UI
- `placeholderIndex: number` — cycles through example placeholder texts
- `charCount: number` — derived from `rawText.length`, not separate state

**Placeholder cycling specification:**

Define an array of 6 example placeholder strings. Each describes a different scam type in first-person student voice:

1. `"Paste any suspicious message here — e.g. \"You've won a $500 Amazon gift card! Click to claim...\""` (phishing)
2. `"e.g. \"Hiring remote workers! $45/hr, no experience needed. Send $50 deposit to start...\""` (task scam)
3. `"e.g. \"This is IRS Agent Miller. You owe $2,400. Pay via iTunes card to avoid arrest.\""` (impersonation)
4. `"e.g. \"Scan this QR code to verify your campus parking permit or face a $150 fine.\""` (quishing)
5. `"e.g. \"I know I just met you but I feel like we were meant to be. Can you invest with me?\""` (romance/investment)
6. `"e.g. \"Paste the text of any email, DM, SMS, or QR decode result.\""` (generic)

Cycling logic: Use `setInterval` with 4000ms delay inside a `useEffect`. On each tick, increment `placeholderIndex` modulo 6. The placeholder text changes with a CSS `transition: opacity 300ms` fade — set opacity to 0, update text, then fade back to 1. Clear the interval on component unmount.

**Textarea specification:**

Native `<textarea>` element. `rows={1}` as initial. Auto-resize: `useEffect` on `rawText` change that sets `element.style.height = "auto"` then `element.style.height = element.scrollHeight + "px"`. Max height CSS `max-h-64 overflow-y-auto`. Classes: `w-full bg-shield-surface/50 border border-shield-border rounded-2xl px-4 py-3 text-shield-foreground placeholder-shield-muted resize-none transition-all duration-200 focus:outline-none focus:border-shield-shieldPurple focus:ring-2 focus:ring-shield-shieldPurple/30 font-mono text-sm leading-relaxed`.

`onChange` handler: update `rawText`. If `rawText.length > 2000`, clamp at 2000 and do not update (the last character past the limit is silently dropped). Trigger PII strip preview: call `useWasmEngine().stripPii(rawText)` and store result in `strippedPreview`. If WASM not ready, `strippedPreview` remains `null`.

`onKeyDown` handler: if `event.key === "Enter"` and `event.ctrlKey` (or `event.metaKey` for Mac) → call submit handler if conditions met. Prevent default to avoid newline insertion on submit.

**Character counter specification:**

`<div className="flex justify-end">` containing `<span className={cn("text-xs transition-colors", charCount > 1800 ? "text-shield-warningAmber" : charCount === 2000 ? "text-shield-dangerRed" : "text-shield-muted")}>{charCount} / 2000</span>`. The color shifts to amber above 1800 and red at the limit. The number updates live on every keystroke.

**Paste from Clipboard button specification:**

A ghost `Button` with `leftIcon={<ClipboardPaste size={14} />}` and label `"Paste"`. On click: call `navigator.clipboard.readText()` — if granted, set `rawText` to the clipboard content (clamped to 2000 chars) and trigger PII preview. If `navigator.clipboard` is undefined (HTTP or Firefox restriction) or permission denied, show a one-time inline notice: `"Paste manually with Ctrl+V / ⌘+V"` as a `<span>` that auto-dismisses after 3 seconds. Do not throw an error or crash.

**PII Strip Preview specification:**

Renders only when `strippedPreview !== null` AND `strippedPreview !== rawText` (i.e., something was actually stripped).

A `<Card padding="sm" glow="none">` with label `"Privacy Preview"` in `text-xs text-shield-muted uppercase tracking-wide`. Below the label, two side-by-side `<span>` elements per replaced token: the original token crossed out in `line-through text-shield-muted` and the replacement token (e.g. `[EMAIL]`) in `text-shield-cyberCyan font-mono text-xs`. Only show up to 4 replacement examples to avoid overwhelming the UI; if more than 4 were replaced, append `"and N more tokens anonymized"`.

Add a one-line notice: `"This anonymized version is what SHIELD analyzes — your original is never sent."` in `text-xs text-shield-muted`.

**Clear button specification:**

A `ghost` `Button` with `leftIcon={<X size={14} />}` and label `"Clear"`. On first click: set `showClearConfirm: true` and render an inline confirm row: `"Clear everything?"` with `"Yes, clear"` (danger Button, sm) and `"Cancel"` (ghost Button, sm). If the user does not interact within 5 seconds, auto-cancel and reset `showClearConfirm: false`. On confirm: reset `rawText`, `strippedPreview`, `showClearConfirm` and call `onClear()` prop. The 5-second auto-cancel uses `setTimeout` cleared on unmount.

**Analyze button specification:**

A `primary` `Button`, size `lg`, full-width (`w-full`), `leftIcon={<Shield size={18} />}`, label `"Analyze"`. `isLoading={isAnalyzing}`. `disabled` when: `rawText.trim().length < 20` OR `isAnalyzing`. When disabled due to character count, show a tooltip: `"Enter at least 20 characters to analyze"`. When `isLoading`, apply `animate-pulse-glow` class to the button.

`onClick` handler: call `onSubmit(strippedPreview ?? rawText.trim())`. The PII-stripped version is submitted if available; raw text if WASM is not ready. This is documented clearly in the component: stripping happens client-side before any network call.

**Keyboard shortcut label:** Below the Analyze button, render `<p className="text-xs text-center text-shield-muted mt-1">Ctrl+Enter to analyze</p>`. Hidden on mobile viewports (`hidden sm:block`).

**Output:** Textarea auto-resizes. Placeholder cycles with fade. Paste works. PII preview appears when tokens are stripped. Character counter color-shifts. Clear requires confirmation. Analyze is disabled below 20 chars. Ctrl+Enter submits.

---

## 5.3 — 3-Layer Analysis Orchestrator

**File:** `src/hooks/useAnalyze.ts`

**Purpose:** Coordinates the three analysis layers in the correct sequence, enables progressive rendering, merges scores, applies uncertainty logic, and writes the final result to the Zustand store.

**Return type (exported as `UseAnalyzeReturn`):**

```
{
  layer1Result: Layer1Result | null
  layer3Result: Layer3Result | null
  layer2Result: LLMResult | null
  finalResult: AnalyzeResponse | null
  phase: AnalysisPhase
  error: ShieldError | null
  analyze: (text: string) => Promise<void>
  reset: () => void
}
```

Where `AnalysisPhase` is `"idle" | "stripping" | "local_analysis" | "api_call" | "merging" | "complete" | "error"`.

Where `LLMResult` is `{ score: number; explanation: string; scam_category: string | null; red_flags: string[]; action_steps: string[]; source: "llm_gpt4o" }`.

**`analyze(text: string)` function — full execution specification:**

**Step 1 — Phase: `"stripping"`**

Set phase to `"stripping"`. The text passed into this function is already PII-stripped by the input component. Set `layer1Result`, `layer3Result`, `layer2Result`, `finalResult`, `error` to `null`.

**Step 2 — Phase: `"local_analysis"`**

Set phase to `"local_analysis"`. Fire Layer 1 and Layer 3 simultaneously (they are independent WASM calls). Use `Promise.allSettled([classifyText(text), matchPatterns(text)])`. Do not use `Promise.all` — if one WASM call fails, the other must still return.

Inspect results:

- If Layer 1 (`classifyText`) fulfills: set `layer1Result` to the result. Store Layer 1 score for merging.
- If Layer 1 rejects or WASM unavailable: `layer1Result` remains `null`. Layer 1 score for merging = `null`.
- If Layer 3 (`matchPatterns`) fulfills: set `layer3Result`. Store Layer 3 score.
- If Layer 3 rejects: `layer3Result` remains `null`. Layer 3 score = `null`.

Both `layer1Result` and `layer3Result` being available triggers immediate partial UI rendering (the calling component renders them while Layer 2 is pending).

**Step 3 — Phase: `"api_call"`**

Set phase to `"api_call"`. Call `analyzeText(text)` from `src/lib/api.ts`. This call sends the PII-stripped text to `POST /api/analyze` → Cloudflare edge → Fly.io backend → GPT-4o. Expect ~600–1200ms latency.

The backend `AnalyzeResponse` contains the LLM-computed score, the explanation, red flags array, and action steps. Extract: `layer2Score = response.score` (this is the LLM score alone, not the final weighted score — the backend sends its LLM score in the `source_layers` breakdown).

**Important:** The backend's `response.score` is the LLM-only score (Layer 2). The final weighted score is computed client-side in Step 4, not by the backend. The backend also returns `source_layers` as an array of contributing layer identifiers. If the edge pre-screened via KV cache, `source_layers` will contain `"edge_cache"` and the score will be `95`.

Set `layer2Result` to: `{ score: response.score, explanation: response.explanation, scam_category: response.scam_category, red_flags: response.red_flags, action_steps: response.action_steps, source: "llm_gpt4o" }`.

If the API call throws a `ShieldError`, set `error` to the `ShieldError` and set phase to `"error"`. Do not abandon — if Layer 1 and Layer 3 results are available, continue to Step 4 with API-only fallback score of `50` for Layer 2 component and confidence reduced accordingly.

**Step 4 — Phase: `"merging"`**

Set phase to `"merging"`.

**Score merging logic:**

Collect available scores: `s1 = layer1Result?.score ?? null`, `s3 = layer3Result?.score ?? null`, `s2 = layer2Result?.score ?? null`.

**Case A — All three available:** `final_score = (s1 * 0.40) + (s2 * 0.30) + (s3 * 0.30)`. Confidence starts at `100`.

**Case B — Layer 1 unavailable (WASM failed), Layers 2 and 3 available:** `final_score = (s2 * 0.50) + (s3 * 0.50)`. Confidence starts at `80` (capped due to missing ML layer).

**Case C — Layer 3 unavailable, Layers 1 and 2 available:** `final_score = (s1 * 0.57) + (s2 * 0.43)`. Confidence starts at `85`.

**Case D — Only Layer 2 available (both WASM layers failed):** `final_score = s2`. Confidence starts at `65`. `source_layers` contains only `["llm_gpt4o"]`.

**Case E — Edge cache hit (`source_layers` contains `"edge_cache"`):** `final_score = 95`. Confidence = `95`. All weights irrelevant. Set `verdict = "danger"`.

**Uncertainty check:** After computing `final_score`, compute the spread between the highest and lowest available scores. If all three are available: `spread = Math.max(s1, s2, s3) - Math.min(s1, s2, s3)`. If `spread > 30`, set `verdict = "uncertain"` regardless of `final_score`. Reduce confidence by 15 points.

**Verdict thresholds (applied only if not `uncertain`):** 0–34 → `"safe"`, 35–69 → `"suspicious"`, 70–100 → `"danger"`.

**Confidence final calculation:** Round to nearest integer. Clamp to `[0, 100]`.

**Step 5 — Phase: `"complete"`**

Construct the final `AnalyzeResponse` object combining: computed `score` (rounded integer), computed `verdict`, computed `confidence`, `scam_category` from Layer 2 result (or `null`), `explanation` from Layer 2 result (or the circuit-breaker static fallback), `red_flags` from Layer 2 result merged with Layer 3 `matched_patterns` display names (deduplicated), `action_steps` from Layer 2 result, `source_layers` array listing all layers that contributed.

Write to Zustand store: call `setScanResult(finalResult)`. Set `finalResult` local state. Set phase to `"complete"`.

**`reset()` function:** Resets all local state to initial values and calls `clearScan()` on the Zustand store.

**Output:** Hook is callable from `ScanPage`. Phase transitions drive progressive UI rendering. Final result is in both local hook state and Zustand store (enabling cross-component access). All 5 cases handled. Uncertainty state correctly triggers when layer spread exceeds 30.

---

## 5.4 — Verdict Display Component

**File:** `src/components/scan/VerdictDisplay.tsx`

**Props interface:**

- `verdict: "safe" | "suspicious" | "danger" | "uncertain"`
- `score: number` — 0–100
- `confidence: number` — 0–100
- `scamCategory: string | null`
- `sourceLayers: string[]`
- `isPartial: boolean` — true when Layer 2 is still loading (Layers 1+3 available)

**Framer Motion animation specification:**

The entire `VerdictDisplay` card mounts with `initial={{ opacity: 0, y: 24 }}`, `animate={{ opacity: 1, y: 0 }}`, `transition={{ duration: 0.35, ease: "easeOut" }}`. This is the "slides up from bottom" behavior.

When `verdict` changes (from partial to final), re-animate with `key={verdict}` on the motion div — React will unmount and remount the component, triggering the entry animation again.

**Score count-up animation specification:**

Use Framer Motion's `useMotionValue` and `useTransform` to animate the score number. On mount (or on `score` prop change): animate from `0` to the target `score` over `600ms` using `easeOut` curve. Convert the motion value to a displayed integer via `Math.round()`. Render as `<span className="text-6xl font-bold tabular-nums">{displayedScore}</span>`.

**Visual specification per verdict:**

`safe` (score 0–34): Card wrapper with `glow="green"`. Background tint: `bg-shield-safeGreen/5`. Primary icon: a filled shield icon in `text-shield-safeGreen` at size 48. Verdict label: `"SAFE"` in `text-shield-safeGreen font-black text-2xl tracking-widest uppercase`. Tagline: `"No significant threats detected"` in `text-shield-muted text-sm`. Score color: `text-shield-safeGreen`. `Badge variant="safe"`.

`suspicious` (score 35–69): Card wrapper with `glow="none"` and manual `border-shield-warningAmber/50`. Background tint: `bg-shield-warningAmber/5`. Icon: half-filled shield (render a standard Lucide `ShieldAlert`) in `text-shield-warningAmber` size 48. Verdict label: `"SUSPICIOUS"` in `text-shield-warningAmber`. Tagline: `"Proceed with caution"`. Score color: `text-shield-warningAmber`. `Badge variant="suspicious"`.

`danger` (score 70–100): Card wrapper with `glow="red"`. Background tint: `bg-shield-dangerRed/5`. Icon: Lucide `ShieldX` in `text-shield-dangerRed` size 48 with `animate-pulse` applied to the icon wrapper. Verdict label: `"DANGER"` in `text-shield-dangerRed font-black`. A second `animate-pulse` ring: `<div className="absolute inset-0 rounded-2xl border-2 border-shield-dangerRed/40 animate-ping" />` (positioned absolutely inside the card). Tagline: `"High risk — take action"`. Score color: `text-shield-dangerRed`. `Badge variant="danger"`.

`uncertain`: Card wrapper with `glow="purple"`. Icon: Lucide `ShieldQuestion` in `text-shield-electricViolet` size 48. Verdict label: `"UNCERTAIN"` in `text-shield-electricViolet`. Tagline: `"Analysis layers disagree — treat as suspicious"`. Score color: `text-shield-muted`. `Badge variant="uncertain"`. Additional notice below tagline: `"Treat this with caution while we determine the risk level."` in `text-xs text-shield-muted`.

**Partial state display:** When `isPartial: true`, render a `Spinner size="sm" color="cyan"` beside the verdict label and append `"(updating...)"` in `text-xs text-shield-muted`. Once `isPartial` becomes `false`, the spinner and text disappear with a 200ms fade-out.

**Scam category pill:** When `scamCategory` is not `null`, render a small pill below the tagline. Display name map: `phishing → "Phishing"`, `task_job → "Task / Job Scam"`, `impersonation → "Impersonation"`, `qr_quishing → "QR Code Scam"`, `investment_crypto → "Investment / Crypto"`, `romance_social → "Romance Scam"`. Pill styling: `bg-shield-border text-shield-foreground text-xs px-3 py-1 rounded-full border border-shield-border`.

**Source layers attribution:** At the bottom of the card, render `<p className="text-[10px] text-shield-muted">Analysis by: {sourceLayers.join(" · ")}</p>`.

**Output:** Animated card appears on result. Score counts up. Verdict-specific colors, icons, and animations render correctly. Partial state shows spinner. Danger state pulses.

---

## 5.5 — Confidence Meter Component

**File:** `src/components/scan/ConfidenceMeter.tsx`

**Props interface:**

- `confidence: number` — 0–100
- `isPartial: boolean`
- `sourceLayers: string[]`

**Arc gauge specification:**

Render an SVG arc gauge. The gauge is a semicircle (180°). SVG viewBox: `"0 0 200 110"`. Center point: `(100, 100)`. Radius: `80`. Stroke width: `12`.

Track arc: a `<path>` element drawing a semicircle from left to right using the SVG arc command. Color: `rgba(255,255,255,0.08)`.

Fill arc: a second `<path>` with `stroke-dasharray` calculated from the confidence value. Total arc length for a semicircle of radius 80 = `π × 80 ≈ 251.33`. Fill length = `(confidence / 100) * 251.33`. `stroke-dashoffset` starts at `251.33` and animates to `251.33 - fillLength` over 800ms using Framer Motion's `animate` on the SVG path's `strokeDashoffset` property. Stroke color: `url(#conf-gradient)` — define a `<linearGradient id="conf-gradient">` from `#4F46E5` (shieldPurple) to `#06B6D4` (cyberCyan).

Confidence number displayed inside the arc: centered text at `(100, 95)`, `text-anchor="middle"`, value `"${confidence}%"` with count-up animation matching the arc fill. Font size `28`, font weight `700`, fill `#F8FAFC`.

Below the number, centered text at `(100, 108)`: `"confidence"` in font size `10`, fill `#64748B`.

**Low confidence caveat:** When `confidence < 40`: render below the SVG gauge a `<Card padding="sm">` with Lucide `AlertCircle` icon in `text-shield-warningAmber` and text `"Low confidence — this result should be treated cautiously. Consider additional verification."` in `text-xs text-shield-muted`.

**Tooltip for "What does confidence mean?":**

A `<Tooltip>` wrapping a `<button>` with `HelpCircle` icon (Lucide, size 14). Tooltip content: `"Confidence reflects how much our 3 analysis layers agree. High confidence means all layers reached similar conclusions. Low confidence means they disagreed."`. Side: `"bottom"`.

**Partial state:** When `isPartial: true`, render the gauge with current available confidence and append `" (updating)"` in `text-[10px] text-shield-muted` below the gauge.

**Output:** Animated SVG arc gauge. Count-up animation. Gradient fill. Low confidence caveat displays below 40. Tooltip explains confidence semantics.

---

## 5.6 — Red Flags List Component

**File:** `src/components/scan/RedFlagsList.tsx`

**Props interface:**

- `redFlags: string[]` — array of red flag labels (from `AnalyzeResponse.red_flags`)
- `isPartial: boolean`

**Staggered animation specification:**

Wrap the list in a Framer Motion `<motion.ul>`. Each `<motion.li>` has: `initial={{ opacity: 0, x: -12 }}`, `animate={{ opacity: 1, x: 0 }}`, `transition={{ delay: index * 0.05, duration: 0.2, ease: "easeOut" }}`. The 50ms stagger per item is achieved via `delay: index * 0.05`.

**Flag lookup:** For each `flag: string` in `redFlags`, search `redFlagPhrases.json` by matching `flag` against the `phrase` field (case-insensitive). If a match is found, use the `severity`, `icon_name`, and `user_explanation` from the JSON. If no match found (LLM returned a custom red flag not in the JSON), default to: severity `"medium"`, icon `"AlertTriangle"`, explanation `"This element is unusual and warrants caution."`.

**List item specification per flag:**

Container: `flex items-start gap-3 p-3 rounded-xl border`. Border and background color based on severity: `high → border-shield-dangerRed/30 bg-shield-dangerRed/5`, `medium → border-shield-warningAmber/30 bg-shield-warningAmber/5`.

Left: Lucide icon resolved from `icon_name` string. Icon color: `high → text-shield-dangerRed`, `medium → text-shield-warningAmber`. Size: 16.

Center: `<div className="flex flex-col gap-0.5">`. Top: `<span className="text-sm font-medium text-shield-foreground">{flag}</span>`. Below: `<span className="text-xs text-shield-muted">{user_explanation}</span>`. The explanation is always visible — no expand/collapse needed. The spec item in the checklist mentioned a tooltip but inline text is more accessible and faster to read.

Right: `<Badge variant={severity === "high" ? "danger" : "suspicious"} size="sm" label={severity === "high" ? "HIGH" : "MED"} showDot={false} />`.

**Empty state:** When `redFlags.length === 0` AND `isPartial === false`, render a single row: `<div className="flex items-center gap-2 text-shield-safeGreen"><CheckCircle size={18} /><span className="text-sm font-medium">No specific red flags detected</span></div>` inside a `border-shield-safeGreen/30 bg-shield-safeGreen/5 rounded-xl p-3`.

**Partial state:** When `isPartial: true` and `redFlags.length === 0`: render a skeleton row — a `animate-shimmer` placeholder bar `h-10 rounded-xl bg-white/5`.

**Section header:** Above the list, render `<h3 className="text-sm font-semibold text-shield-foreground uppercase tracking-wide mb-3">Red Flags <span className="text-shield-muted font-normal normal-case tracking-normal">({redFlags.length})</span></h3>`.

**Output:** Flags animate in with stagger. Severity-coded colors. Explanations always visible. Empty state renders when no flags. Skeleton shows during partial load.

---

## 5.7 — Explanation Panel Component

**File:** `src/components/scan/ExplanationPanel.tsx`

**Props interface:**

- `explanation: string | null`
- `isLoading: boolean` — true while Layer 2 API call is in progress
- `layer1Result: Layer1Result | null`
- `layer3Result: Layer3Result | null`
- `layer2Result: LLMResult | null`
- `finalScore: number | null`

**Skeleton loading state specification:**

When `isLoading: true`: render a `<Card padding="md">` containing:

Header: `"AI Explanation"` label in `text-xs text-shield-muted uppercase tracking-wide` followed by a `<Spinner size="xs" color="cyan" />` inline on the same row with label `"Analyzing with GPT-4o..."`.

If `layer1Result` or `layer3Result` is non-null, show an inline partial result section: `"Initial scan complete — waiting for full explanation"` in `text-xs text-shield-muted`. Show the Layer 1 label and score as `"ML Model: ${layer1Result.score}/100"` and Layer 3 as `"Pattern Match: ${layer3Result.score}/100"` in small monospace chips.

Three shimmer placeholder bars: `h-4 w-full`, `h-4 w-5/6`, `h-4 w-4/5`, each with `animate-shimmer bg-white/5 rounded`.

**Explanation display state specification:**

When `isLoading: false` and `explanation` is non-null: render `<Card padding="md">`.

Header: `"What SHIELD Found"` in `text-sm font-semibold text-shield-foreground`.

Body: `<p className="text-sm text-shield-foreground leading-relaxed mt-2">{explanation}</p>`. Rendered as a prose paragraph — not a bullet list. The explanation from GPT-4o is a plain English narrative. No markdown rendering is needed; the backend instructions specify the LLM returns plain text in the explanation field.

**Expandable Technical Details section:**

Below the explanation, a disclosure triangle button: `<button onClick={() => setShowTech(!showTech)} className="flex items-center gap-1 text-xs text-shield-muted hover:text-shield-foreground mt-3 transition-colors">`. Label: `"Technical Details"` with a `ChevronDown` icon that rotates 180° when expanded (CSS `transition: transform 200ms`).

When expanded (Framer Motion `AnimatePresence` + height animation `initial={{ height: 0, opacity: 0 }}` → `animate={{ height: "auto", opacity: 1 }}`): render a `<dl>` with term/value pairs:

- Layer 1 (ML Model): `${layer1Result?.score ?? "N/A"} / 100 — ${layer1Result?.label ?? "unavailable"}`
- Layer 2 (GPT-4o): `${layer2Result?.score ?? "N/A"} / 100`
- Layer 3 (Pattern Match): `${layer3Result?.score ?? "N/A"} / 100`
- Final Weighted Score: `${finalScore ?? "N/A"} / 100`
- Weights Used: Rendered based on which layers were available (Case A through E from Section 5.3)

All values in `font-mono text-xs text-shield-muted`.

**Output:** Skeleton shows during Layer 2 load with Layer 1+3 partial data visible. Explanation renders as prose. Technical details are hidden by default and expandable. All transitions are animated.

---

## 5.8 — Action Steps Component

**File:** `src/components/scan/ActionSteps.tsx`

**Props interface:**

- `steps: string[]`
- `verdict: "safe" | "suspicious" | "danger" | "uncertain"`
- `scamCategory: string | null`
- `onCrisisClick: () => void`

**Crisis bridge banner (conditional — danger only):**

When `verdict === "danger"`: before the step list, render a full-width `<Card glow="red" padding="sm">` with `ShieldAlert` icon and text `"This looks serious — get immediate crisis guidance"` on the left and a danger `Button` size `sm` label `"Get Crisis Help"` `onClick={onCrisisClick}` on the right. This is a bridge to Crisis Mode (see also Section 5.9 for the standalone CrisisBridge component below the step list).

**Step list specification:**

`<ol className="flex flex-col gap-3 mt-4">`. Each step rendered as `<li className="flex gap-3 items-start">`.

Left: step number circle — `<div className="flex-shrink-0 w-7 h-7 rounded-full bg-shield-shieldPurple/20 border border-shield-shieldPurple/40 flex items-center justify-center text-xs font-bold text-shield-shieldPurple">{index + 1}</div>`.

Center: `<div className="flex flex-col gap-1">`. Top line: `<span className="text-sm text-shield-foreground">{step}</span>`. No checkbox stored to backend. Render a purely visual checkbox: `<input type="checkbox" className="sr-only" id={`step-${index}`} />` with a custom `<label htmlFor={`step-${index}`} className="...">` that shows an unchecked/checked appearance via CSS `:checked` pseudo-selector. When checked, the step text gains `line-through opacity-50`. This state is local to the component (`useState<Set<number>>`) and resets when the component unmounts.

**Conditional FTC step injection:**

When `verdict === "danger"` and no step in the `steps` array already contains the substring `"ftc"` or `"reportfraud"` (case-insensitive): append an additional step at the end: `"Report this scam to the FTC at reportfraud.ftc.gov — takes 5 minutes and helps protect others"`. This step renders with the same style but includes an external link icon after the URL.

**Conditional task_job steps:**

When `scamCategory === "task_job"`: check if any step mentions blocking/reporting the sender. If not, append: `"Block the sender immediately on the platform they used to contact you"` and `"Search the company name + 'scam' or 'review' before any further contact"`.

**Step count header:** `<h3>Your Action Plan <span>({steps.length} steps)</span></h3>` above the list.

**Output:** Steps render as ordered list. Visual checkboxes function locally. Danger verdict banner shows. FTC step appended when missing. Task scam specific steps added when category matches.

---

## 5.9 — Crisis Bridge Component

**File:** `src/components/scan/CrisisBridge.tsx`

**Props interface:**

- `verdict: "safe" | "suspicious" | "danger" | "uncertain"`
- `scamCategory: string | null`
- `onCrisisNavigate: (scenario: CrisisScenario | null) => void`

**Render condition:** Only renders when `verdict === "danger"` or `verdict === "uncertain"`. For `suspicious`, the component renders `null`.

**Category-to-scenario mapping:**

When `scamCategory` is non-null, pre-select the most relevant crisis scenario:

- `phishing` → `"account_hacked"`
- `task_job` → `"money_sent"`
- `impersonation` → `"impersonation"`
- `qr_quishing` → `"account_hacked"`
- `investment_crypto` → `"money_sent"`
- `romance_social` → `"not_sure"`
- `null` → `null` (no pre-selection, user chooses on crisis gateway)

**Visual specification:**

A `<Card padding="lg" glow="purple">` with a gradient left border: `border-l-4 border-l-shield-electricViolet`.

Row 1: `<div className="flex items-center gap-2 mb-3"><HeartHandshake size={20} className="text-shield-supportTeal" /><h3 className="text-sm font-semibold text-shield-foreground">Need more support?</h3></div>`.

Row 2: `<p className="text-sm text-shield-muted mb-4">Our step-by-step crisis guide gives you a personalized action plan — private, free, and built for students.</p>`.

Row 3: Full-width primary `Button` size `lg` label `"Get Crisis Help →"` `onClick={() => onCrisisNavigate(mappedScenario)}`.

Row 4 (always visible, below button): `<div className="flex flex-col sm:flex-row gap-2 justify-center mt-4 pt-4 border-t border-shield-border">`. Two items:

Item 1: `<a href="https://988lifeline.org" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-sm text-shield-supportTeal hover:underline"><Phone size={14} />988 Suicide & Crisis Lifeline</a>`.

Item 2: `<a href="https://crisistextline.org" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-sm text-shield-supportTeal hover:underline"><MessageSquare size={14} />Text HOME to 741741</a>`.

**Output:** Bridge only renders for danger/uncertain. Maps category to scenario. Crisis lines always visible in this component. Navigate button passes pre-selected scenario to parent.

---

## 5.10 — Save Plan Feature

**File:** `src/lib/exportPlan.ts`

**Purpose:** Generates a downloadable plain text report and a clipboard copy. Entirely client-side. No server communication. No PII transmitted.

**`generateReportText(result: AnalyzeResponse): string` — internal function:**

Builds a string in this exact section order:

```
Section 1 — Header:
"SHIELD — Student Safety Report"
"Generated: [local date/time formatted as: Wednesday, December 10, 2026 at 3:45 PM]"
"This report was created on your device. It was not sent to any server."
"─────────────────────────────────────────"

Section 2 — Verdict:
"VERDICT: [SAFE | SUSPICIOUS | DANGER | UNCERTAIN]"
"Risk Score: [score] / 100"
"Confidence: [confidence]%"
"Scam Category: [scam_category ?? "Not classified"]"
"─────────────────────────────────────────"

Section 3 — What SHIELD Found:
"WHAT SHIELD FOUND"
"[explanation text]"
"─────────────────────────────────────────"

Section 4 — Red Flags:
"RED FLAGS ([count]):"
Numbered list: "1. [flag]"
If empty: "No specific red flags detected."
"─────────────────────────────────────────"

Section 5 — Action Steps:
"YOUR ACTION PLAN:"
Numbered list: "1. [step]"
"─────────────────────────────────────────"

Section 6 — Resources:
"HELPFUL RESOURCES:"
"• FTC ReportFraud: https://reportfraud.ftc.gov"
"• FBI IC3: https://www.ic3.gov"
"• 988 Lifeline: https://988lifeline.org"
"• Crisis Text Line: Text HOME to 741741"
"─────────────────────────────────────────"

Section 7 — Disclaimer:
"IMPORTANT: SHIELD cannot guarantee detection of all scams. This report is for"
"informational purposes only and does not replace law enforcement, emergency"
"services, or professional counseling."
"─────────────────────────────────────────"
```

The local date/time is generated using `new Date().toLocaleString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })`. This is local time — never UTC — because the report is personal to the user.

**`saveAsText(result: AnalyzeResponse): void`:**

Call `generateReportText(result)` to get the string. Create `new Blob([reportText], { type: "text/plain;charset=utf-8" })`. Create an `<a>` element via `document.createElement("a")`. Set `href` to `URL.createObjectURL(blob)`. Set `download` to `"SHIELD-report-${new Date().toISOString().slice(0, 10)}.txt"` (e.g. `SHIELD-report-2026-12-10.txt`). Append to `document.body`, call `.click()`, then remove from body and call `URL.revokeObjectURL(href)`.

**`copyToClipboard(result: AnalyzeResponse): Promise<boolean>`:**

Call `generateReportText(result)`. Attempt `navigator.clipboard.writeText(reportText)`. On success return `true`. On failure (permission denied, HTTP context) return `false`. The calling component shows `"Copied!"` or `"Copy failed — use Save instead"` based on the return value.

**Component integration (`src/components/scan/SavePlan.tsx`):**

A small component that receives `result: AnalyzeResponse`. Renders two buttons in a flex row: `"Save as Text"` (secondary Button, `leftIcon={<Download size={14} />}`) and `"Copy"` (ghost Button, `leftIcon={<Copy size={14} />}`). Both sized `sm`.

After copy success, the Copy button label changes to `"Copied! ✓"` for 2 seconds (local `useState<boolean>` for `copied` flag with a `setTimeout` reset), then reverts.

**Output:** Clicking "Save as Text" triggers browser download of a `.txt` file. File contains a readable, structured report. No server call. No PII leaves device beyond what was already sent to the API. Copy-to-clipboard works as a fallback.

---

## 5.11 — Scan Page Assembly

**File:** `src/pages/ScanPage.tsx`

**Complete page structure:**

**State and hooks wiring:**

Import and call `useShieldStore` — destructure: `inputText`, `scanResult`, `scanStatus`, `scanError`, `setInputText`, `clearScan`, `activeMode`.

Import and call `useAnalyze` — destructure: `layer1Result`, `layer3Result`, `layer2Result`, `finalResult`, `phase`, `error`, `analyze`, `reset`.

Import and call `useWasmEngine` — destructure: `isReady` as `wasmReady`.

Define `isAnalyzing: boolean = phase === "api_call" || phase === "local_analysis" || phase === "stripping" || phase === "merging"`.

Define `isPartial: boolean = (layer1Result !== null || layer3Result !== null) && layer2Result === null`.

Define `hasResult: boolean = finalResult !== null || isPartial`.

**Desktop layout (two-column, `lg:grid lg:grid-cols-2 lg:gap-8`):**

Left column (`lg:sticky lg:top-24 lg:self-start`):

Row 1: Page header — `<h1 className="text-2xl font-bold text-shield-foreground">Scan for Scams</h1>` and `<p className="text-shield-muted text-sm mt-1">Paste any message, link, or QR code text. Your input is anonymized before analysis.</p>`.

Row 2: `<ScanInput onSubmit={handleSubmit} isAnalyzing={isAnalyzing} onClear={handleClear} />`.

Row 3 (renders when `hasResult && finalResult`): `<SavePlan result={finalResult} />`.

Right column:

When `!hasResult` and `phase === "idle"`: render an empty state — a `<Card padding="lg" glow="none">` with `ScanSearch` Lucide icon (48px, `text-shield-border`), heading `"Your results will appear here"`, subtext `"Paste anything suspicious on the left to begin."`. This prevents layout shift and communicates affordance.

When `hasResult`: render the results stack in this vertical order:

1. `<VerdictDisplay verdict={...} score={...} confidence={...} scamCategory={...} sourceLayers={...} isPartial={isPartial} />`
2. `<ConfidenceMeter confidence={finalResult?.confidence ?? layer1Result?.confidence ?? 0} isPartial={isPartial} sourceLayers={...} />`
3. `<ExplanationPanel explanation={finalResult?.explanation ?? null} isLoading={phase === "api_call"} layer1Result={layer1Result} layer3Result={layer3Result} layer2Result={layer2Result} finalScore={finalResult?.score ?? null} />`
4. `<RedFlagsList redFlags={finalResult?.red_flags ?? []} isPartial={isPartial} />`
5. `<ActionSteps steps={finalResult?.action_steps ?? []} verdict={finalResult?.verdict ?? "uncertain"} scamCategory={finalResult?.scam_category ?? null} onCrisisClick={handleCrisisNavigate} />`
6. When `finalResult?.verdict === "danger" || finalResult?.verdict === "uncertain"`: `<CrisisBridge verdict={finalResult.verdict} scamCategory={finalResult.scam_category} onCrisisNavigate={handleCrisisNavigate} />`

**Mobile layout (single column, `flex flex-col gap-6`):**

Same components, same order, full width. After analysis completes (`phase === "complete"`), call `resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })` where `resultRef` is a `useRef<HTMLDivElement>` attached to the right column / results container. This smooth-scrolls to the results on mobile after analysis.

**Handler function specifications:**

`handleSubmit(text: string)`: call `analyze(text)` from `useAnalyze`.

`handleClear()`: call `reset()` from `useAnalyze` and `clearScan()` from the store.

`handleCrisisNavigate(scenario: CrisisScenario | null)`: call `setScenario(scenario)` on the store (if non-null), then navigate via `useNavigate()` to `/crisis` (if null) or `/crisis/${scenario}` (if scenario provided).

**Error banner:** When `scanError !== null` or `error !== null`: render a full-width `<Card padding="sm" glow="red">` above the results (or above the input on mobile): `<div className="flex items-center gap-2"><AlertCircle size={16} className="text-shield-dangerRed" /><span className="text-sm text-shield-dangerRed">{error?.message ?? scanError?.message}</span></div>`. If `error?.retryable`: append a ghost `Button` size `sm` label `"Retry"` that calls `analyze(inputText)`.

**WASM status indicator:** When `!wasmReady`, render a small non-blocking notice at the top of the left column: `<div className="flex items-center gap-1.5 text-xs text-shield-muted"><Spinner size="xs" color="white" />"Loading ML engine... (API-only mode until ready)"</div>`. This notice disappears once `wasmReady` becomes `true`.

**Output:** Full scan flow works end-to-end. Progressive rendering shows Layers 1+3 immediately. Layer 2 fills in asynchronously. Mobile smooth-scrolls to results. Error states handled gracefully. Desktop two-column layout. Single-column on mobile. All 7 scan sub-components integrated. WASM status visible. Crisis bridge routes to crisis mode with pre-selected scenario.

---

## Phase 5 — Validation Checklist

Before proceeding to Phase 6, all of the following must pass:

- Paste a 50-character message → Analyze button enables → `useAnalyze` runs → Phase transitions from `idle → stripping → local_analysis → api_call → merging → complete` correctly
- Layer 1 and Layer 3 results appear in the UI within ~10ms of clicking Analyze (before API responds)
- Layer 2 explanation fills in asynchronously without resetting the existing UI
- VerdictDisplay score count-up animation runs from 0 to final score over 600ms
- Verdict color is `safeGreen` for score 25, `warningAmber` for score 55, `dangerRed` for score 85
- UNCERTAIN state triggers when Layer scores spread > 30 (e.g. Layer 1: 20, Layer 2: 70, Layer 3: 30 → spread = 50 → UNCERTAIN)
- Red flag list animates in with 50ms per-item stagger
- Empty red flag state shows green checkmark row
- Action steps render as ordered list; visual checkboxes toggle locally without store mutation
- CrisisBridge renders only when `danger` or `uncertain`; crisis lines (988, 741741) always visible inside the bridge
- "Save as Text" triggers file download; filename matches `SHIELD-report-[date].txt` format; file contains all 7 sections
- "Copy" button shows "Copied! ✓" for 2 seconds then reverts
- Mobile: smooth scroll to results fires after `phase === "complete"`
- Desktop: left column sticks while right column scrolls
- WASM unavailable → API-only fallback weights apply (50/50) → confidence capped at 65
- Edge cache hit (source_layers includes "edge_cache") → score = 95, verdict = danger, confidence = 95
- FTC step auto-appends to action steps when verdict is danger and no existing FTC step present
- `scamPatterns.json` contains ≥ 300 entries across 6 categories
- `redFlagPhrases.json` contains ≥ 100 entries; all `icon_name` values resolve to valid Lucide exports
- `resourceLinks.json` contains all 22 entries; no invented URLs

---

**Phase 5 is fully specified. Say "go" or "Phase 6" when ready to proceed to Crisis Mode implementation.**