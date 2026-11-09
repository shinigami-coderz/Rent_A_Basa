# Rent_A_Basa (ভাড়া) — Agent-ready repository skeleton

Drop this folder's contents at the **root of the project repository**
and open it in Antigravity (or any agent that reads `AGENTS.md`).

```text
AGENTS.md                 main instructions (source of truth)
CHANGELOG.md              change log (Keep a Changelog format)
GEMINI.md                 Antigravity entry point, points to AGENTS.md
CLAUDE.md                 Claude Code entry point, imports AGENTS.md
.agents/
  rules/                  standing rules (each file under 12,000 chars)
    00-guardrails.md  10-backend.md  20-contracts.md
    30-frontend-ui.md 40-ai-layer.md 50-testing.md
    60-changelog.md
  skills/                 task playbooks (SKILL.md per folder)
    phase-report/  source-verification/
    contract-template-review/  rent-schedule-check/  changelog-entry/
  workflows/              step-by-step procedures
    start-phase.md  finish-phase.md  add-migration.md  update-changelog.md
docs/                     full specification (INDEX.md, 01–15, decisions.md)
  reference/              proposal PDF + design repo (index.html portal,
                          5 .dc.html screens, PNGs)
```

## How to start

Tell the agent:

> Read AGENTS.md, then docs/INDEX.md and docs/12-AGENT-EXECUTION-PLAN.md.
> Start Phase 0 (discovery). Ask me the owner decisions D1–D17 before
> writing code.

## Notes

- Updated for the Rent_A_Basa rename, the unified nav and Community now being in
scope (built last). New open decisions: D14 (Community peer reviews and
mediation resources) and D15 (signed-out nav, "List a property" entry).

- Antigravity reads rules from `.agents/rules/` (the older `.agent/`
  singular folder still works in older projects) and skills from
  `.agents/skills/`. Workflows can also be created in the Workflows pane
  of the customization panel; if the `.agents/workflows/` files are not
  picked up automatically, add them there (title and description are in
  the first two lines of each file).
- Rule activation (always on vs glob-scoped) is set in the Antigravity
  customization panel. Suggested: `00-guardrails.md` and
  `50-testing.md` and `60-changelog.md` always on; `10-backend.md` for `apps/api/**` and
  `db/**`; `20-contracts.md` for `contracts/**`; `30-frontend-ui.md` for
  `apps/web/**`; `40-ai-layer.md` for `ai/**`.
- Keep `AGENTS.md` current when commands or decisions change.
