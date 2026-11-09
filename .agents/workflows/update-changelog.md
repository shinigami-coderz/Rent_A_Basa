# Title: update-changelog
# Description: Add the correct CHANGELOG.md entry (and decision record) for the change you just made.

Step 1: Review your change with `git diff --stat` and note every
user-visible, API, schema, contract, config, security, docs or process
effect.

Step 2: Use the `changelog-entry` skill to pick the category and write one
plain-language line per change under `[Unreleased]` in `CHANGELOG.md`.

Step 3: If an OWNER DECISION was answered, add a row to
`docs/decisions.md` and a **Decisions** line in the changelog.

Step 4: If you changed hashing, canonical JSON, a contract template or
verification behaviour, add an **Integrity** line and update
`docs/hashing.md` test vectors.

Step 5: If the change touches an area listed in
`docs/15-DEVELOPER-RULES.md` §8, note "needs human review" in the PR
description.

Step 6: Confirm no secrets, personal data or exploit details appear in
the entry.
