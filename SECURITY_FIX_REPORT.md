# Security Remediation & Verification Report — Rent_A_Basa

**Date:** `2026-11-27` (`Asia/Dhaka`)  
**Baseline Audit:** [SECURITY_REPORT.md](./SECURITY_REPORT.md) (19 findings: 0 Critical, 7 High, 7 Medium, 5 Low)  
**Scope:** Backend services, Next.js App Router API routes, PostgreSQL repositories & migrations, configuration, Hardhat network config, and security regression tests.

---

## 1. Executive Summary

All **18** code/configuration-scoped findings (`F-01` through `F-18`) from [SECURITY_REPORT.md](./SECURITY_REPORT.md) were remediated in source code, configuration, and a new forward-only database migration (`migrations.013_immutability_completion.sql`).  
Finding `F-19` (on-chain `PaymentRecord.sol` counterparty default and exact dependency pinning) and live `.env` credential/secret rotation require coordinated owner/human action outside automated edits and remain documented below.

### Remediation Status Overview

| Status | Count | Finding IDs |
|---|---:|---|
| **Fixed in Code / Config / SQL** | 18 | `F-01`, `F-02`, `F-03`, `F-04`, `F-05`, `F-06`, `F-07`, `F-08`, `F-09` *(code/Hardhat)*, `F-10`, `F-11`, `F-12`, `F-13`, `F-14`, `F-15`, `F-16`, `F-17`, `F-18` |
| **Partial / Owner Action Pending** | 2 | `F-09` *(live `.env` secret rotation & empty `CRON_SECRET`)*, `F-19` *(deferred Solidity ABI/Sepolia coordination & dependency pinning)* |

---

## 2. Finding-by-Finding Remediation Matrix

| ID | Severity | Vulnerability Summary | Fix Implemented | Primary Files Changed | Status |
|---|---|---|---|---|---|
| **F-01** | High | Infinite recursion in `getValidatedRelayer()` crashing all relayer tx paths | Replaced self-recursive call with `getRelayerWallet()` before network testnet check | `src/server/blockchain/services.relayer.ts` | **Fixed** |
| **F-02** | High | `/api/v1/auth/me` bypassed `authenticateRequest()`, skipping `email_verified` & `token_version` | Replaced manual JWT decode/lookup with `authenticateRequest(req)` | `src/app/api/v1/auth/me/route.ts` | **Fixed** |
| **F-03** | High | SQL immutability trigger gaps (`NULL <>`, unprotected `property_id`/`template_type`/`*_signed_at`, `deduction_items`, `condition_logs` delete) | Added Migration `013` with `IS DISTINCT FROM` checks across all fields, `BEFORE DELETE` guard on confirmed condition logs, and trigger on `deduction_items` for settled proposals | `src/server/migrations/migrations.013_immutability_completion.sql` | **Fixed (Migration Pending DB Run)** |
| **F-04** | High | TOCTOU race in `recordSignature()` leaving doubly-signed agreements unlocked | Wrapped signature recording & lock evaluation inside `withTransaction` + `SELECT ... FOR UPDATE`; enforced `confirmed`/`pending_confirmation` check upfront in `signAgreementOnline()` | `src/server/db/repositories/repositories.agreement.ts`, `src/server/services/services.agreement.ts`, `src/app/api/v1/agreements/[id]/sign/route.ts` | **Fixed** |
| **F-05** | High | Tenant could mutate `deduction_items` after settlement generation/signing | Added `FOR UPDATE` locks on `deduction_proposals` + `settlements` in `recordTenantResponses()` and upfront checks in `respondToDeductions()` to block edits once signed/settled and clear stale unsigned drafts | `src/server/services/services.settlement.ts`, `src/server/db/repositories/repositories.settlement.ts`, `src/app/api/v1/deduction-proposals/[id]/respond/route.ts` | **Fixed** |
| **F-06** | High | `x-real-ip` trusted when `TRUST_PROXY=false`; global `"direct-client"` bucket risk | Moved `x-real-ip` inside `if (trustProxy)` and read `req.ip` before fallback to `"direct-client"` | `src/server/lib/lib.rate-limiter.ts` | **Fixed** |
| **F-07** | High | Domainless fallback digest on missing manifest & synthetic SHA-256 wallet signing | Removed catch-block undomained digest fallback in `signAgreementOnline()`; exported `isPlaceholderWalletAddress()` to reject signup placeholder wallets | `src/server/services/services.agreement.ts`, `src/server/services/services.auth.ts` | **Fixed** |
| **F-08** | Medium | App startup did not reject mainnet `CHAIN_ID` (Hard Rule 3) | Enforced `FORBIDDEN_MAINNET_CHAIN_IDS` check in `envSchema` & `validateTestnet()` at top of `parseEnv()` | `src/server/config/config.env.ts` | **Fixed** |
| **F-09** | Medium | Silent non-prod `dev_...` secret fallback & compromised `"0x00...0001"` Hardhat Sepolia key | Removed `envSchema.parse({})` fallback on invalid explicit env values; removed `"0x00...0001"` fallback in Hardhat `sepolia.accounts` *(Note: live `.env` credentials untouched; owner must set `CRON_SECRET` and rotate dev secrets before production)* | `src/server/config/config.env.ts`, `contracts/hardhat.config.ts` | **Code Fixed / Env Pending Owner** |
| **F-10** | Medium | Unauthenticated `GET /api/v1/reviews` leaking reviewer/target/listing details | Added `authenticateRequest(req)` guard and `isValidUuid(targetId)` validation | `src/app/api/v1/reviews/route.ts` | **Fixed** |
| **F-11** | Medium | Any user with any locked agreement could join any community; public street address exposure | Authenticated `GET /api/v1/communities` & `GET /api/v1/communities/[id]`; scoped `joinCommunity()` to building landlord/address-matched verified tenancies | `src/server/services/services.community.ts`, `src/app/api/v1/communities/route.ts`, `src/app/api/v1/communities/[id]/route.ts` | **Fixed** |
| **F-12** | Medium | Direct `x-forwarded-for` header trust in audit logs causing spoofing and >45-char HTTP 500s | Migrated all affected route handlers to `extractClientIp(req).slice(0, 45)` and clamped `ipAddress` in both audit repositories | `src/app/api/v1/**`, `src/server/db/repositories/repositories.user.ts`, `src/server/db/repositories/repositories.audit.ts` | **Fixed** |
| **F-13** | Medium | Unilateral agreement confirmation, unchecked `propertyId` ownership, missing audit log | Verified `listing.author_id === landlordId` for `propertyId`; enforced SQL status preconditions in `updateAgreementStatus()`; added `AGREEMENT_CONFIRMED` audit log | `src/server/services/services.agreement.ts`, `src/server/db/repositories/repositories.agreement.ts`, `src/app/api/v1/agreements/[id]/confirm/route.ts` | **Fixed** |
| **F-14** | Medium | Non-production PostgreSQL TLS disabled cert verification (`rejectUnauthorized: false`) | Enforced `rejectUnauthorized: !allowInsecureTls` whenever SSL is enabled (`sslmode=require` or production) | `src/server/db/db.client.ts` | **Fixed** |
| **F-15** | Low | Missing UUID format validation on `[id]` paths returning HTTP 500 `22P02` DB errors | Added shared `isValidUuid()` helper and enforced `400 Bad Request` checks across dynamic route handlers | `src/server/validators/validators.common.ts`, `src/app/api/v1/**` | **Fixed** |
| **F-16** | Low | `NULL` expiry tolerance on email verification tokens & missing CSP/HSTS headers | Required `email_verification_expires_at > NOW()` strictly; added production `Strict-Transport-Security` in `next.config.ts`, plus per-route CSP nonces & `Referrer-Policy: no-referrer` on HTML verify/reset endpoints | `src/server/db/repositories/repositories.user.ts`, `next.config.ts`, `src/app/api/v1/auth/verify-email/route.ts`, `src/app/api/v1/auth/reset-password/route.ts` | **Fixed** |
| **F-17** | Low | `payments.status_check` job queried non-existent `'pending'` payment status | Corrected query to `WHERE status = 'upcoming' AND due_date < CURRENT_DATE` | `src/server/services/services.job.ts` | **Fixed** |
| **F-18** | Low | Floating-point BDT math in percentage rent increments & settlement verification | Switched `calculateRentForMonth()`, `createDeductionProposal()`, `recordTenantResponses()`, and `verifySettlementIntegrity()` intermediate math to integer Paisa | `src/server/lib/lib.rent-schedule.ts`, `src/server/db/repositories/repositories.settlement.ts`, `src/server/services/services.settlement.ts` | **Fixed** |
| **F-19** | Low | On-chain `PaymentRecord._getCounterparty()` relayer default & caret `^` dependency ranges | Deferred to avoid breaking deployed Sepolia contract/ABI alignment (`contracts.json`) and lockfile consistency without coordinated release/redeploy | `contracts/contracts/PaymentRecord.sol`, `package.json`, `contracts/package.json` | **Deferred (Owner Decision)** |

---

## 3. Files Created & Modified

- **New Database Migration:** `src/server/migrations/migrations.013_immutability_completion.sql`
- **Core Config & Libs:** `next.config.ts`, `contracts/hardhat.config.ts`, `src/server/config/config.env.ts`, `src/server/db/db.client.ts`, `src/server/lib/lib.cookies.ts`, `src/server/lib/lib.rate-limiter.ts`, `src/server/lib/lib.rent-schedule.ts`, `src/server/validators/validators.common.ts`
- **Blockchain & Domain Services:** `src/server/blockchain/services.relayer.ts`, `src/server/services/services.auth.ts`, `src/server/services/services.agreement.ts`, `src/server/services/services.settlement.ts`, `src/server/services/services.community.ts`, `src/server/services/services.job.ts`
- **Repositories:** `src/server/db/repositories/repositories.user.ts`, `src/server/db/repositories/repositories.audit.ts`, `src/server/db/repositories/repositories.agreement.ts`, `src/server/db/repositories/repositories.settlement.ts`
- **API Route Handlers (`src/app/api/v1/**`):**
  - `auth/me/route.ts`, `auth/verify-email/route.ts`, `auth/reset-password/route.ts`
  - `agreements/route.ts`, `agreements/[id]/route.ts`, `agreements/[id]/confirm/route.ts`, `agreements/[id]/sign/route.ts`, `agreements/[id]/verify/route.ts`, `agreements/[id]/pdf/route.ts`, `agreements/[id]/condition-logs/route.ts`, `agreements/[id]/payments/route.ts`, `agreements/[id]/settlement/route.ts`, `agreements/[id]/settlement/generate/route.ts`
  - `condition-logs/[id]/confirm/route.ts`, `condition-logs/[id]/verify/route.ts`
  - `deduction-proposals/[id]/respond/route.ts`
  - `settlements/[id]/route.ts`, `settlements/[id]/sign/route.ts`, `settlements/[id]/verify/route.ts`, `settlements/[id]/pdf/route.ts`
  - `payments/[id]/record/route.ts`, `payments/[id]/confirm/route.ts`, `payments/[id]/dispute/route.ts`
  - `listings/route.ts`, `listings/[id]/route.ts`, `listings/[id]/status/route.ts`
  - `reviews/route.ts`, `reviews/[id]/reply/route.ts`, `reviews/[id]/revoke/route.ts`
  - `communities/route.ts`, `communities/[id]/route.ts`, `communities/[id]/join/route.ts`, `communities/[id]/notices/route.ts`, `channels/[id]/messages/route.ts`, `messages/[id]/route.ts`
  - `admin/verifications/[id]/review/route.ts`
- **Tests & Docs:** `src/server/tests/tests.security.hardening.test.ts`, `CHANGELOG.md`, `SECURITY_FIX_REPORT.md`

---

## 4. Verification Summary

| Check | Outcome | Notes |
|---|---|---|
| `npm test` | **174 passed**, 1 failed, 2 cancelled (`56` suites / `177` tests) | All offline unit suites—including `Security Hardening Controls` (12/12 checks covering `isValidUuid`, `isPlaceholderWalletAddress`, `x-real-ip` handling, integer-Paisa rent increment, and `SameSite=Strict` / `Max-Age=0` auth cookies)—passed. Only `tests.blockchain.indexer.test.ts` live Neon DB tests failed due to offline sandbox DNS (`ENOTFOUND ep-royal-hat-bdjgt1yt-pooler.c-8.us-east-2.aws.neon.tech`). |
| `npx tsc --noEmit` | **0 errors in `src/**`** | Exit code 1 solely from Mocha globals (`describe`/`it`/`beforeEach`) in `contracts/test/*.test.ts` evaluated under root `tsconfig.json`. |
| `npx eslint` (modified files) | **0 errors in newly added/modified code** | Verified cleanly on `src/server/lib/lib.cookies.ts` and `src/server/tests/tests.security.hardening.test.ts`; 11 pre-existing `@typescript-eslint/no-explicit-any` errors and 1 unused `eslint-disable` warning remain on untouched lines in earlier files. |
| `npm run contracts:test` | **Not run (Sandbox Blocked)** | Failed in sandbox with `EPERM: operation not permitted, mkdir 'C:\Users\ASUS\AppData\Roaming\hardhat-nodejs\Config'`. |

---

## 5. Follow-Up External Review Findings (`F-001` – `F-006`) Verification

Each item from the secondary review was verified against the live codebase, documentation, and compiler/test rules:

| ID | Submitted Severity | Verification Outcome | Technical Analysis & Action Taken |
|---|---|---|---|
| **F-001** | High | **Present & Fixed** | `src/server/lib/lib.cookies.ts` used `sameSite: "lax"` despite `D28` (`docs/decisions.md`) and `docs/backend/02-NEXTJS-DESIGN.md` specifying `SameSite=Strict`. Updated `setAuthCookies()` to `sameSite: "strict"` for both access and refresh cookies. |
| **F-002** | Medium | **Present & Fixed** | `clearAuthCookies()` previously called `response.cookies.delete(name)` without explicit `Max-Age=0` / epoch `Expires` or matching cookie attributes (and the suggested `delete(name, options)` signature does not typecheck in Next.js 16 `ResponseCookies`). Updated `clearAuthCookies()` to call `response.cookies.set({ ..., value: "", httpOnly: true, secure: isProduction, sameSite: "strict", path: "/", maxAge: 0, expires: new Date(0) })`. |
| **F-003** | Medium | **Not Vulnerable as Described (Preserved by Design)** | `authenticateUser()` (`src/server/services/services.auth.ts`) calls `verifyPassword()` *before* checking `!user.email_verified`; wrong emails and wrong passwords always return uniform `401 Invalid email or password`. `403 EMAIL_VERIFICATION_REQUIRED` is returned only after a valid password is proven, which is explicitly required by `docs/02-REQUIREMENTS.md` §15 and `docs/FRONTEND-INTEGRATION-GUIDE.md` to route unverified users to `/verify-email`. |
| **F-004** | Informational | **False Positive (Rejected)** | `contracts/package.json` uses `@openzeppelin/contracts@^5.0.2`. In OpenZeppelin v5, `Ownable(initialOwner)` is mandatory (there is no zero-arg constructor, and `Ownable` never used `tx.origin`); removing `Ownable(msg.sender)` breaks Solidity compilation. |
| **F-005** | Medium | **Not a Vulnerability (Rejected)** | In `contracts/contracts/AgreementRecord.sol`, `relayer` (`public`) and `owner()` (`Ownable` public getter) are already public on-chain state, so checking authorization before zero-address checks leaks no private role data. Altering contract bytecode would also break alignment with deployed addresses in `src/server/blockchain/contracts.json`. |
| **F-006** | Low | **Confirmed Architectural Note** | `src/server/lib/lib.rate-limiter.ts` uses an in-memory `Map`, which resets on restart and is per-instance (already recorded as `F-06` in `SECURITY_REPORT.md`). No Redis dependency is present in the project; deferred until multi-instance deployment / owner decision. |

---

## 6. Required Follow-Up Actions

1. **Human Review (`docs/15-DEVELOPER-RULES.md` §8):** Obtain teammate/owner sign-off before merging changes to auth/sessions, wallet validation/signing, relayer, Hardhat config, SQL triggers/migrations (`migrations.013`), and deduction/settlement locking.
2. **Apply Database Migrations:** Run `npm run db:migrate` against PostgreSQL so `migrations.012_security_hardening.sql` and `migrations.013_immutability_completion.sql` are active in the database.
3. **Environment Hardening (`.env`):**
   - Populate `CRON_SECRET` with a 32+ character random value.
   - Verify whether the trailing `/rent_a_basa` suffix on `DATABASE_URL` (`?sslmode=require&channel_binding=require/rent_a_basa`) should be removed/fixed.
   - Rotate exposed dev credentials (`DATABASE_URL`, `RELAYER_PRIVATE_KEY`, `SMTP_PASS`, `IMAGEKIT_PRIVATE_KEY`, `JWT_*`, `ENCRYPTION_KEY`) prior to shared or production deployment.
4. **Local Test & Contract Verification (Outside Sandbox):** Run `npm test`, `npm run contracts:test`, and `npm run contracts:coverage` locally with database access enabled.
5. **Coordinated Future Release (`F-19`):** Decide whether to include explicit `confirmingParty` or mandatory counterparty signatures in `PaymentRecord.sol` (requiring redeployment and ABI re-export) and pin exact versions in `package.json` / `contracts/package.json`.
