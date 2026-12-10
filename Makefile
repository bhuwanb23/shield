# SHIELD — unified monorepo commands.
#   make dev     → start all dev servers
#   make build   → build every workspace
#   make test    → run every test suite
#   make deploy  → trigger the full deploy (backend + edge)
#
# Note: on Windows this Makefile expects `make` (Git Bash / MSYS2) and
# POSIX-style paths. Rust workspaces run through cargo; TS workspaces
# through pnpm.

.PHONY: dev dev-backend dev-frontend dev-edge build build-rust build-ts test test-rust test-ts deploy deploy-backend deploy-edge fmt lint audit setup clean

# ─── Dev ───
# Backend hot-reloads with cargo-watch; frontend uses the Vite dev server.
# Both dev targets are live (Phase 4 frontend core is implemented).
dev: dev-backend dev-frontend

dev-backend:
	cargo watch -w backend -x "run -p shield-backend"

dev-frontend:
	pnpm --filter frontend dev

dev-edge:
	pnpm --filter extension dev

# ─── Build ───
build: build-rust build-ts

build-rust:
	cargo build --workspace

build-ts:
	pnpm -r build

# ─── Test ───
test: test-rust test-ts

test-rust:
	cargo test --workspace

test-ts:
	pnpm -r test

# ─── Deploy ───
# Deploy targets call the platform CLIs directly once configured; the full
# automated pipeline (tests + lint + deploy) lands in Phase 12.
deploy: deploy-backend deploy-edge

deploy-backend:
	cd backend && fly deploy

deploy-edge:
	cd edge && wrangler deploy

# ─── Hygiene ───
fmt:
	cargo fmt --all
	pnpm -r exec prettier --write .

lint:
	cargo clippy --workspace --all-targets -- -D warnings
	pnpm -r lint

audit:
	cargo audit
	pnpm audit

setup:
	pnpm install
	cargo check --workspace

clean:
	cargo clean
	pnpm -r exec rimraf dist node_modules/.vite 2>/dev/null || true
