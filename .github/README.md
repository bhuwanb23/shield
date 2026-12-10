# .github

GitHub automation and repository metadata for SHIELD.

- `workflows/ci.yml` — placeholder job only. The full test, lint, and audit pipeline is planned for **Phase 12** (DevOps & CI/CD).
- `deploy.yml` — not created yet. Fly.io and Cloudflare deployments are also part of Phase 12.

Until the CI pipeline lands, validate locally with `make test`, `make lint`, and `make audit`. See [CONTRIBUTING.md](../CONTRIBUTING.md) and the [master build plan](../docs/03-master-build-plan.md).
