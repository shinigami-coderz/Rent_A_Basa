---
name: changelog-entry
description: Use whenever you finish a code, schema, contract, config, security, docs or process change in Rent_A_Basa, or when asked to update or prepare a release in the changelog. Writes correct CHANGELOG.md entries.
---

# Changelog entry

## Goal
Keep `CHANGELOG.md` accurate so the owner can see what changed and why,
without reading diffs.

## Steps
1. Look at what changed (`git diff --stat` and the diff itself).
2. Decide the category: Added, Changed, Deprecated, Removed, Fixed,
   Security, Breaking, Integrity, Decisions, Docs.
   - **Integrity**: hashing, canonical JSON, template bytecode/ABI,
     signing, verification behaviour.
   - **Breaking**: anything that forces users, data or integrations to
     change (API shape, schema without compatibility, env variables).
   - **Decisions**: an OWNER DECISION was answered (also update
     `docs/decisions.md`).
3. Write one plain-language line per change: what changed and the
   effect. Mention the requirement or phase, e.g. `(FR-12, Phase 7)`.
4. Add it under `## [Unreleased]` in the right `###` heading; create the
   heading if missing. Keep entries in the order they were made.
5. For a release: rename `[Unreleased]` to `[x.y.z] — YYYY-MM-DD`
   (Asia/Dhaka date), add a fresh empty `[Unreleased]` above it, and
   check that every merged PR since the last release has an entry.

## Good and bad entries
- Good: `Rent schedule now caps percentage increases at the agreed
  maximum rent (FR-04, Phase 4).`
- Bad: `Fixed stuff.` / `Updated file.` / anything with a secret,
  a person's name, a phone number or exploit details.

## Constraints
- Never edit or delete entries of past releases.
- Never log secrets, personal data or real agreement content.
