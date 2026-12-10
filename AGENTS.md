# SHIELD — Project Rules

## Git (hard rule from the user)

- **Never commit. The user commits only.** Do not run `git commit`, `git push`, or
  create branches/tags/PRs unless the user explicitly asks for that specific action
  in that message. Leave changes in the working tree and report what changed;
  the user will review and commit themselves.
- `git add` only when the user asks; otherwise don't stage either.

## General

- Local validation only until the user says otherwise — no deploys.
- Follow the phased docs in `docs/plans/`; the backend (`backend/src/models.rs`)
  is the source of truth for API shapes when a spec draft disagrees.
