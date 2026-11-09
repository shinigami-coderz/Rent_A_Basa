# Testing rules (always consult before declaring work done)

Doc: `docs/13-TESTING.md` (critical cases 1–32, E2E journeys).

- Write tests with the code, not after. A feature without tests is not
  done.
- CI runs unit, contract, API integration and a smoke E2E. Live AI and
  public-testnet tests are opt-in and never block CI.
- Use recorded fixtures for AI; schema-validate them. Use synthetic data
  only: `fixtures/agreements`, `fixtures/photos`, `fixtures/users`.
- Must-have early tests (add in the phase where the feature appears):
  - locked agreement immutable (API 409 + DB trigger)
  - contract cannot deploy before both signatures
  - no payable functions; ether transfer reverts
  - PII scan over chain events and calldata finds nothing
  - tamper test: changing a stored byte → `mismatch`
  - reminders not duplicated on rerun
  - rent schedule vectors (never/fixed/percentage, cap, due day 31)
  - role/ownership matrix (tenant B cannot read tenant A)
  - no banned UI strings ("Pay now", "escrow", "legally binding")
  - mainnet chain id refuses to boot
- Never weaken, skip or delete a failing test to get green; fix the
  cause or report the blocker.
- Show real command output in reports; list tests Not run honestly.
- Responsive and accessibility checks at 360 px for each new screen.
