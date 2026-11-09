# 02 --- Requirements and Acceptance Criteria

Items marked **OWNER DECISION** must not be implemented by guessing.

## 1. Functional requirements

### FR-01: Authentication, roles and profiles

-   Register and log in with email + password (phone OTP is an OWNER
    DECISION; no SMS provider is assumed).
-   Roles: tenant, landlord, admin. Enforce RBAC on every API route.
-   JWT sessions with expiry; refresh strategy documented.
-   Profile fields seen in the mockup: name, role, phone, email, current
    address, landlord/community link, "Verified" badge.
-   "Verified" status is set only by an approved method (**OWNER
    DECISION**: manual admin review of uploaded ID, or a provider). Do not
    fake verification.
-   Onboarding shows the mandatory disclaimer; acceptance is stored with
    timestamp and version.

### FR-02: Rental listings

-   Landlords create, edit, pause and delete listings: title, area,
    address, type (Flat / Room / Duplex / Sublet), bedrooms, bathrooms,
    sqft, monthly rent, deposit, amenities (Lift, Parking, Generator,
    Gas supply, Furnished), available-from date, photos, terms.
-   Tenants may also post **tenant requests** (desired area, budget,
    type, move-in date).
-   "Verified" listing badge requires an admin-approved process
    (**OWNER DECISION** on criteria).
-   Photos are validated (type, size), stored off-chain and hashed.

### FR-03: Search and applications

-   Navigation follows `09-UI-DESIGN-SPEC.md` §2 (unified nav).
-   Listing grid with search by area/keyword, filters (location, rent
    range, type, bedrooms, bathrooms, amenities, available-from,
    verified only), sort (newest, rent low→high, high→low) and
    pagination, matching the Listings mockup.
-   Save/unsave listings (heart icon).
-   Tenants apply to a listing; landlords view applicants, shortlist,
    accept or decline; status changes notify both sides.
-   Accepting an applicant can start an agreement draft pre-filled with
    both parties and the property.

### FR-04: Agreement record

-   Six-section form per the Agreement mockup: Parties, Property, Term
    and rent, Rent increment, Utilities and house rules, Conditions.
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

-   User and listing moderation, verification review, template
    management (versioned), audit log view, AI job log view.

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
