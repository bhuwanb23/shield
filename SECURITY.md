# Security policy

SHIELD is a pre-release student safety project. Security and privacy fixes are prioritised over new features.

## Reporting a vulnerability

Please report privately through GitHub's **Security → Report a vulnerability** flow on this repository. Include:

- affected component (backend, WASM engine, edge, frontend, or extension)
- reproduction steps or a minimal proof of concept
- potential impact, especially anything that could expose a student's personal information

Please **do not** open a public issue for vulnerabilities, and never include real message content, credentials, or personally identifiable information in a report.

## What we protect

| Boundary | Control |
|---|---|
| Personal information | PII stripped in WASM before any API call; backend regex guard as a second line |
| Prompt injection | Input sanitizer blocks control characters, bidi overrides, and known injection markers |
| Abuse | Per-IP token bucket, 30-second request timeout, Cloudflare edge (Phase 3) |
| Upstream failure | Retry limits, circuit breaker, and static fallback; no invented crisis plans |
| Deployment | Distroless non-root image, HTTPS-only, pinned toolchain and lockfile |

## Out of scope

- Vulnerabilities in OpenAI or other third-party services we do not control
- Abuse of a user's own device by someone with physical or administrator access
- Claims that a scam will always be detected — SHIELD is decision support, not a guarantee

## Response

Reports are reviewed on a best-effort basis; there is no formal SLA while the project is pre-release. We will acknowledge a private report, work on a fix, and coordinate disclosure with you.

See [`README.md`](README.md#safety-and-limitations) for the project's safety limitations and the validation boundary in [`docs/README.md`](docs/README.md).
