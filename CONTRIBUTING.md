# Contributing to SHIELD

Thanks for helping build a safety tool for students. SHIELD is developed **one sub-phase at a time, in the order of the [master build plan](docs/03-master-build-plan.md)**. Before picking up work, read the active phase's deep specification in [`docs/plans/`](docs/plans/).

## Development setup

```bash
pnpm install
cargo check --workspace
cargo test --workspace
```

Copy `.env.example` to `.env.local` for local development. Never commit real credentials, API keys, or message content.

Useful commands are collected in the root [`Makefile`](Makefile): `make dev`, `make build`, `make test`, `make lint`, `make fmt`, `make audit`.

## Workflow

1. **Pick the current sub-phase.** Check the roadmap in the [README](README.md#roadmap) and the phase spec. Avoid jumping ahead — later phases depend on earlier contracts.
2. **Implement against the spec.** Preserve the documented request/response shapes, middleware order, scoring bands, and prompt hard rules.
3. **Add tests.** Rust changes need unit tests; UI changes need component tests once Phase 10 lands.
4. **Keep documentation honest.** Update READMEs, diagrams, and status notes when behaviour changes. Regenerate PNGs from SVG with [`assets/generate.ps1`](assets/generate.ps1) or [`assets/generate.sh`](assets/generate.sh).
5. **Open a pull request.** Describe the sub-phase, what changed, how you verified it, and any deviation from the spec.

## Non-negotiable rules

- **PII stays client-side.** Never add a code path that sends names, emails, phone numbers, addresses, or credentials to the API.
- **No persistence.** SHIELD is analyze-and-forget. Do not add databases, message logs, or analytics that retain content.
- **No invented crisis advice.** If the model fails, return an explicit error. Never fabricate steps for someone in crisis.
- **Trauma-informed language.** Avoid blame, victim labels, and explicit wording in crisis flows.
- **Dependencies are deliberate.** The WASM crate avoids heavyweight JSON libraries on purpose; check binary size before adding one.

## Style

- Rust: `cargo fmt --all` and `cargo clippy --workspace -- -D warnings`
- TypeScript: strict mode, `pnpm lint`, `pnpm format`
- Docs: keep source snapshots in [`docs/`](docs/) intact; record revisions rather than silently rewriting history

## Reporting problems

Use GitHub issues for bugs and feature discussion. For vulnerabilities or sensitive safety issues, follow [`SECURITY.md`](SECURITY.md) instead — do not post exploit details or personal information publicly.
