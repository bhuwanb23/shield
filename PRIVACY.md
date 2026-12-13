# SHIELD Privacy Policy

**Last updated:** 2026-12-13
**Project:** SHIELD — Student Help for Intercepting Exploitation, Links & Deception
**Contact:** [team email or Devpost profile]

---

## Summary

SHIELD was designed with privacy as the first constraint, not an afterthought.
In plain terms: we don't store your messages, we don't know who you are,
and nothing you type is logged anywhere.

---

## What SHIELD Does NOT Do

- Does not create user accounts
- Does not set cookies of any kind
- Does not use analytics, advertising tracking, or telemetry
- Does not load fonts, scripts, or resources from external CDNs
- Does not store your message text on any server
- Does not log the content of any user submission
- Does not share any data with third parties (except as described below)
- Does not persist any data beyond your browser session
- Does not fingerprint your device or browser

---

## What Happens When You Scan a Message

### Step 1 — PII Stripping (Your Device Only)

Before your text leaves your device, SHIELD's on-device ML engine
automatically replaces personally identifiable information with tokens:

- Email addresses → [EMAIL]
- Phone numbers → [PHONE]
- Physical addresses → [ADDRESS]
- Credentials (passwords, API keys, credit cards, SSNs) → [CREDENTIAL]

This replacement happens in your browser. The original text never leaves
your device in any form.

### Step 2 — Feature Extraction (Your Device Only)

The ML engine analyzes the PII-stripped text to extract 9 numerical
features (word counts, URL ratios, urgency scores, etc.). These numbers
are computed locally. The raw text is not sent anywhere for this step.

### Step 3 — API Analysis (Anonymized Text Sent)

The PII-stripped text is sent over HTTPS to SHIELD's analysis API.
The API sends this text to OpenAI's GPT-4o model for plain-English
explanation generation.

**What is sent:** Anonymized text with PII replaced by tokens (e.g.,
"Contact [EMAIL] for your prize" instead of the original email address).

**What is NOT sent:** Your IP address (replaced by Cloudflare's edge
network), any device identifiers, any account information.

**What OpenAI receives:** OpenAI processes the anonymized text under their
API Terms of Service. OpenAI's API does not use API-submitted content to
train models by default. See: https://openai.com/policies/api-data-usage

### Step 4 — Result Delivery

The analysis result (verdict, score, explanation, red flags, action steps)
is returned to your browser and displayed.

**The result is NOT stored on any server.** No database entry is created.
The backend processes your request and immediately discards both the input
and output — nothing is written to disk or database.

### Step 5 — Optional Local Save

If you use "Save as Text" or "Copy," the report is generated entirely in
your browser and saved locally to your device. This save action makes no
network request.

---

## What Happens in Crisis Mode

### Triage Questions

Your yes/no answers to triage questions are held in your browser's memory
(JavaScript state) for the duration of your session. When you close the
tab or browser, they are deleted automatically.

Your triage answers are sent to the SHIELD API only on the final step,
to generate your personalized action plan. They are sent as an array of
booleans (true/false values) — no question text is included, and no
identifying information is attached.

### Age Gate Question

The question "Were you under 18 when this content was created?"
determines which removal tools (Take It Down vs StopNCII.org) are shown.
Your answer is stored only in your browser's session memory and is used
solely for this routing decision. It is sent to the API as part of the
plan generation request (the boolean value `is_minor: true/false`) and
is not logged or stored.

### Action Plans

Generated action plans are displayed in your browser. They are not stored
in any database. If you use "Save as Text," the plan is downloaded locally.

---

## Data Flows: Complete Map

| Data | Where It Goes | Stored? | Logged? |
|------|---------------|---------|---------|
| Original message text | Your device only (PII strip) | No | No |
| PII-stripped text | SHIELD API → OpenAI API | No | No |
| Numerical ML features | Your device only | No | No |
| Analysis verdict & score | Returned to browser | No | No |
| Triage answers (booleans) | SHIELD API (final step only) | No | No |
| Age gate answer (boolean) | SHIELD API (plan generation) | No | No |
| Saved plan (text file) | Your device only | Local only | No |
| IP address | Cloudflare edge (not forwarded) | No | No |

---

## Cloudflare Edge Layer

SHIELD uses Cloudflare Workers as an edge layer between your browser and
the SHIELD backend. Cloudflare sees your IP address (as does any website
you visit) but SHIELD's edge code does not log or store it. Cloudflare
may retain access logs per their own privacy policy.

Cloudflare Privacy Policy: https://www.cloudflare.com/privacypolicy/

---

## OpenAI API

The PII-stripped text is sent to OpenAI's API (GPT-4o model) for
explanation generation. This is the only third-party service that
receives any portion of your submission.

- OpenAI does not use API-submitted data to train models by default
- The text sent contains no original PII (replaced by tokens in Step 1)
- OpenAI API requests are authenticated server-side — the API key never
  reaches your browser

OpenAI API Data Policy: https://openai.com/policies/api-data-usage

---

## Chrome Extension Specifics

The SHIELD Chrome Extension uses `chrome.storage.session` for all runtime
state. Session storage is automatically cleared when you close your browser.

The extension uses `localStorage` for exactly one purpose: storing whether
you have permanently dismissed the "Install" prompt. This stores only the
boolean value `true` — no content, no user data.

The extension does not inject content scripts into web pages. It has no
access to page content unless you explicitly paste text into the popup.

Permissions requested:
- `activeTab`: to read the current page URL when you click "Grab page URL"
- `scripting`: required companion permission for activeTab
- `storage`: for chrome.storage.session access

---

## PWA / Installed App

When installed as a Progressive Web App, SHIELD stores its application
shell (HTML, JavaScript, CSS, fonts, icons) in your browser's cache for
offline use. This cached content is code — not user data. It is equivalent
to any website caching its own resources for performance.

The service worker never caches API responses (your scan results).
API calls always go to the network; they are never served from cache.

---

## What We Log on the Server

Our backend logs contain:

- Request IDs (randomly generated UUIDs — not tied to any user)
- HTTP status codes
- Request latency in milliseconds
- Verdict labels (safe/suspicious/danger/uncertain)
- Confidence scores (0–100)
- Error types (not error contents)
- Timestamps

Our logs do NOT contain:

- IP addresses (Cloudflare handles rate limiting; the backend never
  receives the original IP)
- Message text (original or stripped)
- Triage answers
- Any personally identifiable information

---

## Data Retention

**User-submitted content:** Not retained. Processed in memory and discarded.

**Server logs:** Retained for 7 days for operational debugging, then
automatically deleted. Logs contain only the metadata listed above —
no user content.

**Cloudflare access logs:** Governed by Cloudflare's data retention policy.

---

## Your Rights

Since SHIELD does not store personal data, there is no data to access,
correct, export, or delete. If you have questions about this policy,
contact us via the Devpost project page.

---

## Changes to This Policy

This policy may be updated as SHIELD evolves. The "Last updated" date
at the top reflects the most recent revision. Continued use of SHIELD
after policy changes constitutes acceptance of the revised policy.

---

## Acknowledgment

SHIELD is a student project built for the SafeSpace Hacks hackathon.
It is not operated by a registered company. Privacy commitments are
upheld as a matter of ethics and design philosophy, not regulatory
compliance. We encourage users who process sensitive personal situations
to review this policy and reach out with any questions.
