# 02 --- Requirements and Acceptance Criteria

Items marked **OWNER DECISION** must not be implemented by guessing.

## 1. Functional requirements

### FR-01: Authentication, roles, profiles, and verification

-   Register and log in with email + password (phone OTP is an OWNER
    DECISION; no SMS provider is assumed).
-   Roles: tenant, landlord, admin. Enforce RBAC on every API route.
-   JWT sessions with expiry; refresh strategy documented.
-   Profile fields seen in the mockup: name, role, phone, email, current
    address, landlord/community link, "Verified" badge.
-   **Email Verification (Mandatory Application Access Gate)**:
    - Upon registration, an email verification token or secure OTP is dispatched to the user's email address via SMTP.
    - New accounts start in unverified status (`email_verified = false`).
    - **Gate**: Only users with verified email (`email_verified = true`) can use the application. Any attempt by an unverified user to access authenticated application features is rejected with `403 Forbidden` (`EMAIL_VERIFICATION_REQUIRED`).
    - Dedicated verification endpoints: `GET/POST /api/v1/auth/verify-email` (supports 6-digit code and 1-click link) and `POST /api/v1/auth/resend-verification` (rate-limited).
    - **Daily Unverified Account Cleanup**: Accounts that remain email-unverified past the configured retention period (`UNVERIFIED_ACCOUNT_RETENTION_HOURS`, default 24 hours) are automatically purged daily via the background scheduler (`users.cleanup_unverified` job / `POST /api/v1/jobs/cleanup-unverified`).
-   **Password Reset (Forgot Password)**:
    - Users may request a password reset (`POST /api/v1/auth/forgot-password`, rate-limited, anti-enumeration). Dispatches an email with a single-use 6-digit code and 1-click reset link (SHA-256 hashed at rest, 15-minute TTL).
    - Reset completion (`GET/POST /api/v1/auth/reset-password`) enforces the strong password policy, clears the reset token, and revokes all active refresh sessions.
-   **National Identity (NID) Verification (Mandatory Marketplace Gate)**:
    - User submits Bangladeshi National Identity Card details: NID number, full legal name, date of birth, and front/back photos of the NID card (`POST /api/v1/auth/verify-nid`).
    - Lifecycle states: `none` (unsubmitted), `pending` (submitted, awaiting admin review), `verified` (approved by admin), `rejected` (rejected with feedback).
    - Security & Privacy: NID number is encrypted at rest (AES-256 / `pgcrypto`). NID document photos are stored off-chain in private storage, accessible only to authorized administrators via short-lived signed URLs. **Zero NID data is placed on-chain (Hard Rule 2)**.
    - Status check endpoint: `GET /api/v1/auth/verification-status`.
-   Onboarding shows the mandatory disclaimer; acceptance is stored with
    timestamp and version.

### FR-02: Rental listings

-   Landlords create, edit, pause and delete listings: title, area,
    address, type (Flat / Room / Duplex / Sublet), bedrooms, bathrooms,
    sqft, monthly rent, deposit, amenities (Lift, Parking, Generator,
    Gas supply, Furnished), available-from date, photos, terms.
-   **NID Verification Gate for Landlords**: Only NID-verified landlords (`nid_verified = true` and `nid_verification_status = 'verified'`) can create, publish, edit, or activate listings (`POST /api/v1/listings`). Unverified landlords are blocked with `403 Forbidden` (`NID_VERIFICATION_REQUIRED`).
-   Tenants may also post **tenant requests** (desired area, budget,
    type, move-in date); posting requests requires NID-verified status.
-   "Verified" listing badge requires an admin-approved process
    (confirms landlord NID and property ownership/authority).
-   Photos are validated (type, size), stored off-chain and hashed.

### FR-03: Search and applications

-   Navigation follows `09-UI-DESIGN-SPEC.md` §2 (unified nav).
-   Listing grid with search by area/keyword, filters (location, rent
    range, type, bedrooms, bathrooms, amenities, available-from,
    verified only), sort (newest, rent low→high, high→low) and
    pagination, matching the Listings mockup.
-   Save/unsave listings (heart icon).
-   **NID Verification Gate for Tenants**: Only NID-verified tenants (`nid_verified = true`) can apply to listings or take rent (`POST /api/v1/listings/:id/apply`). Unverified tenants are blocked with `403 Forbidden` (`NID_VERIFICATION_REQUIRED`).
-   Landlords view applicants, shortlist, accept or decline; status changes notify both sides.
-   Accepting an applicant can start an agreement draft pre-filled with
    both parties and the property.

### FR-04: Agreement record

-   Six-section form per the Agreement mockup: Parties, Property, Term
    and rent, Rent increment, Utilities and house rules, Conditions.
-   **NID Verification Gate for Tenancy Agreements**: Both landlord and tenant MUST have verified NID status (`nid_verified = true`) to initiate (`POST /api/v1/agreements`), modify, confirm, or digitally sign an agreement.
-   Live summary card (rent, deposit, term, rent increase, notice,
    condition count) and a plain-language rent-increment preview.
-   Autosave draft; both parties can view; edits by either party reset
    confirmations.
-   Upload an existing agreement (PDF/image) for AI extraction
    (FR-05); manual entry always available.
-   "Finalize and lock": both parties sign; terms become immutable;
    version history is retained; amendments create a new linked
    agreement version, never an edit.

### FR-05: AI term extraction and manual verification

-   Extract fields from Bangla or English uploads into a typed JSON
    schema with a per-field confidence and source snippet/page.
-   Low-confidence or missing fields are highlighted and must be
    confirmed or corrected by a human.
-   Never silently fill a missing field. Unknown stays unknown.
-   Both parties confirm the final terms before contract generation.

### FR-06: AI smart-contract generation

-   Templates only: fixed-term tenancy, deposit tracking, rent schedule
    (maintained by the dev team, audited, versioned).
-   AI maps confirmed terms to template parameters; output validated
    against the template's JSON schema; rejected if invalid.
-   Plain-language preview in Bangla or English of what the contract
    records and does.
-   Automated checks before deployment: schema validation, static
    analysis, automated tests.
-   Simulation of scenarios (missed rent payment, early move-out).
-   Deployment only after both parties sign. Any uncertain term is
    highlighted.

### FR-07: Blockchain recording

-   On-chain: agreement hash, party confirmations, rent and deposit
    status events, deduction decisions, final sign-off.
-   Off-chain: photos, documents, names, phones, addresses and other
    personal data; only hashes recorded.
-   Platform-managed wallets so signing feels like confirming a form.
-   Each recorded event stores tx hash, block number, network and
    status in the database; failures are retried and visible.
-   Verification endpoint/page recomputes hashes and compares with
    chain state.

### FR-08: Move-in condition log

-   Room-by-room entries (e.g. Living room, Kitchen, Bathroom) with
    photos, notes and item ratings (e.g. "Sink tap: minor drip").
-   Photos carry server-side upload timestamp and SHA-256 hash.
-   Statuses per room: Pending / Signed; whole log becomes locked after
    both parties confirm; hash anchored on-chain.
-   Display the record fingerprint (shortened hash) as in the Landing
    mockup.

### FR-09: Rent and utility payment log

-   Schedule generated from the agreement (including rent-increment
    rules).
-   Parties **record** payments: amount, date, method (Bank transfer,
    bKash, Cash with receipt), reference, optional receipt photo.
    The other party confirms receipt.
-   Status per month: Paid / Paid late / Upcoming / Overdue; late fee
    computed from agreement rule.
-   Utility bills with bill-splitting for shared flats (equal or custom
    shares).
-   No payment gateway is integrated unless the owner chooses one
    (**OWNER DECISION**). The platform does not move money.

### FR-10: Maintenance requests

-   Tenant creates request with description and photos; status Open /
    In Progress / Resolved; comments; timestamps; both parties notified.

### FR-11: Move-out comparison

-   Move-out photos are captured per room and compared against the
    move-in log.
-   AI suggests differences per room with confidence and references to
    both photos; humans accept, edit or discard each suggestion.
-   AI output is never presented as a finding of fact.

### FR-12: Deposit deduction workflow

-   Landlord proposes deduction items: description, amount, linked
    evidence. Total cannot exceed the deposit.
-   Tenant responds per item: Accept / Dispute (with comment/evidence).
-   Items can be revised; every change is versioned.
-   Final outcome signed by both parties and recorded on-chain.
-   Unresolved items are flagged "Disputed" in the final record; the
    platform does not decide them.

### FR-13: Reminders

-   Automated reminders for rent due, renewal, notice deadlines,
    pending signatures/confirmations; lead times configurable.
-   Each reminder is sent once per target date and logged.

### FR-14: Dispute timeline export

-   Server-side PDF with chronological events: agreement, signatures,
    condition logs, payments, maintenance, move-out, deductions.
-   Includes an **Integrity Verification Status** per anchored item
    (Verified / Mismatch / Not anchored / Chain unavailable).
-   Contains the legal disclaimer and generation timestamp.

### FR-15: Admin

-   User and listing moderation, NID verification review queue (`GET /api/v1/admin/verifications`, `POST /api/v1/admin/verifications/:id/review`), template
    management (versioned), audit log view, background job monitoring.

### FR-16: Community (in scope, built last)

-   Per-building space: member count, channels (Notices, General,
    Maintenance, Events), building rules, chat messages, notice board
    with category (General / Urgent / Event) and pin; posting notices
    is admin-only.
-   Not in the proposal text, but it is a designed screen and part of
    the design repository's module list, so it is in scope. Build it
    after the core tenancy flow. Never put chat content on-chain.
-   The portal page also mentions "dispute mediation resources" and
    "landlord peer reviews". Neither is designed or specified.
    **OWNER DECISION D14**: peer reviews of named people raise
    moderation and defamation risk and need rules (who can review,
    evidence of a real tenancy, reporting, takedown). Do not build
    them without an answer.
-   Moderation basics for chat and notices: report button, admin
    removal, soft delete, rate limit.

### FR-17: Language

-   UI and generated plain-language explanations in Bangla and English.
    Bangla must render correctly (Unicode, suitable font).

## 2. Non-functional requirements

-   **Performance**: usable on low-end Android browsers; first listing
    page lightweight; images resized/thumbnailed; pagination.
-   **Accessibility**: keyboard navigation, labelled inputs, sufficient
    contrast, no colour-only status.
-   **Reliability**: chain or AI outage must not block basic tenancy
    management; queue and retry, show clear status.
-   **Auditability**: every state change on agreements, logs, payments
    and deductions writes an audit entry.
-   **Privacy**: see `11-SECURITY-PRIVACY-COMPLIANCE.md`.
-   **Idempotency**: repeated requests or retried jobs never duplicate
    payments, events, notifications or chain transactions.

## 3. Acceptance criteria

1.  A tenant and landlord can complete the full journey on the test
    network: list → apply → shortlist → agreement → sign → contract
    deployed → move-in log confirmed → 3 rent records → maintenance
    request resolved → move-out → deduction response → signed
    settlement → PDF export.
2.  Editing a locked agreement is impossible via UI and API.
3.  Modifying any stored photo or agreement byte causes the integrity
    check to report **Mismatch**.
4.  No query of chain data returns any name, phone, email, address or
    photo content (automated test scans events and calldata).
5.  AI output that fails schema validation is rejected and never reaches
    a contract.
6.  Low-confidence extracted fields are visibly flagged and block
    finalization until confirmed.
7.  A contract cannot be deployed before both parties sign.
8.  The platform exposes no money-moving function or UI.
9.  Reminders are not duplicated when jobs rerun.
10. Role checks: a tenant cannot read another tenancy; a landlord cannot
    edit the tenant's confirmation; verified by tests.
11. PDF export shows correct integrity status for verified, tampered and
    chain-offline cases.
12. All user-facing AI content is labelled as an AI suggestion.
13. Onboarding disclaimer must be accepted before using the platform.
14. All tests in `13-TESTING.md` pass.
15. Unverified email users cannot access authenticated application features; unauthorized requests return HTTP 403 Forbidden (`EMAIL_VERIFICATION_REQUIRED`).
16. Unverified NID landlords cannot create, edit, or publish property listings; listing submission returns HTTP 403 Forbidden (`NID_VERIFICATION_REQUIRED`).
17. Unverified NID tenants cannot submit rental applications or participate in rental agreements; application or draft initiation returns HTTP 403 Forbidden (`NID_VERIFICATION_REQUIRED`).
18. Personal NID numbers, document photographs, and identity verification notes are stored encrypted off-chain and strictly excluded from blockchain transactions, calldata, and events (Hard Rule 2).
