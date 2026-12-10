# SHIELD visual assets

Brand marks and technical diagrams used by the [root README](../README.md), documentation, and presentations.

GitHub's Markdown renderer does not display SVG files referenced from a repository, so **use the PNG exports in `images/`**. The matching SVG in `src/` remains the editable source of truth.

## Regenerating PNGs

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\assets\generate.ps1   # Windows PowerShell 5.1
# or: pwsh ./assets/generate.ps1                                          # PowerShell 7+
```

```bash
sh ./assets/generate.sh             # Linux/macOS — 2x PNGs via Chromium/Chrome
```

Set `-Scale 1` (PowerShell) for 1x exports. No npm packages are required — the scripts drive a locally installed Chromium-based browser in headless mode.

## Asset index

| Source | Export | Purpose |
|---|---|---|
| [`src/banner.svg`](src/banner.svg) | [`images/banner.png`](images/banner.png) | GitHub social preview / README hero |
| [`src/logo.svg`](src/logo.svg) | [`images/logo.png`](images/logo.png) | Square brand mark |
| [`src/wordmark.svg`](src/wordmark.svg) | [`images/wordmark.png`](images/wordmark.png) | Horizontal lockup |
| [`src/architecture.svg`](src/architecture.svg) | [`images/architecture.png`](images/architecture.png) | Browser → edge → API → LLM topology |
| [`src/three-layer-analysis.svg`](src/three-layer-analysis.svg) | [`images/three-layer-analysis.png`](images/three-layer-analysis.png) | RF / LLM / RAG weighting and scoring |
| [`src/scan-mode-flow.svg`](src/scan-mode-flow.svg) | [`images/scan-mode-flow.png`](images/scan-mode-flow.png) | Scan Mode user journey |
| [`src/verdict-scale.svg`](src/verdict-scale.svg) | [`images/verdict-scale.png`](images/verdict-scale.png) | Score bands, uncertainty, confidence |
| [`src/crisis-mode-flow.svg`](src/crisis-mode-flow.svg) | [`images/crisis-mode-flow.png`](images/crisis-mode-flow.png) | Crisis Mode response journey |
| [`src/triage-engine.svg`](src/triage-engine.svg) | [`images/triage-engine.png`](images/triage-engine.png) | Deterministic branching and severity |
| [`src/middleware-stack.svg`](src/middleware-stack.svg) | [`images/middleware-stack.png`](images/middleware-stack.png) | Axum middleware execution order |
| [`src/privacy-pipeline.svg`](src/privacy-pipeline.svg) | [`images/privacy-pipeline.png`](images/privacy-pipeline.png) | Where PII is stripped and why |
| [`src/api-contracts.svg`](src/api-contracts.svg) | [`images/api-contracts.png`](images/api-contracts.png) | The five HTTP endpoints |
| [`src/circuit-breaker.svg`](src/circuit-breaker.svg) | [`images/circuit-breaker.png`](images/circuit-breaker.png) | OpenAI retry / breaker state machine |
| [`src/roadmap.svg`](src/roadmap.svg) | [`images/roadmap.png`](images/roadmap.png) | 14-phase build plan status |
| [`src/monorepo-map.svg`](src/monorepo-map.svg) | [`images/monorepo-map.png`](images/monorepo-map.png) | Workspaces and implementation status |

## Design tokens

| Token | Hex | Use |
|---|---|---|
| Base | `#0F0C29` | Backgrounds, hero cards |
| Indigo | `#4F46E5` | Primary structure, client surfaces |
| Violet | `#7C3AED` | AI / model surfaces |
| Cyan | `#06B6D4` | Data flow, local compute |
| Emerald | `#10B981` | Safe, implemented, privacy |
| Amber | `#F59E0B` | Suspicious, next up |
| Red | `#EF4444` | Danger, crisis surfaces |
| Crisis base | `#1A0A0A` | Crisis Mode diagrams |

Type: Segoe UI / system sans for labels, Consolas / monospace for paths, formulas, and tokens.

Keep diagrams dark-background and high-contrast so they read in both GitHub themes. When adding a diagram, add a matching `src/*.svg`, export to `images/*.png`, and list it above.
