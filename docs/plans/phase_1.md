# 🧠 PHASE 1 — ML Engine (Rust → WASM) — Full Deep Specification

> No code. Pure information. Input → Validation → Process → Output for every sub-phase.

---

## 1.1 — Rust WASM Crate Setup

### What This Is
A standalone Rust library crate configured to compile to WebAssembly. It is not a binary — it produces a `.wasm` file + JavaScript glue code that the browser loads.

---

### Crate Type Decision
Must be `cdylib` — this tells the Rust compiler to produce a C-compatible dynamic library, which is what wasm-pack needs to generate a `.wasm` file. Also include `rlib` so the crate can be tested natively without WASM.

---

### Dependencies — What Each One Does

| Crate | Version | Purpose |
|---|---|---|
| `wasm-bindgen` | 0.2.x | The bridge — lets Rust functions be called from JavaScript |
| `wasm-bindgen-futures` | 0.4.x | Converts Rust async functions into JS Promises |
| `serde` | 1.x | Rust struct ↔ JSON serialization |
| `serde_json` | 1.x | JSON parsing and generation |
| `regex` | 1.x | Compiled regex patterns for PII detection |
| `console_error_panic_hook` | 0.1.x | Makes Rust panics show as readable errors in browser console |

---

### Input
Nothing yet — this phase is configuration only.

---

### Validation Checklist
- `wasm-pack build --target web` must complete with zero errors
- Output `pkg/` directory must contain: `.wasm` file, `.js` glue file, `.d.ts` TypeScript types file, `package.json`
- `cargo check` on native target must also pass (for IDE support and testing)

---

### Process
1. Create `ml-engine/Cargo.toml` with workspace membership declared
2. Set `[lib]` section with both crate types
3. Set all dependencies with exact versions
4. Create `ml-engine/src/lib.rs` as the entry point — it re-exports all public functions from other modules
5. Run wasm-pack build to confirm the pipeline works before writing any logic

---

### Output
A working, empty WASM crate that compiles cleanly. The `pkg/` directory is the artifact — it contains everything the frontend needs to import the ML engine.

---

## 1.2 — Feature Extractor

### What This Is
Converts raw text into a numerical vector of 9 features. This vector is what the Random Forest classifier (1.4) consumes. The feature extractor must be deterministic — same input always produces the same vector.

---

### Input
- Raw text string (not yet PII-stripped at this stage — PII stripping happens first in 1.3, then features are extracted from the stripped text)
- Maximum length: 2000 characters (enforced upstream — extractor can assume this)
- Encoding: UTF-8

---

### Validation
- Empty string → return zero vector (all 9 features = 0.0), do not panic
- Non-UTF-8 bytes → Rust's `str` type enforces this at compile time, so invalid UTF-8 cannot reach this function
- Text longer than 2000 chars → truncate to 2000 before processing (defensive check even though upstream enforces it)

---

### The 9 Features — Precise Definitions

| # | Feature Name | Type | How to Compute | Why It Matters |
|---|---|---|---|---|
| 1 | `token_count` | f32 | Split on whitespace, count tokens | Scams are often short and punchy |
| 2 | `url_count` | f32 | Count strings matching `http`, `https`, `bit.ly`, `tinyurl` patterns | Phishing always has links |
| 3 | `urgency_score` | f32 | Count urgency keywords ÷ token_count | "Act now", "Limited time", "Urgent", "Expires today" |
| 4 | `money_score` | f32 | Count money keywords ÷ token_count | "$", "earn", "pay", "deposit", "fee", "transfer", "crypto", "bitcoin" |
| 5 | `caps_ratio` | f32 | Count uppercase characters ÷ total alpha characters | Scammers SHOUT to create urgency |
| 6 | `emoji_count` | f32 | Count Unicode emoji codepoints | Task scams use heavy emoji (💰🎉✅) |
| 7 | `sentence_length_variance` | f32 | Compute variance of sentence lengths in chars | Scam text has abnormal sentence rhythm |
| 8 | `external_link_ratio` | f32 | url_count ÷ token_count | High link density = high risk |
| 9 | `threat_keyword_score` | f32 | Count threat/pressure phrases ÷ token_count | "Account suspended", "Verify now", "Or else", "Arrested" |

---

### Urgency Keywords List (exhaustive)
act now, urgent, immediately, expires, limited time, last chance, today only, respond now, don't wait, deadline, hurry, asap, right now, within 24 hours, within 48 hours, time sensitive, before it's too late, final notice, final warning

---

### Money Keywords List (exhaustive)
$, USD, dollars, euros, pounds, payment, pay, earn, income, salary, deposit, fee, transfer, wire, crypto, bitcoin, ethereum, usdt, paypal, cashapp, venmo, zelle, gift card, amazon card, itunes card, investment, profit, returns, commission, bonus

---

### Threat Keywords List (exhaustive)
suspended, terminated, blocked, arrested, legal action, lawsuit, court, penalty, fine, violation, compromised, hacked, unauthorized, verify immediately, confirm identity, your account, your information, failure to comply

---

### Process (sequential steps)
1. Lowercase the entire text for keyword matching (keep original for caps_ratio calculation)
2. Compute caps_ratio on the original text before lowercasing
3. Split on whitespace to get token list
4. Run URL detection pass
5. Run urgency keyword scan (count occurrences)
6. Run money keyword scan
7. Run threat keyword scan
8. Count Unicode emoji codepoints (use Unicode ranges: 1F600–1F64F, 1F300–1F5FF, 1F680–1F6FF, 2600–26FF, 2700–27BF)
9. Split on sentence boundaries (`.`, `!`, `?`) to compute sentence length variance
10. Normalize all counts into ratios where relevant (scores ÷ token_count)
11. Return as `Vec<f32>` of exactly 9 elements in the order defined above

---

### Output
`Vec<f32>` — exactly 9 elements, all values between 0.0 and 1.0 (capped). Token count normalized: divide by 100, cap at 1.0. URL count normalized: divide by 10, cap at 1.0. All ratio features already 0–1 by definition.

Exposed to JavaScript as: `extract_features(text: &str) -> Vec<f32>` via wasm-bindgen.

---

## 1.3 — PII Stripper

### What This Is
The most privacy-critical component. Runs entirely on the user's device before any text leaves the browser. Replaces personally identifiable information with neutral placeholder tokens. This is what makes SHIELD's privacy claim credible and verifiable — not a policy, a technical guarantee.

---

### Input
- Raw text string — the exact thing the user typed or pasted
- No length restriction at this stage (strip everything, then length-check the result)

---

### Output
- Cleaned text string with PII replaced by tokens
- Runs before feature extraction AND before any API call

---

### Replacement Token Map (exact tokens, no variation)

| PII Type | Replacement Token | Detection Method |
|---|---|---|
| Email address | `[EMAIL]` | Regex: local part + @ + domain + TLD |
| US phone number | `[PHONE]` | Regex: (xxx) xxx-xxxx, xxx-xxx-xxxx, +1xxxxxxxxxx, 10 consecutive digits |
| International phone | `[PHONE]` | Regex: + followed by 1–3 digit country code, then 6–12 digits |
| Social Security Number | `[CREDENTIAL]` | Regex: xxx-xx-xxxx pattern |
| Credit card number | `[CREDENTIAL]` | Regex: 16 digits with optional dashes/spaces, Luhn-suggestive patterns |
| Physical address | `[ADDRESS]` | Regex: number + street name + street type (St, Ave, Rd, Blvd, Dr, Ln, Way) |
| API keys / tokens | `[CREDENTIAL]` | Regex: strings 32+ chars of alphanumeric+special that follow "key:", "token:", "password:", "secret:" |
| Passwords | `[CREDENTIAL]` | Regex: strings following "password is", "my password", "pwd:" |

---

### Validation Rules
- Empty string → return empty string, no error
- If no PII found → return original string unchanged
- Replacement must be non-destructive to surrounding text — a replaced phone number should not eat adjacent words
- Order of operations matters: apply longest/most specific patterns first to avoid partial matches corrupting later passes (e.g., strip credit cards before stripping 16-digit phone numbers)
- After stripping, if the resulting text is shorter than 10 characters → still return it (legitimate after stripping)

---

### Process (sequential, ordered)
1. Apply credit card regex first (most specific — 16 digits with format)
2. Apply SSN regex
3. Apply email regex
4. Apply international phone regex (more specific — has + prefix)
5. Apply US phone regex
6. Apply API key / token regex
7. Apply password pattern regex
8. Apply physical address regex (least specific — run last to avoid false positives)
9. Return stripped string

---

### Edge Cases to Handle
- Multiple emails in one text → all replaced individually
- Phone number written as words ("eight hundred") → not replaced (regex only catches numeric patterns — acceptable limitation, document it)
- Partial matches at word boundaries → use word boundary assertions in regex to avoid replacing substrings inside larger words
- Unicode phone numbers (Arabic-Indic numerals) → normalize to ASCII digits before scanning

---

### Exposed Function
`strip_pii(text: &str) -> String` via wasm-bindgen

---

## 1.4 — Random Forest Classifier

### What This Is
A pre-trained Random Forest model encoded as static data inside the Rust binary. It takes the 9-feature vector from 1.2 and outputs a risk score from 0.0 to 1.0 plus a list of which features contributed most to the score. This is Layer 1 of the 3-layer analysis.

---

### Why Encode as Static Rust Const (Not ONNX)
ONNX Runtime Web adds ~8MB to the WASM bundle and requires async initialization. For a Random Forest with 9 features and 100 trees, the entire model fits in under 50KB as a static Rust data structure. No external runtime needed. Loads in zero additional time.

---

### Model Architecture Specification

| Parameter | Value | Reasoning |
|---|---|---|
| Number of trees | 100 | Standard for small feature sets; diminishing returns beyond 100 |
| Max depth per tree | 8 | Prevents overfitting on training data |
| Features per split | 3 (√9 rounded) | Standard RF heuristic: √n_features |
| Voting method | Soft voting (average probabilities) | More reliable than hard majority voting |
| Output | f32 between 0.0 and 1.0 | Probability of being a scam |

---

### Training Data Specification (what you need before writing the model)
You need labeled examples before you can encode tree weights. Here is the minimum viable training set:

| Category | Min Examples | Source |
|---|---|---|
| Task/job scams | 30 | Real scam reports from BBB Scam Tracker |
| Phishing messages | 30 | Public phishing databases (PhishTank) |
| Romance/social engineering | 20 | FTC consumer alerts |
| QR/quishing scams | 20 | FTC 2026 alerts |
| Investment/crypto scams | 20 | SEC investor alerts |
| Legitimate job postings | 40 | Real job boards |
| Legitimate emails | 40 | Your own safe emails |
| Legitimate promotions | 20 | Real retail promotions |

**Total minimum: 220 labeled examples** — run through feature extractor to get 220 × 9 feature vectors, label each 1 (scam) or 0 (safe).

---

### How to Actually Train the Model (without leaving Rust)
Since you can't use scikit-learn inside WASM, the approach is:
1. Write a **native Rust training script** (separate from the WASM crate — a `[[bin]]` target in `ml-engine`)
2. Training script reads labeled CSV → runs feature extractor → trains Random Forest → serializes tree structure to Rust source code as a `const` array
3. The serialized tree structure is a file like `trained_forest.rs` that gets included in the WASM crate via `include!()` macro
4. This way: training runs on your machine (native speed), inference runs in the browser (WASM)

---

### Tree Structure Data Format
Each tree node contains:
- Feature index (0–8): which of the 9 features this node splits on
- Threshold (f32): the split value
- Left child index: index in the flat node array (go left if feature ≤ threshold)
- Right child index: index in the flat node array (go right if feature > threshold)
- Is leaf flag: boolean
- Leaf value (f32): only valid if is_leaf — the probability vote for this leaf

Stored as a flat array of nodes per tree. 100 trees × up to 255 nodes each (depth 8 max) = maximum 25,500 node records. At ~20 bytes per node = ~500KB total — acceptable.

---

### Inference Process (at runtime in browser)
1. Receive 9-feature vector
2. For each of 100 trees: traverse from root, follow left/right based on feature threshold comparisons, reach leaf, collect leaf probability value
3. Average all 100 leaf probabilities → raw score (0.0–1.0)
4. Multiply by 100 → integer 0–100 (the Layer 1 score)
5. For feature importance: track which feature index was used at the most decision nodes during traversal — top 3 become the "contributing flags"

---

### Contributing Flags Mapping
Map feature index → human-readable flag name:

| Index | Flag Name When High |
|---|---|
| 0 | "Unusually short message" or "Unusually long message" |
| 1 | "Contains suspicious links" |
| 2 | "High urgency language" |
| 3 | "Money-related content" |
| 4 | "Excessive capitalization" |
| 5 | "Heavy emoji usage" |
| 6 | "Irregular sentence patterns" |
| 7 | "Abnormally high link density" |
| 8 | "Threat or pressure language" |

---

### Input
`Vec<f32>` — exactly 9 elements from feature extractor

### Validation
- Input must have exactly 9 elements — if not, return score 0.0 with error flag (do not panic)
- All values must be finite f32 (not NaN, not infinity) — if any are invalid, clamp to 0.0

### Output
JSON object exposed to JavaScript:
- `score`: integer 0–100
- `contributing_flags`: array of up to 3 flag name strings
- `layer`: string "on_device_rf" (so frontend knows which layer this came from)
- `processing_ms`: f32 (how long inference took — displayed to user as a trust signal)

---

## 1.5 — RAG Pattern Matcher

### What This Is
Retrieval-Augmented Generation — but the "retrieval" part only. No generation here. It scans the input text against two JSON knowledge bases embedded in the WASM binary and returns matched pattern names with their severity and category. This is Layer 3 of the 3-layer analysis.

---

### Knowledge Base 1: `scamPatterns.json`

**Structure per entry:**
- `id`: unique string identifier
- `category`: one of the 6 scam categories
- `name`: human-readable pattern name (e.g., "Upfront Fee Request")
- `description`: one sentence explaining the pattern
- `indicators`: array of strings — text patterns that signal this scam
- `severity`: "high" | "medium" | "low"
- `weight`: float 0.0–1.0 (contribution to RAG score)

**Minimum content requirement:** 8+ patterns per category × 6 categories = 48 minimum entries

**6 categories with key patterns:**

| Category | Key Patterns to Include |
|---|---|
| Phishing | Fake login links, credential harvesting, spoofed sender, security alert fake |
| Task/Job Scam | Upfront fee, too-good salary, no interview required, gift card payment, task rating scam |
| Impersonation | Government agency fake, bank fake, CEO/boss impersonation, tech support fake |
| QR/Quishing | QR code in email, QR code replaces payment terminal, QR code "prizes" |
| Investment/Crypto | Guaranteed returns, pump and dump signals, celebrity endorsement fake, liquidity pool scam |
| Romance/Social Engineering | Love bombing, isolation request, emergency money request, overseas military story |

---

### Knowledge Base 2: `redFlagPhrases.json`

**Structure per entry:**
- `phrase`: exact string or partial match string
- `match_type`: "exact" | "contains" | "starts_with" | "regex"
- `severity`: "high" | "medium" | "low"
- `weight`: float 0.0–1.0
- `category`: which scam category this phrase is associated with
- `explanation`: one sentence — why this phrase is a red flag (shown to user)

**Minimum 100 entries required.** Key phrases to include:
- "send gift cards"
- "verify your account"
- "you have been selected"
- "click here to claim"
- "your package is on hold"
- "IRS notice"
- "FBI warning"
- "investment opportunity"
- "work from home"
- "no experience needed"
- "earn $500 a day"
- "deposit required"
- "training fee"
- "limited spots available"
- "act within 24 hours"
- "your computer is infected"
- "Microsoft support"
- "Apple security"
- "Amazon account suspended"
- "PayPal unusual activity"

---

### Matching Algorithm

**Three match types in order of cost (cheapest first):**

1. **Exact match**: Check if the phrase appears verbatim in the lowercased text. O(n) string search.
2. **Contains match**: Same as exact but allows the phrase to appear as a substring. Same cost.
3. **Regex match**: Only for entries marked `match_type: "regex"`. More expensive — run last.

**Scoring:**
- For each matched entry: add its `weight` to a running total
- Cap running total at 1.0
- Multiply by 100 → RAG score (0–100 integer)
- Collect all matched `name` values → these become the red flag names for the UI

---

### Input
- Lowercased, PII-stripped text string

### Validation
- Empty string → return score 0, empty matches array
- Both JSON files must be loaded at WASM initialization time (via `include_str!()`) — if parsing fails at startup → panic with clear error message (this is a build error, not a runtime error)

### Process
1. Parse both JSON files at WASM module init time (once, cached in module-level `static`)
2. On each call: iterate all `redFlagPhrases` entries, run appropriate match type, collect hits
3. Then iterate `scamPatterns` entries, check if any indicators match, collect hits
4. Merge scores and deduplicate matched names
5. Sort matched items by weight descending
6. Return top 10 matches maximum (avoid overwhelming the user)

### Output
JSON object exposed to JavaScript:
- `score`: integer 0–100
- `matched_patterns`: array of objects, each with `name`, `category`, `severity`, `explanation`
- `layer`: string "rag_pattern_match"
- `match_count`: integer (total patterns matched, even if top 10 returned)

---

## 1.6 — WASM Build & Optimization

### What This Is
The build pipeline that converts your Rust source into a browser-ready WebAssembly binary. Optimization here directly impacts the performance targets (< 5ms inference, < 400KB binary).

---

### Build Target
`wasm32-unknown-unknown` — the standard browser WebAssembly target. "unknown-unknown" means: no operating system, no standard library filesystem/networking access. This is a security property — the WASM module literally cannot make network requests.

---

### Build Command Breakdown
`wasm-pack build --target web --release`

| Flag | What It Does |
|---|---|
| `--target web` | Generates ESM module (modern JS import syntax) |
| `--release` | Enables Rust release optimizations (opt-level = 3 by default) |
| No `--target nodejs` | Avoid this — it generates CommonJS, not ESM |
| No `--target bundler` | Avoid this for direct browser loading |

---

### SIMD Optimization
RUSTFLAGS="-C target-feature=+simd128" enables WebAssembly SIMD instructions.
- Benefit: up to 4× speedup for f32 vector operations (which is exactly what the RF classifier does — lots of f32 comparisons)
- Compatibility: supported in Chrome 91+, Firefox 89+, Safari 16.4+ — all modern browsers
- How to set: add to `.cargo/config.toml` under `[target.wasm32-unknown-unknown]`

---

### wasm-opt Optimization Passes
wasm-opt is a separate tool (from the Binaryen project) that runs optimization passes on the compiled `.wasm` binary after Rust produces it.

| Pass Flag | What It Does |
|---|---|
| `-O3` | Maximum optimization level |
| `--enable-simd` | Preserves SIMD instructions (don't let wasm-opt strip them) |
| `--strip-debug` | Removes debug symbols from release binary |
| `--zero-filled-memory` | Reduces binary size by not encoding zero-filled sections |

Run after wasm-pack. Input: the `.wasm` file in `pkg/`. Output: optimized `.wasm` file (overwrite in place).

---

### Size Budget

| Component | Target Size | After wasm-opt |
|---|---|---|
| Core logic (extractor + stripper + matcher) | < 150KB | Achievable |
| Random Forest model (static const) | < 200KB | Achievable with 100 trees, depth 8 |
| Regex engine (compiled patterns) | < 50KB | Achievable |
| **Total** | **< 400KB** | **Target** |

If budget is exceeded: quantize tree weights from f32 to f16 (halves model size), or reduce tree count to 50 (halves model size with minimal accuracy loss).

---

### Validation
- Final `.wasm` file must load in browser without errors
- All three exported functions must be callable from JavaScript console
- Size must be under 400KB before gzip, under 150KB after gzip
- No `unsafe` blocks in the codebase except where explicitly documented
- `cargo audit` must report zero vulnerabilities

---

### Output
The `pkg/` directory containing:
- `ml_engine_bg.wasm` — the optimized binary
- `ml_engine.js` — JavaScript glue code
- `ml_engine.d.ts` — TypeScript type definitions
- `package.json` — for npm/pnpm workspace consumption

Copy this `pkg/` to `frontend/src/wasm/` for the frontend to import.

---

## 1.7 — Browser Integration Test

### What This Is
A standalone verification that everything from 1.1 through 1.6 actually works together in a real browser environment — not just in Rust unit tests or wasm-pack's test harness.

---

### Test Page Specification
A single HTML file (not React — pure HTML so there are zero dependencies) that:
1. Loads the WASM module via ESM import
2. Runs all three exported functions against 4 test inputs
3. Logs results to the page (not just console — visible without DevTools)
4. Displays execution time for each call

---

### 4 Test Inputs Required

**Test 1 — Known scam (should score high):**
Input: "URGENT: You have been selected for a remote job earning $800/day! No experience needed. Send $50 training fee via gift card to get started. Limited spots — ACT NOW! Click here: bit.ly/job123"
Expected: RF score > 70, RAG matches ≥ 3 patterns, PII strip changes nothing (no PII in this text)

**Test 2 — Clean message (should score low):**
Input: "Hi! Just wanted to confirm our meeting tomorrow at 2pm in the conference room. Let me know if that works for you."
Expected: RF score < 35, RAG matches 0 patterns, PII strip changes nothing

**Test 3 — PII-heavy text (verify PII stripping):**
Input: "My name is John Smith, email is john@email.com, phone 555-123-4567, SSN 123-45-6789. Please verify."
Expected: Stripped output contains `[EMAIL]`, `[PHONE]`, `[CREDENTIAL]` tokens. No original PII in stripped output.

**Test 4 — Ambiguous message (should score mid-range):**
Input: "Hey! I found this great opportunity to earn extra income from home. It's totally legitimate — my friend made $200 last week. Interested?"
Expected: RF score 35–69 (suspicious range), RAG matches 1–2 patterns

---

### Performance Measurements to Record

| Measurement | Method | Target |
|---|---|---|
| WASM module load time | `performance.now()` before/after `init()` | < 50ms |
| PII strip execution | `performance.now()` before/after `strip_pii()` | < 1ms |
| Feature extraction | `performance.now()` before/after `extract_features()` | < 1ms |
| RF classification | `performance.now()` before/after `classify_text()` | < 5ms |
| RAG pattern match | `performance.now()` before/after `match_patterns()` | < 2ms |
| Total pipeline (all steps) | Start to finish | < 10ms |

---

### Validation Pass Criteria
All 4 tests must produce output in expected ranges. All 5 performance measurements must meet targets. If any test fails:
- RF score wrong → retrain model or recheck feature extractor normalization
- PII not stripped → debug regex patterns (most likely: word boundary assertion issue)
- RAG score wrong → check JSON loading (most common failure: `include_str!()` path incorrect)
- Performance miss → profile with browser DevTools Performance tab, identify hot path, enable SIMD if not already enabled

---

### Output of Phase 1 (What You Have When Done)
A fully working, browser-tested WebAssembly ML engine that:
- Strips PII in < 1ms
- Classifies scam risk in < 5ms
- Matches 100+ known patterns in < 2ms
- Runs entirely on the user's device — zero network calls
- Produces typed JSON output the React frontend can consume directly
- Is under 400KB and loads in under 50ms
- Forms Layer 1 and Layer 3 of SHIELD's 3-layer analysis system

---

**This is everything you need for Phase 1, top to bottom. Say `Phase 2` when ready.** 🦀