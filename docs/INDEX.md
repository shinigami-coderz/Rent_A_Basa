# Rent_A_Basa (ভাড়া) — Rental Agreement and Deposit Tracker (SDP-4)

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
4.  [AI services and guardrails](04-AI-SERVICES.md)
5.  [Database design](05-DATABASE.md)
6.  [API and background jobs](06-API-AND-WORKFLOWS.md)
7.  [Smart contracts and blockchain](07-SMART-CONTRACTS-BLOCKCHAIN.md)
8.  [Notifications, reminders and PDF reports](08-NOTIFICATIONS-REPORTS.md)
9.  [UI design specification](09-UI-DESIGN-SPEC.md)
10. [Deployment](10-DEPLOYMENT.md)
11. [Security, privacy and compliance](11-SECURITY-PRIVACY-COMPLIANCE.md)
12. [Agent execution plan](12-AGENT-EXECUTION-PLAN.md)
13. [Testing and troubleshooting](13-TESTING.md)
14. [Environment variable reference](14-ENVIRONMENT.md)
15. [Developer rules](15-DEVELOPER-RULES.md)

Also: [Decisions log](decisions.md) and the root `CHANGELOG.md`.

Source material is in `reference/`: the original project proposal (PDF)
and the design repository `Rent_A_Basa_WebDesign` (five exported `.dc.html`
screens, an `index.html` review portal, and PNG screenshots). The
`.dc.html` files are the source of truth; the PNGs predate the rename
and the nav change and still say "Bhara".

## Important implementation rules

-   **Do not invent** any legal requirement, stamp-duty rule, registration
    rule, government API, identity-verification provider, payment
    gateway API, AI model name, or chain/network parameter. Verify
    against current official documentation, record the result in
    `docs/source-register.md`, and implement only what is verified.
-   **The platform never holds or transfers money.** Rent and deposits
    are only recorded. Any UI wording such as "Pay now" in the mockups
    must be changed to a recording action (see `09-UI-DESIGN-SPEC.md`).
-   **No personal data on-chain.** Only hashes, event codes, and
    pseudonymous wallet addresses may be written to the blockchain.
-   **Test or private networks only.** Never configure a public mainnet
    or any real-fund wallet.
-   **AI never writes free-form contract code.** It fills parameters of
    pre-written, tested templates, and every AI output is a suggestion
    that both parties must review and confirm.
-   **The mockups are references, not production code.** Replicate
    their colours, type, spacing and layout in the project's own
    React components.
-   Where the proposal, mockups and these documents disagree, or where a
    decision is marked **OWNER DECISION**, stop and ask the project owner
    instead of guessing. The list is in `12-AGENT-EXECUTION-PLAN.md`.

## Project goals

-   Give tenants and landlords one mutually confirmed record of agreement
    terms, flat condition, payments and maintenance.
-   Reduce deposit disputes with structured, evidence-based move-in and
    move-out comparison.
-   Make agreements and key transactions tamper-evident and
    independently verifiable via blockchain hashes.
-   Let ordinary users benefit from smart contracts through
    AI-filled, template-based, plain-language contracts in Bangla or
    English.
-   Help landlords and tenants find each other through listings,
    applications and shortlisting.
-   Work well on low-end mobile browsers.

## Proposed stack (from the proposal)

React · Node.js + Express · PostgreSQL · S3-compatible object storage or
Cloudinary · Solidity + Hardhat + ethers.js on an EVM test network or
private chain · Gemini or OpenAI API · JWT + RBAC · node-cron · email and
in-app notifications · server-side PDF generation.
