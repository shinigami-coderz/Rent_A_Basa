# Changelog and developer rules (always on)

Full rules: `docs/15-DEVELOPER-RULES.md`. Log: `CHANGELOG.md`.

## Before you start any change

- Read `docs/15-DEVELOPER-RULES.md` §4 (code), §8 (areas needing human
  review) and §9 (definition of done).
- If the change touches an area in §8, say so in your plan and do not
  treat your own approval as sufficient review.

## For every change you make

1. Add a line under `[Unreleased]` in `CHANGELOG.md` **in the same
   change**. One line, plain language: what changed and why it matters.
2. Pick the right category: Added, Changed, Deprecated, Removed, Fixed,
   Security, Breaking, Integrity, Decisions, Docs.
3. Use **Integrity** for anything affecting hashing, canonical JSON,
   contract templates, signing or verification results.
4. Use **Decisions** when an OWNER DECISION is answered: also add the row
   to `docs/decisions.md`.
5. Link the requirement or phase, e.g. `(FR-09, Phase 6)`.

## Never

- Put secrets, personal data, exploit details or real document content
  in a changelog entry or commit message.
- Rewrite or delete past released entries; add a new entry instead.
- Mark a task done without a changelog entry when one is required.
- Change `AGENTS.md`, `.agents/**`, CI config or major dependency
  versions without logging it and flagging it for human review.

## Commits and PRs

- Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`,
  `chore:`); small, one concern each; imperative subject ≤ 72 chars.
- Use the PR checklist in `docs/15-DEVELOPER-RULES.md` §3.
- Keep the branch name format: `feat/…`, `fix/…`, `docs/…`, `chore/…`,
  `phase-<n>/…`.
