# 11 --- Security, Privacy and Compliance

## 1. Mandatory disclaimer (proposal §9)

Shown at onboarding; acceptance (version + timestamp) required before
use; reachable later from the footer and repeated on contract preview,
settlement and PDF export:

> Rent_A_Basa is a records and evidence tool. It does not provide legal
> advice. A smart contract or blockchain record does not replace a
> registered rental agreement or the advice of a qualified legal
> professional. The platform does not hold or transfer money; rent and
> deposits are only recorded. All blockchain activity uses test or
> private networks. AI-generated outputs — extracted terms, contracts
> and photo comparisons — are suggestions that you must review and
> confirm. Personal data is never written to the blockchain.

Offer the text in Bangla and English. The owner or counsel should review
the Bangla wording. **Do not claim** specific Bangladeshi legal effects
(registration, stamp duty, evidentiary status). If the owner wants such
statements, they must come with a legal-review source.

## 2. Threat model highlights

| Threat | Mitigation |
|---|---|
| Account takeover | Strong password policy, hashing (argon2id or bcrypt with sound cost), login rate limiting, lockout/backoff, session expiry and revocation, optional 2FA later |
| Broken access control | Ownership checks on every tenancy/agreement/log/payment/deduction route; deny by default; tests per role |
| Tampering with records after lock | DB triggers, no update path, hash anchoring, audit log |
| Fake or edited photos | Server-side upload time and SHA-256; EXIF stored but never trusted; AI/UI never claims authenticity beyond "unchanged since upload" |
| Prompt injection via uploads | See AI guardrails; model outputs cannot trigger actions |
| Wallet key theft | Encrypted at rest, key from secret manager, no logging, least-privilege relayer, test networks only |
| Malicious uploads | Type sniffing, size limits, re-encode images, strip active content from PDFs, virus-scan if available, store outside web root |
| SSRF / injection / XSS / CSRF | Parameterised queries, output encoding, CSP, SameSite cookies or CSRF tokens, no user-controlled fetch URLs |
| Data leak via chain | No personal data on-chain; automated scan test |
| Replay of signatures | EIP-712 domain with chain id and contract, per-signature nonce |
| Denial of service / cost abuse | Rate limits, AI quotas, request size limits, queue bounds |
| Social engineering of deductions | Evidence required, both parties' responses recorded, no automatic outcomes |

## 3. Authentication and sessions

-   JWT access tokens (short life) + refresh tokens (rotating, stored
    hashed, revocable) delivered via httpOnly secure cookies where
    feasible. Include role and user id only.
-   **Email Verification Gate**: All newly registered users must verify their
    email address via a secure token or OTP before accessing protected
    application features. Unverified email accounts are blocked by auth middleware.
-   **National Identity (NID) Verification Gate**: Landlords must be NID-verified
    to list properties; tenants must be NID-verified to apply or rent. NID numbers
    must be encrypted at rest in PostgreSQL (`BYTEA` with AES-256 / `pgcrypto`).
    NID card photos must be stored in private storage, never exposed publicly, and
    accessible to admins only via expiring signed URLs.
-   **Hard Rule 2 (No Personal Data On-Chain)**: Under no circumstances may any NID
    number, verification document, full legal name, phone, or email be included in
    smart contract storage, events, calldata, or hashes.
-   Re-authentication (password) for signing, deduction sign-off and
    deleting an account.
-   RBAC middleware plus resource-level policy functions; admin actions
    audited.

## 4. Privacy and data handling

-   Data minimisation: collect only fields needed. Phone/email visible
    to the counterparty only after an application is accepted or an
    agreement draft is shared.
-   Personal data stays off-chain and out of logs, URLs, analytics and
    AI prompts unless required for the task.
-   ID documents (if the owner adopts document verification) are stored
    encrypted, visible only to authorised admins, and deleted after the
    review period defined by the owner.
-   Retention and deletion: define with the owner. Anchored hashes cannot
    be erased from a chain; document this honestly, and note that
    deleting off-chain data makes the hash unverifiable but reveals
    nothing. Account deletion anonymises profile data while retaining
    the tenancy evidence required by the counterparty (policy needs
    owner/legal confirmation).
-   Bangladesh data-protection and e-commerce rules: **not assumed**.
    Before any real-user launch, the owner must obtain legal review of
    applicable law. Record the outcome in `docs/compliance-notes.md`.
-   Third-party processors (AI provider, storage, email): list in a
    privacy page with data sent and purpose.

## 5. Secrets

-   `.env` never committed; `.env.example` placeholders only; secret
    scanning in CI (e.g. gitleaks).
-   Rotate JWT secret, DB password, wallet-encryption key (versioned),
    relayer key, AI key, SMTP password on a documented schedule and
    after any suspected leak.
-   Logs and error reports must redact tokens, keys, passwords, email
    bodies and uploaded content.

## 6. Application hardening checklist

-   HTTPS/HSTS, `Content-Security-Policy`, `X-Content-Type-Options`,
    `Referrer-Policy`, frame protections, CORS allow-list.
-   Input validation with schemas on all endpoints; output encoding.
-   Dependency audit (`npm audit`), lockfiles, pinned versions, Dependabot-style
    updates; Solidity compiler and tooling pinned.
-   File access via short-lived signed URLs after authorisation.
-   Uniform error messages for auth failures; no user enumeration.
-   Audit log for agreement, log, payment, deduction, admin and export
    actions; append-only.

## 7. Operations runbook outline (`docs/runbook.md`)

Daily: job queue lag, failed chain events, failed notifications,
AI error rate. Weekly: backup verification, dependency alerts. Incident
playbooks: key leak (rotate, re-encrypt wallets, notify), chain
unavailable (queue and communicate), mismatch report (preserve evidence,
snapshot DB/files, do not "fix" data), data-subject request.
