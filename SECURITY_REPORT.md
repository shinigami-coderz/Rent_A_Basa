# Security Audit Report — Rent_A_Basa

**Audit Type:** Read-Only Static Code Security Review  
**Target Workspace:** `Rent_A_Basa`  
**Scope:** Next.js App Router backend (`src/app/api/v1/**`, `src/server/**`, `src/instrumentation.ts`), database migrations (`src/server/migrations/*.sql`), Solidity smart contracts (`contracts/contracts/*.sol`, `contracts/hardhat.config.ts`, `contracts/scripts/guard-network.ts`), and environment/build configuration (`next.config.ts`, `package.json`, `contracts/package.json`, `.env.example`, `.env`, `.gitignore`).

---

## 1. Executive Summary

### Technology Stack & Entry Points

| Layer | Technologies & Versions | Primary Entry Points |
|---|---|---|
| **Runtime & Framework** | Node.js, TypeScript (`^5`), Next.js (`16.4.5`), React (`19.3.0`) | `src/instrumentation.ts`, `src/app/api/v1/**` |
| **Database & Persistence** | PostgreSQL via `pg` (`^8.23.1`), 10 SQL migrations (`001`–`010`) | `src/server/db/db.client.ts`, `src/server/db/repositories/*.ts` |
| **Auth & Cryptography** | `jose` (`^6.2.18`, HS256 JWT), `bcryptjs` (`^3.0.3`, 12 rounds), Node `crypto` (AES-256-GCM, SHA-256), `zod` (`^4.6.7`) | `src/server/lib/lib.auth.ts`, `src/server/lib/lib.jwt.ts`, `src/server/lib/lib.encryption.ts`, `src/server/services/services.auth.ts` |
| **Blockchain & Contracts** | Solidity `0.8.24`, Hardhat (`^2.22.5`), OpenZeppelin (`^5.0.2`), `ethers` (`^6.17.0`) on Sepolia (`11155111`) / local (`31337`) | `contracts/contracts/AgreementRecord.sol`, `PaymentRecord.sol`, `TenancyReview.sol`, `src/server/blockchain/*.ts` |
| **Email, Media & PDF** | `nodemailer` (`^10.6.1`), `imagekit` (`^6.0.0`), `pdfkit` (`^0.21.0`) | `src/server/lib/lib.email.ts`, `src/server/services/services.upload.ts`, `src/server/lib/lib.pdf.ts` |
| **Background Scheduler** | PostgreSQL `jobs` queue (`FOR UPDATE SKIP LOCKED`), in-process `setTimeout`/`setInterval` | `src/server/lib/lib.scheduler.ts`, `src/server/services/services.job.ts`, `src/app/api/v1/jobs/**` |

### Files Reviewed & Finding Counts

- **Files Directly Audited:** 68+ backend source, configuration, migration, and smart contract files across `src/server/**`, `src/app/api/v1/**`, `contracts/**`, and root configuration manifests.
- **Unique Verified Findings:** **19**

| Severity | Count | Finding IDs |
|---|---:|---|
| **Critical** | 0 | — |
| **High** | 7 | F-01, F-02, F-03, F-04, F-05, F-06, F-07 |
| **Medium** | 7 | F-08, F-09, F-10, F-11, F-12, F-13, F-14 |
| **Low** | 5 | F-15, F-16, F-17, F-18, F-19 |
| **Total** | **19** | F-01 – F-19 |

---

## 2. Skill Coverage Table

All **56** skills present in `.agents/skills/` were evaluated sequentially as checklists against the codebase. Non-applicable skills were marked `Not applicable` with a concise scope reason. (Note: a single finding may relate to multiple review checklists; unique finding totals remain **19**.)

| # | Skill Name | Status | Findings | Reason / Scope Notes |
|---:|---|---|---:|---|
| 1 | `changelog-entry` | Not applicable | 0 | Workflow skill for maintaining `CHANGELOG.md`; no code modifications made during read-only audit. |
| 2 | `contract-template-review` | Applied | 3 (F-07, F-08, F-19) | Reviewed Solidity contracts, no-PII / no-`payable` guarantees, digest domain separation, and chain guards. |
| 3 | `offensive-active-directory` | Not applicable | 0 | No Active Directory, Kerberos, LDAP, or Windows domain infrastructure in this codebase. |
| 4 | `offensive-advanced-redteam` | Not applicable | 0 | Adversary C2/OPSEC/red-team engagement lifecycle methodology; outside static code audit scope. |
| 5 | `offensive-anti-forensics` | Applied | 2 (F-03, F-12) | Checked audit log integrity (`audit_logs` immutability) and trusted client IP provenance. |
| 6 | `offensive-api-abuse` | Applied | 5 (F-04, F-05, F-06, F-11, F-13) | Audited multi-step workflows, state machines, rate-limit resilience, and cross-resource boundary checks. |
| 7 | `offensive-api-security` | Applied | 6 (F-02, F-06, F-10, F-11, F-12, F-15) | Checked authentication gates, BOLA/IDOR, rate limiting, data exposure, and input validation across REST endpoints. |
| 8 | `offensive-bluetooth-ble` | Not applicable | 0 | Web/backend project; no Bluetooth Low Energy hardware or GATT stack exists. |
| 9 | `offensive-bluetooth-classic` | Not applicable | 0 | Web/backend project; no Bluetooth Classic (BR/EDR) stack exists. |
| 10 | `offensive-business-logic` | Applied | 5 (F-04, F-05, F-11, F-13, F-17) | Audited agreement locking, settlement math invariants, review gating, and background status transitions. |
| 11 | `offensive-c2-frameworks` | Not applicable | 0 | Red-team C2 framework deployment guide; not relevant to application code review. |
| 12 | `offensive-cicd-pipeline` | Not applicable | 0 | Checked `.github/workflows/ci.yml`; no CI/CD pipeline workflow files exist in the audited root. |
| 13 | `offensive-cicd-secrets` | Applied | 1 (F-09) | Audited `.env`, `.env.example`, `.gitignore`, and config fallback behavior for hardcoded/exposed secrets. |
| 14 | `offensive-cloud` | Not applicable | 0 | No AWS/Azure/GCP IaC, Terraform, serverless functions, or cloud SDK IAM code in repo. |
| 15 | `offensive-container-escape` | Not applicable | 0 | Checked `Dockerfile`; no container definitions or Kubernetes manifests exist in the repository. |
| 16 | `offensive-crypto-attacks` | Applied | 3 (F-07, F-09, F-16) | Audited AES-256-GCM field encryption, SHA-256 one-time secret hashing, ECDSA recovery, and PRNG usage. |
| 17 | `offensive-data-exfiltration` | Not applicable | 0 | Network/C2 exfiltration playbook; outside defensive static code audit scope. |
| 18 | `offensive-deauth-disassoc` | Not applicable | 0 | 802.11 wireless management-frame attack methodology; no wireless stack in codebase. |
| 19 | `offensive-dependency-confusion` | Applied | 1 (F-19) | Audited `package.json` and `contracts/package.json` package naming (`private: true`) and dependency specifiers. |
| 20 | `offensive-deserialization` | Applied | 0 | Verified request parsing uses `JSON.parse` / `req.json()` + Zod schemas with no unsafe deserialization sinks (`pickle`, `node-serialize`, YAML object loaders). |
| 21 | `offensive-evil-twin` | Not applicable | 0 | Wireless rogue AP attack methodology; not applicable to web backend code. |
| 22 | `offensive-fuzzing` | Not applicable | 0 | Dynamic fuzzing harness methodology; execution/fuzzing prohibited by read-only rules. |
| 23 | `offensive-graphql` | Not applicable | 0 | No GraphQL server, schema, or `/graphql` endpoint exists; API is Next.js REST JSON. |
| 24 | `offensive-iot` | Not applicable | 0 | Embedded firmware/hardware bus methodology; no IoT firmware in codebase. |
| 25 | `offensive-jwt` | Applied | 2 (F-02, F-09) | Audited `jose` HS256 signing/verification, `iss`/`aud`/`exp` checks, secret defaults, and `token_version` enforcement. |
| 26 | `offensive-k8s-attacks` | Not applicable | 0 | No Kubernetes manifests, Helm charts, or cluster configurations present. |
| 27 | `offensive-krack-fragattacks` | Not applicable | 0 | 802.11 WPA2 supplicant vulnerability methodology; not applicable. |
| 28 | `offensive-lateral-movement` | Not applicable | 0 | Post-exploitation Windows/AD pivoting methodology; not applicable. |
| 29 | `offensive-linux-privesc` | Not applicable | 0 | Host OS local privilege escalation methodology; out of scope for read-only app code review. |
| 30 | `offensive-lorawan-sub-ghz` | Not applicable | 0 | RF/LoRaWAN protocol testing; no RF stack in project. |
| 31 | `offensive-mobile` | Not applicable | 0 | No Android/iOS native mobile application code in repository. |
| 32 | `offensive-netexec` | Not applicable | 0 | Active Directory network tool manual; no AD infrastructure in codebase. |
| 33 | `offensive-network-attacks` | Not applicable | 0 | Layer 2/3 LAN poisoning/MITM methodology; outside static web code review. |
| 34 | `offensive-osint` | Applied | 2 (F-09, F-10) | Checked public endpoint data exposure (`listings`, `reviews`, `communities`) and repo secret hygiene. |
| 35 | `offensive-persistence` | Not applicable | 0 | Host-level OS backdoor methodology; not applicable. |
| 36 | `offensive-phishing` | Not applicable | 0 | Social engineering campaign infrastructure playbook; not applicable. |
| 37 | `offensive-reporting` | Applied | 0 | Guided structured finding documentation, redaction of secrets, and severity/confidence standards in this report. |
| 38 | `offensive-shellcode` | Not applicable | 0 | Low-level x86/x64 binary shellcode development; not applicable to TypeScript/Solidity codebase. |
| 39 | `offensive-social-engineering` | Not applicable | 0 | Human/physical social engineering methodology; not applicable. |
| 40 | `offensive-ssti` | Applied | 1 (F-16) | Checked HTML/email template rendering (`lib.email.ts`, `verify-email`, `reset-password`) and `lib.pdf.ts`; escaping is present, missing strict CSP noted in F-16. |
| 41 | `offensive-supply-chain` | Applied | 1 (F-19) | Audited third-party dependency pinning and build/config supply-chain posture in `package.json` & `contracts/package.json`. |
| 42 | `offensive-tls-attacks` | Applied | 1 (F-14) | Audited PostgreSQL TLS certificate validation (`db.client.ts`), SMTP TLS (`lib.email.ts`), and HTTP security headers (`next.config.ts`). |
| 43 | `offensive-toctou` | Applied | 2 (F-04, F-05) | Audited database concurrency, row locking (`FOR UPDATE`), and multi-step state transitions in agreements and settlements. |
| 44 | `offensive-wifi` | Not applicable | 0 | Wireless 802.11 security methodology; not applicable. |
| 45 | `offensive-wifi-recon` | Not applicable | 0 | Wireless airspace reconnaissance methodology; not applicable. |
| 46 | `offensive-windows-privesc` | Not applicable | 0 | Windows host privilege escalation methodology; not applicable. |
| 47 | `offensive-wpa-enterprise` | Not applicable | 0 | 802.1X/RADIUS wireless methodology; not applicable. |
| 48 | `offensive-wpa2-psk` | Not applicable | 0 | WPA/WPA2-PSK wireless methodology; not applicable. |
| 49 | `offensive-wpa3-sae` | Not applicable | 0 | WPA3-SAE wireless methodology; not applicable. |
| 50 | `offensive-wps` | Not applicable | 0 | Wi-Fi Protected Setup PIN methodology; not applicable. |
| 51 | `offensive-z-wave` | Not applicable | 0 | Z-Wave smart-home radio methodology; not applicable. |
| 52 | `offensive-zigbee-thread-matter` | Not applicable | 0 | IEEE 802.15.4 mesh protocol methodology; not applicable. |
| 53 | `phase-report` | Not applicable | 0 | Rent_A_Basa phase-reporting procedure; replaced here by the requested `SECURITY_REPORT.md` format. |
| 54 | `rent-schedule-check` | Applied | 2 (F-17, F-18) | Audited deterministic money math (`lib.rent-schedule.ts`), `payments.status_check`, and settlement precision. |
| 55 | `security-audit` | Applied | 19 (F-01 – F-19) | Primary defensive code security audit methodology governing the full review. |
| 56 | `source-verification` | Not applicable | 0 | Procedure for verifying external service documentation before integrating new providers. |

---

## 3. Detailed Security Findings

### F-01 — Infinite Recursion Crashes All On-Chain Relayer Operations
- **Severity:** High
- **Confidence:** High
- **File & Line:** `src/server/blockchain/services.relayer.ts:52-59`
- **Description:** `getValidatedRelayer()` calls `await getValidatedRelayer()` recursively on line 53 instead of calling the imported `getRelayerWallet()` helper (`services.relayer.ts:21`).
- **Why It Matters:** Every on-chain write helper (`createAgreementOnChain`, `submitAgreementSignaturesOnChain`, `recordPaymentOnChain`, `confirmPaymentOnChain`, `submitReviewOnChain`, and `revokeReviewOnChain`) calls `getValidatedRelayer()`. Consequently, any attempt to anchor agreements, payments, or reviews to the blockchain immediately fails with `RangeError: Maximum call stack size exceeded` before network validation (`validateTestnet`) or transaction broadcasting can occur, causing complete denial of service for blockchain anchoring.
- **Fix:** Call `getRelayerWallet()` inside `getValidatedRelayer()` and validate the configured `CHAIN_ID` as well as the live provider network ID.

```ts
async function getValidatedRelayer(): Promise<ethers.Wallet> {
  const relayer = getRelayerWallet();
  if (relayer.provider) {
    const network = await relayer.provider.getNetwork();
    validateTestnet(Number(network.chainId));
  }
  return relayer;
}
```

---

### F-02 — `/api/v1/auth/me` Bypasses `authenticateRequest()`, Skipping Token Revocation & Email Verification
- **Severity:** High
- **Confidence:** High
- **File & Line:** `src/app/api/v1/auth/me/route.ts:21-48` (compare `src/server/lib/lib.auth.ts:27-72`)
- **Description:** Unlike all other protected routes that call `authenticateRequest(req)`, `GET /api/v1/auth/me` manually parses the Bearer token/cookie, verifies the JWT signature with `verifyAccessToken(token)`, and calls `findUserById(payload.userId)`. It omits the `user.email_verified` gate and the `token_version` revocation check enforced in `authenticateRequest()`.
- **Why It Matters:** When a user resets their password (`updatePasswordAndClearResetToken` in `src/server/db/repositories/repositories.user.ts:320`), `token_version` is incremented specifically to invalidate outstanding access JWTs. Because `/api/v1/auth/me` ignores `token_version`, previously issued or leaked access tokens continue to grant access to user profile PII (email, phone, wallet address, verification status) until natural JWT expiry. Unverified accounts holding any access token are also not blocked here.
- **Fix:** Replace the custom token extraction/lookup logic with `authenticateRequest(req)`.

```ts
export async function GET(req: NextRequest) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required or session revoked");
    }

    const user = await findUserById(authUser.userId);
    if (!user) {
      return apiUnauthorized("Authentication failed: User account no longer exists");
    }

    return NextResponse.json(
      {
        success: true,
        message: "Authenticated user profile retrieved successfully",
        data: { user: toSafeUser(user) },
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("[GET /api/v1/auth/me] Error:", error);
    return apiInternalError(error, "Failed to retrieve current user profile");
  }
}
```

---

### F-03 — SQL Immutability Triggers Bypassable via `NULL <> value`, Unchecked Columns, and Unprotected Child/Audit Tables
- **Severity:** High
- **Confidence:** High
- **Files & Lines:**
  - `src/server/migrations/migrations.003_agreements_schema.sql:69-96`
  - `src/server/migrations/migrations.004_condition_logs_schema.sql:45-86`
  - `src/server/migrations/migrations.006_settlements_schema.sql:52-75, 103-125`
  - `src/server/migrations/migrations.001_initial_schema.sql:54-68`
- **Description:** Multiple PostgreSQL immutability guarantees have structural gaps:
  1. `enforce_agreement_immutability()` (`migrations.003:73-85`) only fires `BEFORE UPDATE` (not `DELETE`) and only checks 8 columns when `OLD.status = 'locked'`. It does **not** prevent reverting `NEW.status` from `'locked'` back to `'draft'` (after which all columns become editable on subsequent updates), does not guard `landlord_signature`, `tenant_signature`, `landlord_signed_at`, `tenant_signed_at`, `notice_period_days`, `rent_due_day`, `template_type`, or `property_id`, and uses `<>` rather than `IS DISTINCT FROM` for nullable `property_id`.
  2. `enforce_condition_log_immutability()` (`migrations.004:67-75`) uses `NEW.overall_notes <> OLD.overall_notes` instead of `IS DISTINCT FROM`—in SQL, `NULL <> 'new'` evaluates to `NULL` (falsy), allowing `overall_notes` to be populated on a confirmed log if initially `NULL`—does not fire on `DELETE`, does not block reverting `status` from `'confirmed'`, and `condition_photos` (`migrations.004:45-57`) has no trigger blocking updates/deletes once the parent log is `'confirmed'`.
  3. `deduction_items` (`migrations.006:52-71`) has no immutability trigger preventing item tampering when its parent `deduction_proposals` row is `'settled'`.
  4. `audit_logs` (`migrations.001:54-63`) has no database trigger preventing `UPDATE` or `DELETE` despite being designated append-only.
- **Why It Matters:** Hard Rule 6 requires locked agreements, confirmed condition logs, settled deductions, and append-only audit trails to have no update or delete path at the database layer. A buggy query, migration script, or compromised application DB session could alter signed evidentiary records or erase audit trails.
- **Fix:** Add a new SQL migration hardening the triggers with `IS DISTINCT FROM`, `BEFORE UPDATE OR DELETE`, immutable `status` transition enforcement, and child/audit-table triggers.

```sql
CREATE OR REPLACE FUNCTION enforce_agreement_immutability()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        IF OLD.status IN ('locked', 'completed', 'terminated') THEN
            RAISE EXCEPTION 'Hard Rule 6 Violation: Executed agreements cannot be deleted';
        END IF;
        RETURN OLD;
    END IF;

    IF OLD.status IN ('locked', 'completed', 'terminated') THEN
        IF NEW.status NOT IN ('locked', 'completed', 'terminated') OR
           (OLD.status IN ('completed', 'terminated') AND NEW.status IS DISTINCT FROM OLD.status) OR
           NEW.terms_json IS DISTINCT FROM OLD.terms_json OR
           NEW.agreement_hash IS DISTINCT FROM OLD.agreement_hash OR
           NEW.monthly_rent_bdt IS DISTINCT FROM OLD.monthly_rent_bdt OR
           NEW.deposit_bdt IS DISTINCT FROM OLD.deposit_bdt OR
           NEW.landlord_id IS DISTINCT FROM OLD.landlord_id OR
           NEW.tenant_id IS DISTINCT FROM OLD.tenant_id OR
           NEW.property_id IS DISTINCT FROM OLD.property_id OR
           NEW.template_type IS DISTINCT FROM OLD.template_type OR
           NEW.notice_period_days IS DISTINCT FROM OLD.notice_period_days OR
           NEW.rent_due_day IS DISTINCT FROM OLD.rent_due_day OR
           NEW.start_date IS DISTINCT FROM OLD.start_date OR
           NEW.end_date IS DISTINCT FROM OLD.end_date OR
           NEW.landlord_signed_at IS DISTINCT FROM OLD.landlord_signed_at OR
           NEW.landlord_signature IS DISTINCT FROM OLD.landlord_signature OR
           NEW.tenant_signed_at IS DISTINCT FROM OLD.tenant_signed_at OR
           NEW.tenant_signature IS DISTINCT FROM OLD.tenant_signature THEN
            RAISE EXCEPTION 'Hard Rule 6 Violation: Locked agreement terms, signatures, and hashes are immutable';
        END IF;
    END IF;

    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION enforce_append_only_audit_logs()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Security Violation: audit_logs table is strictly append-only';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_audit_logs_immutable ON audit_logs;
CREATE TRIGGER trigger_audit_logs_immutable
BEFORE UPDATE OR DELETE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION enforce_append_only_audit_logs();
```

---

### F-04 — TOCTOU Race Condition in Dual Agreement Signing Leaves Doubly-Signed Agreements Unlocked
- **Severity:** High
- **Confidence:** High
- **Files & Lines:**
  - `src/server/services/services.agreement.ts:229-268, 317`
  - `src/server/db/repositories/repositories.agreement.ts:227-261`
- **Description:** `signAgreementOnline()` fetches the agreement (`findAgreementById`), determines `isNowLocked` in JavaScript by checking `existing.tenant_signed_at` / `existing.landlord_signed_at` outside any database transaction, verifies the ECDSA signature, and then calls `recordSignature()`. Unlike `recordSettlementSignature()` (which uses `withTransaction` + `SELECT ... FOR UPDATE`), `recordSignature()` executes a standalone `UPDATE` with `$2` (`isNowLocked`) precomputed before the write. Additionally, `signAgreementOnline()` does not reject `'draft'` status upfront—only `'locked'`—before verifying ECDSA and failing when `recordSignature()` enforces `WHERE status IN ('confirmed', 'pending_confirmation')`.
- **Why It Matters:** If landlord and tenant submit signatures concurrently, both requests read the counterparty timestamp as `NULL` and pass `isNowLocked = false`. Both signatures are persisted, yet `status` remains `'confirmed'` instead of `'locked'`, leaving the doubly-signed agreement unprotected by the database immutability trigger (`enforce_agreement_immutability`) and allowing subsequent terms modifications.
- **Fix:** Validate `existing.status` upfront and move signature recording + lock computation inside a `withTransaction` + `SELECT ... FOR UPDATE` block in `recordSignature()`.

```ts
export async function recordSignature(
  id: string,
  role: "landlord" | "tenant",
  signature: string
): Promise<DbAgreement | null> {
  return withTransaction(async (client) => {
    const res = await client.query<DbAgreement>(
      `SELECT * FROM agreements WHERE id = $1 FOR UPDATE`,
      [id]
    );
    const current = res.rows[0];
    if (!current || (current.status !== "confirmed" && current.status !== "pending_confirmation")) {
      return null;
    }
    if (role === "landlord" && current.landlord_signed_at) {
      throw new Error("Landlord signature has already been recorded for this agreement");
    }
    if (role === "tenant" && current.tenant_signed_at) {
      throw new Error("Tenant signature has already been recorded for this agreement");
    }

    const bothSigned =
      role === "landlord" ? Boolean(current.tenant_signed_at) : Boolean(current.landlord_signed_at);
    const nextStatus = bothSigned ? "locked" : current.status;

    const colAt = role === "landlord" ? "landlord_signed_at" : "tenant_signed_at";
    const colSig = role === "landlord" ? "landlord_signature" : "tenant_signature";

    const updated = await client.query<DbAgreement>(
      `UPDATE agreements
       SET ${colAt} = NOW(), ${colSig} = $1, status = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING *;`,
      [signature, nextStatus, id]
    );
    return updated.rows[0] || null;
  });
}
```

---

### F-05 — Missing State Lock Allows Tenant to Mutate Deduction Items After Settlement Generation & Partial Signing
- **Severity:** High
- **Confidence:** High
- **Files & Lines:**
  - `src/server/services/services.settlement.ts:172-202, 230-330, 385-423`
  - `src/server/db/repositories/repositories.settlement.ts:231-302`
- **Description:** `respondToDeductions()` (`services.settlement.ts:189`) only blocks responses if `proposal.status === "settled"`. Once `generateSettlementStatement()` creates a `settlements` row (and even after the landlord signs it, while `settlement.status` is `'pending_signatures'`), `proposal.status` remains `'tenant_responded'` (or `'proposed'`). Calling `respondToDeductions()` mutates `deduction_items` rows in place without checking whether a `settlements` row already exists for that `agreement_id` or locking the `settlements` row, and `recordTenantResponses()` (`repositories.settlement.ts:267-296`) leaves `total_deductions_bdt` and `refund_to_tenant_bdt` un-updated on `deduction_proposals`.
- **Why It Matters:** Mutating `deduction_items` after settlement generation (and potentially after landlord sign-off) invalidates the pre-signed `settlements.settlement_hash` and financial breakdown (`retained_by_landlord_bdt`, `refund_to_tenant_bdt`) while keeping `landlord_signed_at` intact. Signing by the tenant would then finalize an inconsistent settlement whose `verifySettlementIntegrity()` check fails with `'mismatch'`.
- **Fix:** Check for an existing settlement inside a transaction in `respondToDeductions()` (blocking updates once a settlement is finalized or already signed by a party, or atomically invalidating unsigned draft settlements and recalculating totals in integer paisa).

```ts
const existingSettlement = await findSettlementByAgreementId(proposal.agreement_id);
if (existingSettlement) {
  if (
    existingSettlement.status === "settled" ||
    existingSettlement.landlord_signed_at ||
    existingSettlement.tenant_signed_at
  ) {
    throw new Error(
      "Cannot modify deduction responses after a settlement statement has been signed or finalized"
    );
  }
}
```

---

### F-06 — Rate Limiter `x-real-ip` Header Spoofing Bypass & Global `"direct-client"` Bucket Collapse
- **Severity:** High
- **Confidence:** High
- **File & Line:** `src/server/lib/lib.rate-limiter.ts:49-73, 127-145`
- **Description:** In `extractClientIp()`, `x-forwarded-for` is gated behind `trustProxy` (`TRUST_PROXY === "true"` or `NODE_ENV === "test"`), but lines 67–70 unconditionally read `req.headers.get("x-real-ip")` regardless of `trustProxy`. When `x-real-ip` is omitted and `trustProxy` is `false`, line 72 returns the static string `"direct-client"` for all callers. Additionally, `rateLimitStore` is an in-process `Map`, so rate limits are not shared across multiple workers or serverless instances.
- **Why It Matters:**
  1. **Bypass:** Even with `TRUST_PROXY=false`, any unauthenticated client can send an arbitrary `X-Real-IP` header value on each request to evade IP throttling on login, signup, forgot-password, password reset, email verification, and agreement signing.
  2. **Global Lockout (DoS):** When `TRUST_PROXY=false` and no reverse proxy injects `x-real-ip`, every legitimate user falls into the single `"direct-client"` bucket, allowing one client to trip HTTP 429 globally across all users on shared endpoints (e.g., `/api/v1/auth/login` or `/api/v1/auth/signup`).
- **Fix:** Gate `x-real-ip` inside the `trustProxy` check, read platform socket/connection IP metadata when available (or `req.ip` / trusted proxy config), and enforce Redis/DB-backed rate limiting in multi-instance production deployments.

```ts
export function extractClientIp(req: NextRequest): string {
  const trustProxy =
    process.env.TRUST_PROXY === "true" || process.env.NODE_ENV === "test";

  if (trustProxy) {
    const forwardedFor = req.headers.get("x-forwarded-for");
    if (forwardedFor) {
      const parts = forwardedFor
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (parts.length > 0) {
        return parts[parts.length - 1];
      }
    }

    const realIp = req.headers.get("x-real-ip")?.trim();
    if (realIp) {
      return realIp;
    }
  }

  return (req as NextRequest & { ip?: string }).ip || "direct-client";
}
```

---

### F-07 — Domainless Fallback Signing Digest & Deterministic Placeholder Wallet Addresses
- **Severity:** High
- **Confidence:** High
- **Files & Lines:**
  - `src/server/services/services.agreement.ts:284-298`
  - `src/server/services/services.auth.ts:88-91`
- **Description:**
  1. In `signAgreementOnline()` (`services.agreement.ts:284-298`), if `getDeploymentManifest()` throws (for example when `contracts.json` is unavailable), the catch block falls back to computing `ethers.solidityPackedKeccak256(["bytes32", "bytes32", "string"], [hexAgreementId, existing.agreement_hash, "SIGN_AGREEMENT"])`, omitting both `chainId` and `verifyingContract` (`AgreementRecord`). This contradicts `AgreementRecord.sol:213-215`, which enforces `block.chainid` and `address(this)`.
  2. In `registerUser()`, `generateInitialWalletAddress()` (`services.auth.ts:88-91`) assigns every new user `0x${sha256(email.toLowerCase()).slice(0,40)}` as their `wallet_address`—a deterministic digest with no private key—leaving users unable to produce valid ECDSA signatures unless a real wallet address is separately bound and proven.
- **Why It Matters:** A signature verified under the domainless fallback digest cannot be replayed/verified on-chain (`AgreementRecord.signAgreement` will reject it as `UnauthorizedSigner`) and weakens cross-chain/cross-deployment replay isolation. Meanwhile, users assigned SHA-256 mock wallet addresses cannot cryptographically sign agreements at all.
- **Fix:** Fail closed when the deployment manifest or domain parameters (`chainId`, `AgreementRecord` address) are unavailable rather than degrading to an undomained digest, and require users to bind a real wallet via signed ownership proof before cryptographic agreement signing.

```ts
const manifest = getDeploymentManifest();
const boundDigest = getAgreementSigningDigest(
  manifest.chainId,
  manifest.contracts.AgreementRecord,
  hexAgreementId,
  existing.agreement_hash
);
```

---

### F-08 — Mainnet Chain-ID Refusal Not Enforced at Application Startup
- **Severity:** Medium
- **Confidence:** High
- **Files & Lines:** `src/server/config/config.env.ts:156-159, 267-311`, `src/instrumentation.ts:9-20` (compare `src/server/blockchain/client.ts:34-40`)
- **Description:** Hard Rule 3 states: *"The app must refuse to start on a mainnet chain id."* While `validateTestnet()` exists in `client.ts:34-40` and `contracts/hardhat.config.ts:15-17`, `config.env.ts:156-159` parses `CHAIN_ID` as an unconstrained number (`z.coerce.number().default(11155111)`) and neither `parseEnv()` nor `src/instrumentation.ts` calls `validateTestnet(env.CHAIN_ID)` on boot.
- **Why It Matters:** If `CHAIN_ID=1` (or another mainnet chain ID) is placed in `.env`, the Next.js server starts normally and serves requests until a blockchain module explicitly invokes `validateTestnet()`.
- **Fix:** Validate `CHAIN_ID` inside `envSchema` / `parseEnv()` against `FORBIDDEN_MAINNET_CHAIN_IDS` so application boot fails immediately on mainnet configuration.

```ts
import { validateTestnet } from "../blockchain/client";

// Inside parseEnv() before returning result.data:
validateTestnet(result.data.CHAIN_ID);
```

---

### F-09 — Development Secret Fallbacks, Empty `CRON_SECRET`, and Hardhat Compromised Default Key
- **Severity:** Medium
- **Confidence:** High
- **Files & Lines:**
  - `src/server/config/config.env.ts:45-68, 273-277`
  - `contracts/hardhat.config.ts:9-11, 41`
  - `.env:16, 22-23, 30, 35-36, 43, 52, 62`
- **Description:**
  1. In `config.env.ts:273-276`, if any Zod env rule fails in non-production, `parseEnv()` catches the failure and returns `envSchema.parse({})`, replacing **all** environment variables—including `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `ENCRYPTION_KEY`—with predictable hardcoded `"dev_..."` strings.
  2. In `contracts/hardhat.config.ts:9-11, 41`, `sepolia.accounts` defaults to `"0x00..."` (`0x00...0001`, a publicly known key) whenever `RELAYER_PRIVATE_KEY` is unset.
  3. On-disk `.env` (correctly listed in `.gitignore:24`) contains live third-party/dev credentials (`DATABASE_URL` `post...`/`npg_...`, `RELAYER_PRIVATE_KEY` `2270...`, `SMTP_PASS` `jzug...`, `IMAGEKIT_PRIVATE_KEY` `priv...`, `JWT_ACCESS_SECRET` `f863...`, `JWT_REFRESH_SECRET` `53b3...`, `ENCRYPTION_KEY` `e18d...`), while `CRON_SECRET=` is empty (`""`) and `DATABASE_URL` ends with `?sslmode=require&channel_binding=require/rent_a_basa` (appending `/rent_a_basa` onto the query parameter value).
- **Why It Matters:** Silent fallback to static keys risks token forgery or decrypting/encrypting PII with public defaults if a non-production staging instance fails validation, and deploying with a default Hardhat/0x01 key exposes relayer gas/authority. Empty `CRON_SECRET` disables cron bearer authentication (`verifyCronBearerSecret` returns `false`).
- **Fix:** Never wipe valid loaded env secrets with `envSchema.parse({})` on partial validation errors; require explicit `RELAYER_PRIVATE_KEY` for non-local Hardhat networks; generate random high-entropy `CRON_SECRET` and rotate any shared credentials before production.

```ts
// contracts/hardhat.config.ts
const SEPOLIA_ACCOUNTS = process.env.RELAYER_PRIVATE_KEY
  ? [process.env.RELAYER_PRIVATE_KEY]
  : [];

// In networks.sepolia:
sepolia: {
  url: SEPOLIA_RPC_URL,
  accounts: SEPOLIA_ACCOUNTS,
  chainId: SEPOLIA_CHAIN_ID,
}
```

---

### F-10 — Unauthenticated `GET /api/v1/reviews` Exposes Party Names, Linked Properties, and Unvalidated `targetId`
- **Severity:** Medium
- **Confidence:** High
- **Files & Lines:** `src/app/api/v1/reviews/route.ts:37-63`, `src/server/db/repositories/repositories.review.ts:133-158`
- **Description:** `GET /api/v1/reviews?targetId=...` does not call `authenticateRequest(req)`. Unauthenticated callers can query any user UUID and receive `ReviewWithParties[]` records containing `reviewer_name`, `target_name`, `listing_title`, `agreement_id`, `reviewer_id`, `rating`, `review_text`, and `reply_text`. Additionally, `targetId` is not validated as a UUID before querying PostgreSQL.
- **Why It Matters:** Enables unauthenticated enumeration/scraping of landlord/tenant identities, tenancy history links (`agreement_id` + `listing_title`), and full review commentary, while invalid UUID strings cause unhandled PostgreSQL `22P02` errors (HTTP 500).
- **Fix:** Require authentication via `authenticateRequest(req)`, validate `targetId` as a UUID, and omit unnecessary internal identifiers (`agreement_id`, `reviewer_id`) from public/aggregate review summaries if not required by the UI.

```ts
const targetIdSchema = z.string().uuid("Invalid targetId UUID format");

export async function GET(req: NextRequest) {
  const authUser = await authenticateRequest(req);
  if (!authUser) {
    return apiUnauthorized("Authentication required to view user reviews");
  }

  const { searchParams } = new URL(req.url);
  const parsedId = targetIdSchema.safeParse(searchParams.get("targetId"));
  if (!parsedId.success) {
    return apiBadRequest("Query parameter 'targetId' must be a valid UUID");
  }
  // ...
}
```

---

### F-11 — Overly Permissive Community Join Gate & Public Street Address Exposure
- **Severity:** Medium
- **Confidence:** High
- **Files & Lines:**
  - `src/server/services/services.community.ts:89-124`
  - `src/app/api/v1/communities/route.ts:30-50`
  - `src/app/api/v1/communities/[id]/route.ts:22-48`
- **Description:**
  1. `joinCommunity()` (`services.community.ts:103-112`) authorizes a non-admin user to join *any* building community as long as `agreements.some(ag => ag.status === "locked" || ag.status === "completed")` across all agreements in the database—without verifying any link between the user's tenancy/property/invitation and the target `communityId`.
  2. `GET /api/v1/communities` and `GET /api/v1/communities/[id]` require no authentication and return full `communities` rows including exact `address` and `admin_id`.
- **Why It Matters:** Any user who has completed or locked a single agreement anywhere on the platform can join arbitrary apartment building communities, read internal resident chat messages (`GET /api/v1/channels/[id]/messages`), and access internal building notices (`GET /api/v1/communities/[id]/notices`), breaking tenant-building isolation.
- **Fix:** Require authentication on community discovery/overview if exact street addresses are restricted, and tie `joinCommunity()` to an explicit building-scoped invitation, admin approval, or agreement linked to a listing/property belonging to that community.

```ts
// Example membership check requiring community-scoped invite or building-admin approval
const hasCommunityTenancy = await hasVerifiedTenancyInCommunity(userId, communityId);
if (!hasCommunityTenancy) {
  throw new Error("Unauthorized: Verified residency or invitation for this building is required");
}
```

---

### F-12 — Direct Trust of `X-Forwarded-For` Header in Audit Logging Causes IP Spoofing and Post-Commit HTTP 500 Failures
- **Severity:** Medium
- **Confidence:** High
- **Files & Lines:**
  - `src/app/api/v1/agreements/route.ts:95-96`
  - `src/app/api/v1/agreements/[id]/route.ts:99-100`
  - `src/app/api/v1/deduction-proposals/[id]/respond/route.ts:53-56`
  - `src/app/api/v1/reviews/route.ts:87-90`
  - `src/app/api/v1/reviews/[id]/reply/route.ts:54-57`
  - `src/app/api/v1/reviews/[id]/revoke/route.ts:53-56`
  - `src/app/api/v1/settlements/[id]/sign/route.ts:42-45`
  - `src/app/api/v1/agreements/[id]/settlement/generate/route.ts:43-46`
  - `src/app/api/v1/communities/route.ts:74-77`
  - `src/server/migrations/migrations.001_initial_schema.sql:61`
- **Description:** These 9 route handlers bypass `extractClientIp(req)` and read `req.headers.get("x-forwarded-for")` directly. Seven of them (`deduction-proposals/[id]/respond`, `reviews`, `reviews/[id]/reply`, `reviews/[id]/revoke`, `settlements/[id]/sign`, `settlement/generate`, `communities`) pass the full raw header string—without splitting or length clamping—to `recordAuditLog()`, whose `audit_logs.ip_address` column is `VARCHAR(45)`.
- **Why It Matters:**
  1. Clients can spoof arbitrary audit-trail IP addresses when not behind a stripping proxy.
  2. Supplying an `X-Forwarded-For` header longer than 45 characters causes PostgreSQL `value too long for type character varying(45)` **after** the business mutation has already committed (outside any DB transaction), returning HTTP 500 while silently dropping the mandatory audit log entry.
- **Fix:** Replace all manual header parsing with `extractClientIp(req)` and enforce length/IP-format clamping inside `recordAuditLog()`.

```ts
const ipAddress = extractClientIp(req).slice(0, 45);
```

---

### F-13 — Unilateral Agreement Confirmation, Unchecked `propertyId` Ownership, and Missing Audit Log
- **Severity:** Medium
- **Confidence:** High
- **Files & Lines:**
  - `src/server/services/services.agreement.ts:52-93, 194-217`
  - `src/server/db/repositories/repositories.agreement.ts:203-215`
- **Description:**
  1. `confirmAgreement()` allows *either* participant (`landlord_id` or `tenant_id`) to unilaterally move a `'draft'` agreement directly to `'confirmed'` without recording a confirmation timestamp/user, without emitting an `audit_logs` entry, and using `updateAgreementStatus()` which lacks a `WHERE status IN (...)` guard in SQL.
  2. `initiateAgreementDraft()` does not verify that an optional `propertyId` exists, is active, or is owned by `landlordId`.
- **Why It Matters:** Either party can unilaterally advance terms to `'confirmed'` without mutual confirmation or audit trail accountability, and drafts can reference listings owned by unrelated landlords.
- **Fix:** Validate `propertyId` ownership (`listing.author_id === validated.landlordId`), require counterparty or mutual confirmation before transitioning to `'confirmed'`, enforce state preconditions in SQL, and log `AGREEMENT_CONFIRMED` in `audit_logs`.

```ts
if (validated.propertyId) {
  const listing = await findListingById(validated.propertyId);
  if (!listing || listing.author_id !== validated.landlordId) {
    throw new Error("Unauthorized: propertyId does not belong to the designated landlord");
  }
}
```

---

### F-14 — Non-Production PostgreSQL TLS Disables Certificate Verification on Remote SSL Connections
- **Severity:** Medium
- **Confidence:** High
- **File & Line:** `src/server/db/db.client.ts:29-38`
- **Description:** `createPool()` sets `rejectUnauthorized: isProduction ? !allowInsecureTls : false` whenever `DATABASE_URL` includes `sslmode=require`.
- **Why It Matters:** Because `.env` uses a remote cloud PostgreSQL host (`sslmode=require`) with `NODE_ENV=development`, certificate verification is disabled (`rejectUnauthorized: false`), exposing database credentials and encrypted/sensitive PII queries in staging or local-to-cloud development to TLS interception/MITM.
- **Fix:** Default `rejectUnauthorized` to `!allowInsecureTls` regardless of `NODE_ENV` whenever `isSsl` is enabled (and use `DB_CA_CERT` or system CA trust for managed Postgres providers).

```ts
const sslOption = isSsl
  ? {
      rejectUnauthorized: !allowInsecureTls,
      ca: process.env.DB_CA_CERT,
    }
  : undefined;
```

---

### F-15 — Missing UUID Validation Across Dynamic Route Parameters Triggers 500 Database Errors
- **Severity:** Low
- **Confidence:** High
- **Files & Lines:** `src/app/api/v1/agreements/[id]/route.ts:40-44`, `agreements/[id]/confirm/route.ts:31-35`, `agreements/[id]/sign/route.ts:65-68`, `agreements/[id]/verify/route.ts:33-36`, `listings/[id]/route.ts:25-29`, `condition-logs/[id]/verify/route.ts:34-37`, `settlements/[id]/verify/route.ts:38-41`, `settlements/[id]/sign/route.ts:37-40`, `deduction-proposals/[id]/respond/route.ts:38-41`, `communities/[id]/route.ts:27-30`, `src/server/lib/lib.response.ts:212-220`
- **Description:** Multiple dynamic `[id]` route handlers check `if (!id)` without verifying UUID syntax before querying PostgreSQL `UUID` columns. Non-UUID inputs trigger Postgres error `22P02` (`invalid input syntax for type uuid`), returning HTTP 500 (and leaking raw driver details when `NODE_ENV` is `development`/`test` via `apiInternalError`).
- **Why It Matters:** Produces noisy 500 errors, leaks database driver semantics in non-production environments, and degrades API input-validation consistency.
- **Fix:** Validate dynamic route IDs with a shared `z.string().uuid()` helper and return HTTP 400 (`apiBadRequest`).

```ts
const uuidSchema = z.string().uuid();
const parsed = uuidSchema.safeParse(id);
if (!parsed.success) {
  return apiBadRequest("Invalid UUID parameter format");
}
```

---

### F-16 — Null-Expiry Clause in Verification Token Lookup & Missing CSP/HSTS Security Headers
- **Severity:** Low
- **Confidence:** High
- **Files & Lines:** `src/server/db/repositories/repositories.user.ts:222-238`, `next.config.ts:19-31`, `src/app/api/v1/auth/verify-email/route.ts:34-109`, `src/app/api/v1/auth/reset-password/route.ts:28-83`
- **Description:**
  1. `findUserByVerificationToken()` (`repositories.user.ts:234`) checks `AND (email_verification_expires_at IS NULL OR email_verification_expires_at > NOW())`, allowing tokens with `NULL` expiration to remain valid indefinitely (unlike `findUserByPasswordResetToken()` at line 297).
  2. `next.config.ts:19-31` configures `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`, but omits `Content-Security-Policy` and `Strict-Transport-Security` (in production). Notably, `/api/v1/auth/reset-password` GET renders an inline `<script>` block without a nonce or CSP.
- **Why It Matters:** Null-expiry tolerance weakens token lifetime enforcement if a legacy row lacks an expiry timestamp, and lacking CSP/HSTS reduces defense-in-depth against XSS and transport downgrade on authentication HTML pages.
- **Fix:** Require `email_verification_expires_at > NOW()` strictly in SQL and add `Content-Security-Policy` and `Strict-Transport-Security` headers for production responses.

```sql
AND email_verification_expires_at > NOW()
```

---

### F-17 — `payments.status_check` Cron Query References Non-Existent `'pending'` Status
- **Severity:** Low
- **Confidence:** High
- **Files & Lines:** `src/server/services/services.job.ts:47-57`, `src/server/migrations/migrations.005_payments_schema.sql:28-34`
- **Description:** In `executeJob()`, the `"payments.status_check"` branch runs `UPDATE payments SET status = 'overdue', updated_at = NOW() WHERE status = 'pending' AND due_date < CURRENT_DATE;`. However, `migrations.005:28-34` constrains `payments.status` to `'upcoming' | 'pending_confirmation' | 'confirmed' | 'overdue' | 'disputed'`—`'pending'` does not exist in the schema.
- **Why It Matters:** Scheduled overdue rent detection silently updates zero rows, causing overdue rental payments and downstream overdue reminders (`services.reminder.ts:75`) to stop functioning.
- **Fix:** Query `status = 'upcoming'` in `"payments.status_check"`.

```sql
UPDATE payments
SET status = 'overdue', updated_at = NOW()
WHERE status = 'upcoming' AND due_date < CURRENT_DATE;
```

---

### F-18 — Floating-Point BDT Arithmetic in Rent Increment Calculation & Settlement Hash Re-Computation
- **Severity:** Low
- **Confidence:** High
- **Files & Lines:**
  - `src/server/lib/lib.rent-schedule.ts:69-78`
  - `src/server/services/services.settlement.ts:397-412`
  - `src/server/db/repositories/repositories.settlement.ts:51-56, 267-278`
- **Description:** While PostgreSQL uses `NUMERIC(12,2)`, `calculateRentForMonth()` computes `(baseRent * incrementPolicy.percentage) / 100` in IEEE-754 floats before rounding, and `repositories.settlement.ts:267-278` plus `verifySettlementIntegrity()` (`services.settlement.ts:400-408`) use `parseFloat(...)` on `NUMERIC(12,2)` strings instead of integer Paisa math.
- **Why It Matters:** Binary floating-point rounding drift (`0.1 + 0.2`) can introduce subtle discrepancy risk in percentage rent increments or settlement hash canonicalization edge cases, conflicting with the project's deterministic money-math standard.
- **Fix:** Perform intermediate calculations strictly in integer Paisa (`Math.round(Number(val) * 100)`) and convert back via `paisa / 100` or string formatting.

```ts
const basePaisa = Math.round(baseRent * 100);
const incrementPaisa = Math.round((basePaisa * incrementPolicy.percentage) / 100);
const cappedPaisa =
  incrementPolicy.maxCapBdt !== undefined
    ? Math.min(incrementPaisa, Math.round(incrementPolicy.maxCapBdt * 100))
    : incrementPaisa;
return Math.round((basePaisa + cycles * cappedPaisa) / 100);
```

---

### F-19 — Relayer-Recorded Payment Counterparty Default & Unpinned Caret Dependency Ranges
- **Severity:** Low
- **Confidence:** High
- **Files & Lines:**
  - `contracts/contracts/PaymentRecord.sol:335-346`
  - `package.json:19-54`
  - `contracts/package.json:17-24`
- **Description:**
  1. In `PaymentRecord.sol:335-346`, `_getCounterparty()` falls back to `entry.payeeWallet` whenever `entry.recordedBy` is neither `payerWallet` nor `payeeWallet` (which occurs whenever the trusted `relayer` or `owner` calls `recordPayment`).
  2. Both `package.json` and `contracts/package.json` use caret ranges (`^`) for security-critical packages (`ethers`, `jose`, `pg`, `bcryptjs`, `nodemailer`, `zod`, `@openzeppelin/contracts`, `hardhat`) rather than exact pinned versions.
- **Why It Matters:** For relayer-submitted `DepositRefund` entries or landlord-initiated entries submitted via relayer, `_getCounterparty()` always designates `payeeWallet` as the confirming party, even if `payeeWallet` initiated the action off-chain. Unpinned caret ranges allow unintended minor/patch updates during fresh installs unless strictly locked via lockfile enforcement (`npm ci`).
- **Fix:** Pass an explicit `confirmingParty` (or require payer/payee signature in `recordPayment` when relayed) in `PaymentRecord.sol`, and pin exact dependency versions in `package.json` and `contracts/package.json`.

---

## 4. Limitations (What Was Not Reviewed)

1. **Frontend UI & Client Components:** Pages and client components under `src/app/` (outside `src/app/api/v1/**`) were not audited for DOM XSS, client-side state handling, or UI disclaimer placement.
2. **Remaining Unread Sub-Routes / Tests / Lockfiles:** A subset of auxiliary files (such as `src/server/tests/**`, `package-lock.json`, and individual sub-routes not separately flagged above) were not inspected line-by-line due to read-only static scope; only code directly read in this audit is reported as verified fact.
3. **Runtime, Network & Database State Verification:** Per audit rules, the application, automated test suite, Solidity tests (`contracts:coverage`), Slither static analyzer, `npm audit`, live PostgreSQL triggers, and deployed Sepolia contracts were not executed or probed over the network.
4. **Infrastructure / Reverse Proxy:** Production reverse proxy, TLS termination, DNS, ImageKit account policies, and SMTP provider settings cannot be inferred from repository source alone.

---

## 5. Top 5 Priority Fixes

1. **Fix Relayer Infinite Recursion (`F-01`):** Replace recursive `getValidatedRelayer()` call with `getRelayerWallet()` in `src/server/blockchain/services.relayer.ts` and enforce startup mainnet refusal (`F-08`) in `src/server/config/config.env.ts`.
2. **Harden Database Immutability & Concurrency (`F-03`, `F-04`, `F-05`):** Ship a SQL migration fixing `IS DISTINCT FROM`, status rollbacks, `DELETE` guards, `condition_photos`/`deduction_items`/`audit_logs` triggers; wrap `recordSignature()` in `SELECT ... FOR UPDATE`; and block `respondToDeductions()` once a settlement is signed/finalized.
3. **Close Auth & Audit-IP Gaps (`F-02`, `F-06`, `F-12`):** Switch `/api/v1/auth/me` to `authenticateRequest(req)`, gate `x-real-ip` behind `TRUST_PROXY` in `extractClientIp()`, and migrate all remaining route audit loggers to `extractClientIp(req).slice(0, 45)`.
4. **Enforce Domain-Separated Signatures & Real Wallet Binding (`F-07`):** Remove the domainless fallback signing digest in `services.agreement.ts` and require signed wallet ownership verification rather than deterministic SHA-256 placeholder addresses.
5. **Lock Down Review & Community Access Controls (`F-10`, `F-11`, `F-13`):** Authenticate `GET /api/v1/reviews` with UUID validation, restrict `joinCommunity()` to building-scoped verified tenancies/invites, verify `propertyId` ownership in `initiateAgreementDraft()`, and require mutual/logged confirmation.
