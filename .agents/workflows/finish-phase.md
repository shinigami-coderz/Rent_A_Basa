# Title: finish-phase
# Description: Verify a phase against its exit criteria and produce the owner report.

Step 1: Run `lint`, unit, contract (`contracts:test`), API integration
tests and, if UI changed, the E2E smoke test. Capture real output.

Step 2: Run the guardrail scans: banned UI strings ("Pay now", "escrow",
"legally binding"), PII scan over chain events/calldata (once chain
exists), secret scan, mainnet-chain-id refusal test.

Step 3: For UI work, compare each changed screen with its PNG in
`docs/reference/design-mockups/` at desktop and 360 px width; list
differences.

Step 4: Use the `phase-report` skill to produce `docs/reports/phase-<n>.md`
with every exit criterion marked Met / Not met / Not run.

Step 5: If any criterion is not met, set STATUS to Blocked or Needs
owner input; do not start the next phase.

Step 6: Run the `update-changelog` workflow so every change in the phase
has a `CHANGELOG.md` entry; confirm items needing human review
(`docs/15-DEVELOPER-RULES.md` §8) are flagged.

Step 7: Update `AGENTS.md` command list and `docs/open-questions.md` if
anything changed.
