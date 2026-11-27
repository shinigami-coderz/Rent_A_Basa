# Decisions Log

Record every answered OWNER DECISION (D1–D17 from
`12-AGENT-EXECUTION-PLAN.md`). The agent asks; the owner answers in
writing; the agent adds the row here and a **Decisions** line in
`CHANGELOG.md`. Do not edit old rows; add a new row that supersedes.

| ID | Decision | Answer | Decided by | Date | Supersedes |
|---|---|---|---|---|---|
| D1 | Hosting target and domain | _open_ | | | |
| D2 | Blockchain network and relayer funding | _open_ | | | |
| D3 | AI provider and budget | None (Zero AI used; 100% online forms & digital signing) | Owner | 2026-11-19 | Gemini / OpenAI |
| D4 | Meaning and method of "Verified" | Two-tier verification: (1) Email Verification mandatory for all users to use the app; (2) NID Verification mandatory for landlords to list properties and tenants to rent/take agreement. NID verified via document upload (front/back) + admin review queue with AES/pgcrypto encryption off-chain. | Owner | 2026-11-26 | _open_ |
| D5 | Login method / SMS provider | _open_ | | | |
| D6 | Payment recording methods; any gateway | _open_ | | | |
| D7 | Community module timing | Phase 8, after core flow (default) | | 2026-11-09 | |
| D8 | Paisa support and percentage rounding | _open_ | | | |
| D9 | Data retention/deletion and legal review | _open_ | | | |
| D10 | Object storage choice | ImageKit (imagekit SDK & CDN) | Owner | 2026-11-19 | S3 / MinIO / Cloudinary |
| D11 | Email provider | _open_ | | | |
| D12 | Agreement scope for Sublet/Room types | _open_ | | | |
| D13 | Who can post tenant requests | _open_ | | | |
| D14 | Community peer reviews / mediation resources | _open_ (not built) | | | |
| D15 | Signed-out nav; "List a property" entry | _open_ | | | |
| D16 | Language: TypeScript | _open_ (default TypeScript) | | | |
| D17 | Branch protection and required reviewer | _open_ | | | |
| D18 | Backend Framework Architecture | Next.js App Router Route Handlers | Owner | 2026-11-19 | Standalone Express |
| D19 | Smart Contract Tooling Framework | Hardhat v2 with TypeScript & Ignition | Owner | 2026-11-19 | Foundry / Truffle |
| D20 | On-Chain Record Scope | Strictly Agreement, Payment record, Review only | Owner | 2026-11-19 | Doc 07 condition logs |
| D21 | Hardhat Workspace Location | Root `contracts/` directory (isolated workspace) | _open_ (default `contracts/`) | | |
| D22 | Review On-Chain Content Model | Off-chain text in Postgres; on-chain SHA-256 hash + rating | _open_ (default Hash + Rating) | | |
| D23 | Review Eligibility Gate | Concluded tenancies only (Ended/Terminated status) | _open_ (default Concluded Only) | | |
| D24 | Review Moderation & Defamation Defense | Right-of-reply + admin revocation for court/legal orders | _open_ (default Revocation Flag) | | |
| D25 | Wallet & Transaction Execution Model | Hybrid EIP-712 typed signatures + platform gas relayer | _open_ (default EIP-712 Relayer) | | |
| D26 | Smart Contract Upgradeability | Strictly immutable versioned contracts (no upgrade proxies) | _open_ (default Immutable) | | |
| D27 | Blockchain Event Indexing Approach | Lightweight TypeScript poller with PostgreSQL cursor | _open_ (default Poller + Cursor) | | |
| D28 | Authentication Session Transport | HttpOnly SameSite=Strict Secure cookies | _open_ (default HttpOnly Cookie) | | |
| D29 | AI Service Architecture | None (No AI in project; no paper uploads; 100% digital online) | Owner | 2026-11-19 | External AIAdapter |

"_open_" means unanswered: the agent uses the documented default
**only as a placeholder** and must ask before relying on it in
production.
