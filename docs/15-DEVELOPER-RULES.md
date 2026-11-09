# 15 --- Developer Rules

These rules apply to **every contributor, human or agent**. They sit
above personal preference. If a rule conflicts with `AGENTS.md`, the
stricter one wins. Items marked **OWNER DECISION** need an answer before
they are fixed; the default shown is what to use meanwhile.

## 1. Language and tooling

| Topic | Rule |
|---|---|
| Language | TypeScript for API, web and tooling (**D16**, default; the proposal names Node.js and React, not TypeScript) |
| Runtime | Node.js LTS, version pinned in `.nvmrc` and `engines`; verify the current LTS from nodejs.org when you set it |
| Package manager | One manager for the whole repo (pick in Phase 2, commit its lockfile, never mix) |
| Formatting | Prettier, single config at the root, enforced in CI and pre-commit |
| Linting | ESLint with TypeScript and security plugins; zero warnings allowed on `main` |
| Contracts | Solidity with a pinned compiler; Hardhat; formatting via the repo's chosen Solidity formatter |
| Versions | Pin every dependency and image tag; never `latest`; commit lockfiles |

## 2. Git workflow

-   `main` is always releasable and protected: no direct pushes, no force
    pushes, CI must pass, at least one review (the owner or a human
    teammate for anything touching the areas in §8).
-   Branch names: `feat/<short-topic>`, `fix/<short-topic>`,
    `docs/<short-topic>`, `chore/<short-topic>`, `phase-<n>/<topic>`.
-   Small pull requests (aim ≤ 400 changed lines, one concern each).
-   **Conventional Commits**: `feat:`, `fix:`, `docs:`, `test:`,
    `refactor:`, `chore:`, `perf:`, `build:`, `ci:`. Imperative mood,
    subject ≤ 72 chars, body explains why. Mark breaking changes with
    `!` and a `BREAKING CHANGE:` footer.
-   Never commit: `.env`, keys, tokens, real personal data, real
    agreements or photos, build output, large binaries without owner
    approval.
-   Squash-merge by default; keep the PR title in Conventional Commit
    form.

## 3. Pull request checklist (copy into every PR)

```text
[ ] Linked requirement / phase / issue
[ ] Tests added or updated; all tests pass locally and in CI
[ ] Lint, format and type checks pass
[ ] No secrets, personal data or real documents added
[ ] Hard rules in AGENTS.md respected (no money movement, no PII on-chain,
    test chains only, AI suggestion-only)
[ ] Docs updated where behaviour, API, schema, env vars or UI changed
[ ] CHANGELOG.md updated under [Unreleased]
[ ] Migration is forward-only and tested on a fresh DB (if any)
[ ] Accessibility and 360 px check done (if UI changed)
[ ] Screenshots attached (if UI changed)
```

## 4. Code rules

-   **Small, readable, boring.** Prefer explicit code over cleverness.
    Functions do one thing; avoid deep nesting; early returns.
-   **Naming**: files `kebab-case`; variables/functions `camelCase`;
    types/classes/components `PascalCase`; constants
    `UPPER_SNAKE_CASE`; DB tables and columns `snake_case`; env vars
    `UPPER_SNAKE_CASE`; API paths `kebab-case` nouns; JSON fields
    `snake_case` (be consistent end to end).
-   **Types**: no `any` without a comment explaining why; validate all
    external input (requests, env, AI output, chain data, file
    metadata) at the boundary with a schema, and infer types from it.
-   **Errors**: throw typed application errors; map them in one place to
    the standard `{error:{code,message,details}}`; never swallow
    errors; never leak stack traces, SQL or secrets to clients.
-   **Logging**: structured JSON, request id on every line, levels used
    properly. Never log passwords, tokens, keys, document contents,
    photos, phone numbers, emails or full addresses.
-   **Comments**: explain *why*, not *what*. Remove dead code and
    commented-out code. Each `TODO` has an owner or issue; no bare
    TODOs on `main`.
-   **Dates and money**: UTC in storage, `Asia/Dhaka` for display; use a
    date library, never hand-rolled maths; money as decimals, never
    floats. One shared money/date module; no duplicates.
-   **Config**: read environment variables only in the config module,
    validate at startup, fail fast. No hard-coded URLs, keys, chain ids,
    model names, limits or thresholds in feature code.
-   **No duplication of rules.** Business rules (rent schedule, late
    fee, deduction ceiling, state transitions) live in one tested module
    that both API and UI import or call.
-   **Immutability**: never add an update path to locked records (see
    `05-DATABASE.md` §10). Do not "fix" anchored data; create a new
    version.
-   **Idempotency**: every job and every state-changing endpoint that can
    be retried is idempotent.
-   **Dependencies**: add one only if it is maintained, widely used and
    licence-compatible; record why in the PR. Run an audit before
    merging. Prefer the standard library and existing dependencies.

## 5. API rules

-   Versioned under `/api/v1`. Breaking changes need a new version.
-   Validate, authenticate and authorise every route; deny by default.
-   Pagination on lists; stable sort; consistent filter names.
-   Use correct status codes (`401` unauthenticated, `403` forbidden,
    `404` missing or not visible, `409` illegal state or locked,
    `422` validation, `429` rate limited).
-   Never return password hashes, tokens, encrypted keys, internal ids
    that leak structure, or the other party's contact details before
    the agreement allows it.
-   Keep the OpenAPI (or equivalent) description in sync; CI fails if it
    drifts.

## 6. Frontend rules

### General frontend rules (Mandatory for all developers)
-   **Developer Scope Protocol**: Before commencing work, the agent must ask the
    developer for their assigned scope or which pages they develop. The agent must
    strictly confine modifications to that developer's scope and never touch or
    modify other developers' pages without explicit owner authorization.
-   **Next.js Config Safety (`next.config.ts`)**: `next.config.ts` is not completely
    locked against additions; developers may add or append parameters when new
    libraries or features require them. However, developers must **never remove,
    alter, or break existing configuration code**.
-   **Component Primitives**: Prioritize UI components from
    [shadcn/ui](https://ui.shadcn.com) and [21st.dev](https://21st.dev). `card-22` is
    not mandatory across all pages; developers are free to choose appropriate card
    patterns for their domain while keeping design token consistency.
-   **Modular Folder & Component Architecture**: No loose component files in
    `src/components/`. Components must be grouped into dedicated subdirectories
    (`src/components/layout/` for global navigation/footer, `src/components/ui/` for design
    primitives, `src/components/<feature>/` for domain-specific components) with barrel
    `index.ts` exports. Page files (`page.tsx`) must remain clean orchestrators (aiming under 200 lines).
-   **3 × 3 Grid Standard**: Content browse and catalog views should follow a
    3-column × 3-row layout (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6.5`),
    presenting 9 items per page.
-   **Pagination Standard**: Multi-page navigation standard uses responsive pagination
    (such as `WheelPagination` from `src/components/ui/wheel-pagination.tsx` inspired by
    `ruixen.ui/wheel-pagination`), supporting mouse-wheel scrolling with throttle, dynamic
    perspective scaling around the active page, directional controls, and auto-scroll to
    the top of the container on page change.
-   **Viewport-Aware Lazy Loading**: Cards or items currently in screen plus the next row
    buffer (`rootMargin: '0px 0px 380px 0px'`) are loaded and animated (`ViewportCard`
    pattern). First row items must use priority eager loading, `fetchPriority="high"`,
    cache verification, and `<link rel="preload">` in head to eliminate reload delays.
    Off-screen items render lightweight skeleton placeholders until scrolled into buffer.
-   **Skeleton Loading Screens**: Full-page skeleton loading screens must use the
    Next.js App Router `loading.tsx` convention (e.g., `src/app/<route>/loading.tsx`)
    with `.animate-shimmer` palette and mirror exact live dimensions for zero layout shift (CLS = 0).
-   **Decoupled Service Layer**: Data access must stay abstracted behind typed services
    (`src/services/<domain>Service.ts`) with temporary JSON placeholder data, ready for backend API and
    smart-contract integration without rewriting UI presentation components.

### Feature-specific rules (Property Listings & Rental Agreement track)
-   **Assigned Scope**: Property Listings (`/listings`) and Rental Agreement (`/agreement`).
-   **Property Card Design**: Uses `card-22` / `PlaceCard` (`src/components/ui/card-22.tsx`
    inspired by `@ravikatiyar162/card-22`) with multi-photo carousel, hover controls, dot indicators,
    verified badge, favorite toggle, specifications strip, and direct agreement link.
-   **Top Filter Architecture**: On `/listings`, filters reside horizontally at the top side
    of the search box (`ListingsFilterPanel`) with collapsible animation, active count, quick reset,
    and dismissible filter chips (`ActiveFilterChips`). This specific top-side placement applies to
    this page layout.
-   Components small and reusable; no inline hex colours (use tokens
    from `09-UI-DESIGN-SPEC.md`).
-   No hard-coded user-facing strings; every string is in the Bangla
    and English i18n files. Banned copy: "Pay now", "escrow",
    "guaranteed", "legally binding".
-   Every form field has a label, validation message and keyboard
    support; status never conveyed by colour alone.
-   Performance budget: route-level code splitting, lazy images with
    fixed aspect ratio, thumbnails, no heavy animation.
-   Never trust the client: every rule enforced in the UI is enforced
    again on the server.

## 7. Database and contract rules

-   Migrations: forward-only, one concern each, tested on a fresh
    database and re-run safely; never edit a merged migration.
-   Contracts: follow `07-SMART-CONTRACTS-BLOCKCHAIN.md` §10 and
    `.agents/rules/20-contracts.md`. A template change is a new version.
-   Hashing and canonicalisation changes require updated test vectors
    and a changelog entry marked **Integrity**.

## 8. Areas that always need human review

Changes to any of these cannot be merged on an agent's approval alone:

-   authentication, sessions, password handling, RBAC and policies
-   wallet creation, key encryption, signing, relayer
-   Solidity templates, hashing/canonicalisation, chain event handling
-   migrations that alter or drop existing columns or triggers
-   deduction, settlement and agreement-locking logic
-   anything that touches file deletion or retention
-   disclaimer and legal-sounding copy
-   `AGENTS.md`, `.agents/**`, CI configuration, dependency upgrades of
    major versions

## 9. Definition of done

A task is done only when all of these hold:

1.  Behaviour matches the requirement and the relevant doc section.
2.  Tests cover the new behaviour and the failure paths; all green.
3.  Lint, format, type check and security scans pass.
4.  Docs and `.env.example` updated; **`CHANGELOG.md` updated**.
5.  UI work compared with the mockup at desktop and 360 px.
6.  No hard rule broken; no new unresolved OWNER DECISION hidden in code.
7.  The PR checklist (§3) is complete.

## 10. Change management

-   Every user-visible, API, schema, contract, config, security or
    process change gets a line in `CHANGELOG.md` under `[Unreleased]`
    **in the same PR**. See `CHANGELOG.md` for format and categories.
-   Documentation changes that alter rules, requirements or decisions
    also get a changelog entry and, if they change what an agent must
    do, a note in `AGENTS.md`.
-   Versioning: Semantic Versioning for the application. While below
    `1.0.0`, minor versions may include breaking changes if they are
    marked **Breaking**.
-   Security fixes are labelled **Security** and released promptly.
    Never include exploit details or secrets in the changelog.
-   Decisions: record each answered OWNER DECISION (D1–D16) in
    `docs/decisions.md` with date, answer and who decided, and add a
    changelog line under **Decisions**.

## 11. Working with the coding agent

-   The agent works one phase at a time and reports in the format in
    `AGENTS.md`. Review phase reports before approving the next phase.
-   Rules for agents live in `AGENTS.md` and `.agents/`; a change to
    them is a reviewed change (see §8) and is logged.
-   If the agent asks an OWNER DECISION question, answer it in writing
    so it can be recorded.
-   Do not ask the agent to weaken tests, skip checks, add real
    personal data, use mainnet, or move money. It must refuse.
