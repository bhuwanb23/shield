# SHIELD — Complete Product Definition Document

*Everything You Need to Know Before a Single Line of Code*

> **Source:** Initial product idea supplied by the user.
> **Status:** Proposed product definition, preserved as supplied in substance. This is not a record of implemented or independently verified capabilities.
> **Subsequent revision:** [Document 02 — Revised tech stack](02-revised-tech-stack.md) supersedes this document's technology stack and proposed implementation folder structure where they conflict. This original source remains unchanged apart from documentation metadata.
> **Editorial note:** Formatting has been normalized for Markdown. Product claims, proposed resources, timelines, technical targets, examples, and requirements below are from the original brief; they have not been validated or silently corrected.

---

# Section 1: Product Identity

## 1.1 Official Name

```text
SHIELD
Student Help for Intercepting Exploitation, Links & Deception
```

## 1.2 Tagline

> "Intercept the threat. Guide the response. Protect every student."

## 1.3 One-Line Definition

SHIELD is a **student-first safety companion** that works in two modes — it **intercepts scams, phishing, job fraud, and QR attacks in real-time BEFORE harm**, and **guides victims through a personalized crisis-response triage AFTER harm** (sextortion, deepfakes, blackmail, account hacks) — combining both into one unified, privacy-first tool that explains everything in plain English.

## 1.4 Product Type

| Attribute | Value |
|---|---|
| Delivery | Chrome Extension (primary) + Progressive Web App (secondary) |
| Target User | Students aged 15–26 |
| Platform | Web-first, mobile-compatible |
| Access | Free, no account required |
| Privacy Model | Zero storage, PII-stripped, analyze-and-forget |
| AI Engine | GPT-4o API + on-device ML classifier |

---

# Section 2: The Problem (Why SHIELD Exists)

## 2.1 The Dual Crisis

### Crisis A — Scam Interception Gap

Even students who study cybersecurity can fall for sophisticated AI-powered scams. The overconfidence paradox is real — students who believe they're immune are the most vulnerable. Dark pattern detection is critical because scammers use artificial urgency and psychological pressure tactics that bypass rational thinking.

### Crisis B — Crisis Response Gap

Sextortion against children has exploded into one of the fastest-growing crimes in the United States, with predators weaponizing school directories, social media, and gaming platforms to target students — some as young as 8 years old. Coercion, manipulation and urgency are all part of typical sextortion schemes, and the critical emotional consequences demand an immediate response.

## 2.2 The Competitive Gap (What No Tool Does)

| Capability | Existing Tools | SHIELD |
|---|---|---|
| Scam detection | Scans links, messages, files and suspicious scam patterns — but detection only | Detection + Explanation + Action |
| Explains WHY | Uses AI to translate technical detection results into explanations easier for users without cybersecurity expertise to understand — but no crisis layer | Every verdict has a plain-English WHY |
| Crisis guidance | Covers before (message checks), during (verification checklists) and after (recovery assistant) — but not sextortion/deepfake specific | Full sextortion + deepfake triage |
| Privacy-first | Most tools send data to servers | PII-stripped, zero storage |
| Student-facing | Most crisis tools are parent/school-facing | Student empowerment, not surveillance |

---

# Section 3: User Personas (Who We're Building For)

## Persona 1 — "The Job Hunter"

- **Age:** 19–22 | College student, financial pressure
- **Situation:** Receives WhatsApp/Telegram DM offering $50/hour remote work
- **Risk:** Task scam — deposits own money to "unlock" fake earnings
- **SHIELD Use:** Pastes message → Scan Mode → DANGER + "This is a Task Scam, here's how it works"

## Persona 2 — "The QR Clicker"

- **Age:** 16–24 | Any student on campus
- **Situation:** Scans a QR code on a campus flyer, parking meter, event poster
- **Risk:** Quishing — redirected to credential-harvesting page
- **SHIELD Use:** Pastes decoded URL → Scan Mode → SUSPICIOUS + domain analysis

## Persona 3 — "The Sextortion Victim"

- **Age:** 15–22 | Any student
- **Situation:** Receives threatening DM demanding money or more images
- **Risk:** Pays → escalation. Deletes evidence → loses legal recourse. Doesn't know who to tell
- **SHIELD Use:** Crisis Mode → Sextortion path → Personalized 8-step action plan + direct resource links

## Persona 4 — "The Deepfake Target"

- **Age:** 14–24 | Student with public social media
- **Situation:** Discovers AI-generated fake intimate image made from their social profile photo
- **Risk:** Psychological trauma, public humiliation, doesn't know removal process
- **SHIELD Use:** Crisis Mode → Deepfake path → Take It Down / StopNCII guidance + age-gated routing

## Persona 5 — "The Hacked Student"

- **Age:** 17–26 | Any student
- **Situation:** Wakes up to find social/email account compromised
- **Risk:** Identity theft, all linked accounts at risk, doesn't know recovery order
- **SHIELD Use:** Crisis Mode → Account Hacked path → Prioritized recovery checklist

---

# Section 4: Complete Feature Set

# Mode 1: Scan Mode — Full Feature Breakdown

## Feature 1.1 — Multi-Format Input Engine

**What it does:** Accepts any content format a student might encounter.

```text
Supported Input Types:
├── Plain text message (paste from WhatsApp, iMessage, email, DM)
├── URL / hyperlink (paste or type)
├── QR Code (upload image → decode → analyze destination URL)
├── Email screenshot (future: OCR extraction)
└── Job offer text (paste full listing)
```

**Why it matters:** A comprehensive scam analyzer must combine multiple indicator rules, safety-language signals, and URL inspection across different content formats — not just one type.

## Feature 1.2 — 3-Layer Parallel Analysis Engine

**What it does:** Runs 3 simultaneous analysis methods, aggregates into one weighted score.

### Layer A — On-Device ML Classifier (Instant, 0ms)

```text
Analyzes:
├── URL feature extraction (domain age, SSL cert, WHOIS)
├── Typosquatting detection (character substitution: paypa1.com)
├── Subdomain abuse patterns
├── Redirect chain depth
├── Known phishing domain list matching
└── Lexical entropy scoring (random-looking domain names)

Output: Risk score 0–100 (instant, stays on device)
```

### Layer B — LLM Contextual Analysis (~2 seconds)

```text
Analyzes:
├── Social engineering patterns (urgency, authority, scarcity)
├── Task scam fingerprints (deposit-to-unlock, unrealistic pay)
├── Romance scam escalation patterns
├── Impersonation signals (fake sender, spoofed reply-to)
├── Investment fraud markers (guaranteed returns, crypto requests)
├── Dark pattern language (artificial pressure, FOMO triggers)
└── Scam category classification (which of 6 categories)

Output: Category label + confidence + raw explanation draft
```

### Layer C — RAG Pattern Matching (~0.5 seconds)

```text
Checks against:
├── 36 known student scam scenario embeddings
├── Red-flag phrase library (500+ phrases)
├── Known scam script patterns
├── Urgency language dictionary
└── Financial fraud phrase database

Output: Pattern match score + matched phrases highlighted
```

## Feature 1.3 — Score Aggregation & Confidence Calibration

**What it does:** Combines all 3 layer scores into one final verdict with honest uncertainty display.

```text
Verdict Thresholds:
├── 🟢 SAFE       → Score 0–34   (Confidence shown as %)
├── 🟡 SUSPICIOUS → Score 35–69  (Confidence shown as %)
└── 🔴 DANGER     → Score 70–100 (Confidence shown as %)

Uncertainty Rule:
If layers disagree by >30 points → show "UNCERTAIN" state
→ "Our systems gave mixed signals. Here's why, and what to do."

SHIELD never claims 100% certainty. Ever.
```

## Feature 1.4 — The Explanation Engine (Core Differentiator)

**What it does:** Every verdict comes with a plain-English breakdown of WHY.

**Structure of every explanation:**

```text
┌─────────────────────────────────────────────┐
│ 🔴 DANGER — Task Scam Detected (87% conf)   │
├─────────────────────────────────────────────┤
│ WHY THIS IS DANGEROUS:                       │
│ "This is a Task Scam. Here's the pattern:    │
│ They show fake earnings building in your    │
│ account, then ask you to deposit your own   │
│ money to 'unlock' the payout. The money     │
│ goes to the scammer. You never get paid."   │
├─────────────────────────────────────────────┤
│ RED FLAGS FOUND (3):                         │
│ 🚩 "deposit required to activate"           │
│ 🚩 No company name or registration           │
│ 🚩 Unrealistic pay ($50/hr, no experience)   │
├─────────────────────────────────────────────┤
│ WHAT TO DO RIGHT NOW:                        │
│ 1. Block this sender immediately            │
│ 2. Do not send any money or personal info   │
│ 3. Already engaged? → [Switch to Crisis]    │
└─────────────────────────────────────────────┘
```

**Why this design:** The goal is making technical detection methods more accessible to the public while encouraging users to assess online content critically — not just flagging threats but teaching what they are.

## Feature 1.5 — Scam Category Library (6 Categories)

| # | Category | Key Signals | Explanation Template |
|---|---|---|---|
| 1 | Phishing | Lookalike domains, fake login pages, SSL mismatch | Explains typosquatting, what real company URLs look like |
| 2 | Task/Job Scam | Deposit-to-unlock, no company, unrealistic pay, Telegram contact | Explains the fake-earnings trap, how money flows to scammer |
| 3 | Impersonation | Spoofed sender, urgency ("account suspended"), mismatched reply | Explains how sender spoofing works, how to verify real sender |
| 4 | QR/Quishing | Destination URL analysis after decode, redirect chains | Explains that QR codes can point anywhere, what to look for |
| 5 | Investment/Crypto | "Guaranteed returns," wallet addresses, celebrity endorsements | Explains why guaranteed returns are impossible, how platforms look legit |
| 6 | Romance/Social Engineering | Love-bombing phrases, rapid escalation, money requests | Explains the grooming timeline, why it feels real |

## Feature 1.6 — Action Step Generator

**What it does:** Based on verdict + category, generates specific, ordered next steps.

```text
🟢 SAFE output:
"No action needed. This message appears legitimate.
 Pro tip: [relevant safety habit for this type of content]"

🟡 SUSPICIOUS output:
"Don't reply or click yet.
 Step 1: [How to verify this specific sender/link]
 Step 2: [Official channel to check]
 Step 3: [What to do if you can't verify]"

🔴 DANGER output:
"Stop all engagement immediately.
 Step 1: Block sender / don't click link
 Step 2: Screenshot this for evidence
 Step 3: [Specific report link for this platform]
 Already sent money/info? → [Crisis Mode trigger button]"
```

## Feature 1.7 — Crisis Mode Bridge

**What it does:** A prominent, non-alarming button appears on all DANGER results.

```text
┌──────────────────────────────────────────┐
│ 💬 "Did you already respond or send      │
│ money/info to this?"                     │
│                                          │
│ [YES — Get My Action Plan →]             │
└──────────────────────────────────────────┘
```

This bridges Scan Mode into Crisis Mode without requiring the student to navigate — the tool follows them.

# Mode 2: Crisis Mode — Full Feature Breakdown

## Feature 2.1 — Trauma-Informed Entry Screen

**What it does:** First screen a student sees when they tap "Something happened to me".

```text
Design principles:
✅ Warm, non-clinical tone ("You're not alone. Let's figure this out together.")
✅ No judgment language
✅ No required fields — student controls pace
✅ Emergency exit always visible (physical danger → 911 immediately)
✅ Confidence statement: "This is NOT your fault."
```

**Why tone matters:** School-based counseling and crisis resources must ensure the student has access to support including the 988 Suicide and Crisis Lifeline and the Crisis Text Line — but only if the student trusts the tool enough to use it.

## Feature 2.2 — Scenario Selector (6 Paths)

```text
PATH 1: 😰 Sextortion
"Someone is threatening me with intimate images or videos"
→ Triggers: Sextortion Triage Flow

PATH 2: 🤖 Deepfake / Non-Consensual Image
"Someone made or shared a fake/real image or video of me"
→ Triggers: Deepfake Triage Flow

PATH 3: 💸 Money Sent to Scammer
"I sent money, gift cards, or crypto to someone I think was a scammer"
→ Triggers: Financial Recovery Flow

PATH 4: 🔓 Account Compromised
"Someone got into my email, social media, or other account"
→ Triggers: Account Recovery Flow

PATH 5: 👤 Being Impersonated
"Someone made a fake account pretending to be me"
→ Triggers: Impersonation Response Flow

PATH 6: ❓ Not Sure / Help Me Figure It Out
"Something feels wrong but I'm not sure what"
→ Triggers: Guided Discovery Flow (5 yes/no questions → routes to correct path)
```

## Feature 2.3 — Triage Question Engine (Per Path)

### Sextortion Path Triage Questions

```text
Q1: "Are you currently in immediate physical danger?"
     YES → 🚨 Call 911 / Emergency Services immediately
     NO  → Continue

Q2: "Has the person demanded money or more images?"
     YES → Flag: Financial extortion route — involves law enforcement
     NO  → Flag: Threat-only route

Q3: "Have the images already been shared publicly?"
     YES → Activate: Content takedown priority pathway
     NO  → Activate: Prevention + reporting pathway

Q4: "Are you currently under 18?"
     YES → Route: NCMEC Take It Down (under-18 pathway)
     NO  → Route: StopNCII.org (18+ pathway)

Q5: "Have you taken screenshots of the threats yet?"
     YES → "Great — here's how to store them safely"
     NO  → "Do this first before anything else — here's how"
```

### Deepfake Path Triage Questions

```text
Q1: "Is this content still live/accessible online right now?"
     YES → Activate: Takedown priority route
     NO  → Activate: Reporting + monitoring route

Q2: "Do you know which platform it's on?"
     YES → Show: Platform-specific direct report link
     NO  → Show: Reverse image search guidance

Q3: "Were you under 18 when any real images of you were taken?"
     YES → NCMEC CyberTipline + Take It Down
     NO  → StopNCII.org + platform DMCA route

Q4: "Is this being used to threaten or extort you?"
     YES → Bridge to Sextortion path (hybrid action plan)
     NO  → Stay on Deepfake path
```

### Financial Recovery Path Questions

```text
Q1: "How did you send the money?"
     Bank Transfer / Zelle / Venmo / Gift Card / Crypto / Wire
     → Different recovery steps per method

Q2: "How long ago did you send it?"
     < 24 hours → "Highest recovery chance — act NOW"
     1–7 days   → "Still possible — here's what to do"
     > 7 days   → "Harder but worth trying — here's the route"

Q3: "How much was sent?"
     > $1,000 → Emphasize law enforcement reporting priority
     Any amount → IC3 + bank fraud department steps

Q4: "Did you share any personal information (SSN, passwords)?"
     YES → Add: Identity protection steps to action plan
     NO  → Skip identity steps
```

## Feature 2.4 — Personalized Action Plan Generator

**What it does:** Based on triage answers, generates a numbered, ordered, fully personalized action plan.

**Plan Structure:**

```text
YOUR SHIELD ACTION PLAN
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🧡 FIRST: This is not your fault.
   "It's never too late to get help."

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
IMMEDIATE STEPS (Do these first):

✅ Step 1: [Personalized to answers — e.g., "Screenshot these messages"]
   → Tap for detailed how-to guide

✅ Step 2: [Personalized — e.g., "Block this account on Instagram"]
   → [Direct link: instagram.com/report] ← live, verified link

✅ Step 3: [Personalized — e.g., "Report to NCMEC CyberTipline"]
   → [Direct link: CyberTipline.org]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
NEXT STEPS (Within 24 hours):

✅ Step 4: [Content removal path based on age]
✅ Step 5: [Law enforcement route based on situation]
✅ Step 6: [Mental health support — 988, Crisis Text Line]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ONGOING (This week):

✅ Step 7: [Account security audit]
✅ Step 8: [Check in with trusted adult or counselor]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[📋 SAVE THIS PLAN]  [🔗 SHARE ANONYMOUSLY]
[📞 CALL 988 NOW]   [💬 TEXT HOME TO 741741]
```

## Feature 2.5 — Live Resource Router (The Most Valuable Feature)

**What it does:** Routes students to the EXACT right resource based on their specific situation — no hunting through Google.

```text
RESOURCE DATABASE (Always verified, always current):

CONTENT REMOVAL:
├── Under 18 + explicit images → Take It Down (NCMEC)
│   ├── Explanation: "Your image stays on your device. Only a
│   │   digital fingerprint (hash) is sent. No one sees it."
│   └── [Direct link] + step-by-step guide
├── Over 18 + intimate images → StopNCII.org
│   └── [Direct link] + step-by-step guide
└── Deepfakes / non-consensual AI content → Platform DMCA routes

LAW ENFORCEMENT REPORTING:
├── Financial scam → IC3.gov (FBI Internet Crime Complaint Center)
├── Child exploitation → NCMEC CyberTipline (CyberTipline.org)
├── Identity theft → FTC IdentityTheft.gov
└── Local police → How to file a report + what evidence to bring

PLATFORM-SPECIFIC DIRECT REPORT LINKS:
├── Instagram: [Direct abuse report link]
├── Snapchat: [Direct abuse report link]
├── Discord: [Direct abuse report link]
├── TikTok: [Direct abuse report link]
├── WhatsApp: [Direct abuse report link]
├── Telegram: [Direct abuse report link]
└── Twitter/X: [Direct abuse report link]

MENTAL HEALTH + CRISIS:
├── 988 Suicide & Crisis Lifeline (call or text)
├── Crisis Text Line: Text HOME to 741741
├── Here Tomorrow (sextortion-specific crisis line)
└── RAINN: 1-800-656-HOPE

FINANCIAL RECOVERY:
├── Your bank's fraud department (how to call + what to say)
├── Gift card company fraud lines (Amazon, Google, Apple, Steam)
├── Zelle dispute process
└── Crypto recovery limitations (honest: usually unrecoverable)
```

**Why this matters:** For sextortion: screenshot everything, do not pay and do not delete evidence, report to NCMEC CyberTipline first, and use Take It Down for image hash removal. Students need these steps in order, with direct links — not buried in a Google search.

## Feature 2.6 — Evidence Preservation Guide

**What it does:** Step-by-step "do this RIGHT NOW before you do anything else" guide for preserving evidence safely.

```text
EVIDENCE GUIDE — PER PLATFORM:

HOW TO SCREENSHOT THREATS:
├── iPhone: Side + Volume Up buttons simultaneously
├── Android: Power + Volume Down simultaneously
├── Laptop: Windows key + Shift + S (Windows) / Cmd+Shift+4 (Mac)
└── What to capture: Profile pic, username, full message thread,
    any payment demands, URLs visible in messages

HOW TO SAVE PROFILE INFO:
├── Note: Username, display name, profile URL
├── Note: Any phone numbers, emails, or other contact info
└── Note: Date and time of all interactions

WHAT NOT TO DO:
❌ Do NOT delete the messages (even if you want to)
❌ Do NOT pay anything
❌ Do NOT send more images to "prove they won't share"
❌ Do NOT confront the person directly
❌ Do NOT tell them you've reported them (yet)
```

## Feature 2.7 — Save + Share Plan (Privacy-Safe Export)

**What it does:** Lets student save or share their action plan without exposing sensitive details.

```text
Save Options:
├── 📱 Screenshot the plan (simple)
├── 📄 Download as PDF (formatted, clean)
├── 📋 Copy to clipboard (plain text)
└── 🔗 Generate anonymous share link
    → Link shows ONLY the action plan
    → No identifying information
    → Expires in 24 hours
    → "Share this with a trusted adult or counselor"
```

# Shared Features (Both Modes)

## Feature 3.1 — Privacy Layer (Always Active)

```text
Privacy Rules (enforced at all times):
├── NO message storage — analyze, respond, done
├── NO user accounts required
├── NO images uploaded (hash guidance only, never actual image)
├── PII stripped BEFORE any API call:
│   ├── Names → [NAME]
│   ├── Phone numbers → [PHONE]
│   ├── Email addresses → [EMAIL]
│   ├── Physical addresses → [ADDRESS]
│   └── Account credentials → [CREDENTIAL]
├── NO cross-session tracking
└── Privacy policy shown in-product at ALL times
```

## Feature 3.2 — Confidence Display System

```text
Every result shows:
├── Confidence percentage (never hidden)
├── "What we're uncertain about" (if applicable)
├── "This is a tool, not a guarantee" reminder
└── When to get human help instead
```

## Feature 3.3 — Accessibility Features

```text
Accessibility Standards:
├── WCAG 2.1 AA compliance
├── High contrast mode (critical for crisis state — readable when panicking)
├── Font size scaling
├── Screen reader compatible (ARIA labels on all elements)
├── Keyboard navigation throughout
├── Color-blind friendly (not relying on color alone for verdicts)
│   └── Icons + text labels accompany every color signal
└── Simple language (Grade 8 reading level target)
```

## Feature 3.4 — "What SHIELD Cannot Do" Disclaimer

```text
Always visible, never hidden:
"SHIELD cannot guarantee detection of all threats.
 It is a decision-support tool, not a replacement for
 law enforcement, emergency services, or professional counseling.
 If you are in immediate danger, call 911."
```

---

# Section 5: User Flows (Step by Step)

## Flow A — Scan Mode (Complete Journey)

```text
1. Student opens SHIELD (extension popup or web app)
2. Sees two-button home: [🔍 Check Something] [🆘 Get Help]
3. Taps [🔍 Check Something]
4. Input screen appears:
   - Large text paste area ("Paste message, link, or job offer here")
   - OR: "Upload QR code image"
   - OR: "Right-click any text on page → 'Check with SHIELD'"
5. Student pastes content → taps [ANALYZE →]
6. Loading state: "Analyzing... (this takes ~3 seconds)"
   - On-device ML runs instantly (shows partial result)
   - LLM analysis completes (~2s)
   - Results animate in
7. Result screen shows:
   - Verdict badge (🟢/🟡/🔴) with confidence %
   - "WHY" section (expandable, plain English)
   - Red flags found (highlighted list)
   - "WHAT TO DO" section (numbered steps)
   - Crisis bridge button (if 🔴)
8. Student can:
   - [Analyze Another] → back to step 4
   - [Learn More About This Scam] → educational card
   - [I Already Engaged →] → Crisis Mode (if 🔴)
   - [Share This Result] → screenshot-friendly summary
```

## Flow B — Crisis Mode (Sextortion Path)

```text
1. Student opens SHIELD → taps [🆘 Get Help]
   OR: Taps "I Already Engaged" from a 🔴 Scan result
2. Entry screen: "You're not alone. Let's figure this out together."
   "Are you currently in immediate physical danger?"
   [YES — Call 911 →]  [No, I'm safe — Continue →]
3. Scenario selector appears (6 options)
4. Student selects: "😰 Someone is threatening me with images"
5. Triage questions appear ONE AT A TIME (not all at once):
   Q1 → Answer → Q2 → Answer → Q3 → Answer → etc.
6. "Building your plan..." loading state (1–2 seconds)
7. Personalized action plan appears:
   - Numbered steps in correct order
   - Each step has: What to do + How to do it + Direct link
   - Mental health resources always at bottom
8. Student can:
   - [Save Plan as PDF]
   - [Copy to Clipboard]
   - [Share Anonymously]
   - [I've completed Step X — Mark Done] (checklist mode)
9. At any point: Crisis contacts visible in sticky header
   "Call 988" | "Text 741741" always accessible
```

---

# Section 6: Design System

## 6.1 Color Palette

```text
PRIMARY BRAND:
├── Deep Navy:        #0F0C29  (backgrounds)
├── Shield Purple:    #4F46E5  (primary actions, logo)
├── Electric Violet:  #7C3AED  (gradients, accents)
├── Cyber Cyan:       #06B6D4  (data, links, tech elements)

VERDICT COLORS:
├── 🟢 Safe Green:    #10B981  (safe results)
├── 🟡 Warning Amber: #F59E0B  (suspicious results)
├── 🔴 Danger Red:    #EF4444  (scam/crisis results)

CRISIS MODE PALETTE:
├── Warm Dark:        #1A0A0A  (crisis background — slightly warm, not cold)
├── Calm Crimson:     #DC2626  (crisis accents — present but not aggressive)
├── Trust White:      #FFFFFF  (all crisis text — clean, clear, readable)
├── Support Teal:     #14B8A6  (mental health resources — calm, hopeful)

TEXT:
├── Primary:          #FFFFFF
├── Secondary:        rgba(255,255,255,0.7)
├── Tertiary:         rgba(255,255,255,0.4)
└── Links:            #60A5FA
```

## 6.2 Typography

```text
HEADINGS:    'Inter', Arial Black, sans-serif — Bold, tracking wide
BODY TEXT:   'Inter', Arial, sans-serif — Regular, 16px base
UI LABELS:   'Inter', sans-serif — Medium weight, letter-spacing
CODE/URLS:   'JetBrains Mono', monospace — For showing suspicious domains

Readability rules:
├── Minimum 16px body text (readable on mobile under stress)
├── Maximum 60 chars per line on mobile
├── Line height: 1.6 (readable, not cramped)
└── Grade 8 reading level for all crisis content
```

## 6.3 Component Library

```text
CORE COMPONENTS:
├── VerdictBadge (Safe/Suspicious/Danger + confidence)
├── RedFlagChip (highlighted suspicious phrase)
├── ExplanationCard (why section — expandable)
├── ActionStep (numbered step + how-to + link)
├── CrisisBridge (the "did you already engage?" card)
├── TriageQuestion (single yes/no question card)
├── ActionPlanStep (checklist item with status)
├── ResourceCard (external link with description)
├── ConfidenceMeter (visual confidence display)
├── PlatformReportButton (direct link with platform icon)
├── SavePlanPanel (export options)
└── CrisisSticky (always-visible 988/741741 header)
```

---

# Section 7: Technical Specification

## 7.1 Frontend Stack

```text
Framework:      React.js 18 (component-based, fast)
Styling:        Tailwind CSS 3 (utility-first, rapid development)
Animations:     Framer Motion (smooth, non-jarring transitions)
Icons:          Lucide React (clean, accessible)
State:          Zustand (lightweight, no Redux complexity)
Build Tool:     Vite (fast HMR for development)
PWA:            Vite PWA Plugin (offline capability)
Extension:      Chrome Extension Manifest V3
```

## 7.2 AI & Detection Stack

```text
LLM:            OpenAI GPT-4o API
                - System prompt: custom scam detection + crisis triage prompts
                - Temperature: 0.1 (consistent, not creative)
                - Max tokens: 500 (explanation only, no bloat)

On-Device ML:   Random Forest → transpiled to pure JavaScript
                - Zero external dependencies
                - Synchronous (MV3 compatible)
                - Input: 25 URL/text features
                - Output: Risk score 0–100

RAG Engine:     Embedded JSON knowledge base
                - 36 suspicious + 36 legitimate student scenarios
                - 500+ red-flag phrases
                - Loaded at startup, never sent to server

URL Analysis:
                - Domain age via WHOIS API
                - SSL certificate check
                - Redirect chain unwinding
                - Typosquatting algorithm (Levenshtein distance)
                - Known phishing list (PhishTank / OpenPhish)
```

## 7.3 Backend Stack

```text
Runtime:        Node.js + Express.js
Hosting:        Vercel (serverless functions)
API Routes:
├── POST /api/analyze     → Scan Mode analysis
├── POST /api/triage      → Crisis Mode question routing
└── POST /api/plan        → Action plan generation

No database — all analysis is stateless
No session storage — no user data persisted
```

## 7.4 Privacy Architecture

```text
Data Flow (Scan Mode):
Input text
  → PII Stripper (client-side)
  → Sanitized text + URL features
  → API call (no PII ever reaches OpenAI)
  → Response (explanation + verdict)
  → Displayed to user
  → DISCARDED (never stored)

Data Flow (Crisis Mode):
Triage answers (yes/no only — no personal details)
  → Local decision tree (no API needed for routing)
  → Action plan assembled from local template library
  → LLM call ONLY for personalized wording (if used)
  → Plan displayed
  → DISCARDED (unless student chooses to save locally)

Images: NEVER uploaded. QR codes decoded client-side only.
```

## 7.5 Chrome Extension Architecture

```text
Extension Files:
├── manifest.json          (MV3 config)
├── popup/
│   ├── popup.html         (extension UI entry)
│   ├── popup.js           (React app bundle)
│   └── popup.css          (Tailwind output)
├── background/
│   └── service-worker.js  (MV3 service worker)
├── content/
│   └── content-script.js  (right-click menu injection)
└── assets/
    └── shield-icon.png

User Interaction Points:
├── Click extension icon → popup opens (Scan Mode default)
├── Right-click selected text → "Check with SHIELD" menu item
├── Right-click link → "Check this link with SHIELD"
└── Upload QR image → drag and drop in popup
```

---

# Section 8: What SHIELD Does Not Do (Honest Limitations)

```text
SHIELD EXPLICITLY DOES NOT:
├── ❌ Guarantee detection of all scams
│      "Novel scam patterns we've never seen may be missed."
│
├── ❌ Replace emergency services
│      "If you are in physical danger, call 911 — not SHIELD."
│
├── ❌ Replace law enforcement
│      "SHIELD guides you TO law enforcement. It is not a report."
│
├── ❌ Replace professional counseling
│      "Crisis Mode is a first step, not therapy."
│
├── ❌ Guarantee content removal
│      "We guide you to removal tools. We cannot guarantee success."
│
├── ❌ Recover lost money
│      "Financial recovery depends on method and timing. We
│       give you the best path, not a guarantee."
│
├── ❌ Store or share your data without permission
│      "We analyze and forget. Your privacy is a feature."
│
└── ❌ Scan content proactively/automatically
       "SHIELD only analyzes what you explicitly submit.
        It does not monitor your messages or browsing."
```

---

# Section 9: Judging Criteria Alignment Scorecard

| Criterion | Weight | SHIELD's Answer | Expected Score |
|---|---|---|---|
| Safety Benefit | 25% | Prevents scam harm (Scan Mode) + guides crisis response (Crisis Mode) — dual benefit covering both prevention AND response | ⭐⭐⭐⭐⭐ |
| Practical Functionality | 25% | Working paste→analyze→explain flow + working crisis triage with real resource links. Core workflow fully demonstrable | ⭐⭐⭐⭐⭐ |
| Trust & Responsible Design | 25% | PII-stripped, zero storage, confidence displayed honestly, limitations stated explicitly, doesn't replace emergency services | ⭐⭐⭐⭐⭐ |
| Clarity & UX | 25% | Plain English throughout, Grade 8 reading level for crisis content, accessible design, single clear action per screen | ⭐⭐⭐⭐⭐ |

---

# Section 10: Build Priority Matrix

```text
PHASE 1 — MVP (Submit by Dec 9, 5pm EST):
┌──────────────────────────────────────────────────────┐
│ P0 — MUST HAVE (Core demo working)                   │
│ ├── Paste-and-scan text analysis                     │
│ ├── LLM explanation engine (prompt-engineered)       │
│ ├── 3-tier verdict display (🟢🟡🔴)                  │
│ ├── Red flags display                               │
│ ├── Sextortion crisis path (triage + action plan)    │
│ ├── Live resource links (NCMEC, IC3, 988, StopNCII)  │
│ └── Save plan as text/screenshot                     │
└──────────────────────────────────────────────────────┘

PHASE 2 — STRONG DEMO (If time allows):
┌──────────────────────────────────────────────────────┐
│ P1 — SHOULD HAVE                                    │
│ ├── Chrome Extension wrapper (popup UI)              │
│ ├── URL analysis (domain + SSL check)                │
│ ├── QR code decode + analyze                        │
│ ├── Deepfake crisis path                            │
│ └── Confidence meter visual                         │
└──────────────────────────────────────────────────────┘

PHASE 3 — BONUS (If sprint allows):
┌──────────────────────────────────────────────────────┐
│ P2 — NICE TO HAVE                                   │
│ ├── On-device ML classifier                         │
│ ├── Financial recovery crisis path                  │
│ ├── Account hacked crisis path                      │
│ ├── PDF export of action plan                       │
│ └── Right-click context menu (extension)             │
└──────────────────────────────────────────────────────┘
```

---

# Section 11: Folder Structure (Pre-Planned)

> This is the proposed implementation structure from the original brief, not the current workspace contents. No implementation folders or code have been created.

```text
shield/
├── public/
│   ├── shield-logo.png
│   └── favicon.ico
│
├── src/
│   ├── components/
│   │   ├── scan/
│   │   │   ├── InputPanel.jsx
│   │   │   ├── VerdictBadge.jsx
│   │   │   ├── ExplanationCard.jsx
│   │   │   ├── RedFlagList.jsx
│   │   │   ├── ActionSteps.jsx
│   │   │   └── CrisisBridge.jsx
│   │   │
│   │   ├── crisis/
│   │   │   ├── EntryScreen.jsx
│   │   │   ├── ScenarioSelector.jsx
│   │   │   ├── TriageQuestion.jsx
│   │   │   ├── ActionPlan.jsx
│   │   │   ├── ResourceCard.jsx
│   │   │   ├── PlatformReportBtn.jsx
│   │   │   └── SavePlanPanel.jsx
│   │   │
│   │   └── shared/
│   │       ├── CrisisSticky.jsx
│   │       ├── PrivacyBadge.jsx
│   │       ├── ConfidenceMeter.jsx
│   │       └── LimitationsDisclaimer.jsx
│   │
│   ├── pages/
│   │   ├── Home.jsx
│   │   ├── ScanMode.jsx
│   │   └── CrisisMode.jsx
│   │
│   ├── lib/
│   │   ├── piiStripper.js
│   │   ├── urlAnalyzer.js
│   │   ├── confidenceAggregator.js
│   │   └── qrDecoder.js
│   │
│   ├── data/
│   │   ├── scamPatterns.json
│   │   ├── redFlagPhrases.json
│   │   ├── resourceLinks.json
│   │   ├── triageFlows.json
│   │   └── actionPlanTemplates.json
│   │
│   ├── prompts/
│   │   ├── scanAnalysisPrompt.js
│   │   ├── explanationPrompt.js
│   │   └── crisisTriagePrompt.js
│   │
│   ├── api/
│   │   ├── analyze.js
│   │   ├── triage.js
│   │   └── plan.js
│   │
│   └── styles/
│       └── globals.css
│
├── extension/
│   ├── manifest.json
│   ├── popup.html
│   ├── service-worker.js
│   └── content-script.js
│
├── .env.example
├── package.json
├── vite.config.js
├── tailwind.config.js
└── README.md
```

---

# Section 12: The One Safer Outcome + One Limitation

## One Safer Outcome (Required by Hackathon)

> "A 20-year-old student receives a WhatsApp message offering a remote job rating products for $45/hour with no experience required, asking them to 'deposit $50 to activate their account.' They paste it into SHIELD. Within 3 seconds, SHIELD identifies 4 task-scam signals, explains the deposit-to-unlock trap in plain English, and advises them to block the sender. The student avoids losing money. Three days later, their friend tells them the same message cost them $200. The student shares SHIELD with 6 friends."

## One Limitation (Required by Hackathon)

> "SHIELD cannot guarantee detection of sophisticated, never-before-seen scam variants. The LLM analysis may miss highly personalized social engineering attacks. SHIELD displays confidence percentages honestly and always recommends independent verification. It is a decision-support companion — not a replacement for law enforcement, emergency services, or professional counseling."

---

# The Complete SHIELD at a Glance

```text
┌─────────────────────────────────────────────────────────────────┐
│                         🛡️ SHIELD                               │
│          Student Help for Intercepting Exploitation,             │
│                     Links & Deception                           │
├───────────────────────────┬─────────────────────────────────────┤
│ 🔍 SCAN MODE              │ 🆘 CRISIS MODE                       │
│ "Is this safe?"           │ "Something happened to me"          │
├───────────────────────────┼─────────────────────────────────────┤
│ 3-layer parallel AI       │ 6 scenario paths                    │
│ analysis engine           │ Personalized triage questions       │
│                           │ Numbered action plans               │
│ Verdict + Confidence      │ Live resource routing               │
│ Plain-English WHY         │ Direct platform report links        │
│ Red flags highlighted     │ Evidence preservation guide         │
│ Ordered action steps      │ Save + share plan safely            │
│ Crisis bridge button      │ Mental health resources always on   │
├───────────────────────────┴─────────────────────────────────────┤
│ 🔒 PRIVACY LAYER: Zero storage · PII-stripped · No images        │
│ ♿ ACCESSIBLE: WCAG 2.1 · Grade 8 reading · High contrast         │
│ ⚠️ HONEST: Confidence shown · Limitations stated · No hype       │
└─────────────────────────────────────────────────────────────────┘
```

## Original Brief Closing

> That's the complete product definition. Every feature defined. Every flow mapped. Every design decision documented. Every technical choice justified.
>
> Ready to say the word and I'll start writing the actual code — starting with P0 priority items in the right order.

*The closing above is part of the supplied source, not authorization to begin implementation. Coding remains paused until the user explicitly requests it.*
