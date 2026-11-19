# GEMINI.md — Rent_A_Basa (ভাড়া)

This workspace is the **Rent_A_Basa Rental Agreement and Deposit Tracker**.
Your full instructions are in `AGENTS.md` at the repository root. Read it
completely before doing anything, then follow `docs/12-AGENT-EXECUTION-PLAN.md`.

## Antigravity-specific notes

- Scoped rules: `.agents/rules/`. Task playbooks: `.agents/skills/`.
  Procedures: `.agents/workflows/`.
- Plan before acting. For each phase, write a short plan, wait for the
  owner's go-ahead when an OWNER DECISION is involved, then implement.
- Produce reviewable artifacts: the phase report (format in
  `AGENTS.md`), test output, and screenshots of UI work checked against
  `docs/reference/design-mockups/`.
- Do not use the browser to sign in to third-party services, create
  accounts, or fund wallets. Ask the owner to do that.
- Do not run terminal commands that deploy, delete data, or touch
  anything outside this workspace without asking.

## Developer rules and changelog

Follow `docs/15-DEVELOPER-RULES.md`. Every change needs a line under
`[Unreleased]` in `CHANGELOG.md`; risky areas (auth, wallets, contracts,
hashing, migrations, deduction logic, agent config) need human review.

## The five rules to remember

1. The platform never holds or moves money.
2. No personal data on-chain; test/private networks only.
3. AI fills template parameters only, never writes contract code, and its
   output is a suggestion humans confirm.
4. Never invent legal rules, APIs, model names or network parameters;
   verify and record them, or ask.
5. Locked records are immutable; do not claim a phase is done unless its
   exit criteria are met.
