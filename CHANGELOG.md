# Changelog

All notable changes to **Rent_A_Basa ** and its project
documentation are recorded here. Format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); the application
follows [Semantic Versioning](https://semver.org/). Dates are `YYYY-MM-DD`
in `Asia/Dhaka`.

## How to write an entry

- Add entries under `[Unreleased]` in the **same pull request** as the
  change. One line per change, written for a reader who did not see
  the code: what changed and why it matters.
- Categories: **Added**, **Changed**, **Deprecated**, **Removed**,
  **Fixed**, **Security**, **Breaking**, **Integrity** (anything that
  changes hashing, canonical JSON, contract templates or verification
  results), **Decisions** (an OWNER DECISION was answered), **Docs**.
- Link the requirement or phase when useful, e.g. `(FR-09, Phase 6)`.
- Never put secrets, personal data, exploit details or real
  agreement/photo content in an entry.
- At release, rename `[Unreleased]` to the version and date and start a
  new empty `[Unreleased]`.

---

## [Unreleased]

### Changed

- `src/server/validators/validators.auth.ts`, `src/server/services/services.auth.ts`: Assigned cryptographically random EVM wallet addresses at signup (with optional client-supplied `walletAddress`) instead of email-derived placeholder hashes (`OQ-03`).
- `src/app/api/v1/listings/route.ts`, `src/server/services/services.listing.ts`: Restricted property listing creation strictly to NID-verified landlords (`OQ-05`).
- `src/server/migrations/migrations.014_mutual_agreement_confirmation.sql`, `src/server/types/types.agreement.ts`, `src/server/db/repositories/repositories.agreement.ts`, `src/server/services/services.agreement.ts`, `src/app/api/v1/agreements/[id]/confirm/route.ts`: Enforced mutual landlord + tenant confirmation tracking (`landlord_confirmed_at`, `tenant_confirmed_at`) before advancing agreements from `draft` -> `pending_confirmation` -> `confirmed` and allowing ECDSA signatures (`OQ-06`).
- `src/server/blockchain/contracts.json`, `contracts/deployed-addresses.json`, `src/server/blockchain/artifacts/*.json`: Exported updated Hardhat ABIs and redeployed `AgreementRecord` (`0x4F9909EE6e921cd45723735f48DE82A804F46Df6`), `PaymentRecord` (`0x26A69F1D1d60c7A32774d29f1f15027882888cC1`), and `TenancyReview` (`0x3a8b3114067F9E5871A5F4A1154587e9F3c4Ac2D`) to Sepolia (`chainId: 11155111`) so deployed on-chain domain-bound signature verification matches commit `a952577` (`OQ-08`).
- `src/server/services/services.community.ts`, `src/app/api/v1/communities/[id]/notices/route.ts`: Restricted publishing official community notices to platform admins while making notice reads open to anyone (`OQ-11`).

### Fixed

- `src/app/api/v1/auth/verify-nid/route.ts`, `src/server/validators/validators.{common,auth,listing}.ts`, `src/app/api/v1/listings/route.ts`, `src/app/api/v1/agreements/route.ts`, `src/app/api/v1/agreements/[id]/route.ts`, `src/app/api/v1/agreements/[id]/settlement/route.ts`: Fixed HTTP 500 error-mapping gaps caught during functional QA (`verify-nid` `"already been verified"` -> 409; pre-`min()` `.trim()` & `isoDateString()` calendar checks; `depositBdt` cap <= 50M; `listings` `ZodError` -> 422; self-contracting -> 400; editing confirmed agreement / proposing deductions on unlocked agreement -> 409).
- `src/server/migrations/migrations.015_fix_audit_logs_user_delete.sql`, `src/server/db/repositories/repositories.user.ts`: Dropped `audit_logs_user_id_fkey` (`ON DELETE SET NULL`) so append-only audit triggers do not abort unverified user purges, and fixed `deleteExpiredUnverifiedUsers()` SQL references (`deduction_proposals`, `listings`, community tables instead of nonexistent `settlements.landlord_id`) (`EP-045`).
- `src/app/api/v1/payments/[id]/route.ts`, `src/app/api/v1/payments/[id]/record/route.ts`, `src/app/api/v1/agreements/[id]/payments/route.ts`, `src/server/db/repositories/repositories.payment.ts`, `src/server/services/services.payment.ts`, `src/server/services/services.reminder.ts`: Added UUID validation on `GET /api/v1/payments/[id]`, mapped duplicate payment recording while `pending_confirmation` to `409 CONFLICT` instead of `500`, fixed PostgreSQL `CONCAT('Dispute: ', $1::text)` parameter type inference error in `disputePayment()`, validated stored `terms_json` via `agreementTermsSchema` before rent-schedule generation, and updated signature reminder query from `pending_signatures` to `confirmed` (`OQ-07`, `OQ-13`).
- `src/server/blockchain/client.ts`, `src/server/blockchain/services.relayer.ts`, `src/server/db/repositories/repositories.blockchain.ts`, `contracts/test/IgnitionDeployment.test.ts`: Extracted `.abi` array safely in `getContractAbi()` so `ethers.Contract` does not fail on Hardhat artifact wrapper objects, updated `submitAgreementSignaturesOnChain()` to submit landlord and tenant ECDSA signatures sequentially with RPC-lag retry and buffered gas limit (`max(1.5x, 120000)`), resolved on-chain `keccak256(agreements.id)` entity IDs in `findAgreementForReconciliation()` so indexer reconciliation updates `agreements.chain_status` to `verified` / `mismatch`, and preserved pre-existing Sepolia deployment manifests (`contracts.json`, `deployed-addresses.json`) around `IgnitionDeployment.test.ts` (`OQ-08`).
- `src/server/lib/lib.rate-limiter.ts`, `src/app/api/v1/auth/login/route.ts`, `next.config.ts`: Added `identifierOnly` mode so `/api/v1/auth/login` per-account throttling (`5 req/60s`) does not enforce an unintended `5 req/60s` IP lock across unrelated accounts behind shared IPs, and excluded email-verification / password-reset token links from global `Referrer-Policy` override so route-level `no-referrer` is preserved.

### Security

- `src/server/blockchain/services.relayer.ts`, `src/server/config/config.env.ts`, `src/server/db/db.client.ts`, `contracts/hardhat.config.ts`: Fixed infinite recursion in `getValidatedRelayer()`, enforced startup mainnet `CHAIN_ID` refusal per Hard Rule 3, prevented non-production config fallback from wiping secrets, enforced PostgreSQL TLS certificate verification whenever SSL is active, and removed the compromised fallback Sepolia account in Hardhat config (`F-01`, `F-08`, `F-09`, `F-14`).
- `src/app/api/v1/auth/me/route.ts`, `src/server/lib/lib.rate-limiter.ts`, `src/server/db/repositories/repositories.user.ts`, `src/app/api/v1/auth/verify-email/route.ts`, `src/app/api/v1/auth/reset-password/route.ts`, `next.config.ts`: Switched `/api/v1/auth/me` to `authenticateRequest()` for `email_verified` and `token_version` enforcement, gated `x-real-ip` behind `TRUST_PROXY`, removed `NULL` expiry tolerance on email verification tokens, and added per-route CSP nonces, `no-referrer`, and production HSTS headers (`F-02`, `F-06`, `F-16`).
- `src/server/services/services.agreement.ts`, `src/server/db/repositories/repositories.agreement.ts`, `src/server/services/services.settlement.ts`, `src/server/db/repositories/repositories.settlement.ts`, `src/server/migrations/migrations.013_immutability_completion.sql`: Wrapped dual agreement signing in row-locked `FOR UPDATE` transactions, rejected placeholder wallets and domainless fallback digests, blocked deduction response mutations after settlement signing/finalization, verified `propertyId` ownership and logged confirmations, and closed remaining SQL trigger `IS DISTINCT FROM` / `deduction_items` gaps (`F-03`, `F-04`, `F-05`, `F-07`, `F-13`).
- `src/app/api/v1/reviews/route.ts`, `src/app/api/v1/communities/**`, `src/server/services/services.community.ts`, `src/app/api/v1/**`, `src/server/validators/validators.common.ts`: Required authentication on `GET /api/v1/reviews` and community discovery/overview routes, restricted community joining to building-scoped verified tenancies, enforced UUID path/query validation across API routes, and standardized audit-IP extraction on `extractClientIp()` clamped to 45 chars (`F-10`, `F-11`, `F-12`, `F-15`).
- `src/server/db/repositories/repositories.user.ts`, `src/server/services/services.auth.ts`, `src/server/validators/validators.auth.ts`: Eliminated wildcard `LIKE` token/reset matching via `split_part` equality, SHA-256 hashed stored email verification codes/tokens, and enforced 6-digit code + required email and hex token formats in `verifyEmailSchema` and `resetPasswordSchema` (`FIND-01`).
- `src/server/lib/lib.cookies.ts`, `src/server/tests/tests.security.hardening.test.ts`: Tightened auth cookies from `sameSite: "lax"` to `sameSite: "strict"` per `D28`/`02-NEXTJS-DESIGN.md`, updated `clearAuthCookies()` to emit explicit `Max-Age=0` and epoch `Expires` with matching cookie attributes, and added regression unit tests (`F-001`, `F-002`).

### Fixed

- `src/server/services/services.job.ts`, `src/server/lib/lib.rent-schedule.ts`, `src/server/services/services.settlement.ts`, `src/server/db/repositories/repositories.settlement.ts`: Fixed `payments.status_check` cron query to target `'upcoming'` instead of non-existent `'pending'`, and converted percentage/settlement intermediate math to integer Paisa (`F-17`, `F-18`).

### Docs

- `SECURITY_REPORT.md`, `SECURITY_FIX_REPORT.md`: Recorded the read-only security audit findings (`F-01`–`F-19`) and remediation verification report.
- `src/server/services/services.auth.ts`, `src/app/api/v1/auth/signup/route.ts`, `src/app/api/v1/auth/login/route.ts`, `src/server/lib/lib.auth.ts`, `src/server/lib/lib.jwt.ts`, `src/server/migrations/migrations.012_security_hardening.sql`: Stopped issuing active session tokens/cookies on unverified signup, added DB-backed `email_verified` and monotonic `token_version` checks in `authenticateRequest()` (incremented on password reset), pinned HS256 in `jwtVerify()`, and rejected unverified session refreshes (`FIND-02`, `FIND-13`).
- `src/app/api/v1/agreements/[id]/sign/route.ts`, `src/server/services/services.agreement.ts`, `src/server/db/repositories/repositories.agreement.ts`: Required valid 65-byte ECDSA signatures with fail-closed wallet recovery and per-party re-signing guards, prevented self-contracting, and cleared existing signatures whenever draft/pending agreement terms are modified (`FIND-03`).
- `src/server/services/services.settlement.ts`, `src/server/db/repositories/repositories.settlement.ts`: Blocked deduction proposal and settlement regeneration once a settlement is `settled`, reset partial settlement signatures on pending regeneration, switched balance calculations to integer Paisa arithmetic, and enforced cross-check that payments submitted under `/agreements/[id]/payments` belong to the route's agreement (`FIND-04`).
- `src/app/api/v1/notifications/route.ts`, `src/server/services/services.notification.ts`, `src/server/lib/lib.email.ts`: Restricted non-admin notification creation to the caller's own `userId` and wired `dispatchNotification` email channel delivery through `sendNotificationEmail` (`FIND-05`).
- `src/server/lib/lib.rate-limiter.ts`, `src/app/api/v1/auth/**`: Gated `x-forwarded-for` parsing behind `TRUST_PROXY`, added account-scoped limiter buckets on auth/verification/reset endpoints, bounded in-memory rate limit keys, and added rate limiting to `verify-email`, `reset-password` (`GET`), and `refresh` routes (`FIND-06`).
- `src/server/config/config.env.ts`, `src/app/api/v1/jobs/*/route.ts`, `src/server/blockchain/client.ts`: Removed `JWT_ACCESS_SECRET` fallback from cron endpoints using constant-time `CRON_SECRET` validation, restricted Hardhat Account #0 fallback strictly to local/test environments, and enforced fail-fast production secret validation in `parseEnv()` (`FIND-07`).
- `contracts/contracts/AgreementRecord.sol`, `contracts/contracts/PaymentRecord.sol`, `contracts/contracts/TenancyReview.sol`, `contracts/scripts/signatures.ts`, `src/server/blockchain/signatures.ts`, `src/server/blockchain/services.relayer.ts`: Bound all off-chain and on-chain gasless ECDSA signature digests to `block.chainid` and `address(this)`, removed bare `agreementHash` fallback signing, and applied `validateTestnet()` across all relayer transaction paths (`FIND-08`).
- `src/app/api/v1/agreements/[id]/verify/route.ts`, `src/app/api/v1/condition-logs/[id]/verify/route.ts`, `src/app/api/v1/settlements/[id]/verify/route.ts`, `src/app/api/v1/listings/route.ts`, `src/app/api/v1/listings/[id]/route.ts`, `src/app/api/v1/communities/[id]/join/route.ts`, `src/server/services/services.community.ts`, `src/server/db/repositories/repositories.community.ts`: Restricted integrity `/verify` endpoints to participants/admins, prevented unauthenticated filtering of non-active listings and unauthenticated phone exposure, required active tenancy/admin/creator status before joining communities, and preserved existing community roles on conflict (`FIND-09`, `FIND-16`).
- `src/server/validators/validators.common.ts`, `src/server/validators/validators.*.ts`: Enforced HTTPS ImageKit origin validation (`trustedMediaUrl`) across NID, condition photo, payment receipt, settlement evidence, and listing photo schemas (`FIND-11`).
- `src/server/migrations/migrations.012_security_hardening.sql`: Hardened `agreements` immutability across `locked`/`completed`/`terminated` states, blocked `condition_photos` tampering on confirmed logs, and enforced append-only immutability triggers on `audit_logs` (`FIND-12`).
- `src/server/lib/lib.response.ts`, `src/app/api/health/route.ts`, `next.config.ts`, `src/server/lib/lib.email.ts`: Masked raw internal/database error strings in production, enforced `tls.rejectUnauthorized: true` for SMTP, and added HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) (`FIND-14`, `FIND-15`).

### Fixed

- `src/server/db/repositories/repositories.settlement.ts`, `src/server/db/repositories/repositories.review.ts`, `src/server/db/repositories/repositories.audit.ts`, `src/server/services/services.reminder.ts`, paginated API routes: Fixed SQL column mismatches (`property_id` vs `listing_id`, `amount_bdt` vs `amount`, `email_verified AND nid_verified`, `upcoming` vs `pending` payment status) and clamped pagination bounds (`1..100`) across admin, review, community, and job routes (`FIND-10`).

### Added

- `src/server/tests/tests.security.hardening.test.ts`, `src/server/tests/tests.lib.rate-limiter.test.ts`, `src/server/tests/tests.validators.verification.test.ts`: Added security regression tests covering trusted media URL filtering, proxy-aware rate limiting, production error masking, constant-time `CRON_SECRET` enforcement, relayer key guardrails, and wildcard token rejection.

- `src/server/migrations/migrations.011_password_reset_and_cleanup_index.sql`: Added `password_reset_token` and `password_reset_expires_at` columns to `users` along with partial indexes for reset lookup and unverified account cleanup.
- `src/app/api/v1/auth/forgot-password/route.ts` & `src/app/api/v1/auth/reset-password/route.ts`: Added rate-limited Forgot Password & Dual-Mode Reset Password flow supporting both 6-digit numeric reset codes (`POST`) and 1-click browser reset links (`GET ?token=...`), storing SHA-256 token digests and revoking all active sessions on reset.
- `src/server/lib/lib.scheduler.ts` & `src/app/api/v1/jobs/cleanup-unverified/route.ts`: Added DB-deduplicated daily maintenance scheduler (`users.cleanup_unverified` job) and protected trigger endpoint to purge unverified email accounts older than `UNVERIFIED_ACCOUNT_RETENTION_HOURS` (default 24 hours).
- `src/server/tests/tests.services.auth.test.ts`: Added unit tests for forgot/reset password, session revocation, daily unverified account purge, and scheduler deduplication.
- `docs/02-REQUIREMENTS.md`, `docs/14-ENVIRONMENT.md`, `docs/FRONTEND-INTEGRATION-GUIDE.md`, `docs/backend/03-API-SPEC.md`, `docs/backend/04-DATA-MODEL-AND-CHAIN-SYNC.md`, `postman_collection.json`: Documented password reset endpoints, dual code/link verification, daily unverified account cleanup job, and new env vars.
- `src/server/lib/lib.email.ts`: Added transactional Nodemailer SMTP dispatch service delivering real HTML verification and password reset emails containing 6-digit codes and 1-click links (refactored onto shared `dispatchActionCodeEmail` helper).
- `src/app/api/v1/auth/verify-email/route.ts`: Added dual-mode verification supporting browser 1-click link verification (`GET /api/v1/auth/verify-email?token=...`) with responsive HTML landing page and manual 6-digit code submission (`POST /api/v1/auth/verify-email`).
- `src/server/lib/lib.service-probe.ts` & `src/instrumentation.ts`: Added automated server startup diagnostic probe that tests and logs connectivity 1-by-1 for PostgreSQL Database, Ethereum Sepolia Blockchain RPC, Email/SMTP Service, and ImageKit CDN.
- `src/server/scripts/check-services.ts`: Added standalone CLI script (`npm run check:services`) to verify all backend subsystem connections on demand.
- `.env` & `.env.example`: Audited and populated missing environment variables with placeholder descriptions (`ENCRYPTION_KEY`, `DB_SSL_ALLOW_INSECURE`, `CHAIN_ID`, `PORT`, `NEXT_PUBLIC_APP_URL`, and `SMTP_*` suite).
- `src/server/config/config.env.ts`: Extended Zod schema with strongly typed validations and sensible defaults for SMTP, blockchain parameters, and server ports.
- `contracts/scripts/sync-deployed.ts`: Added standalone script (`npm run sync:sepolia`) to verify and sync already deployed contracts to manifests without incurring redundant testnet gas fees.
- `contracts/package.json`: Added `deploy:sepolia` and `sync:sepolia` scripts for public testnet deployment and synchronization.

### Changed

- `src/server/services/services.auth.ts`: Upgraded user email verification flow to Firebase-style dual verification (6-digit numeric OTP with 15-minute expiration + 1-click link token). Removed raw verification tokens from API responses.
- `contracts/scripts/deploy-local.ts`: Added block confirmation wait on public networks and resilient exponential backoff retry (`retryCall`) against public RPC read-synchronization delays.
- `contracts/deployed-addresses.json` & `src/server/blockchain/contracts.json`: Synced live public Ethereum Sepolia testnet deployment addresses (AgreementRecord `0x48c2...beDE`, PaymentRecord `0x05be...dafE`, TenancyReview `0x0D4b...cD9c`).
- `src/server/tests/tests.blockchain.indexer.test.ts`: Updated manifest loader test to accept valid testnet chain IDs (31337 or 11155111).

### Security

- `src/server/config/config.env.ts` & `src/server/lib/lib.encryption.ts`: Remediated SEC-01 by adding `ENCRYPTION_KEY` to Zod schema validation (minimum 32 chars) and eliminating silent fallback to default secrets.
- `contracts/contracts/PaymentRecord.sol`: Remediated SEC-02 by restricting direct `confirmPayment` and `disputePayment` calls exclusively to the transaction counterparty, requiring all relayer submissions to provide cryptographic ECDSA signatures (`confirmPaymentWithSignature`, `disputePaymentWithSignature`).
- `contracts/contracts/AgreementRecord.sol`, `contracts/scripts/signatures.ts`, `src/server/blockchain/signatures.ts`: Remediated SEC-03 by introducing domain-bound agreement signing digests (`keccak256(abi.encodePacked(agreementId, agreementHash, "SIGN_AGREEMENT"))`) with backward-compatible fallback, preventing cross-agreement signature reuse.
- `src/server/services/services.agreement.ts`: Remediated SEC-04 by adding cryptographic signature pre-validation in `signAgreementOnline` with `ethers.recoverAddress`, preventing unverified signatures from locking agreements in PostgreSQL.
- `src/server/db/db.client.ts`: Remediated SEC-05 by enforcing `rejectUnauthorized: true` on production PostgreSQL connections, mitigating MITM risks across remote network connections.
- `src/server/lib/lib.rate-limiter.ts`, `src/app/api/v1/auth/`: Remediated SEC-06 by implementing an in-memory sliding window rate limiter and applying 429 throttling to `/api/v1/auth/login`, `/signup`, and `/resend-verification`.
- `contracts/contracts/TenancyReview.sol`: Remediated SEC-07 by eliminating unbounded array iteration in `calculateTrustScore`, storing running counts and totals for $O(1)$ gas complexity.
- Removed legacy scratch conversation file `claude_chat.md`.

### Changed

- `.gitignore` & `contracts/.gitignore`: Added ignore patterns for Remix IDE Desktop runtime and caching directories (`.deps/`, `.states/`, `.workspaces/`).
- `contracts/package.json`: Explicitly targeted `--network localhost` in `npm run deploy:local` script so local deployments connect directly to the running standalone JSON-RPC node (`http://127.0.0.1:8545`).

### Added

- `docs/SECURITY-AUDIT-REPORT.md`: Conducted exhaustive defense-in-depth source code security audit of backend REST API and blockchain smart contracts per `.agents/skills/security-audit/SKILL.md`. Verified 100% compliance with Hard Rules 1–11, confirmed 0 critical/high findings, documented 5 medium, 1 low, and 1 informational findings with source traces, impact analyses, and concrete code remediations.
- `docs/BLOCKCHAIN-AND-BACKEND-FAQ.md`: Authored comprehensive technical Q&A reference guide documenting all smart contract parameters, lifecycle states, offline payment duplicate protection, trust metrics, Next.js backend architecture, network comparison (Hardhat vs. Ganache vs. Sepolia), and the platform gasless relayer / non-custodial wallet model.

- `docs/FRONTEND-INTEGRATION-GUIDE.md`: Authored exhaustive frontend developer handover guide and complete REST API catalog covering all 51 Next.js route handlers, cookie-based session authentication, mandatory email & NID verification gates, ImageKit direct upload workflows, gasless EIP-191 personal signing TypeScript snippets, Hard Rule 9 UI badge styles, and standard error responses.
- `src/server/blockchain/`: Implemented Phase BC-6 (Next.js Event Indexer & Backend Blockchain Integration). Connected the off-chain PostgreSQL backend with on-chain smart contracts:
  - Database schema (`migrations.010_blockchain_sync_schema.sql`): Created `chain_sync_cursor` for persistent block indexing cursors and `chain_events` for idempotent event ingestion (`ON CONFLICT (tx_hash, log_index) DO NOTHING`). Added `chain_tx_hash`, `chain_block_number`, and `chain_status` to `agreements`, `payments`, and `reviews`.
  - Client & Contract Loader (`client.ts`): Enforces Hard Rule 3 runtime mainnet denial guard, connects JSON-RPC providers, loads contract ABIs and deployment manifests, and provides typed contract instances.
  - Relayer Service (`services.relayer.ts`): Implemented gasless transaction broadcasting on behalf of users via platform relayer for agreement creation, dual signing, early termination, payment recording/confirmation/dispute, and review submission/revocation.
  - Event Indexer & Hash Reconciliation (`services.indexer.ts`): Built event listener querying `eth_getLogs` with confirmation depth buffers (0 blocks for local development, 3 blocks for Sepolia) and enforcing Hard Rule 9 honest status reporting ('verified' on cryptographic match, 'mismatch' on discrepancy).
  - Test Suite (`tests.blockchain.indexer.test.ts`): Added comprehensive integration test suite for indexer, relayer, cursor persistence, idempotent ingestion, and mismatch detection (149/149 tests passing across all 45 backend test suites).
- `docs/reports/phase-bc-6.md`: Produced Phase BC-6 implementation report and updated `docs/reports/INDEX.md`.
- `docs/reports/`: Created dedicated phase reports directory storing all 17 individual historical phase implementation reports (`phase-be-1.md` through `phase-bc-5.md`) along with a master `INDEX.md` catalog per `.agents/skills/phase-report/SKILL.md` guidelines.
- `contracts/ignition/modules/RentABasaModule.ts`: Implemented Phase BC-5 (Hardhat Ignition Deployment Modules & Scripting). Built declarative Hardhat Ignition deployment module deploying and parameter-wiring `AgreementRecord`, `PaymentRecord`, and `TenancyReview` in strict dependency order with customizable relayer account overrides.
- `contracts/scripts/deploy-local.ts`: Added automated deployment script with Hard Rule 3 defense-in-depth chainId validation, cross-contract linkage health-checks, and synchronized address manifest generation (`contracts/deployed-addresses.json` and `src/server/blockchain/contracts.json`).
- `contracts/scripts/signatures.ts` & `src/server/blockchain/signatures.ts`: Added cryptographic digest builders and ECDSA signing utilities for gasless agreement signing, termination, dispute resolution, payment confirmation, payment dispute, and review submission, establishing full parity with on-chain OpenZeppelin `MessageHashUtils` and `ECDSA.recover`.
- `contracts/test/IgnitionDeployment.test.ts`: Added comprehensive test suite covering declarative Ignition deployment, custom parameter overrides, deployment script execution, and cryptographic signature recovery parity (9/9 tests passing; total workspace test suite now 88/88 passing).
- `package.json` & `contracts/package.json`: Added convenience scripts `deploy:local`, `deploy:ignition`, and root `contracts:deploy:local`.
- `contracts/contracts/TenancyReview.sol` & `contracts/contracts/interfaces/ITenancyReview.sol`: Implemented Phase BC-4 (Tenancy Review Contract Implementation). Created the immutable on-chain tenancy reputation anchor enforcing:
  - Hard Rule 1: Zero money movement (no `payable` methods, direct ether transfers strictly revert).
  - Hard Rule 2: Zero personal data on-chain (entries store strictly `rating` 1..5, `reviewContentHash`, pseudonymous addresses, and timestamps).
  - Concluded tenancy cross-check: reviews are strictly permitted for tenancies in `Ended` or `Terminated` status via `IAgreementRecord(agreementContract).getAgreement(agreementId)`.
  - Verified party authorization: only verified signatories of the tenancy (tenant or landlord) can review the counterparty.
  - Single review per party per agreement: prevents duplicate or spam review submissions for the same tenancy.
  - Gasless meta-transaction relaying: supports ECDSA signature submission (`submitReviewWithSignature`) via platform relayer.
  - Administrative revocation & trust scoring: owner can flag defamatory/extortive reviews via `revokeReview(reviewId, reasonHash)`. On-chain `calculateTrustScore(targetUser)` automatically excludes revoked entries.
- `contracts/test/TenancyReview.test.ts`: Added comprehensive Hardhat test suite covering initialization, admin address updates, precondition validations (ratings bounds, unended tenancies, unauthorized reviewers), direct & gasless reviews on Ended and Terminated agreements, duplicate prevention, administrative revocation, on-chain trust score aggregation, and Hard Rule 1 & 2 compliance. 25/25 tests passing with 100% statement, branch, function, and line coverage.
- `docs/contract-reviews/TenancyReview-v1.0.0.md`: Executed mandatory `contract-template-review` checklist confirming record-only witness behavior, zero value handling, zero PII, and anti-collusion validation.
- `src/server/blockchain/artifacts/TenancyReview.json` & `ITenancyReview.json`: Synced latest compiled ABIs to Next.js server workspace.
- `contracts/contracts/PaymentRecord.sol` & `contracts/contracts/interfaces/IPaymentRecord.sol`: Implemented Phase BC-3 (Payment Record Contract Implementation). Created the immutable on-chain ledger of offline rental and deposit payment receipts enforcing:
  - Hard Rule 1: Zero money movement (no `payable` methods, no fund-holding, direct ether transfers strictly revert).
  - Hard Rule 2: Zero personal data on-chain (entries store strictly `bytes32` hashes, timestamps, addresses, and BDT amounts in integer Paisa).
  - Cross-contract verification against `AgreementRecord`: validates that referenced tenancy agreements exist and are active, and contracting parties strictly match.
  - Idempotency & duplicate protection: unique `paymentId` registry and composite `(agreementId, periodMonthYear)` period uniqueness preventing double-recording of monthly rent.
  - Counterparty confirmation workflow: supports both direct wallet confirmation and ECDSA gasless meta-transaction relaying via `confirmPaymentWithSignature`.
  - Dispute workflow and automatic period unlocking: when a counterparty disputes a payment entry, the target month period lock is automatically cleared to permit corrected re-submissions.
- `contracts/test/PaymentRecord.test.ts`: Added comprehensive Hardhat test suite covering initialization, payment recording (Rent, Deposit, DepositRefund, Utility), duplicate period prevention, counterparty direct & ECDSA signature confirmation, dispute handling, period unlocking, and Hard Rule 1 & 2 compliance. 50/50 smart contract tests passing with 97.6% statement coverage and 100% function coverage on `PaymentRecord.sol`.
- `docs/contract-reviews/PaymentRecord-v1.0.0.md`: Executed mandatory `contract-template-review` checklist confirming record-only witness behavior, zero value handling, and zero PII.
- `src/server/blockchain/artifacts/PaymentRecord.json` & `IPaymentRecord.json`: Synced latest compiled ABIs to Next.js server workspace.
- `contracts/contracts/AgreementRecord.sol` & `contracts/contracts/interfaces/IAgreementRecord.sol`: Implemented Phase BC-2 (Agreement Contract Implementation). Created the immutable on-chain tenancy agreement anchor registry enforcing:
  - Strict lifecycle state transitions (`Draft` -> `Signed` -> `Active` -> `Ended` / `Terminated` / `Disputed`).
  - Dual cryptographic signature confirmation supporting both direct wallet invocation and ECDSA gasless meta-transaction relaying via `ECDSA.recover(toEthSignedMessageHash())`.
  - Time-bounded commencement (`startTimestamp`) and expiry (`endTimestamp`).
  - Dual-signature mutual termination and formal dispute raising with mutual cryptographic resolution.
  - Hard Rule 1 compliance: zero payable methods and strict rejection of incoming ether transfers.
  - Hard Rule 2 compliance: on-chain record holds strictly pseudonymous addresses, canonical terms hashes, and integer amounts (zero personal data).
- `contracts/test/AgreementRecord.test.ts`: Added comprehensive Hardhat test suite covering creation, parameter validation bounds, direct signatures, ECDSA gasless relaying, state machine transitions, ether rejection, and zero PII storage. 29/29 tests pass with 97.8% statement coverage.
- `docs/contract-reviews/AgreementRecord-v1.0.0.md`: Executed mandatory `contract-template-review` checklist confirming record-only witness behavior, zero value handling, and zero PII.
- `src/server/blockchain/artifacts/AgreementRecord.json` & `IAgreementRecord.json`: Synced latest compiled ABIs to Next.js server workspace.
- `contracts/`: Implemented Phase BC-1 (Hardhat Workspace & Environment Setup). Initialized dedicated smart contract workspace with Hardhat v2.22.5, OpenZeppelin Contracts v5.0.2, TypeChain v8 (ethers-v6), and Solidity 0.8.24 compiler settings (Cancun EVM target with 200 runs optimizer).
- `contracts/scripts/guard-network.ts`: Implemented runtime chain-id denial guard enforcing Hard Rule 3 ("Test or private networks only. Never add mainnet config or real funds. The app/contracts must refuse to start on a mainnet chain id"). Throws critical security error on any production mainnet (`chainId: 1, 56, 137, 42161, 10, 8453, 43114, 250, 100`).
- `contracts/hardhat.config.ts`: Configured network definitions for local Hardhat node (`chainId: 31337`), localhost (`chainId: 31337`), and Ethereum Sepolia (`chainId: 11155111`) with automated runtime testnet validation.
- `contracts/contracts/common/Errors.sol` & `contracts/contracts/common/Types.sol`: Established shared custom revert errors (`NotAuthorized`, `InvalidState`, `AlreadySigned`, `AgreementLocked`, `InvalidHash`, `EtherNotAccepted`) and data structures (`AgreementState`, `PaymentType`, `ReviewRole`) for record-only, zero-PII, zero-money smart contracts.
- `contracts/scripts/export-artifacts.ts`: Implemented automated artifact pipeline that extracts compiled ABIs and syncs them to Next.js server workspace at `src/server/blockchain/artifacts/`.
- `contracts/test/ChainGuard.test.ts`: Added Hardhat test suite for Hard Rule 3 mainnet rejection (4/4 tests passing).
- `package.json`: Added root convenience scripts: `contracts:compile`, `contracts:test`, `contracts:coverage`, and `contracts:export`.
- `src/server/migrations/migrations.009_email_and_nid_verification_schema.sql`: Executed PostgreSQL database migration adding two-tier verification columns to `users` (`email_verified`, `email_verified_at`, `email_verification_token`, `email_verification_expires_at`, `nid_front_photo_url`, `nid_back_photo_url`, `nid_verified`, `nid_verified_at`, `nid_verification_status`, `nid_rejection_reason`) and created the `verification_requests` table with encrypted NID BYTEA storage and foreign key audit tracking.
- `src/server/lib/lib.encryption.ts`: Implemented authenticated AES-256-GCM encryption and decryption utilities (`encryptField`, `decryptField`) with random IVs and authentication tags for PII storage at rest (Hard Rule 2), along with NID masking (`maskNidNumber`).
- `src/server/types/types.auth.ts` & `src/server/validators/validators.auth.ts`: Added domain types (`NidVerificationStatus`, `DbVerificationRequest`, `SafeVerificationRequest`) and Zod validation schemas (`verifyEmailSchema`, `resendVerificationSchema`, `verifyNidSchema`, `reviewVerificationSchema`).
- `src/server/db/repositories/repositories.user.ts`: Added repository methods for email verification token lifecycle (`setEmailVerificationToken`, `findUserByVerificationToken`, `markEmailAsVerified`), NID profile status (`updateUserNidStatus`), and review request queue management (`createVerificationRequest`, `findVerificationRequestById`, `findLatestVerificationRequestByUserId`, `findVerificationRequests`, `updateVerificationRequest`).
- `src/server/services/services.auth.ts`: Implemented business domain services for `verifyEmail`, `resendEmailVerification`, `submitNidVerification`, `getVerificationStatus`, `listVerificationRequests`, and `reviewNidVerification`. Enforced mandatory email verification gate in `authenticateUser` so unverified accounts cannot sign in.
- `src/app/api/v1/auth/verify-email/route.ts` & `src/app/api/v1/auth/resend-verification/route.ts`: Added endpoints for confirming user email verification and dispatching replacement single-use tokens.
- `src/app/api/v1/auth/verify-nid/route.ts` & `src/app/api/v1/auth/verification-status/route.ts`: Added authenticated endpoints for submitting National ID photos/details for review and checking current verification standing.
- `src/app/api/v1/admin/verifications/route.ts` & `src/app/api/v1/admin/verifications/[id]/review/route.ts`: Added admin-only endpoints for listing pending/reviewed verification requests and recording approval or rejection decisions with reasons.
- `src/server/tests/tests.validators.verification.test.ts` & `src/server/tests/tests.services.verification.test.ts`: Added unit test suites verifying token validation, NID format validation, AES-256 roundtrip encryption, NID masking, email login gating, and NID operation gating. Total backend test coverage: 139/139 tests passing across 41 suites with 0 TypeScript compilation errors.

### Changed

- `src/app/api/v1/listings/route.ts`: Enforced NID verification gating on property listing creation (`POST /api/v1/listings`). Unverified landlords receive `403 Forbidden` (`NID_VERIFICATION_REQUIRED`).
- `src/app/api/v1/agreements/route.ts`: Enforced NID verification gating on agreement initiation (`POST /api/v1/agreements`). Requires both landlord and tenant to be NID-verified before drafting agreements.
- `src/app/api/v1/agreements/[id]/sign/route.ts`: Enforced NID verification gating on digital agreement signing (`POST /api/v1/agreements/[id]/sign`). Signers must be NID-verified to sign.
- `docs/source-register.md`: Created external source register per Hard Rule 5 documenting verified specifications for Bangladesh National Identity (NID) formats (10-digit smart, 13/17-digit legacy), Porichoy government gateway standards, and RFC 5322 SMTP email verification protocols.

- `docs/decisions.md` (Decision D4), `docs/01-PROJECT-BRIEF.md`, `docs/02-REQUIREMENTS.md`, `docs/03-ARCHITECTURE.md`, `docs/11-SECURITY-PRIVACY-COMPLIANCE.md`, `docs/12-AGENT-EXECUTION-PLAN.md`, `docs/backend/01-BACKEND-ARCHITECTURE.md`, `docs/backend/02-NEXTJS-DESIGN.md`, `docs/backend/03-API-SPEC.md`, `docs/backend/04-DATA-MODEL-AND-CHAIN-SYNC.md`, `docs/backend/05-DATABASE.md`, `docs/backend/06-API-AND-WORKFLOWS.md`, `docs/backend/07-BACKEND-EXECUTION-PLAN.md`: Comprehensive documentation update specifying a two-tier verification architecture:
  1. **Email Verification**: Mandatory for all registered users before accessing protected application features (`email_verified = true`). Unverified accounts are strictly blocked by auth middleware with `403 Forbidden` (`EMAIL_VERIFICATION_REQUIRED`). Added endpoint specifications for `POST /api/v1/auth/verify-email` and `POST /api/v1/auth/resend-verification`.
  2. **National Identity (NID) Verification**: Mandatory prerequisite for marketplace operations: landlords must be NID-verified to create, edit, or publish property listings (`POST /api/v1/listings`), and tenants must be NID-verified to apply for properties (`POST /api/v1/listings/:id/apply`) or enter into tenancy agreements (`POST /api/v1/agreements`). Added endpoint specifications for `POST /api/v1/auth/verify-nid`, `GET /api/v1/auth/verification-status`, `GET /api/v1/admin/verifications`, and `POST /api/v1/admin/verifications/:id/review`.
  3. **Privacy & Immutability Compliance (Hard Rule 2)**: NID numbers are encrypted at rest (`BYTEA` / AES-256), front/back card images are stored in private cloud storage accessible only via short-lived signed URLs for admin review, and zero personal identity or NID data is placed on-chain. Added relational schema specifications for `verification_requests` and user verification tracking columns.

- `src/server/lib/lib.response.ts` & all API route handlers (`src/app/api/**/route.ts`): Standardized failure and validation responses across all 46 API routes. Whenever any API request fails, the response now explicitly states *why* it failed in the top-level `message` property (including formatted Zod validation issues with field paths and failure rules, missing authentication credentials, forbidden permissions, missing resources, and conflict conditions), while guaranteeing backwards compatibility with existing clients by providing `error`, `code`, and `details`. Added unit test suite `src/server/tests/tests.lib.response.test.ts`. 122/122 tests pass across 34 suites with 0 TypeScript compilation errors.

### Added

- `src/server/tests/tests.e2e.flow.test.ts`: Implemented Phase BE-11 (End-to-End Backend Verification & Final Hardening). Created comprehensive end-to-end integration and lifecycle verification suite testing all 10 domain phases in a continuous pipeline:
  - Step 1: User signup with mandatory onboarding disclaimer acceptance (Hard Rule 11), password hashing verification, and JWT access token issuance.
  - Step 2: Property listing creation, parameter coercion, and 12-month deterministic rent schedule generation with rent due day clamping.
  - Step 3: Fixed-term tenancy agreement terms validation, canonical RFC 8785 JSON serialization, and bytes32 Keccak/SHA-256 hash calculation invariant against key shuffling.
  - Step 4: Move-out damage deduction proposal claims, itemized tenant dispute responses, and verification of the fundamental mathematical balance invariant (`Deposit == Retained + Refund`).
  - Step 5: Concluded tenancy review submission with integer rating bounds (1 to 5) and category breakdown.
  - Step 6: Official PDF rendering verification ensuring `%PDF-` header magic bytes, document integrity, and verbatim embedding of the mandatory platform legal disclaimer.
  - All 116/116 automated tests passed across 33 test suites. TypeScript compilation clean with 0 errors. Backend development fully verified and complete.

- `src/server/types/types.audit.ts`, `src/server/validators/validators.audit.ts`, `src/server/db/repositories/repositories.audit.ts`, `src/app/api/v1/admin/audit-logs/route.ts` & `src/app/api/v1/admin/analytics/route.ts`: Implemented Phase BE-10 (Audit Log, Admin Compliance & System Analytics). Built comprehensive audit trail access and administrative health analytics:
  - `recordAuditLog`: Appends structured, immutable audit log rows recording mutation lifecycle actions across users, listings, agreements, condition logs, payments, settlements, reviews, and communities.
  - `findAuditLogs`: Queries audit logs with pagination and multi-parameter filters (userId, entityType, entityId, action) joined with actor profile details.
  - `getSystemAnalytics`: Aggregates real-time platform metrics across users, active listings, tenancy agreements, recorded rent volumes in BDT, move-out settlements, average trust reviews, and background worker queue health.
  - `GET /api/v1/admin/audit-logs`: Protected administrator endpoint for querying audit trails.
  - `GET /api/v1/admin/analytics`: Protected administrator endpoint for platform dashboard analytics.
  - `postman_collection.json`: Added dedicated `admin/` request folder with `Query System Audit Logs` and `Get Platform System Analytics`.
  - Added unit test suites `tests.validators.audit.test.ts` and `tests.repositories.audit.test.ts`. 110/110 tests pass across 32 suites. Phase BE-10 complete.

- `src/server/lib/lib.pdf.ts`, `src/app/api/v1/agreements/[id]/pdf/route.ts` & `src/app/api/v1/settlements/[id]/pdf/route.ts`: Implemented Phase BE-9 (PDF Export Engine). Built server-side deterministic PDF rendering engine and streaming download endpoints:
  - `generateAgreementPdf`: Generates official A4 residential tenancy agreement PDFs containing structured premises duration, rent & deposit amounts, participant signatures, canonical bytes32 content hash, and the verbatim mandatory platform legal disclaimer (Hard Rule 11).
  - `generateSettlementPdf`: Generates official move-out deposit deduction and settlement statement PDFs with original deposit breakdown, itemized damages and evidence references, refund calculations, participant signatures, canonical settlement hash, and mandatory legal disclaimers.
  - `GET /api/v1/agreements/[id]/pdf`: Streams agreement PDF binary buffer with authorization checks (landlord, tenant, admin) and download attachment disposition.
  - `GET /api/v1/settlements/[id]/pdf`: Streams settlement PDF binary buffer with authorization checks.
  - `postman_collection.json`: Added `Download Agreement PDF` and `Download Settlement Statement PDF` requests.
  - Added unit test suite `tests.lib.pdf.test.ts` verifying PDF magic bytes (`%PDF-`), buffer integrity, and disclaimer exactness. 103/103 tests pass across 30 suites. Phase BE-9 complete.

- `src/app/api/v1/notifications/`, `src/app/api/v1/notifications/read/`, `src/app/api/v1/jobs/run/`, `src/app/api/v1/jobs/enqueue/`: Implemented Phase BE-8, Step 5 (Notification & Background Job API Route Handlers & Postman Collection). Built REST endpoints:
  - `GET /api/v1/notifications`: List user notifications with unread counts, pagination, and status/channel filters.
  - `POST /api/v1/notifications`: Create / queue a new notification alert.
  - `POST /api/v1/notifications/read`: Mark specific or all unread notifications as read.
  - `POST /api/v1/jobs/run`: Protected cron execution endpoint (`Authorization: Bearer <CRON_SECRET>` or Admin role) to claim and process background tasks batch.
  - `POST /api/v1/jobs/enqueue`: Protected endpoint to enqueue background tasks.
- `postman_collection.json`: Added dedicated `notifications/` and `jobs/` request folders with 7 pre-configured requests and collection variables (`notification_id`, `cron_secret`). 100/100 tests pass. Phase BE-8 complete.

- `src/server/services/services.notification.ts`, `src/server/services/services.reminder.ts` & `src/server/services/services.job.ts`: Implemented Phase BE-8, Step 4 (Notification, Milestone Reminder & Background Worker Queue Domain Services). Built domain services for:
  - `sendNotification`: Queues in-app alerts and automatically enqueues asynchronous dispatch jobs for email notifications.
  - `getUserNotifications`: Retrieves paginated user notifications, filterable by channel and unread status, alongside total unread counts.
  - `markNotificationsRead` & `markAllNotificationsRead`: Updates user notification read states.
  - `dispatchNotification`: Mock/adapter mailer dispatch service updating delivery status to `sent` or `failed`.
  - `scanRentReminders`: Deterministic milestone scanner evaluating rent due dates across upcoming 3-day windows, due date arrivals, and overdue tenancies, producing deduplicated milestone reminders.
  - `scanAgreementSignatureReminders`: Scans pending agreements awaiting landlord or tenant digital signatures after 24 hours.
  - `processDueReminders`: Evaluates due milestone reminders and generates in-app notification alerts while marking reminders as `sent`.
  - `processJobQueue`: Worker queue consumer that claims pending tasks atomically with `FOR UPDATE SKIP LOCKED`, executes handlers (`reminders.scan`, `notifications.dispatch`, `payments.status_check`), records completions, and handles bounded retry backoff.
  - Added unit test suite `tests.services.notification.test.ts` verifying all service operations. 100/100 tests pass across 29 suites.

- `src/server/db/repositories/repositories.notification.ts` & `src/server/db/repositories/repositories.job.ts`: Implemented Phase BE-8, Step 3 (Notifications, Reminders & Background Job Queue Repositories). Built comprehensive data access repositories:
  - `createNotification`: Inserts user notification alerts with status `queued` and structured metadata.
  - `findNotificationById` & `findNotificationsForUser`: Fetches user notifications with pagination, unread status filtering, and total unread inbox counts.
  - `markNotificationsAsRead`: Batch marks notifications as read with `read_at = NOW()`.
  - `updateNotificationStatus`: Transitions delivery states (`sent`, `failed`) and records error logs.
  - `createReminder`: Inserts scheduled tenancy milestone reminders with `ON CONFLICT (dedupe_key) DO NOTHING` to prevent duplicate alerts across cron intervals.
  - `findDueReminders` & `updateReminderStatus`: Scans pending reminders due for delivery and updates their lifecycle status.
  - `enqueueJob`: Enqueues background tasks into `jobs` table with scheduled `run_at` timestamps and retry limits.
  - `claimNextJob`: Atomically locks and claims the next executable task using PostgreSQL row-level `FOR UPDATE SKIP LOCKED`.
  - `completeJob`: Marks background tasks as completed.
  - `failJob`: Handles failed background executions with bounded exponential backoff retries (`2^attempts * 10s`, capped at 1h) and marks status `failed` when max attempts are exhausted.
  - Added unit test suite `tests.repositories.notification.test.ts` verifying all repository operations. 95/95 tests pass across 28 suites.

- `src/server/types/types.notification.ts` & `src/server/validators/validators.notification.ts`: Implemented Phase BE-8, Step 2 (Notification, Reminder & Background Job Domain Types & Request Validators). Defined domain types for `ReminderKind`, `ReminderStatus`, `NotificationChannel`, `NotificationStatus`, `NotificationType`, `JobStatus`, `JobType`, `DbReminder`, `DbNotification`, `DbJob`, `NotificationSummary`, and Zod request validation schemas (`createNotificationSchema`, `queryNotificationsSchema`, `markNotificationReadSchema`, `enqueueJobSchema`). Added unit test suite `src/server/tests/tests.validators.notification.test.ts`. 89/89 tests pass across 27 suites.

- `src/server/migrations/migrations.008_reminders_notifications_jobs_schema.sql`: Implemented Phase BE-8, Step 1 (Reminders, Notifications & Scheduled Jobs Schema). Created relational schema for `reminders` (scheduled tenancy reminders: `rent_due`, `rent_overdue`, `renewal`, `notice_deadline`, `pending_signature` with unique `dedupe_key`), `notifications` (in-app and email delivery with statuses `queued`/`sent`/`failed`/`read`), and `jobs` (generic background job queue with `status`, `attempts`, `locked_by`, and `locked_at` supporting concurrent `FOR UPDATE SKIP LOCKED` worker execution). Applied migration cleanly to Neon database. 84/84 tests pass.

- `src/app/api/v1/reviews/`, `src/app/api/v1/reviews/[id]/reply/`, `src/app/api/v1/reviews/[id]/revoke/`, `src/app/api/v1/communities/`, `src/app/api/v1/communities/[id]/`, `src/app/api/v1/communities/[id]/join/`, `src/app/api/v1/communities/[id]/notices/`, `src/app/api/v1/channels/[id]/messages/`, `src/app/api/v1/messages/[id]/`: Implemented Phase BE-7, Step 5 (Reviews & Community API Route Handlers & Postman Collection). Built complete REST endpoints for:
  - `POST /api/v1/reviews`: Concluded tenancy review submission with completion gating, 1–5 integer ratings, and canonical bytes32 content hashing.
  - `GET /api/v1/reviews?targetId=UUID`: Query user reviews, trust scores, and category rating averages.
  - `POST /api/v1/reviews/[id]/reply`: Target party submits official Right of Reply (Decision D24).
  - `POST /api/v1/reviews/[id]/revoke`: Administrator compliance revocation for abusive claims.
  - `GET /api/v1/communities`: Discover residential communities by area.
  - `POST /api/v1/communities`: Register new building with automatic 4-channel initialization.
  - `GET /api/v1/communities/[id]`: Retrieve community overview and discussion channels.
  - `POST /api/v1/communities/[id]/join`: Resident joins community with unit label.
  - `GET /api/v1/communities/[id]/notices`: List official building announcements (pinned first).
  - `POST /api/v1/communities/[id]/notices`: Admin/landlord broadcasts announcement.
  - `GET /api/v1/channels/[id]/messages`: Paginated channel chat history with cursor pagination.
  - `POST /api/v1/channels/[id]/messages`: Post message into community channel (read-only `#notices` guard).
  - `DELETE /api/v1/messages/[id]`: Author soft-deletes chat message.
- `postman_collection.json`: Added dedicated `reviews/` and `community/` folders with 13 pre-configured requests and collection variables (`community_id`, `channel_id`, `review_id`, `message_id`). 84/84 tests pass. Phase BE-7 complete.

- `src/server/services/services.review.ts` & `src/server/services/services.community.ts`: Implemented Phase BE-7, Step 4 (Reviews & Community Domain Services & Canonical Hash Generation). Built domain services for evaluating concluded tenancies with strict completion status gating and duplicate prevention (`submitTenancyReview`), computing deterministic RFC 8785 canonical 66-character bytes32 hashes (`hashReviewContent`), submitting verified Rights of Reply (`submitRightOfReply`), administrative compliance revocations (`moderateRevokeReview`), and calculating aggregated trust score and category averages (`getReviewsForUser`). Built community management services for creating residential buildings with automated 4-channel initialization (`createResidentialCommunity`), resident onboarding (`joinCommunity`), channel discussion with membership verification and read-only `#notices` guards (`sendChannelMessage`, `getChannelMessages`), message soft-deletion (`deleteChannelMessage`), and administrative notice announcements (`publishNotice`, `getCommunityNotices`). Added unit tests in `src/server/tests/tests.services.review.test.ts`. 84/84 tests pass.

- `src/server/db/repositories/repositories.review.ts` & `src/server/db/repositories/repositories.community.ts`: Implemented Phase BE-7, Step 3 (Reviews & Community Database Repositories). Built data access layer for creating concluded tenancy reviews (`createReview`), querying single reviews or participant reviews (`findReviewById`, `findReviewByAgreementAndReviewer`), fetching target user reviews with pagination (`findReviewsForTarget`), recording Right of Reply commentary (`recordReviewReply`), and administrative moderation revocations (`revokeReview`). Built residential building repositories for creating communities with automated 4-channel provisioning (`createCommunity`), managing member rosters with unit labels (`addCommunityMember`, `findCommunityMember`), sending and paginating channel messages with historical cursors and soft-deletion (`createMessage`, `findMessagesForChannel`, `softDeleteMessage`), and publishing pinned building notices (`createNotice`, `findNoticesForCommunity`). Added unit tests in `src/server/tests/tests.repositories.review.test.ts`. 81/81 tests pass.

- `src/server/types/types.review.ts`, `src/server/types/types.community.ts`, `src/server/validators/validators.review.ts`, `src/server/validators/validators.community.ts`: Implemented Phase BE-7, Step 2 (Reviews & Community Domain Types & Zod Request Validators). Authored domain interfaces (`DbReview`, `ReviewWithParties`, `ReviewCanonicalPayload`, `DbCommunity`, `DbCommunityMember`, `DbCommunityChannel`, `DbCommunityMessage`, `DbCommunityNotice`) and Zod validation schemas (`createReviewSchema`, `replyReviewSchema`, `revokeReviewSchema`, `createCommunitySchema`, `addCommunityMemberSchema`, `postCommunityMessageSchema`, `createCommunityNoticeSchema`). Enforced 1–5 integer rating limits, minimum commentary lengths, right-of-reply formats, and channel notice constraints. Added unit tests in `src/server/tests/tests.validators.review.test.ts`. 79/79 tests pass.

- `src/server/migrations/migrations.007_reviews_community_schema.sql`: Implemented Phase BE-7, Step 1 (Concluded Tenancy Reviews, Building Notices & Community Schema). Created relational schema for `reviews` (concluded tenancy ratings 1–5, category ratings JSONB, right-of-reply text, admin revocation flag, canonical RFC 8785 bytes32 content hash), `communities` (apartment buildings/residential complexes), `community_members` (member rosters with unit labels and roles `admin`/`landlord`/`tenant`), `community_channels` (`general`, `notices`, `maintenance`, `events`), `community_messages` (channel chat with soft-deletion), and `community_notices` (pinned official announcements with categories `general`/`urgent`/`event`/`maintenance`). Applied migration cleanly to Neon database. 72/72 tests pass.

- `src/app/api/v1/agreements/[id]/settlement/`, `src/app/api/v1/agreements/[id]/settlement/generate/`, `src/app/api/v1/deduction-proposals/[id]/respond/`, `src/app/api/v1/settlements/[id]/`, `src/app/api/v1/settlements/[id]/sign/`, `src/app/api/v1/settlements/[id]/verify/`: Implemented Phase BE-6, Step 5 (Move-Out Settlement API Route Handlers & Postman Collection). Built complete REST endpoints for:
  - `GET /api/v1/agreements/[id]/settlement`: Retrieve active deduction proposal and final settlement for agreement participants.
  - `POST /api/v1/agreements/[id]/settlement`: Landlord submits move-out deduction proposal with itemized damage claims and ImageKit proof URLs.
  - `POST /api/v1/agreements/[id]/settlement/generate`: Calculate final financial statement balance and compute RFC 8785 canonical hash.
  - `POST /api/v1/deduction-proposals/[id]/respond`: Tenant accepts or disputes claims with required dispute comments.
  - `GET /api/v1/settlements/[id]`: Retrieve single settlement record with proposal items, property, and parties.
  - `POST /api/v1/settlements/[id]/sign`: Participant signs settlement; mutual signatures lock the record and complete the tenancy agreement.
  - `GET /api/v1/settlements/[id]/verify`: Cryptographically re-verify settlement tamper-evidence (Hard Rule 9).
- `postman_collection.json`: Added dedicated `settlements/` folder with 7 pre-configured requests and collection variables (`proposal_id`, `settlement_id`). 72/72 tests pass. Phase BE-6 complete.

- `src/server/services/services.settlement.ts`: Implemented Phase BE-6, Step 4 (Move-Out Settlement Domain Services & Canonical Hashing). Built domain services for proposing deductions with deposit cap validation (`proposeDeductions`), recording tenant claim responses with dispute validation (`respondToDeductions`), generating final settlement statements enforcing the mathematical balance invariant $\text{Deposit} = \text{Retained} + \text{Refund}$ (`generateSettlementStatement`), executing mutual dual-signing workflow transitioning agreements to `completed` (`signSettlementStatement`), verifying settlement tamper-evident cryptographic integrity (`verifySettlementIntegrity`), and computing deterministic RFC 8785 canonical 66-character bytes32 hashes (`hashSettlementStatement`). Added unit tests in `src/server/tests/tests.services.settlement.test.ts`. 72/72 tests pass.

- `src/server/db/repositories/repositories.settlement.ts`: Implemented Phase BE-6, Step 3 (Move-Out Settlement Database Repository). Built atomic PostgreSQL transactions for creating versioned deduction proposals with multi-item claims (`createDeductionProposal`), retrieving proposals with items and counterparty user metadata (`findProposalById`, `findLatestProposalForAgreement`), recording tenant item responses and recalculating disputed totals (`recordTenantResponses`), creating or updating settlement balances (`createOrUpdateSettlement`), recording mutual signatures and finalizing agreements (`recordSettlementSignature`), and retrieving full settlements by agreement or ID (`findSettlementByAgreementId`, `findSettlementById`). Added unit tests in `src/server/tests/tests.repositories.settlement.test.ts`. 69/69 tests pass.

- `src/server/types/types.settlement.ts` & `src/server/validators/validators.settlement.ts`: Implemented Phase BE-6, Step 2 (Move-Out Settlement Domain Types & Zod Request Validators). Authored TypeScript interfaces (`DbDeductionProposal`, `DbDeductionItem`, `DbSettlement`, `DeductionProposalWithItems`, `SettlementWithDetails`, `SettlementCanonicalPayload`) and Zod validation schemas (`createDeductionItemSchema`, `createDeductionProposalSchema`, `respondDeductionItemSchema`, `respondDeductionProposalSchema`). Enforced strictly positive BDT amounts, mandatory ImageKit evidence URLs for claims, and mandatory explanations (min 5 chars) with optional counter-evidence when tenants dispute deduction items. Added comprehensive unit tests in `src/server/tests/tests.validators.settlement.test.ts`. 68/68 tests pass.

- `src/server/migrations/migrations.006_settlements_schema.sql`: Implemented Phase BE-6, Step 1 (Move-Out Deductions & Deposit Settlement Schema). Created relational tables for `deduction_proposals` (versioned damage proposals with landlord/tenant notes and status tracking), `deduction_items` (itemized room/area damage claims with mandatory ImageKit proof URLs and per-item tenant responses), and `settlements` (final settlement statement enforcing mathematical invariant `deposit_bdt = retained_by_landlord_bdt + refund_to_tenant_bdt`). Installed database immutability triggers on `settlements` and `deduction_proposals` prohibiting UPDATE or DELETE once marked `settled` (Hard Rule 6). Applied migration cleanly to Neon database. 60/60 tests pass.

- `src/app/api/v1/agreements/[id]/payments/route.ts`, `src/app/api/v1/payments/[id]/route.ts`, `src/app/api/v1/payments/[id]/record/route.ts`, `src/app/api/v1/payments/[id]/confirm/route.ts`, `src/app/api/v1/payments/[id]/dispute/route.ts`: Implemented Phase BE-5, Step 6 (Payment API Route Handlers & Postman Collection). Built complete REST endpoints for:
  - `GET /api/v1/agreements/[id]/payments`: Retrieve full chronological rent payment schedule and ledger for agreement participants.
  - `POST /api/v1/agreements/[id]/payments`: Record off-chain payment by tenant specifying scheduled payment item.
  - `GET /api/v1/payments/[id]`: Retrieve single payment record details with party metadata.
  - `POST /api/v1/payments/[id]/record`: Tenant records off-chain rent payment submission (bKash/Nagad/Bank/Cash, transaction reference, receipt URL, timestamp).
  - `POST /api/v1/payments/[id]/confirm`: Landlord verifies and confirms receipt of payment, transitioning status to `confirmed`.
  - `POST /api/v1/payments/[id]/dispute`: Landlord flags reported payment with dispute reason, transitioning status to `disputed`.
- `postman_collection.json`: Added dedicated `payments/` folder with pre-configured requests and `payment_id` collection variable. 60/60 tests pass.

- `src/server/services/services.payment.ts`: Implemented Phase BE-5, Step 5 (Payment Domain Services & Rent Ledger). Built domain services for initializing rent schedules (`initializeRentScheduleForAgreement`), fetching rent schedules with lazy seeding for locked agreements (`getRentSchedule`), fetching single payment details (`getPaymentDetails`), recording off-chain payment proofs by tenants (`recordOffChainPayment`), confirming payment receipt by landlords (`confirmOffChainPayment`), and disputing unverified submissions (`disputeOffChainPayment`), with comprehensive audit trail logging. Added unit tests in `src/server/tests/tests.services.payment.test.ts`. 60/60 tests pass.

- `src/server/db/repositories/repositories.payment.ts`: Implemented Phase BE-5, Step 4 (Payment Database Repository). Built data access layer for batch seeding rent schedules inside transactions with upsert conflict handling (`seedAgreementRentSchedule`), retrieving payments ordered chronologically with joined participant names (`findPaymentsForAgreement`), retrieving single payment details (`findPaymentById`), recording off-chain payment submissions (`recordPaymentSubmission`), confirming payments by landlords (`confirmPayment`), and logging payment disputes with notes (`disputePayment`). Added unit tests in `src/server/tests/tests.repositories.payment.test.ts`. 59/59 tests pass.

- `src/server/types/types.payment.ts` & `src/server/validators/validators.payment.ts`: Implemented Phase BE-5, Step 3 (Payment Domain Types & Request Validators). Defined TypeScript interfaces (`DbPayment`, `PaymentWithParties`, `PaymentStatus`, `PaymentMethod`) and Zod schemas (`recordPaymentInputSchema`, `disputePaymentInputSchema`) validating off-chain payment channels (`bank_transfer`, `bkash`, `nagad`, `cash`, `other`), transaction references, ISO 8601 timestamps, evidence receipt URLs, and dispute reasons. Added unit tests in `src/server/tests/tests.validators.payment.test.ts`. 58/58 tests pass.

- `src/server/lib/lib.rent-schedule.ts`: Implemented Phase BE-5, Step 2 (Deterministic Rent Schedule Generator). Built pure calculation module generating monthly tenancy periods (`generateRentSchedule`) from `startDate` to `endDate`, clamping due dates safely to 1–28 to eliminate February/month-end rollover bugs, and evaluating deterministic rent increment maths (`calculateRentForMonth`) across flat, fixed BDT, and capped percentage policies. Added comprehensive unit tests in `src/server/tests/tests.lib.rent-schedule.test.ts`. 53/53 tests pass.

- `src/server/migrations/migrations.005_payments_schema.sql`: Implemented Phase BE-5, Step 1 (Payments & Rent Schedule Schema). Created relational schema for `payments` tracking scheduled rent cycles with strictly positive `NUMERIC(12,2)` BDT values, period bounds, due dates, statuses (`upcoming`, `pending_confirmation`, `confirmed`, `overdue`, `disputed`), off-chain payment methods (`bank_transfer`, `bkash`, `nagad`, `cash`, `other`), transaction references, and attached receipt URLs. Enforced uniqueness constraint `(agreement_id, period_start_date)` to avoid duplicate billing cycles. Applied migration cleanly to database. 49/49 tests pass.

- `src/app/api/v1/agreements/[id]/condition-logs/`, `src/app/api/v1/condition-logs/`: Implemented Phase BE-4, Step 5 (Condition Logs API Route Handlers & Postman Collection). Added complete endpoints:
  - `GET /api/v1/agreements/[id]/condition-logs` (list inspection records for agreement participants).
  - `POST /api/v1/agreements/[id]/condition-logs` (submit move-in/move-out evidence with area ratings and SHA-256 digests).
  - `POST /api/v1/condition-logs/[id]/confirm` (counterparty confirmation activating the PostgreSQL immutability trigger per Hard Rule 6).
  - `GET /api/v1/condition-logs/[id]/verify` (public off-chain tamper-evidence verification).
- `postman_collection.json`: Added dedicated `condition-logs/` folder with automated variable binding for `condition_log_id`. 49/49 tests pass.

- `src/server/services/services.condition.ts`: Implemented Phase BE-4, Step 4 (Condition Log Domain Services & Integrity Computation). Built domain service orchestrating inspection log submissions (`submitConditionLog`), deterministic canonical RFC 8785 evidence hashing across area photos and condition ratings (`hashConditionLogEvidence`), viewing agreement condition logs (`getConditionLogsForAgreement`), counterparty mutual inspection confirmation triggering the immutability lock (`confirmConditionInspection`), and tamper-evident proof re-verification (`verifyConditionLogIntegrity`). Added unit tests in `src/server/tests/tests.services.condition.test.ts`. 49/49 tests pass.

- `src/server/db/repositories/repositories.condition.ts`: Implemented Phase BE-4, Step 3 (Condition Log Database Repository). Built data access layer for creating condition logs with multi-photo evidence in atomic PostgreSQL transactions (`createConditionLog`), retrieving condition logs with sorted photos (`findConditionLogById`), listing inspection logs for an agreement (`findConditionLogsForAgreement`), and recording counterparty confirmations triggering the immutability lock (`confirmConditionLog`). Added unit tests in `src/server/tests/tests.repositories.condition.test.ts`. 47/47 tests pass.

- `src/server/types/types.condition.ts` & `src/server/validators/validators.condition.ts`: Implemented Phase BE-4, Step 2 (Condition Log Domain Types & Validators). Authored TypeScript interfaces (`DbConditionLog`, `ConditionPhoto`, `ConditionRating`, `ConditionLogWithPhotos`) and Zod schemas (`createConditionLogSchema`, `conditionPhotoInputSchema`) validating area inspection ratings (`excellent`, `good`, `fair`, `damaged`), minimum 1 photo requirement, and strict 64-character hexadecimal SHA-256 digests. Added unit tests in `src/server/tests/tests.validators.condition.test.ts`. 46/46 tests pass.

- `src/server/migrations/migrations.004_condition_logs_schema.sql`: Implemented Phase BE-4, Step 1 (Condition Logs Schema & Immutability Trigger). Created tables `condition_logs` and `condition_photos` for move-in and move-out property condition inspections. Added uniqueness constraint `(agreement_id, kind)`, per-photo SHA-256 evidence digests, and PostgreSQL trigger (`enforce_condition_log_immutability`) strictly preventing modification of confirmed condition logs per Hard Rule 6. Successfully applied migration to database. 42/42 tests pass.

- `src/app/api/v1/agreements/`: Implemented Phase BE-3, Step 6 (Agreements REST API Route Handlers). Created complete API endpoints:
  - `GET /api/v1/agreements` (list agreements for authenticated user).
  - `POST /api/v1/agreements` (initiate agreement draft with RFC 8785 canonical hash).
  - `GET /api/v1/agreements/[id]` (retrieve full details for contract parties).
  - `PATCH /api/v1/agreements/[id]` (modify draft terms with automatic hash re-computation and confirmation resets).
  - `POST /api/v1/agreements/[id]/confirm` (advance terms to confirmed status).
  - `POST /api/v1/agreements/[id]/sign` (record online digital signature; transitions status to `locked` when both sign per Hard Rule 6).
  - `GET /api/v1/agreements/[id]/verify` (public off-chain tamper-evidence verification endpoint).
- `postman_collection.json`: Updated collection with all new Agreement endpoints (`agreements/` folder) with automated variable binding for `agreement_id`. 42/42 tests pass.

- `postman_collection.json`: Added complete, ready-to-import Postman collection (`Rent_A_Basa API`) covering Health check (`/api/healthz`), Authentication (`/api/v1/auth/signup`, `login`, `me`, `refresh`, `logout`), Direct ImageKit Upload Auth (`/api/v1/uploads/imagekit-auth`), and Listings (`GET/POST /api/v1/listings`, `GET /api/v1/listings/:id`, `PATCH /api/v1/listings/:id/status`) with automatic Postman collection variable token extraction.
- `src/server/db/db.client.ts`: Configured automatic SSL connection handling for remote database connections (e.g., Neon PostgreSQL). Applied database migrations 001, 002, and 003 successfully to the database.

- `src/server/services/services.agreement.ts`: Implemented Phase BE-3, Step 5 (Agreement Domain Services & Signing Workflow). Built business logic orchestrating draft initiation (`initiateAgreementDraft`), full party detail lookups with authorization (`getAgreementDetails`), user agreements list (`listUserAgreements`), draft revision with canonical hash re-computation and confirmation resets (`modifyAgreementTerms`), mutual alignment confirmation (`confirmAgreement`), online cryptographic signature recording and contract locking (`signAgreementOnline`), and tamper-evident integrity re-computation (`verifyAgreementIntegrity`). Added unit tests in `src/server/tests/tests.services.agreement.test.ts`. 42/42 tests pass.

- `src/server/db/repositories/repositories.agreement.ts`: Implemented Phase BE-3, Step 4 (Agreements Repository & Status State Machine). Built data access layer for creating agreement drafts (`createAgreement`), fetching agreements with joined party details and EVM public wallet addresses (`findAgreementById`), listing agreements for user (`findAgreementsForUser`), updating terms while resetting draft confirmations (`updateAgreementTerms`), recording cryptographic EIP-712 digital signatures and locking the contract (`recordSignature`), and updating honest blockchain status (`updateAgreementChainStatus`). Added tests in `src/server/tests/tests.repositories.agreement.test.ts`. 40/40 tests pass.

- `src/server/migrations/migrations.003_agreements_schema.sql` & `src/server/types/types.agreement.ts`: Implemented Phase BE-3, Step 3 (Agreements Schema & Types). Created PostgreSQL schema for digital agreements with `NUMERIC(12,2)` money fields, canonical `terms_json` payload, 0x-prefixed 66-character bytes32 hash, and PostgreSQL trigger (`enforce_agreement_immutability`) strictly preventing modification of locked agreement terms, prices, participants, or hashes per Hard Rule 6. Defined TypeScript domain types for agreement states and honest blockchain status (Hard Rule 9). 38/38 tests pass.

- `src/server/validators/validators.agreement.ts`: Implemented Phase BE-3, Step 2 (Agreement Template Validators). Added strongly-typed Zod schemas for the three pre-defined contract templates (`FixedTermTenancy`, `SubletRoom`, `CommercialShop`) with money validation in BDT, rent due day guard (1–28 to eliminate month-end rollover errors), cross-field date validation (`startDate < endDate`), utility responsibility mapping, and deterministic rent increment policies (none, fixed BDT, percentage <= 20% with optional cap). Added unit tests in `src/server/tests/tests.validators.agreement.test.ts`. 36/36 tests pass.

- `src/server/lib/lib.canonical-json.ts` & `src/server/lib/lib.hasher.ts`: Implemented Phase BE-3, Step 1 (RFC 8785 Canonical JSON & Cryptographic Hasher). Built deterministic JSON canonicalizer sorting keys by Unicode code points, eliminating extra whitespace, and producing byte-for-byte reproducible UTF-8 serializations per RFC 8785. Created cryptographic hasher generating SHA-256 digests and 0x-prefixed 32-byte hex strings (`bytes32`) for on-chain contract anchoring and off-chain tamper-evidence verification. Added unit tests in `src/server/tests/tests.lib.hasher.test.ts`. 30/30 tests pass.

- `src/app/api/v1/listings/`, `src/app/api/v1/uploads/imagekit-auth/`, `src/server/lib/lib.auth.ts`: Implemented Phase BE-2, Step 5 (Listings & ImageKit API Route Handlers). Added `GET /api/v1/listings` for searching and paginating properties; `POST /api/v1/listings` for authenticated listing creation with attached photos; `GET /api/v1/listings/[id]` for detail view; `PATCH /api/v1/listings/[id]/status` for author status mutations; and `GET /api/v1/uploads/imagekit-auth` for direct client-side upload token generation. Created `lib.auth.ts` helper for route handler JWT verification. 25/25 automated tests pass.

- `src/server/services/services.listing.ts`: Implemented Phase BE-2, Step 4 (Listing Domain Services). Added `publishListing` with input validation, multi-photo transaction creation, and `LISTING_CREATED` audit logging; added `getListingDetails` with 404 boundary handling; added `searchListings` with query sanitization; added `changeListingStatus` with strict author ownership enforcement. Added unit tests in `src/server/tests/tests.services.listing.test.ts`. 25/25 tests pass.

- `src/server/db/repositories/repositories.listing.ts`: Implemented Phase BE-2, Step 3 (Listing Repository & Dynamic Query Builder). Built database repository providing atomic multi-row insertions with transactions (`createListing`), rich query joins with author profile (`findListingById`), dynamic parameterized search filtering (`findListings`), and status mutations (`updateListingStatus`). Added unit tests in `src/server/tests/tests.repositories.listing.test.ts`. 23/23 tests pass.

- `src/server/migrations/migrations.002_listings_schema.sql`, `src/server/types/types.listing.ts`, `src/server/validators/validators.listing.ts`: Implemented Phase BE-2, Step 2 (Listing Schema, Domain Types & Validators). Defined PostgreSQL relational schema for `listings` and `listing_photos` with strict `NUMERIC(12,2)` money fields in BDT, UUID primary keys, and comprehensive indexing. Authored Zod creation and query filter schemas (`createListingSchema`, `listingFilterSchema`) with automated tests in `src/server/tests/tests.validators.listing.test.ts`. 20/20 tests pass.

- `src/server/config/config.imagekit.ts` & `src/server/services/services.upload.ts`: Implemented Phase BE-2, Step 1 (Direct Media Upload Foundation). Configured ImageKit client per Decision D10, added HMAC authentication parameter generator (`generateImageKitAuth`), and built strict upload metadata validation (`validateUploadMetadata`) enforcing category-specific MIME constraints and file size caps (10 MB photos, 5 MB receipts, 2 MB avatars). Added comprehensive unit tests in `src/server/tests/tests.services.upload.test.ts`. 15/15 tests pass.

- `src/server/tests/`: Implemented automated unit test suite (`tests.runner.ts`, `tests.lib.security.test.ts`, `tests.validators.auth.test.ts`) configured with `npm test` using Node.js native test runner via `ts-node`. Covers bcrypt password hashing and verification, JWT access token signing/validation, refresh token cryptographical generation/SHA-256 hashing, and complete Zod input validations including mandatory legal disclaimer acceptance and Bangladeshi phone formats. 10/10 tests pass.

- `src/app/api/v1/auth/`: Implemented Phase BE-1, Step 5 (Auth API Route Handlers & Cookie Management). Built Next.js REST API route handlers (`/api/v1/auth/signup`, `/api/v1/auth/login`, `/api/v1/auth/me`, `/api/v1/auth/refresh`, `/api/v1/auth/logout`) adhering to RFC 7807/standardized JSON error structures, JWT verification, and `src/server/lib/lib.cookies.ts` managing HttpOnly, SameSite=Lax authentication and refresh cookies. All files follow the project naming rules and include complete JSDoc documentation.

- `src/server/validators/validators.auth.ts` & `src/server/services/services.auth.ts`: Implemented Phase BE-1, Step 4 (Validators & Auth Services). Added input validation schemas (`signupSchema`, `loginSchema`, `refreshTokenSchema`) with strict Bangladeshi phone formats, password complexity, and mandatory onboarding disclaimer acceptance check per `docs/11-SECURITY-PRIVACY-COMPLIANCE.md` §1. Created comprehensive auth domain services (`registerUser`, `authenticateUser`, `refreshSession`, `logoutUser`) with session issuance, audit logging, and `foldername.filename.extension` naming.

- `src/server/lib/lib.password.ts`, `src/server/lib/lib.jwt.ts`, `src/server/db/repositories/repositories.user.ts`: Implemented Phase BE-1, Step 3 (Security & Repositories). Added bcrypt password hashing (12 rounds) and verification, JWT access token generation and verification using `jose` with HS256, cryptographically random refresh token generation with SHA-256 persistence, and safe parameterized PostgreSQL queries for `users`, `user_sessions`, and `audit_logs` following the `foldername.filename.extension` standard.

- `src/server/db/db.migrate.ts` & `src/server/migrations/migrations.001_initial_schema.sql`: Implemented Phase BE-1, Step 2 (Database Migrations). Built deterministic SQL migration runner with transaction isolation, tracking table (`schema_migrations`), and initial DDL definitions for `users`, `user_sessions`, and `audit_logs` following the `foldername.filename.extension` standard. Added `npm run db:migrate` script.

- `src/server/`: Initiated Next.js backend foundation (Phase BE-1, Step 1) following the `foldername.filename.extension` naming convention (`src/server/config/config.env.ts`, `src/server/db/db.client.ts`, `src/server/types/types.auth.ts`), installing backend dependencies (`pg`, `bcryptjs`, `jose`, `zod`, `@types/pg`, `@types/bcryptjs`), establishing PostgreSQL connection pool with connection pooling, transaction helper, and health checker, creating `.env.example`, adding server health probe endpoint (`/api/healthz`), and adding comprehensive JSDoc code comments across all server files.

- `src/app/login/page.tsx` & `src/app/signup/page.tsx`: Implemented complete user authentication pages adhering to the Rent_A_Basa design language and security rules, with instant demo credentials quick-fill (Tenant Rafiq Hasan and Landlord Karim Chowdhury) and redirect to `/profile`.
- `src/components/auth/`: Built modular auth suite (`AuthLayout`, `LoginForm`, `SignupForm`) with role switching (Tenant vs Landlord), password visibility toggles, and mandatory onboarding disclaimer acceptance with expandable full legal copy per `docs/11-SECURITY-PRIVACY-COMPLIANCE.md` §1 and `AGENTS.md` Hard Rule 11.
- `src/components/layout/Navbar.tsx`: Connected `Sign in` action button and mobile menu items to `/login` and `/signup`.
- `src/app/profile/page.tsx` & `src/app/profile/loading.tsx`: Implemented the complete Rent_A_Basa User Profile and Tenancy Records page replicating `Profile.dc.html` (`docs/09-UI-DESIGN-SPEC.md` §3.4), strictly adhering to record-only money rules ("Record payment", "Deposit status recorded on-chain"), 12-month visual payment status strip, digital receipt viewer with on-chain fingerprints, move-in condition audit viewer, and streaming skeleton loading state.
- `src/components/profile/`: Modular component suite (`ProfileSidebar`, `ProfileStatsCards`, `ProfilePaymentHistory`, `ProfileCurrentTenancy`, `RecordPaymentDialog`, `ReceiptDialog`, `EditProfileDialog`, `ConditionLogDialog`) and dataset (`src/data/mockProfile.ts`).
- `src/components/layout/Navbar.tsx`: Activated `Profile` navigation link with active pathname highlighting across desktop and mobile menus.
- `src/app/community/page.tsx` & `src/app/community/loading.tsx`: Implemented the complete Rent_A_Basa Community page replicating `Community.dc.html` (`docs/09-UI-DESIGN-SPEC.md` §3.5) featuring interactive multi-channel neighbor discussions (`#General`, `#Notices`, `#Maintenance`, `#Events`), building rules, active notice board with priority tags (`Urgent`, `Pinned`, `General`), and admin notice broadcasting form.
- `src/components/community/`: Modular component suite (`CommunityHeader`, `CommunityChannelsSidebar`, `CommunityChatView`, `CommunityNoticeBoard`) and mock dataset (`src/data/mockCommunity.ts`) for Green View Apartments residents.
- `src/components/layout/Navbar.tsx`: Enabled active `Community` link in desktop navigation and mobile dropdown with route detection.
- `src/components/landing/FeaturedHomesSection.tsx`: Added featured verified Dhaka properties showcase directly connected to `mockListings` (using `PlaceCard` with photo carousels, specs, verified tags, and direct links to property details and agreement generation).
- `src/components/landing/`: Connected `ConditionLogCard`, `AiContractsSection`, and `DepositSettlementSection` to real `mockListings` data (`prop-1` in Dhanmondi, ৳ 28,000/mo) with live room photo previews, exact rent calculations, and direct `/agreement?listingId=prop-1` integration.
- `src/components/landing/`: Integrated Framer Motion viewport scroll animations (`whileInView`, cubic-bezier `ease: [0.16, 1, 0.3, 1]`) and interactive hover effects across all landing sections (staggered cards, elevation transforms, button tap feedback, and shadcn `Badge` integration) matching the motion style of the Property Listings and Agreement pages.
- `src/app/page.tsx`: Implemented the full Rent_A_Basa Landing Page matching `Main.dc.html` (`docs/09-UI-DESIGN-SPEC.md` §3.1), replacing temporary redirect with complete presentation of hero value propositions, problem definition, 4-step tenancy lifecycle, plain-language AI contracts preview, photo-evidence deposit settlement, and blockchain tamper-evidence trust architecture.
- `src/components/landing/`: Modular landing component suite (`HeroSection`, `ConditionLogCard`, `ProblemSection`, `HowItWorksSection`, `AiContractsSection`, `DepositSettlementSection`, `TrustSection`, `CallToActionSection`) replicating exact design tokens, typography (Fraunces serif & Inter), and responsive layouts.
- `src/components/layout/Navbar.tsx`: Updated brand logo (`Rent_A_Basa`), added active home link detection, customizable `primaryAction` prop (`getStarted` / `signIn` / `signOut`), and mobile hamburger navigation.

### Changed

- UI Components: Removed the Bangla script word "ভাড়া" from all website components (navigation bar brand logo, authentication layout, receipt modal, signup role selectors, financial disclosures, PDF preview standard, and page title metadata).

### Fixed

- `src/components/layout/Navbar.tsx`: Enabled mobile navigation dropdown to mirror the desktop `actionType` branching (rendering "Sign out" when `authAction="signOut"`, "Sign in" for `signIn`, and "Get started" for `getStarted`).
- `src/app/layout.tsx`: Added `suppressHydrationWarning` on `<html>` and `<body>` to silence harmless hydration warnings caused by browser extension attribute injections (`bis_skin_checked`, `bis_register`).
- `src/app/globals.css`: Reordered `@import url(...)` for Google Fonts prior to `@import "tailwindcss"` so Turbopack/PostCSS parser satisfies CSS import ordering rules without syntax errors.
- `src/components/agreement/`: Added `AddConditionDialog`, `ValidationAlertDialog`, and `PdfPreviewDialog` components replacing all native browser dialogs (`prompt()`, `alert()`) with styled React modals adhering to Rent_A_Basa brand design tokens.
- `src/services/agreementService.ts`: Implemented unique agreement isolation per property with automatic generation from listing metadata, per-house localStorage persistence, and isolated draft saving and EVM blockchain locking.
- `src/app/listings/[id]/`: Created dedicated Property View page (`page.tsx`) and streaming skeleton screen (`loading.tsx`) displaying comprehensive information for any listing card clicked by a visitor.
- `src/components/listings/`: Modular suite for listing detail view (`ListingDetailHeader`, `ListingDetailGallery`, `ListingDetailSpecs`, `ListingDetailAbout`, `ListingDetailAmenities`, `ListingDetailFinancials`, `ListingDetailSidebar`) in Rent_A_Basa brand language (`// design-gap`, `docs/09-UI-DESIGN-SPEC.md` §4).
- `src/components/listings/`: Modular component suite (`ListingsHeroHeader`, `ListingsFilterPanel`, `ListingsSearchSortBar`, `ActiveFilterChips`, `ListingsGrid`) decoupling the Property Listings page into maintainable, single-responsibility units.
- `src/components/agreement/`: Modular component suite (`AgreementHeader`, `BlockchainAnchoredBanner`, `PartiesCard`, `PropertyCard`, `TermRentCard`, `RentIncrementCard`, `UtilitiesRulesCard`, `ConditionsCard`, `AgreementSummaryCard`) decoupling the Rental Agreement page into maintainable, single-responsibility units.
- `.agents/rules/30-frontend-ui.md` & `docs/15-DEVELOPER-RULES.md` §6: Refined developer rules into universal team standards (confirming developer page scope upfront, permitting safe additions to `next.config.ts` without mutating existing code, prioritizing shadcn/ui and 21st.dev primitives, 3x3 grid layout, pagination standards, viewport-aware lazy loading, Next.js `loading.tsx` skeleton screens, and decoupled service layers) vs. feature-specific rules (Property Listings top filter panel and `card-22` implementation).
- `src/app/listings/loading.tsx` & `src/app/agreement/loading.tsx`: Next.js App Router instant skeleton loading screens featuring full header, filter panel, 9-card shimmer grid, and pagination placeholders for instant rendering during page navigations and initial streaming.
- `src/components/ViewportCard.tsx`: Viewport-aware card wrapper preloading cards currently in screen plus the next row buffer (`rootMargin: 380px`), eliminating off-screen image loading and rendering warm staggered entrance animations.
- `src/components/ui/card-22.tsx`: Added `PlaceCardSkeleton` with Rent_A_Basa brand palette shimmer gradient animation (`.animate-shimmer`) and smooth image fade-in transitions.
- `src/app/listings/page.tsx`: Integrated active filter dismissal pills, 9-card animated skeleton loading grid for initial fetch and page transitions, and viewport-aware lazy loading.
- `src/components/ui/wheel-pagination.tsx` & `src/components/ruixen/wheel-pagination.tsx`: WheelPagination component inspired by `ruixen.ui/wheel-pagination` on 21st.dev featuring mouse-wheel scroll navigation, dynamic perspective scaling around the active page, directional click controls, and smooth layout spring transitions.
- `src/components/ui/card-22.tsx`: PlaceCard component inspired by `@ravikatiyar162/card-22` on 21st.dev featuring multi-photo slide carousel with hover arrow controls, dot pagination indicators, verified badge, favorite toggle, property tags, star rating, specifications strip, and direct link to Agreement.
- `src/components/ui/`: shadcn/ui component primitives (`Button`, `Card`, `Badge`, `Input`, `Checkbox`, `Textarea`, `Label`, `Separator`) with Tailwind CSS and `cn` helper.
- `src/services/listingService.ts` & `src/services/agreementService.ts`: senior-architected decoupled service layer using temporary JSON placeholder data, ready for backend API and smart contract integration.
- Framer Motion animations across Property Listings and Rental Agreement: staggered entrance, spring layout tab transitions for rent increment options, and interactive hover effects.
- High-resolution Dhaka apartment sample photos for all listing cards via Unsplash with graceful fallback.
- Soft font pairing: loaded Fraunces (warm soft serif) for headings and Plus Jakarta Sans / Inter for clean body typography.
- `src/app/listings/page.tsx`: Property Listings page with keyword/location search, top-mounted collapsible filter panel positioned above the search box, and a 3-column × 3-row (3x3 = 9 cards) layout using `PlaceCard` (`card-22`).
- `src/app/agreement/page.tsx`: Rental Agreement page with 6 numbered term cards (Parties, Property, Term & rent, Rent increment with dynamic schedule preview, Utilities & house rules, Conditions), sticky summary card, signature tracking, and finalization lock replicating `Agreement.dc.html`.
- `src/components/Navbar.tsx` and `src/components/Footer.tsx`: reusable navigation and footer components reflecting design tokens (`Rent_A_Basa`, Fraunces serif, brand colors).
- `src/types/index.ts` and `src/data/mockData.ts`: TypeScript data structures and synthetic Dhaka rental listings.
- `docs/15-DEVELOPER-RULES.md`: language/tooling, git workflow, PR
  checklist, code/API/frontend/database rules, areas needing human
  review, definition of done, and change management.
- `CHANGELOG.md` (this file) and the agent rule
  `.agents/rules/60-changelog.md`.
- Workflow `.agents/workflows/update-changelog.md` and skill
  `.agents/skills/changelog-entry/SKILL.md`.
- `docs/decisions.md` template for recording answered OWNER DECISIONS.

### Fixed

- Fixed layout shift and button row wrapping on the Rental Agreement page when saving drafts by enforcing `shrink-0 flex-nowrap` on the header action group, removing text insertion from the metadata badge row, converting the button to a self-contained "✓ Draft saved" feedback indicator, and adding a zero-layout-shift floating toast.
- Fixed skeleton loading on the Property View information page (`/listings/[id]`) by creating a pixel-accurate `ListingDetailSkeleton` component that precisely mirrors every element (breadcrumb nav, title, badge row, gallery hero with heart & counter skeletons, thumbnail strip, 6 specification sub-cards, description & highlight tags, 8 amenity cards, 4 financial term blocks, and sticky action sidebar with landlord profile and trust checklist) for both SSR streaming (`loading.tsx`) and client hydration, eliminating cumulative layout shift (CLS = 0).

### Docs

- `docs/`: Deleted obsolete `docs/backend/04-AI-SERVICES.md` per owner decision (zero AI used in project; no paper document uploads; 100% digital online creation and EIP-712 cryptographic signing); updated `docs/INDEX.md`, `docs/backend/README.md`, `docs/blockchain/07-SMART-CONTRACTS-BLOCKCHAIN.md`, and `.agents/rules/40-ai-layer.md` to remove all references to AI services and paper extraction.
- `docs/`: Updated backend architecture and documentation per owner decisions D3, D10, and D29: completely excluded AI from the project (zero AI models/APIs, no paper document uploads; 100% online digital agreement drafting and cryptographic EIP-712 signing); replaced S3-compatible storage with ImageKit cloud storage service (`imagekit` SDK, real-time optimization, authenticated direct uploads) across `docs/backend/`, `docs/blockchain/`, and `docs/14-ENVIRONMENT.md`.
- `docs/decisions.md`: Recorded Owner Decisions D3 (Zero AI in project), D10 (ImageKit for media storage), and D29 (100% online digital tenancy; zero paper uploads; no AI).
- `docs/blockchain/`: Authored the complete Blockchain Backend technical specification suite (12 documents): `README.md`, `01-OVERVIEW-AND-BOUNDARY.md`, `02-HARDHAT-PROJECT-SETUP.md`, `03-AGREEMENT-CONTRACT.md`, `04-PAYMENT-RECORD-CONTRACT.md`, `05-REVIEW-CONTRACT.md`, `06-WALLET-SIGNING-AND-TX-FLOW.md`, `07-DEPLOYMENT-AND-NETWORKS.md`, `08-EVENT-INDEXING-AND-SYNC-INTERFACE.md`, `09-SECURITY-AND-THREAT-MODEL.md`, `10-TESTING-WITH-HARDHAT.md`, and `11-BLOCKCHAIN-EXECUTION-PLAN.md`. Strictly limited on-chain storage to Agreement, Payment record, and Review; specified Hardhat v2 with TypeScript and Ignition; defined EIP-712 structured data signing with platform gas relayer; and established 100% test coverage and gas benchmarks.
- `docs/backend/`: Authored the complete Next.js Backend technical specification suite (8 documents): `README.md`, `01-BACKEND-ARCHITECTURE.md`, `02-NEXTJS-DESIGN.md`, `03-API-SPEC.md`, `04-DATA-MODEL-AND-CHAIN-SYNC.md`, `05-BACKEND-SECURITY-AND-THREAT-MODEL.md`, `06-BACKEND-TEST-PLAN.md`, and `07-BACKEND-EXECUTION-PLAN.md`. Specified 3-tier Route Handler architecture, RBAC permissions matrix, direct-to-S3 presigned upload pipeline, PostgreSQL relational schema, chain-to-DB sync reconciliation model, AI prompt-injection defenses, and aligned phased build plan.
- `docs/decisions.md`: Recorded Owner Decisions D18 (Next.js Backend Architecture), D19 (Hardhat Smart Contract Framework), D20 (Strict 3-Entity On-Chain Scope), and candidate decisions D21–D28.
- `docs/INDEX.md` & `docs/blockchain/07-SMART-CONTRACTS-BLOCKCHAIN.md`: Updated root reading order, cross-references, and subsystem documentation map.
- `docs/`: Created subsystem documentation directories (`docs/frontend/`, `docs/backend/`, `docs/blockchain/`). Moved frontend UI specification (`09-UI-DESIGN-SPEC.md`) into `docs/frontend/`, backend specifications (`04-AI-SERVICES.md`, `05-DATABASE.md`, `06-API-AND-WORKFLOWS.md`, `08-NOTIFICATIONS-REPORTS.md`, `10-DEPLOYMENT.md`) into `docs/backend/`, and smart contracts specification (`07-SMART-CONTRACTS-BLOCKCHAIN.md`) into `docs/blockchain/`, keeping `docs/reference/` intact. Updated `docs/INDEX.md` reading order and subsystem directory mapping.
- Fixed React DOM property warning `Invalid DOM property fetchpriority. Did you mean fetchPriority?` by updating `fetchpriority` to camelCase `fetchPriority` on `<img>` in `PlaceCard` (`src/components/ui/card-22.tsx`) and `<link rel="preload">` in `src/app/listings/page.tsx`.
- Fixed reload delay on above-the-fold listing images by implementing eager priority loading (`loading="eager"`, `fetchPriority="high"`, synchronous cache check on `complete`), and HTML `<link rel="preload">` tags for the first 3 cards.
- Resolved unconfigured remote hostname error on property listing cards by switching to standard responsive lazy-loaded image elements, leaving `next.config.ts` current parameters completely untouched.

### Changed

- Refactored the Rental Agreement page (`/agreement`) and its modular component suite (`AgreementHeader`, `PartiesCard`, `PropertyCard`, `TermRentCard`, `RentIncrementCard`, `UtilitiesRulesCard`, `ConditionsCard`, `AgreementSummaryCard`, `loading.tsx`) to match the `Agreement.dc.html` design mockup in exact typography (Fraunces serif 24px headings, natural-case #3b4a45 labels, 13px/15px font hierarchy), 32px rounded card surfaces, 1240px container width, and integrated dynamic `propertyId` search param auto-population connecting listings to agreement drafting.
- Standardized frontend component folder architecture into clean, dedicated domain directories (`src/components/layout/`, `src/components/listings/`, `src/components/agreement/`, and `src/components/ui/`), added barrel `index.ts` files for each directory, moved `Navbar` and `Footer` into `src/components/layout/`, colocated `ViewportCard` into `src/components/listings/`, removed unused legacy `ruixen/` folder, and updated all imports across the app to use clean module paths.
- `src/app/page.tsx`: redirects to `/listings` while respecting scope boundaries (Landing page reserved for another developer).
- `src/app/globals.css`: configured theme tokens (background `#f6f3ec`, ink `#14231f`, brand green `#0e6b57`, amber `#e0a030`) per `docs/09-UI-DESIGN-SPEC.md`.
- `eslint.config.mjs`: configured to ignore `docs/**` mockup reference scripts.
- `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`: point to the developer rules
  and require a changelog entry for every change.
- `.agents/workflows/finish-phase.md` and the `phase-report` skill now
  check the changelog.
- `docs/12-AGENT-EXECUTION-PLAN.md`: new OWNER DECISION D16
  (TypeScript default) and D17 (branch protection and reviewer).
- `docs/INDEX.md` and `README.md` list the new files.

---

## [0.2.0-docs] — 2026-11-09

### Fixed

- Fixed layout shift and button row wrapping on the Rental Agreement page when saving drafts by enforcing `shrink-0 flex-nowrap` on the header action group, removing text insertion from the metadata badge row, converting the button to a self-contained "✓ Draft saved" feedback indicator, and adding a zero-layout-shift floating toast.
- Fixed skeleton loading on the Property View information page (`/listings/[id]`) by creating a pixel-accurate `ListingDetailSkeleton` component that precisely mirrors every element (breadcrumb nav, title, badge row, gallery hero with heart & counter skeletons, thumbnail strip, 6 specification sub-cards, description & highlight tags, 8 amenity cards, 4 financial term blocks, and sticky action sidebar with landlord profile and trust checklist) for both SSR streaming (`loading.tsx`) and client hydration, eliminating cumulative layout shift (CLS = 0).

### Docs

- `docs/`: Deleted obsolete `docs/backend/04-AI-SERVICES.md` per owner decision (zero AI used in project; no paper document uploads; 100% digital online creation and EIP-712 cryptographic signing); updated `docs/INDEX.md`, `docs/backend/README.md`, `docs/blockchain/07-SMART-CONTRACTS-BLOCKCHAIN.md`, and `.agents/rules/40-ai-layer.md` to remove all references to AI services and paper extraction.
- `docs/`: Updated backend architecture and documentation per owner decisions D3, D10, and D29: completely excluded AI from the project (zero AI models/APIs, no paper document uploads; 100% online digital agreement drafting and cryptographic EIP-712 signing); replaced S3-compatible storage with ImageKit cloud storage service (`imagekit` SDK, real-time optimization, authenticated direct uploads) across `docs/backend/`, `docs/blockchain/`, and `docs/14-ENVIRONMENT.md`.
- `docs/decisions.md`: Recorded Owner Decisions D3 (Zero AI in project), D10 (ImageKit for media storage), and D29 (100% online digital tenancy; zero paper uploads; no AI).
- `docs/blockchain/`: Authored the complete Blockchain Backend technical specification suite (12 documents): `README.md`, `01-OVERVIEW-AND-BOUNDARY.md`, `02-HARDHAT-PROJECT-SETUP.md`, `03-AGREEMENT-CONTRACT.md`, `04-PAYMENT-RECORD-CONTRACT.md`, `05-REVIEW-CONTRACT.md`, `06-WALLET-SIGNING-AND-TX-FLOW.md`, `07-DEPLOYMENT-AND-NETWORKS.md`, `08-EVENT-INDEXING-AND-SYNC-INTERFACE.md`, `09-SECURITY-AND-THREAT-MODEL.md`, `10-TESTING-WITH-HARDHAT.md`, and `11-BLOCKCHAIN-EXECUTION-PLAN.md`. Strictly limited on-chain storage to Agreement, Payment record, and Review; specified Hardhat v2 with TypeScript and Ignition; defined EIP-712 structured data signing with platform gas relayer; and established 100% test coverage and gas benchmarks.
- `docs/backend/`: Authored the complete Next.js Backend technical specification suite (8 documents): `README.md`, `01-BACKEND-ARCHITECTURE.md`, `02-NEXTJS-DESIGN.md`, `03-API-SPEC.md`, `04-DATA-MODEL-AND-CHAIN-SYNC.md`, `05-BACKEND-SECURITY-AND-THREAT-MODEL.md`, `06-BACKEND-TEST-PLAN.md`, and `07-BACKEND-EXECUTION-PLAN.md`. Specified 3-tier Route Handler architecture, RBAC permissions matrix, direct-to-S3 presigned upload pipeline, PostgreSQL relational schema, chain-to-DB sync reconciliation model, AI prompt-injection defenses, and aligned phased build plan.
- `docs/decisions.md`: Recorded Owner Decisions D18 (Next.js Backend Architecture), D19 (Hardhat Smart Contract Framework), D20 (Strict 3-Entity On-Chain Scope), and candidate decisions D21–D28.
- `docs/INDEX.md` & `docs/blockchain/07-SMART-CONTRACTS-BLOCKCHAIN.md`: Updated root reading order, cross-references, and subsystem documentation map.
- `docs/`: Created subsystem documentation directories (`docs/frontend/`, `docs/backend/`, `docs/blockchain/`). Moved frontend UI specification (`09-UI-DESIGN-SPEC.md`) into `docs/frontend/`, backend specifications (`04-AI-SERVICES.md`, `05-DATABASE.md`, `06-API-AND-WORKFLOWS.md`, `08-NOTIFICATIONS-REPORTS.md`, `10-DEPLOYMENT.md`) into `docs/backend/`, and smart contracts specification (`07-SMART-CONTRACTS-BLOCKCHAIN.md`) into `docs/blockchain/`, keeping `docs/reference/` intact. Updated `docs/INDEX.md` reading order and subsystem directory mapping.
- Fixed React DOM property warning `Invalid DOM property fetchpriority. Did you mean fetchPriority?` by updating `fetchpriority` to camelCase `fetchPriority` on `<img>` in `PlaceCard` (`src/components/ui/card-22.tsx`) and `<link rel="preload">` in `src/app/listings/page.tsx`.
- Fixed reload delay on above-the-fold listing images by implementing eager priority loading (`loading="eager"`, `fetchPriority="high"`, synchronous cache check on `complete`), and HTML `<link rel="preload">` tags for the first 3 cards.
- Resolved unconfigured remote hostname error on property listing cards by switching to standard responsive lazy-loaded image elements, leaving `next.config.ts` current parameters completely untouched.

### Changed

- **Project renamed** from "Bhara" to **Rent_A_Basa ** across all
  documents, rules, skills and workflows. Identifiers: slug
  `rent-a-basa`, database/code `rent_a_basa`.
- Design references replaced with the `Rent_A_Basa_WebDesign`
  repository: five `.dc.html` screens plus the `index.html` review
  portal. PNG screenshots are older than the rename and still show
  "Bhara"; the `.dc.html` files are the source of truth.
- `docs/09-UI-DESIGN-SPEC.md`: unified navigation (Landing: Find a
  home, Agreement, Community, Profile; other pages add Home and
  Sign in/out); "List a property" is no longer in the nav.
- **Community** is now in scope (previously optional), built in
  Phase 8 after the core flow.
- `docs/01-PROJECT-BRIEF.md`: SDP-4 context and naming conventions.

### Added

- `src/server/db/repositories/repositories.payment.ts`: Implemented Phase BE-5, Step 4 (Payment Database Repository). Built data access layer for batch seeding rent schedules inside transactions with upsert conflict handling (`seedAgreementRentSchedule`), retrieving payments ordered chronologically with joined participant names (`findPaymentsForAgreement`), retrieving single payment details (`findPaymentById`), recording off-chain payment submissions (`recordPaymentSubmission`), confirming payments by landlords (`confirmPayment`), and logging payment disputes with notes (`disputePayment`). Added unit tests in `src/server/tests/tests.repositories.payment.test.ts`. 59/59 tests pass.

- `src/server/types/types.payment.ts` & `src/server/validators/validators.payment.ts`: Implemented Phase BE-5, Step 3 (Payment Domain Types & Request Validators). Defined TypeScript interfaces (`DbPayment`, `PaymentWithParties`, `PaymentStatus`, `PaymentMethod`) and Zod schemas (`recordPaymentInputSchema`, `disputePaymentInputSchema`) validating off-chain payment channels (`bank_transfer`, `bkash`, `nagad`, `cash`, `other`), transaction references, ISO 8601 timestamps, evidence receipt URLs, and dispute reasons. Added unit tests in `src/server/tests/tests.validators.payment.test.ts`. 58/58 tests pass.

- `src/server/lib/lib.rent-schedule.ts`: Implemented Phase BE-5, Step 2 (Deterministic Rent Schedule Generator). Built pure calculation module generating monthly tenancy periods (`generateRentSchedule`) from `startDate` to `endDate`, clamping due dates safely to 1–28 to eliminate February/month-end rollover bugs, and evaluating deterministic rent increment maths (`calculateRentForMonth`) across flat, fixed BDT, and capped percentage policies. Added comprehensive unit tests in `src/server/tests/tests.lib.rent-schedule.test.ts`. 53/53 tests pass.

- `src/server/migrations/migrations.005_payments_schema.sql`: Implemented Phase BE-5, Step 1 (Payments & Rent Schedule Schema). Created relational schema for `payments` tracking scheduled rent cycles with strictly positive `NUMERIC(12,2)` BDT values, period bounds, due dates, statuses (`upcoming`, `pending_confirmation`, `confirmed`, `overdue`, `disputed`), off-chain payment methods (`bank_transfer`, `bkash`, `nagad`, `cash`, `other`), transaction references, and attached receipt URLs. Enforced uniqueness constraint `(agreement_id, period_start_date)` to avoid duplicate billing cycles. Applied migration cleanly to database. 49/49 tests pass.

- `src/app/api/v1/agreements/[id]/condition-logs/`, `src/app/api/v1/condition-logs/`: Implemented Phase BE-4, Step 5 (Condition Logs API Route Handlers & Postman Collection). Added complete endpoints:
  - `GET /api/v1/agreements/[id]/condition-logs` (list inspection records for agreement participants).
  - `POST /api/v1/agreements/[id]/condition-logs` (submit move-in/move-out evidence with area ratings and SHA-256 digests).
  - `POST /api/v1/condition-logs/[id]/confirm` (counterparty confirmation activating the PostgreSQL immutability trigger per Hard Rule 6).
  - `GET /api/v1/condition-logs/[id]/verify` (public off-chain tamper-evidence verification).
- `postman_collection.json`: Added dedicated `condition-logs/` folder with automated variable binding for `condition_log_id`. 49/49 tests pass.

- `src/server/services/services.condition.ts`: Implemented Phase BE-4, Step 4 (Condition Log Domain Services & Integrity Computation). Built domain service orchestrating inspection log submissions (`submitConditionLog`), deterministic canonical RFC 8785 evidence hashing across area photos and condition ratings (`hashConditionLogEvidence`), viewing agreement condition logs (`getConditionLogsForAgreement`), counterparty mutual inspection confirmation triggering the immutability lock (`confirmConditionInspection`), and tamper-evident proof re-verification (`verifyConditionLogIntegrity`). Added unit tests in `src/server/tests/tests.services.condition.test.ts`. 49/49 tests pass.

- `src/server/db/repositories/repositories.condition.ts`: Implemented Phase BE-4, Step 3 (Condition Log Database Repository). Built data access layer for creating condition logs with multi-photo evidence in atomic PostgreSQL transactions (`createConditionLog`), retrieving condition logs with sorted photos (`findConditionLogById`), listing inspection logs for an agreement (`findConditionLogsForAgreement`), and recording counterparty confirmations triggering the immutability lock (`confirmConditionLog`). Added unit tests in `src/server/tests/tests.repositories.condition.test.ts`. 47/47 tests pass.

- `src/server/types/types.condition.ts` & `src/server/validators/validators.condition.ts`: Implemented Phase BE-4, Step 2 (Condition Log Domain Types & Validators). Authored TypeScript interfaces (`DbConditionLog`, `ConditionPhoto`, `ConditionRating`, `ConditionLogWithPhotos`) and Zod schemas (`createConditionLogSchema`, `conditionPhotoInputSchema`) validating area inspection ratings (`excellent`, `good`, `fair`, `damaged`), minimum 1 photo requirement, and strict 64-character hexadecimal SHA-256 digests. Added unit tests in `src/server/tests/tests.validators.condition.test.ts`. 46/46 tests pass.

- `src/server/migrations/migrations.004_condition_logs_schema.sql`: Implemented Phase BE-4, Step 1 (Condition Logs Schema & Immutability Trigger). Created tables `condition_logs` and `condition_photos` for move-in and move-out property condition inspections. Added uniqueness constraint `(agreement_id, kind)`, per-photo SHA-256 evidence digests, and PostgreSQL trigger (`enforce_condition_log_immutability`) strictly preventing modification of confirmed condition logs per Hard Rule 6. Successfully applied migration to database. 42/42 tests pass.

- `src/app/api/v1/agreements/`: Implemented Phase BE-3, Step 6 (Agreements REST API Route Handlers). Created complete API endpoints:
  - `GET /api/v1/agreements` (list agreements for authenticated user).
  - `POST /api/v1/agreements` (initiate agreement draft with RFC 8785 canonical hash).
  - `GET /api/v1/agreements/[id]` (retrieve full details for contract parties).
  - `PATCH /api/v1/agreements/[id]` (modify draft terms with automatic hash re-computation and confirmation resets).
  - `POST /api/v1/agreements/[id]/confirm` (advance terms to confirmed status).
  - `POST /api/v1/agreements/[id]/sign` (record online digital signature; transitions status to `locked` when both sign per Hard Rule 6).
  - `GET /api/v1/agreements/[id]/verify` (public off-chain tamper-evidence verification endpoint).
- `postman_collection.json`: Updated collection with all new Agreement endpoints (`agreements/` folder) with automated variable binding for `agreement_id`. 42/42 tests pass.

- `postman_collection.json`: Added complete, ready-to-import Postman collection (`Rent_A_Basa API`) covering Health check (`/api/healthz`), Authentication (`/api/v1/auth/signup`, `login`, `me`, `refresh`, `logout`), Direct ImageKit Upload Auth (`/api/v1/uploads/imagekit-auth`), and Listings (`GET/POST /api/v1/listings`, `GET /api/v1/listings/:id`, `PATCH /api/v1/listings/:id/status`) with automatic Postman collection variable token extraction.
- `src/server/db/db.client.ts`: Configured automatic SSL connection handling for remote database connections (e.g., Neon PostgreSQL). Applied database migrations 001, 002, and 003 successfully to the database.

- `src/server/services/services.agreement.ts`: Implemented Phase BE-3, Step 5 (Agreement Domain Services & Signing Workflow). Built business logic orchestrating draft initiation (`initiateAgreementDraft`), full party detail lookups with authorization (`getAgreementDetails`), user agreements list (`listUserAgreements`), draft revision with canonical hash re-computation and confirmation resets (`modifyAgreementTerms`), mutual alignment confirmation (`confirmAgreement`), online cryptographic signature recording and contract locking (`signAgreementOnline`), and tamper-evident integrity re-computation (`verifyAgreementIntegrity`). Added unit tests in `src/server/tests/tests.services.agreement.test.ts`. 42/42 tests pass.

- `src/server/db/repositories/repositories.agreement.ts`: Implemented Phase BE-3, Step 4 (Agreements Repository & Status State Machine). Built data access layer for creating agreement drafts (`createAgreement`), fetching agreements with joined party details and EVM public wallet addresses (`findAgreementById`), listing agreements for user (`findAgreementsForUser`), updating terms while resetting draft confirmations (`updateAgreementTerms`), recording cryptographic EIP-712 digital signatures and locking the contract (`recordSignature`), and updating honest blockchain status (`updateAgreementChainStatus`). Added tests in `src/server/tests/tests.repositories.agreement.test.ts`. 40/40 tests pass.

- `src/server/migrations/migrations.003_agreements_schema.sql` & `src/server/types/types.agreement.ts`: Implemented Phase BE-3, Step 3 (Agreements Schema & Types). Created PostgreSQL schema for digital agreements with `NUMERIC(12,2)` money fields, canonical `terms_json` payload, 0x-prefixed 66-character bytes32 hash, and PostgreSQL trigger (`enforce_agreement_immutability`) strictly preventing modification of locked agreement terms, prices, participants, or hashes per Hard Rule 6. Defined TypeScript domain types for agreement states and honest blockchain status (Hard Rule 9). 38/38 tests pass.

- `src/server/validators/validators.agreement.ts`: Implemented Phase BE-3, Step 2 (Agreement Template Validators). Added strongly-typed Zod schemas for the three pre-defined contract templates (`FixedTermTenancy`, `SubletRoom`, `CommercialShop`) with money validation in BDT, rent due day guard (1–28 to eliminate month-end rollover errors), cross-field date validation (`startDate < endDate`), utility responsibility mapping, and deterministic rent increment policies (none, fixed BDT, percentage <= 20% with optional cap). Added unit tests in `src/server/tests/tests.validators.agreement.test.ts`. 36/36 tests pass.

- `src/server/lib/lib.canonical-json.ts` & `src/server/lib/lib.hasher.ts`: Implemented Phase BE-3, Step 1 (RFC 8785 Canonical JSON & Cryptographic Hasher). Built deterministic JSON canonicalizer sorting keys by Unicode code points, eliminating extra whitespace, and producing byte-for-byte reproducible UTF-8 serializations per RFC 8785. Created cryptographic hasher generating SHA-256 digests and 0x-prefixed 32-byte hex strings (`bytes32`) for on-chain contract anchoring and off-chain tamper-evidence verification. Added unit tests in `src/server/tests/tests.lib.hasher.test.ts`. 30/30 tests pass.

- `src/app/api/v1/listings/`, `src/app/api/v1/uploads/imagekit-auth/`, `src/server/lib/lib.auth.ts`: Implemented Phase BE-2, Step 5 (Listings & ImageKit API Route Handlers). Added `GET /api/v1/listings` for searching and paginating properties; `POST /api/v1/listings` for authenticated listing creation with attached photos; `GET /api/v1/listings/[id]` for detail view; `PATCH /api/v1/listings/[id]/status` for author status mutations; and `GET /api/v1/uploads/imagekit-auth` for direct client-side upload token generation. Created `lib.auth.ts` helper for route handler JWT verification. 25/25 automated tests pass.

- `src/server/services/services.listing.ts`: Implemented Phase BE-2, Step 4 (Listing Domain Services). Added `publishListing` with input validation, multi-photo transaction creation, and `LISTING_CREATED` audit logging; added `getListingDetails` with 404 boundary handling; added `searchListings` with query sanitization; added `changeListingStatus` with strict author ownership enforcement. Added unit tests in `src/server/tests/tests.services.listing.test.ts`. 25/25 tests pass.

- `src/server/db/repositories/repositories.listing.ts`: Implemented Phase BE-2, Step 3 (Listing Repository & Dynamic Query Builder). Built database repository providing atomic multi-row insertions with transactions (`createListing`), rich query joins with author profile (`findListingById`), dynamic parameterized search filtering (`findListings`), and status mutations (`updateListingStatus`). Added unit tests in `src/server/tests/tests.repositories.listing.test.ts`. 23/23 tests pass.

- `src/server/migrations/migrations.002_listings_schema.sql`, `src/server/types/types.listing.ts`, `src/server/validators/validators.listing.ts`: Implemented Phase BE-2, Step 2 (Listing Schema, Domain Types & Validators). Defined PostgreSQL relational schema for `listings` and `listing_photos` with strict `NUMERIC(12,2)` money fields in BDT, UUID primary keys, and comprehensive indexing. Authored Zod creation and query filter schemas (`createListingSchema`, `listingFilterSchema`) with automated tests in `src/server/tests/tests.validators.listing.test.ts`. 20/20 tests pass.

- `src/server/config/config.imagekit.ts` & `src/server/services/services.upload.ts`: Implemented Phase BE-2, Step 1 (Direct Media Upload Foundation). Configured ImageKit client per Decision D10, added HMAC authentication parameter generator (`generateImageKitAuth`), and built strict upload metadata validation (`validateUploadMetadata`) enforcing category-specific MIME constraints and file size caps (10 MB photos, 5 MB receipts, 2 MB avatars). Added comprehensive unit tests in `src/server/tests/tests.services.upload.test.ts`. 15/15 tests pass.

- `src/server/tests/`: Implemented automated unit test suite (`tests.runner.ts`, `tests.lib.security.test.ts`, `tests.validators.auth.test.ts`) configured with `npm test` using Node.js native test runner via `ts-node`. Covers bcrypt password hashing and verification, JWT access token signing/validation, refresh token cryptographical generation/SHA-256 hashing, and complete Zod input validations including mandatory legal disclaimer acceptance and Bangladeshi phone formats. 10/10 tests pass.

- `src/app/api/v1/auth/`: Implemented Phase BE-1, Step 5 (Auth API Route Handlers & Cookie Management). Built Next.js REST API route handlers (`/api/v1/auth/signup`, `/api/v1/auth/login`, `/api/v1/auth/me`, `/api/v1/auth/refresh`, `/api/v1/auth/logout`) adhering to RFC 7807/standardized JSON error structures, JWT verification, and `src/server/lib/lib.cookies.ts` managing HttpOnly, SameSite=Lax authentication and refresh cookies. All files follow the project naming rules and include complete JSDoc documentation.

- `src/server/validators/validators.auth.ts` & `src/server/services/services.auth.ts`: Implemented Phase BE-1, Step 4 (Validators & Auth Services). Added input validation schemas (`signupSchema`, `loginSchema`, `refreshTokenSchema`) with strict Bangladeshi phone formats, password complexity, and mandatory onboarding disclaimer acceptance check per `docs/11-SECURITY-PRIVACY-COMPLIANCE.md` §1. Created comprehensive auth domain services (`registerUser`, `authenticateUser`, `refreshSession`, `logoutUser`) with session issuance, audit logging, and `foldername.filename.extension` naming.

- `src/server/lib/lib.password.ts`, `src/server/lib/lib.jwt.ts`, `src/server/db/repositories/repositories.user.ts`: Implemented Phase BE-1, Step 3 (Security & Repositories). Added bcrypt password hashing (12 rounds) and verification, JWT access token generation and verification using `jose` with HS256, cryptographically random refresh token generation with SHA-256 persistence, and safe parameterized PostgreSQL queries for `users`, `user_sessions`, and `audit_logs` following the `foldername.filename.extension` standard.

- `src/server/db/db.migrate.ts` & `src/server/migrations/migrations.001_initial_schema.sql`: Implemented Phase BE-1, Step 2 (Database Migrations). Built deterministic SQL migration runner with transaction isolation, tracking table (`schema_migrations`), and initial DDL definitions for `users`, `user_sessions`, and `audit_logs` following the `foldername.filename.extension` standard. Added `npm run db:migrate` script.

- `src/server/`: Initiated Next.js backend foundation (Phase BE-1, Step 1) following the `foldername.filename.extension` naming convention (`src/server/config/config.env.ts`, `src/server/db/db.client.ts`, `src/server/types/types.auth.ts`), installing backend dependencies (`pg`, `bcryptjs`, `jose`, `zod`, `@types/pg`, `@types/bcryptjs`), establishing PostgreSQL connection pool with connection pooling, transaction helper, and health checker, creating `.env.example`, adding server health probe endpoint (`/api/healthz`), and adding comprehensive JSDoc code comments across all server files.

- OWNER DECISION **D14** (Community peer reviews and mediation
  resources are named on the portal but not designed) and **D15**
  (signed-out navigation and the landlord "List a property" entry).
- Moderation basics for Community in FR-16.

### Docs

- Explicit note that the design portal `index.html` is a review tool,
  not an application screen.

---

## [0.1.1-docs] — 2026-11-09

### Added

- `src/server/db/repositories/repositories.payment.ts`: Implemented Phase BE-5, Step 4 (Payment Database Repository). Built data access layer for batch seeding rent schedules inside transactions with upsert conflict handling (`seedAgreementRentSchedule`), retrieving payments ordered chronologically with joined participant names (`findPaymentsForAgreement`), retrieving single payment details (`findPaymentById`), recording off-chain payment submissions (`recordPaymentSubmission`), confirming payments by landlords (`confirmPayment`), and logging payment disputes with notes (`disputePayment`). Added unit tests in `src/server/tests/tests.repositories.payment.test.ts`. 59/59 tests pass.

- `src/server/types/types.payment.ts` & `src/server/validators/validators.payment.ts`: Implemented Phase BE-5, Step 3 (Payment Domain Types & Request Validators). Defined TypeScript interfaces (`DbPayment`, `PaymentWithParties`, `PaymentStatus`, `PaymentMethod`) and Zod schemas (`recordPaymentInputSchema`, `disputePaymentInputSchema`) validating off-chain payment channels (`bank_transfer`, `bkash`, `nagad`, `cash`, `other`), transaction references, ISO 8601 timestamps, evidence receipt URLs, and dispute reasons. Added unit tests in `src/server/tests/tests.validators.payment.test.ts`. 58/58 tests pass.

- `src/server/lib/lib.rent-schedule.ts`: Implemented Phase BE-5, Step 2 (Deterministic Rent Schedule Generator). Built pure calculation module generating monthly tenancy periods (`generateRentSchedule`) from `startDate` to `endDate`, clamping due dates safely to 1–28 to eliminate February/month-end rollover bugs, and evaluating deterministic rent increment maths (`calculateRentForMonth`) across flat, fixed BDT, and capped percentage policies. Added comprehensive unit tests in `src/server/tests/tests.lib.rent-schedule.test.ts`. 53/53 tests pass.

- `src/server/migrations/migrations.005_payments_schema.sql`: Implemented Phase BE-5, Step 1 (Payments & Rent Schedule Schema). Created relational schema for `payments` tracking scheduled rent cycles with strictly positive `NUMERIC(12,2)` BDT values, period bounds, due dates, statuses (`upcoming`, `pending_confirmation`, `confirmed`, `overdue`, `disputed`), off-chain payment methods (`bank_transfer`, `bkash`, `nagad`, `cash`, `other`), transaction references, and attached receipt URLs. Enforced uniqueness constraint `(agreement_id, period_start_date)` to avoid duplicate billing cycles. Applied migration cleanly to database. 49/49 tests pass.

- `src/app/api/v1/agreements/[id]/condition-logs/`, `src/app/api/v1/condition-logs/`: Implemented Phase BE-4, Step 5 (Condition Logs API Route Handlers & Postman Collection). Added complete endpoints:
  - `GET /api/v1/agreements/[id]/condition-logs` (list inspection records for agreement participants).
  - `POST /api/v1/agreements/[id]/condition-logs` (submit move-in/move-out evidence with area ratings and SHA-256 digests).
  - `POST /api/v1/condition-logs/[id]/confirm` (counterparty confirmation activating the PostgreSQL immutability trigger per Hard Rule 6).
  - `GET /api/v1/condition-logs/[id]/verify` (public off-chain tamper-evidence verification).
- `postman_collection.json`: Added dedicated `condition-logs/` folder with automated variable binding for `condition_log_id`. 49/49 tests pass.

- `src/server/services/services.condition.ts`: Implemented Phase BE-4, Step 4 (Condition Log Domain Services & Integrity Computation). Built domain service orchestrating inspection log submissions (`submitConditionLog`), deterministic canonical RFC 8785 evidence hashing across area photos and condition ratings (`hashConditionLogEvidence`), viewing agreement condition logs (`getConditionLogsForAgreement`), counterparty mutual inspection confirmation triggering the immutability lock (`confirmConditionInspection`), and tamper-evident proof re-verification (`verifyConditionLogIntegrity`). Added unit tests in `src/server/tests/tests.services.condition.test.ts`. 49/49 tests pass.

- `src/server/db/repositories/repositories.condition.ts`: Implemented Phase BE-4, Step 3 (Condition Log Database Repository). Built data access layer for creating condition logs with multi-photo evidence in atomic PostgreSQL transactions (`createConditionLog`), retrieving condition logs with sorted photos (`findConditionLogById`), listing inspection logs for an agreement (`findConditionLogsForAgreement`), and recording counterparty confirmations triggering the immutability lock (`confirmConditionLog`). Added unit tests in `src/server/tests/tests.repositories.condition.test.ts`. 47/47 tests pass.

- `src/server/types/types.condition.ts` & `src/server/validators/validators.condition.ts`: Implemented Phase BE-4, Step 2 (Condition Log Domain Types & Validators). Authored TypeScript interfaces (`DbConditionLog`, `ConditionPhoto`, `ConditionRating`, `ConditionLogWithPhotos`) and Zod schemas (`createConditionLogSchema`, `conditionPhotoInputSchema`) validating area inspection ratings (`excellent`, `good`, `fair`, `damaged`), minimum 1 photo requirement, and strict 64-character hexadecimal SHA-256 digests. Added unit tests in `src/server/tests/tests.validators.condition.test.ts`. 46/46 tests pass.

- `src/server/migrations/migrations.004_condition_logs_schema.sql`: Implemented Phase BE-4, Step 1 (Condition Logs Schema & Immutability Trigger). Created tables `condition_logs` and `condition_photos` for move-in and move-out property condition inspections. Added uniqueness constraint `(agreement_id, kind)`, per-photo SHA-256 evidence digests, and PostgreSQL trigger (`enforce_condition_log_immutability`) strictly preventing modification of confirmed condition logs per Hard Rule 6. Successfully applied migration to database. 42/42 tests pass.

- `src/app/api/v1/agreements/`: Implemented Phase BE-3, Step 6 (Agreements REST API Route Handlers). Created complete API endpoints:
  - `GET /api/v1/agreements` (list agreements for authenticated user).
  - `POST /api/v1/agreements` (initiate agreement draft with RFC 8785 canonical hash).
  - `GET /api/v1/agreements/[id]` (retrieve full details for contract parties).
  - `PATCH /api/v1/agreements/[id]` (modify draft terms with automatic hash re-computation and confirmation resets).
  - `POST /api/v1/agreements/[id]/confirm` (advance terms to confirmed status).
  - `POST /api/v1/agreements/[id]/sign` (record online digital signature; transitions status to `locked` when both sign per Hard Rule 6).
  - `GET /api/v1/agreements/[id]/verify` (public off-chain tamper-evidence verification endpoint).
- `postman_collection.json`: Updated collection with all new Agreement endpoints (`agreements/` folder) with automated variable binding for `agreement_id`. 42/42 tests pass.

- `postman_collection.json`: Added complete, ready-to-import Postman collection (`Rent_A_Basa API`) covering Health check (`/api/healthz`), Authentication (`/api/v1/auth/signup`, `login`, `me`, `refresh`, `logout`), Direct ImageKit Upload Auth (`/api/v1/uploads/imagekit-auth`), and Listings (`GET/POST /api/v1/listings`, `GET /api/v1/listings/:id`, `PATCH /api/v1/listings/:id/status`) with automatic Postman collection variable token extraction.
- `src/server/db/db.client.ts`: Configured automatic SSL connection handling for remote database connections (e.g., Neon PostgreSQL). Applied database migrations 001, 002, and 003 successfully to the database.

- `src/server/services/services.agreement.ts`: Implemented Phase BE-3, Step 5 (Agreement Domain Services & Signing Workflow). Built business logic orchestrating draft initiation (`initiateAgreementDraft`), full party detail lookups with authorization (`getAgreementDetails`), user agreements list (`listUserAgreements`), draft revision with canonical hash re-computation and confirmation resets (`modifyAgreementTerms`), mutual alignment confirmation (`confirmAgreement`), online cryptographic signature recording and contract locking (`signAgreementOnline`), and tamper-evident integrity re-computation (`verifyAgreementIntegrity`). Added unit tests in `src/server/tests/tests.services.agreement.test.ts`. 42/42 tests pass.

- `src/server/db/repositories/repositories.agreement.ts`: Implemented Phase BE-3, Step 4 (Agreements Repository & Status State Machine). Built data access layer for creating agreement drafts (`createAgreement`), fetching agreements with joined party details and EVM public wallet addresses (`findAgreementById`), listing agreements for user (`findAgreementsForUser`), updating terms while resetting draft confirmations (`updateAgreementTerms`), recording cryptographic EIP-712 digital signatures and locking the contract (`recordSignature`), and updating honest blockchain status (`updateAgreementChainStatus`). Added tests in `src/server/tests/tests.repositories.agreement.test.ts`. 40/40 tests pass.

- `src/server/migrations/migrations.003_agreements_schema.sql` & `src/server/types/types.agreement.ts`: Implemented Phase BE-3, Step 3 (Agreements Schema & Types). Created PostgreSQL schema for digital agreements with `NUMERIC(12,2)` money fields, canonical `terms_json` payload, 0x-prefixed 66-character bytes32 hash, and PostgreSQL trigger (`enforce_agreement_immutability`) strictly preventing modification of locked agreement terms, prices, participants, or hashes per Hard Rule 6. Defined TypeScript domain types for agreement states and honest blockchain status (Hard Rule 9). 38/38 tests pass.

- `src/server/validators/validators.agreement.ts`: Implemented Phase BE-3, Step 2 (Agreement Template Validators). Added strongly-typed Zod schemas for the three pre-defined contract templates (`FixedTermTenancy`, `SubletRoom`, `CommercialShop`) with money validation in BDT, rent due day guard (1–28 to eliminate month-end rollover errors), cross-field date validation (`startDate < endDate`), utility responsibility mapping, and deterministic rent increment policies (none, fixed BDT, percentage <= 20% with optional cap). Added unit tests in `src/server/tests/tests.validators.agreement.test.ts`. 36/36 tests pass.

- `src/server/lib/lib.canonical-json.ts` & `src/server/lib/lib.hasher.ts`: Implemented Phase BE-3, Step 1 (RFC 8785 Canonical JSON & Cryptographic Hasher). Built deterministic JSON canonicalizer sorting keys by Unicode code points, eliminating extra whitespace, and producing byte-for-byte reproducible UTF-8 serializations per RFC 8785. Created cryptographic hasher generating SHA-256 digests and 0x-prefixed 32-byte hex strings (`bytes32`) for on-chain contract anchoring and off-chain tamper-evidence verification. Added unit tests in `src/server/tests/tests.lib.hasher.test.ts`. 30/30 tests pass.

- `src/app/api/v1/listings/`, `src/app/api/v1/uploads/imagekit-auth/`, `src/server/lib/lib.auth.ts`: Implemented Phase BE-2, Step 5 (Listings & ImageKit API Route Handlers). Added `GET /api/v1/listings` for searching and paginating properties; `POST /api/v1/listings` for authenticated listing creation with attached photos; `GET /api/v1/listings/[id]` for detail view; `PATCH /api/v1/listings/[id]/status` for author status mutations; and `GET /api/v1/uploads/imagekit-auth` for direct client-side upload token generation. Created `lib.auth.ts` helper for route handler JWT verification. 25/25 automated tests pass.

- `src/server/services/services.listing.ts`: Implemented Phase BE-2, Step 4 (Listing Domain Services). Added `publishListing` with input validation, multi-photo transaction creation, and `LISTING_CREATED` audit logging; added `getListingDetails` with 404 boundary handling; added `searchListings` with query sanitization; added `changeListingStatus` with strict author ownership enforcement. Added unit tests in `src/server/tests/tests.services.listing.test.ts`. 25/25 tests pass.

- `src/server/db/repositories/repositories.listing.ts`: Implemented Phase BE-2, Step 3 (Listing Repository & Dynamic Query Builder). Built database repository providing atomic multi-row insertions with transactions (`createListing`), rich query joins with author profile (`findListingById`), dynamic parameterized search filtering (`findListings`), and status mutations (`updateListingStatus`). Added unit tests in `src/server/tests/tests.repositories.listing.test.ts`. 23/23 tests pass.

- `src/server/migrations/migrations.002_listings_schema.sql`, `src/server/types/types.listing.ts`, `src/server/validators/validators.listing.ts`: Implemented Phase BE-2, Step 2 (Listing Schema, Domain Types & Validators). Defined PostgreSQL relational schema for `listings` and `listing_photos` with strict `NUMERIC(12,2)` money fields in BDT, UUID primary keys, and comprehensive indexing. Authored Zod creation and query filter schemas (`createListingSchema`, `listingFilterSchema`) with automated tests in `src/server/tests/tests.validators.listing.test.ts`. 20/20 tests pass.

- `src/server/config/config.imagekit.ts` & `src/server/services/services.upload.ts`: Implemented Phase BE-2, Step 1 (Direct Media Upload Foundation). Configured ImageKit client per Decision D10, added HMAC authentication parameter generator (`generateImageKitAuth`), and built strict upload metadata validation (`validateUploadMetadata`) enforcing category-specific MIME constraints and file size caps (10 MB photos, 5 MB receipts, 2 MB avatars). Added comprehensive unit tests in `src/server/tests/tests.services.upload.test.ts`. 15/15 tests pass.

- `src/server/tests/`: Implemented automated unit test suite (`tests.runner.ts`, `tests.lib.security.test.ts`, `tests.validators.auth.test.ts`) configured with `npm test` using Node.js native test runner via `ts-node`. Covers bcrypt password hashing and verification, JWT access token signing/validation, refresh token cryptographical generation/SHA-256 hashing, and complete Zod input validations including mandatory legal disclaimer acceptance and Bangladeshi phone formats. 10/10 tests pass.

- `src/app/api/v1/auth/`: Implemented Phase BE-1, Step 5 (Auth API Route Handlers & Cookie Management). Built Next.js REST API route handlers (`/api/v1/auth/signup`, `/api/v1/auth/login`, `/api/v1/auth/me`, `/api/v1/auth/refresh`, `/api/v1/auth/logout`) adhering to RFC 7807/standardized JSON error structures, JWT verification, and `src/server/lib/lib.cookies.ts` managing HttpOnly, SameSite=Lax authentication and refresh cookies. All files follow the project naming rules and include complete JSDoc documentation.

- `src/server/validators/validators.auth.ts` & `src/server/services/services.auth.ts`: Implemented Phase BE-1, Step 4 (Validators & Auth Services). Added input validation schemas (`signupSchema`, `loginSchema`, `refreshTokenSchema`) with strict Bangladeshi phone formats, password complexity, and mandatory onboarding disclaimer acceptance check per `docs/11-SECURITY-PRIVACY-COMPLIANCE.md` §1. Created comprehensive auth domain services (`registerUser`, `authenticateUser`, `refreshSession`, `logoutUser`) with session issuance, audit logging, and `foldername.filename.extension` naming.

- `src/server/lib/lib.password.ts`, `src/server/lib/lib.jwt.ts`, `src/server/db/repositories/repositories.user.ts`: Implemented Phase BE-1, Step 3 (Security & Repositories). Added bcrypt password hashing (12 rounds) and verification, JWT access token generation and verification using `jose` with HS256, cryptographically random refresh token generation with SHA-256 persistence, and safe parameterized PostgreSQL queries for `users`, `user_sessions`, and `audit_logs` following the `foldername.filename.extension` standard.

- `src/server/db/db.migrate.ts` & `src/server/migrations/migrations.001_initial_schema.sql`: Implemented Phase BE-1, Step 2 (Database Migrations). Built deterministic SQL migration runner with transaction isolation, tracking table (`schema_migrations`), and initial DDL definitions for `users`, `user_sessions`, and `audit_logs` following the `foldername.filename.extension` standard. Added `npm run db:migrate` script.

- `src/server/`: Initiated Next.js backend foundation (Phase BE-1, Step 1) following the `foldername.filename.extension` naming convention (`src/server/config/config.env.ts`, `src/server/db/db.client.ts`, `src/server/types/types.auth.ts`), installing backend dependencies (`pg`, `bcryptjs`, `jose`, `zod`, `@types/pg`, `@types/bcryptjs`), establishing PostgreSQL connection pool with connection pooling, transaction helper, and health checker, creating `.env.example`, adding server health probe endpoint (`/api/healthz`), and adding comprehensive JSDoc code comments across all server files.

- Agent configuration for Antigravity and compatible tools: `AGENTS.md`,
  `GEMINI.md`, `CLAUDE.md`.
- `.agents/rules/` (guardrails, backend, contracts, frontend/UI, AI
  layer, testing), `.agents/skills/` (phase-report, source-verification,
  contract-template-review, rent-schedule-check) and
  `.agents/workflows/` (start-phase, finish-phase, add-migration).

---

## [0.1.0-docs] — 2026-11-08

### Added

- `src/server/db/repositories/repositories.payment.ts`: Implemented Phase BE-5, Step 4 (Payment Database Repository). Built data access layer for batch seeding rent schedules inside transactions with upsert conflict handling (`seedAgreementRentSchedule`), retrieving payments ordered chronologically with joined participant names (`findPaymentsForAgreement`), retrieving single payment details (`findPaymentById`), recording off-chain payment submissions (`recordPaymentSubmission`), confirming payments by landlords (`confirmPayment`), and logging payment disputes with notes (`disputePayment`). Added unit tests in `src/server/tests/tests.repositories.payment.test.ts`. 59/59 tests pass.

- `src/server/types/types.payment.ts` & `src/server/validators/validators.payment.ts`: Implemented Phase BE-5, Step 3 (Payment Domain Types & Request Validators). Defined TypeScript interfaces (`DbPayment`, `PaymentWithParties`, `PaymentStatus`, `PaymentMethod`) and Zod schemas (`recordPaymentInputSchema`, `disputePaymentInputSchema`) validating off-chain payment channels (`bank_transfer`, `bkash`, `nagad`, `cash`, `other`), transaction references, ISO 8601 timestamps, evidence receipt URLs, and dispute reasons. Added unit tests in `src/server/tests/tests.validators.payment.test.ts`. 58/58 tests pass.

- `src/server/lib/lib.rent-schedule.ts`: Implemented Phase BE-5, Step 2 (Deterministic Rent Schedule Generator). Built pure calculation module generating monthly tenancy periods (`generateRentSchedule`) from `startDate` to `endDate`, clamping due dates safely to 1–28 to eliminate February/month-end rollover bugs, and evaluating deterministic rent increment maths (`calculateRentForMonth`) across flat, fixed BDT, and capped percentage policies. Added comprehensive unit tests in `src/server/tests/tests.lib.rent-schedule.test.ts`. 53/53 tests pass.

- `src/server/migrations/migrations.005_payments_schema.sql`: Implemented Phase BE-5, Step 1 (Payments & Rent Schedule Schema). Created relational schema for `payments` tracking scheduled rent cycles with strictly positive `NUMERIC(12,2)` BDT values, period bounds, due dates, statuses (`upcoming`, `pending_confirmation`, `confirmed`, `overdue`, `disputed`), off-chain payment methods (`bank_transfer`, `bkash`, `nagad`, `cash`, `other`), transaction references, and attached receipt URLs. Enforced uniqueness constraint `(agreement_id, period_start_date)` to avoid duplicate billing cycles. Applied migration cleanly to database. 49/49 tests pass.

- `src/app/api/v1/agreements/[id]/condition-logs/`, `src/app/api/v1/condition-logs/`: Implemented Phase BE-4, Step 5 (Condition Logs API Route Handlers & Postman Collection). Added complete endpoints:
  - `GET /api/v1/agreements/[id]/condition-logs` (list inspection records for agreement participants).
  - `POST /api/v1/agreements/[id]/condition-logs` (submit move-in/move-out evidence with area ratings and SHA-256 digests).
  - `POST /api/v1/condition-logs/[id]/confirm` (counterparty confirmation activating the PostgreSQL immutability trigger per Hard Rule 6).
  - `GET /api/v1/condition-logs/[id]/verify` (public off-chain tamper-evidence verification).
- `postman_collection.json`: Added dedicated `condition-logs/` folder with automated variable binding for `condition_log_id`. 49/49 tests pass.

- `src/server/services/services.condition.ts`: Implemented Phase BE-4, Step 4 (Condition Log Domain Services & Integrity Computation). Built domain service orchestrating inspection log submissions (`submitConditionLog`), deterministic canonical RFC 8785 evidence hashing across area photos and condition ratings (`hashConditionLogEvidence`), viewing agreement condition logs (`getConditionLogsForAgreement`), counterparty mutual inspection confirmation triggering the immutability lock (`confirmConditionInspection`), and tamper-evident proof re-verification (`verifyConditionLogIntegrity`). Added unit tests in `src/server/tests/tests.services.condition.test.ts`. 49/49 tests pass.

- `src/server/db/repositories/repositories.condition.ts`: Implemented Phase BE-4, Step 3 (Condition Log Database Repository). Built data access layer for creating condition logs with multi-photo evidence in atomic PostgreSQL transactions (`createConditionLog`), retrieving condition logs with sorted photos (`findConditionLogById`), listing inspection logs for an agreement (`findConditionLogsForAgreement`), and recording counterparty confirmations triggering the immutability lock (`confirmConditionLog`). Added unit tests in `src/server/tests/tests.repositories.condition.test.ts`. 47/47 tests pass.

- `src/server/types/types.condition.ts` & `src/server/validators/validators.condition.ts`: Implemented Phase BE-4, Step 2 (Condition Log Domain Types & Validators). Authored TypeScript interfaces (`DbConditionLog`, `ConditionPhoto`, `ConditionRating`, `ConditionLogWithPhotos`) and Zod schemas (`createConditionLogSchema`, `conditionPhotoInputSchema`) validating area inspection ratings (`excellent`, `good`, `fair`, `damaged`), minimum 1 photo requirement, and strict 64-character hexadecimal SHA-256 digests. Added unit tests in `src/server/tests/tests.validators.condition.test.ts`. 46/46 tests pass.

- `src/server/migrations/migrations.004_condition_logs_schema.sql`: Implemented Phase BE-4, Step 1 (Condition Logs Schema & Immutability Trigger). Created tables `condition_logs` and `condition_photos` for move-in and move-out property condition inspections. Added uniqueness constraint `(agreement_id, kind)`, per-photo SHA-256 evidence digests, and PostgreSQL trigger (`enforce_condition_log_immutability`) strictly preventing modification of confirmed condition logs per Hard Rule 6. Successfully applied migration to database. 42/42 tests pass.

- `src/app/api/v1/agreements/`: Implemented Phase BE-3, Step 6 (Agreements REST API Route Handlers). Created complete API endpoints:
  - `GET /api/v1/agreements` (list agreements for authenticated user).
  - `POST /api/v1/agreements` (initiate agreement draft with RFC 8785 canonical hash).
  - `GET /api/v1/agreements/[id]` (retrieve full details for contract parties).
  - `PATCH /api/v1/agreements/[id]` (modify draft terms with automatic hash re-computation and confirmation resets).
  - `POST /api/v1/agreements/[id]/confirm` (advance terms to confirmed status).
  - `POST /api/v1/agreements/[id]/sign` (record online digital signature; transitions status to `locked` when both sign per Hard Rule 6).
  - `GET /api/v1/agreements/[id]/verify` (public off-chain tamper-evidence verification endpoint).
- `postman_collection.json`: Updated collection with all new Agreement endpoints (`agreements/` folder) with automated variable binding for `agreement_id`. 42/42 tests pass.

- `postman_collection.json`: Added complete, ready-to-import Postman collection (`Rent_A_Basa API`) covering Health check (`/api/healthz`), Authentication (`/api/v1/auth/signup`, `login`, `me`, `refresh`, `logout`), Direct ImageKit Upload Auth (`/api/v1/uploads/imagekit-auth`), and Listings (`GET/POST /api/v1/listings`, `GET /api/v1/listings/:id`, `PATCH /api/v1/listings/:id/status`) with automatic Postman collection variable token extraction.
- `src/server/db/db.client.ts`: Configured automatic SSL connection handling for remote database connections (e.g., Neon PostgreSQL). Applied database migrations 001, 002, and 003 successfully to the database.

- `src/server/services/services.agreement.ts`: Implemented Phase BE-3, Step 5 (Agreement Domain Services & Signing Workflow). Built business logic orchestrating draft initiation (`initiateAgreementDraft`), full party detail lookups with authorization (`getAgreementDetails`), user agreements list (`listUserAgreements`), draft revision with canonical hash re-computation and confirmation resets (`modifyAgreementTerms`), mutual alignment confirmation (`confirmAgreement`), online cryptographic signature recording and contract locking (`signAgreementOnline`), and tamper-evident integrity re-computation (`verifyAgreementIntegrity`). Added unit tests in `src/server/tests/tests.services.agreement.test.ts`. 42/42 tests pass.

- `src/server/db/repositories/repositories.agreement.ts`: Implemented Phase BE-3, Step 4 (Agreements Repository & Status State Machine). Built data access layer for creating agreement drafts (`createAgreement`), fetching agreements with joined party details and EVM public wallet addresses (`findAgreementById`), listing agreements for user (`findAgreementsForUser`), updating terms while resetting draft confirmations (`updateAgreementTerms`), recording cryptographic EIP-712 digital signatures and locking the contract (`recordSignature`), and updating honest blockchain status (`updateAgreementChainStatus`). Added tests in `src/server/tests/tests.repositories.agreement.test.ts`. 40/40 tests pass.

- `src/server/migrations/migrations.003_agreements_schema.sql` & `src/server/types/types.agreement.ts`: Implemented Phase BE-3, Step 3 (Agreements Schema & Types). Created PostgreSQL schema for digital agreements with `NUMERIC(12,2)` money fields, canonical `terms_json` payload, 0x-prefixed 66-character bytes32 hash, and PostgreSQL trigger (`enforce_agreement_immutability`) strictly preventing modification of locked agreement terms, prices, participants, or hashes per Hard Rule 6. Defined TypeScript domain types for agreement states and honest blockchain status (Hard Rule 9). 38/38 tests pass.

- `src/server/validators/validators.agreement.ts`: Implemented Phase BE-3, Step 2 (Agreement Template Validators). Added strongly-typed Zod schemas for the three pre-defined contract templates (`FixedTermTenancy`, `SubletRoom`, `CommercialShop`) with money validation in BDT, rent due day guard (1–28 to eliminate month-end rollover errors), cross-field date validation (`startDate < endDate`), utility responsibility mapping, and deterministic rent increment policies (none, fixed BDT, percentage <= 20% with optional cap). Added unit tests in `src/server/tests/tests.validators.agreement.test.ts`. 36/36 tests pass.

- `src/server/lib/lib.canonical-json.ts` & `src/server/lib/lib.hasher.ts`: Implemented Phase BE-3, Step 1 (RFC 8785 Canonical JSON & Cryptographic Hasher). Built deterministic JSON canonicalizer sorting keys by Unicode code points, eliminating extra whitespace, and producing byte-for-byte reproducible UTF-8 serializations per RFC 8785. Created cryptographic hasher generating SHA-256 digests and 0x-prefixed 32-byte hex strings (`bytes32`) for on-chain contract anchoring and off-chain tamper-evidence verification. Added unit tests in `src/server/tests/tests.lib.hasher.test.ts`. 30/30 tests pass.

- `src/app/api/v1/listings/`, `src/app/api/v1/uploads/imagekit-auth/`, `src/server/lib/lib.auth.ts`: Implemented Phase BE-2, Step 5 (Listings & ImageKit API Route Handlers). Added `GET /api/v1/listings` for searching and paginating properties; `POST /api/v1/listings` for authenticated listing creation with attached photos; `GET /api/v1/listings/[id]` for detail view; `PATCH /api/v1/listings/[id]/status` for author status mutations; and `GET /api/v1/uploads/imagekit-auth` for direct client-side upload token generation. Created `lib.auth.ts` helper for route handler JWT verification. 25/25 automated tests pass.

- `src/server/services/services.listing.ts`: Implemented Phase BE-2, Step 4 (Listing Domain Services). Added `publishListing` with input validation, multi-photo transaction creation, and `LISTING_CREATED` audit logging; added `getListingDetails` with 404 boundary handling; added `searchListings` with query sanitization; added `changeListingStatus` with strict author ownership enforcement. Added unit tests in `src/server/tests/tests.services.listing.test.ts`. 25/25 tests pass.

- `src/server/db/repositories/repositories.listing.ts`: Implemented Phase BE-2, Step 3 (Listing Repository & Dynamic Query Builder). Built database repository providing atomic multi-row insertions with transactions (`createListing`), rich query joins with author profile (`findListingById`), dynamic parameterized search filtering (`findListings`), and status mutations (`updateListingStatus`). Added unit tests in `src/server/tests/tests.repositories.listing.test.ts`. 23/23 tests pass.

- `src/server/migrations/migrations.002_listings_schema.sql`, `src/server/types/types.listing.ts`, `src/server/validators/validators.listing.ts`: Implemented Phase BE-2, Step 2 (Listing Schema, Domain Types & Validators). Defined PostgreSQL relational schema for `listings` and `listing_photos` with strict `NUMERIC(12,2)` money fields in BDT, UUID primary keys, and comprehensive indexing. Authored Zod creation and query filter schemas (`createListingSchema`, `listingFilterSchema`) with automated tests in `src/server/tests/tests.validators.listing.test.ts`. 20/20 tests pass.

- `src/server/config/config.imagekit.ts` & `src/server/services/services.upload.ts`: Implemented Phase BE-2, Step 1 (Direct Media Upload Foundation). Configured ImageKit client per Decision D10, added HMAC authentication parameter generator (`generateImageKitAuth`), and built strict upload metadata validation (`validateUploadMetadata`) enforcing category-specific MIME constraints and file size caps (10 MB photos, 5 MB receipts, 2 MB avatars). Added comprehensive unit tests in `src/server/tests/tests.services.upload.test.ts`. 15/15 tests pass.

- `src/server/tests/`: Implemented automated unit test suite (`tests.runner.ts`, `tests.lib.security.test.ts`, `tests.validators.auth.test.ts`) configured with `npm test` using Node.js native test runner via `ts-node`. Covers bcrypt password hashing and verification, JWT access token signing/validation, refresh token cryptographical generation/SHA-256 hashing, and complete Zod input validations including mandatory legal disclaimer acceptance and Bangladeshi phone formats. 10/10 tests pass.

- `src/app/api/v1/auth/`: Implemented Phase BE-1, Step 5 (Auth API Route Handlers & Cookie Management). Built Next.js REST API route handlers (`/api/v1/auth/signup`, `/api/v1/auth/login`, `/api/v1/auth/me`, `/api/v1/auth/refresh`, `/api/v1/auth/logout`) adhering to RFC 7807/standardized JSON error structures, JWT verification, and `src/server/lib/lib.cookies.ts` managing HttpOnly, SameSite=Lax authentication and refresh cookies. All files follow the project naming rules and include complete JSDoc documentation.

- `src/server/validators/validators.auth.ts` & `src/server/services/services.auth.ts`: Implemented Phase BE-1, Step 4 (Validators & Auth Services). Added input validation schemas (`signupSchema`, `loginSchema`, `refreshTokenSchema`) with strict Bangladeshi phone formats, password complexity, and mandatory onboarding disclaimer acceptance check per `docs/11-SECURITY-PRIVACY-COMPLIANCE.md` §1. Created comprehensive auth domain services (`registerUser`, `authenticateUser`, `refreshSession`, `logoutUser`) with session issuance, audit logging, and `foldername.filename.extension` naming.

- `src/server/lib/lib.password.ts`, `src/server/lib/lib.jwt.ts`, `src/server/db/repositories/repositories.user.ts`: Implemented Phase BE-1, Step 3 (Security & Repositories). Added bcrypt password hashing (12 rounds) and verification, JWT access token generation and verification using `jose` with HS256, cryptographically random refresh token generation with SHA-256 persistence, and safe parameterized PostgreSQL queries for `users`, `user_sessions`, and `audit_logs` following the `foldername.filename.extension` standard.

- `src/server/db/db.migrate.ts` & `src/server/migrations/migrations.001_initial_schema.sql`: Implemented Phase BE-1, Step 2 (Database Migrations). Built deterministic SQL migration runner with transaction isolation, tracking table (`schema_migrations`), and initial DDL definitions for `users`, `user_sessions`, and `audit_logs` following the `foldername.filename.extension` standard. Added `npm run db:migrate` script.

- `src/server/`: Initiated Next.js backend foundation (Phase BE-1, Step 1) following the `foldername.filename.extension` naming convention (`src/server/config/config.env.ts`, `src/server/db/db.client.ts`, `src/server/types/types.auth.ts`), installing backend dependencies (`pg`, `bcryptjs`, `jose`, `zod`, `@types/pg`, `@types/bcryptjs`), establishing PostgreSQL connection pool with connection pooling, transaction helper, and health checker, creating `.env.example`, adding server health probe endpoint (`/api/healthz`), and adding comprehensive JSDoc code comments across all server files.

- Initial documentation pack (README and files 01–14): project brief,
  requirements and acceptance criteria, architecture, AI services and
  guardrails, PostgreSQL schema, API and background jobs, smart
  contracts and blockchain, notifications and PDF reports, UI design
  specification, deployment, security/privacy/compliance, agent
  execution plan (Phase 0–8, owner decisions D1–D13), testing, and
  environment variables.
- Reference material: project proposal PDF and the first set of five
  design mockups.

### Docs

- Documented mismatches to resolve: "Pay now" and "Deposit held"
  wording versus the no-money-movement rule; Community not in the
  proposal; undefined meaning of "Verified"; screens with no mockup.
