# Rent_A_Basa — Rental Agreement and Deposit Tracker (SDP-4)

**Project documentation for an autonomous coding agent.**

This specification describes a web platform for Bangladesh that connects
landlords and tenants and keeps a shared, tamper-evident record of an
entire tenancy: listing, agreement, AI-assisted smart contract,
move-in condition log, rent and utility records, maintenance, move-out
comparison, and deposit settlement. It is a **records and evidence
tool**. It is not a payment processor, not a source of legal advice, and
not a replacement for a registered rental agreement.

## Read in this order

1.  [Project brief](01-PROJECT-BRIEF.md)
2.  [Requirements and acceptance criteria](02-REQUIREMENTS.md)
3.  [Architecture](03-ARCHITECTURE.md)
4.  [Database design](backend/05-DATABASE.md)
5.  [API and background jobs](backend/06-API-AND-WORKFLOWS.md)
6.  [Smart contracts and blockchain](blockchain/07-SMART-CONTRACTS-BLOCKCHAIN.md)
7.  [Notifications, reminders and PDF reports](backend/08-NOTIFICATIONS-REPORTS.md)
8.  [UI design specification](frontend/09-UI-DESIGN-SPEC.md)
9.  [Deployment](backend/10-DEPLOYMENT.md)
10. [Security, privacy and compliance](11-SECURITY-PRIVACY-COMPLIANCE.md)
11. [Agent execution plan](12-AGENT-EXECUTION-PLAN.md)
12. [Testing and troubleshooting](13-TESTING.md)
13. [Environment variable reference](14-ENVIRONMENT.md)
14. [Developer rules](15-DEVELOPER-RULES.md)

Also: [Decisions log](decisions.md), [Frontend Integration Guide](FRONTEND-INTEGRATION-GUIDE.md), [Blockchain & Backend Q&A Reference](BLOCKCHAIN-AND-BACKEND-FAQ.md), [Security Audit Report](SECURITY-AUDIT-REPORT.md), [Implementation Phase Reports](reports/INDEX.md), and the root `CHANGELOG.md`.

### Subsystem Documentation Suites

#### 1. Blockchain Backend (`docs/blockchain/`)

- [README.md](blockchain/README.md) — Scope (strictly Agreement, Payment record, Review) and reading order.
- [01-OVERVIEW-AND-BOUNDARY.md](blockchain/01-OVERVIEW-AND-BOUNDARY.md) — Boundary matrix, on-chain vs. off-chain fields, and canonical hashing.
- [02-HARDHAT-PROJECT-SETUP.md](blockchain/02-HARDHAT-PROJECT-SETUP.md) — Hardhat v2, TypeScript, Ignition, and compiler settings.
- [03-AGREEMENT-CONTRACT.md](blockchain/03-AGREEMENT-CONTRACT.md) — Agreement contract specification, state machine, and template commitments.
- [04-PAYMENT-RECORD-CONTRACT.md](blockchain/04-PAYMENT-RECORD-CONTRACT.md) — Payment and deposit recording, confirmation flow, and duplicate protection.
- [05-REVIEW-CONTRACT.md](blockchain/05-REVIEW-CONTRACT.md) — Tenancy-linked reviews, hash storage, and defamation safeguards.
- [06-WALLET-SIGNING-AND-TX-FLOW.md](blockchain/06-WALLET-SIGNING-AND-TX-FLOW.md) — EIP-712 typed signing, transaction lifecycle, and platform relayer.
- [07-DEPLOYMENT-AND-NETWORKS.md](blockchain/07-DEPLOYMENT-AND-NETWORKS.md) — Sepolia testnet deployment, immutable versioning, and verification.
- [08-EVENT-INDEXING-AND-SYNC-INTERFACE.md](blockchain/08-EVENT-INDEXING-AND-SYNC-INTERFACE.md) — Event indexing, reorg handling, and UI status mapping.
- [09-SECURITY-AND-THREAT-MODEL.md](blockchain/09-SECURITY-AND-THREAT-MODEL.md) — Smart contract security threat matrix and audit checklist.
- [10-TESTING-WITH-HARDHAT.md](blockchain/10-TESTING-WITH-HARDHAT.md) — Unit tests, state tests, coverage targets, and gas profiling.
- [11-BLOCKCHAIN-EXECUTION-PLAN.md](blockchain/11-BLOCKCHAIN-EXECUTION-PLAN.md) — Phased blockchain implementation plan and exit criteria.
- _(Historical Foundation)_: [07-SMART-CONTRACTS-BLOCKCHAIN.md](blockchain/07-SMART-CONTRACTS-BLOCKCHAIN.md)

#### 2. Next.js Backend (`docs/backend/`)

- [README.md](backend/README.md) — Purpose, off-chain scope, and reading order.
- [01-BACKEND-ARCHITECTURE.md](backend/01-BACKEND-ARCHITECTURE.md) — System architecture diagram, module boundaries, and error handling.
- [02-NEXTJS-DESIGN.md](backend/02-NEXTJS-DESIGN.md) — Route Handlers, 3-tier layering, RBAC matrix, file upload pipeline, and background jobs.
- [03-API-SPEC.md](backend/03-API-SPEC.md) — Complete REST API catalog with schemas, errors, and smart contract triggers.
- [04-DATA-MODEL-AND-CHAIN-SYNC.md](backend/04-DATA-MODEL-AND-CHAIN-SYNC.md) — PostgreSQL schema, relational tables, and chain reconciliation model.
- [05-BACKEND-SECURITY-AND-THREAT-MODEL.md](backend/05-BACKEND-SECURITY-AND-THREAT-MODEL.md) — Backend threat model, injection prevention, PII protection, and rate limits.
- [06-BACKEND-TEST-PLAN.md](backend/06-BACKEND-TEST-PLAN.md) — Unit, integration, API contract, and consistency testing plan.
- [07-BACKEND-EXECUTION-PLAN.md](backend/07-BACKEND-EXECUTION-PLAN.md) — Phased backend implementation plan aligned with the blockchain plan.
- _(Historical Foundations)_: [05-DATABASE.md](backend/05-DATABASE.md), [06-API-AND-WORKFLOWS.md](backend/06-API-AND-WORKFLOWS.md), [08-NOTIFICATIONS-REPORTS.md](backend/08-NOTIFICATIONS-REPORTS.md), [10-DEPLOYMENT.md](backend/10-DEPLOYMENT.md)

#### 3. Frontend & Reference

- **[Frontend](frontend/09-UI-DESIGN-SPEC.md)** (`docs/frontend/09-UI-DESIGN-SPEC.md`): UI design specification, design tokens, layout standards, and component specs.
- **[Reference](reference/)** (`docs/reference/`): Original proposal PDF and reference `.dc.html` design mockups (kept as-is).

Source material is in `reference/`: the original project proposal (PDF)
and the design repository `Rent_A_Basa_WebDesign` (five exported `.dc.html`
screens, an `index.html` review portal, and PNG screenshots). The
`.dc.html` files are the source of truth; the PNGs predate the rename
and the nav change and still say "Bhara".

## Important implementation rules

- **Do not invent** any legal requirement, stamp-duty rule, registration
  rule, government API, identity-verification provider, payment
  gateway API, AI model name, or chain/network parameter. Verify
  against current official documentation, record the result in
  `docs/source-register.md`, and implement only what is verified.
- **The platform never holds or transfers money.** Rent and deposits
  are only recorded. Any UI wording such as "Pay now" in the mockups
  must be changed to a recording action (see `09-UI-DESIGN-SPEC.md`).
- **No personal data on-chain.** Only hashes, event codes, and
  pseudonymous wallet addresses may be written to the blockchain.
- **Test or private networks only.** Never configure a public mainnet
  or any real-fund wallet.
- **AI never writes free-form contract code.** It fills parameters of
  pre-written, tested templates, and every AI output is a suggestion
  that both parties must review and confirm.
- **The mockups are references, not production code.** Replicate
  their colours, type, spacing and layout in the project's own
  React components.
- Where the proposal, mockups and these documents disagree, or where a
  decision is marked **OWNER DECISION**, stop and ask the project owner
  instead of guessing. The list is in `12-AGENT-EXECUTION-PLAN.md`.

## Project goals

- Give tenants and landlords one mutually confirmed record of agreement
  terms, flat condition, payments and maintenance.
- Reduce deposit disputes with structured, evidence-based move-in and
  move-out comparison.
- Make agreements and key transactions tamper-evident and
  independently verifiable via blockchain hashes.
- Let ordinary users benefit from smart contracts through
  AI-filled, template-based, plain-language contracts in Bangla or
  English.
- Help landlords and tenants find each other through listings,
  applications and shortlisting.
- Work well on low-end mobile browsers.

## Proposed stack (from the proposal)

React · Node.js + Express · PostgreSQL · S3-compatible object storage or
Cloudinary · Solidity + Hardhat + ethers.js on an EVM test network or
private chain · Gemini or OpenAI API · JWT + RBAC · node-cron · email and
in-app notifications · server-side PDF generation.
