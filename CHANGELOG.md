# Changelog

All notable changes to **Rent_A_Basa (ভাড়া)** and its project
documentation are recorded here. Format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); the application
follows [Semantic Versioning](https://semver.org/). Dates are `YYYY-MM-DD`
in `Asia/Dhaka`.

## How to write an entry

-   Add entries under `[Unreleased]` in the **same pull request** as the
    change. One line per change, written for a reader who did not see
    the code: what changed and why it matters.
-   Categories: **Added**, **Changed**, **Deprecated**, **Removed**,
    **Fixed**, **Security**, **Breaking**, **Integrity** (anything that
    changes hashing, canonical JSON, contract templates or verification
    results), **Decisions** (an OWNER DECISION was answered), **Docs**.
-   Link the requirement or phase when useful, e.g. `(FR-09, Phase 6)`.
-   Never put secrets, personal data, exploit details or real
    agreement/photo content in an entry.
-   At release, rename `[Unreleased]` to the version and date and start a
    new empty `[Unreleased]`.

---

## [Unreleased]

### Added
-   `docs/15-DEVELOPER-RULES.md`: language/tooling, git workflow, PR
    checklist, code/API/frontend/database rules, areas needing human
    review, definition of done, and change management.
-   `CHANGELOG.md` (this file) and the agent rule
    `.agents/rules/60-changelog.md`.
-   Workflow `.agents/workflows/update-changelog.md` and skill
    `.agents/skills/changelog-entry/SKILL.md`.
-   `docs/decisions.md` template for recording answered OWNER DECISIONS.

### Changed
-   `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`: point to the developer rules
    and require a changelog entry for every change.
-   `.agents/workflows/finish-phase.md` and the `phase-report` skill now
    check the changelog.
-   `docs/12-AGENT-EXECUTION-PLAN.md`: new OWNER DECISION D16
    (TypeScript default) and D17 (branch protection and reviewer).
-   `docs/INDEX.md` and `README.md` list the new files.

---

## [0.2.0-docs] — 2026-11-09

### Changed
-   **Project renamed** from "Bhara" to **Rent_A_Basa (ভাড়া)** across all
    documents, rules, skills and workflows. Identifiers: slug
    `rent-a-basa`, database/code `rent_a_basa`.
-   Design references replaced with the `Rent_A_Basa_WebDesign`
    repository: five `.dc.html` screens plus the `index.html` review
    portal. PNG screenshots are older than the rename and still show
    "Bhara"; the `.dc.html` files are the source of truth.
-   `docs/09-UI-DESIGN-SPEC.md`: unified navigation (Landing: Find a
    home, Agreement, Community, Profile; other pages add Home and
    Sign in/out); "List a property" is no longer in the nav.
-   **Community** is now in scope (previously optional), built in
    Phase 8 after the core flow.
-   `docs/01-PROJECT-BRIEF.md`: SDP-4 context and naming conventions.

### Added
-   OWNER DECISION **D14** (Community peer reviews and mediation
    resources are named on the portal but not designed) and **D15**
    (signed-out navigation and the landlord "List a property" entry).
-   Moderation basics for Community in FR-16.

### Docs
-   Explicit note that the design portal `index.html` is a review tool,
    not an application screen.

---

## [0.1.1-docs] — 2026-11-09

### Added
-   Agent configuration for Antigravity and compatible tools: `AGENTS.md`,
    `GEMINI.md`, `CLAUDE.md`.
-   `.agents/rules/` (guardrails, backend, contracts, frontend/UI, AI
    layer, testing), `.agents/skills/` (phase-report, source-verification,
    contract-template-review, rent-schedule-check) and
    `.agents/workflows/` (start-phase, finish-phase, add-migration).

---

## [0.1.0-docs] — 2026-11-08

### Added
-   Initial documentation pack (README and files 01–14): project brief,
    requirements and acceptance criteria, architecture, AI services and
    guardrails, PostgreSQL schema, API and background jobs, smart
    contracts and blockchain, notifications and PDF reports, UI design
    specification, deployment, security/privacy/compliance, agent
    execution plan (Phase 0–8, owner decisions D1–D13), testing, and
    environment variables.
-   Reference material: project proposal PDF and the first set of five
    design mockups.

### Docs
-   Documented mismatches to resolve: "Pay now" and "Deposit held"
    wording versus the no-money-movement rule; Community not in the
    proposal; undefined meaning of "Verified"; screens with no mockup.
