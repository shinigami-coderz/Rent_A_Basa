# Guardrails (always on)

Applies to every task in this repository. Full detail:
`docs/11-SECURITY-PRIVACY-COMPLIANCE.md`.

## Product boundaries

- Records and evidence tool only. Never describe records as "legally
  binding", "court-admissible" or "a registered agreement".
- Never add UI, API, copy or code that implies holding, escrowing or
  transferring money. Banned UI strings: "Pay now", "escrow",
  "guaranteed", "legally binding". Use "Record payment", "Deposit status
  recorded".
- AI results are suggestions: always show the AI banner
  ("AI suggestion — review before confirming").

## Data boundaries

- On-chain: hashes, enums, integers, pseudonymous wallet addresses only.
- Off-chain: all personal data, photos, documents, free text.
- Never put personal data in logs, URLs, analytics, error reports or
  AI prompts that do not need it.

## Verification before claiming

- Do not state that an API, model, network, library option or law
  exists or behaves a certain way unless you verified it from official
  documentation in this session; record it in `docs/source-register.md`.
- Never report an item as "recorded on-chain" until its chain event is
  `confirmed`.

## Safety defaults

- Test/private chains only; refuse mainnet chain ids at startup.
- Deny by default on authorisation; check ownership on every resource.
- No weakening, skipping or deleting tests to get green.
- No destructive commands (drop, truncate, force-push, rm -rf outside
  build dirs) without owner approval.
