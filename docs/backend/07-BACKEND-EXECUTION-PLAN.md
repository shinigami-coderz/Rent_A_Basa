# 07 — Backend Execution Plan

## 1. Overview and Phasing Strategy

This execution plan defines the build sequence for the Next.js backend of Rent_A_Basa. It is strictly coordinated with the [Blockchain Execution Plan](../blockchain/11-BLOCKCHAIN-EXECUTION-PLAN.md), explicitly declaring inter-dependencies between off-chain and on-chain milestones.

In compliance with `docs/15-DEVELOPER-RULES.md`, each phase requires 100% exit criteria satisfaction before progressing.

```mermaid
flowchart TD
    BE1["Phase BE-1: Foundation, DB Migrations & Auth"] --> BE2["Phase BE-2: Listings & Media Uploads"]
    BE2 --> BE3["Phase BE-3: Agreements & Canonical Hashing"]
    
    subgraph BlockchainPhases ["Blockchain Track"]
        BC2["Phase BC-2: Agreement Contract"]
        BC3["Phase BC-3: Payment Contract"]
        BC4["Phase BC-4: Review Contract"]
    end
    
    BC2 -.->|ABIs & Types| BE3
    BE3 --> BE4["Phase BE-4: Condition Logs & Tenancy Lifecycle"]
    
    BC3 -.->|ABIs & Types| BE5
    BE4 --> BE5["Phase BE-5: Payment Records & Ledger"]
    BE5 --> BE6["Phase BE-6: Move-Out Settlement & Deductions"]
    
    BC4 -.->|ABIs & Types| BE7
    BE6 --> BE7["Phase BE-7: Reviews & Community Module"]
    BE7 --> BE8["Phase BE-8: AI Services, Reminders & E2E Verification"]
```

---

## 2. Phase Breakdown and Blockchain Dependencies

### Phase BE-1: Foundation, Database Migrations, and Authentication
- **Scope**: Setup PostgreSQL connection pooling, create initial SQL migrations (`users`, `user_sessions`, `verification_requests`, `audit_logs`), implement JWT auth with HttpOnly cookies, configure mandatory onboarding disclaimer check, implement mandatory email verification flow (`verify-email`, `resend-verification`), and implement NID document verification submission & admin review endpoints.
- **Dependencies**: None.
- **Exit Criteria**:
  - `npm run migrate` runs cleanly on fresh PostgreSQL.
  - Sign-up, email verification, login, and session refresh pass automated integration tests.
  - Disclaimer acceptance strictly enforced before any restricted route access.
  - Email verification gate strictly blocks unverified email users from accessing protected features.
  - NID verification submission and administrative approval/rejection lifecycle passes integration tests.
- **Human Review**: Auth token handling and password hashing salt/cost settings.

---

### Phase BE-2: Real Estate Listings and Media Pipeline
- **Scope**: Implement listing CRUD endpoints, search filters, pagination (9 cards / page), and direct-to-ImageKit authenticated upload pipeline. Gated strictly by landlord NID verification.
- **Dependencies**: Phase BE-1.
- **Exit Criteria**:
  - Listings creation rejects non-NID-verified landlords with `403 Forbidden` (`NID_VERIFICATION_REQUIRED`).
  - Listings search filters (area, price range, bedrooms) pass performance benchmarks (< 50ms query time).
  - ImageKit authenticated upload rejects unauthorized MIME types and files > 10MB.
- **Human Review**: ImageKit security settings and upload token expiry duration.

---

### Phase BE-3: Agreements and Canonical Hashing Engine
- **Scope**: Agreement creation endpoints, RFC 8785 JSON canonicalization engine, SHA-256 / Keccak-256 hashing service, and EIP-712 signing verification. Gated strictly by dual NID verification (landlord and tenant).
- **Dependencies**: Phase BE-1, **Phase BC-2 (Agreement Contract)**.
- **Exit Criteria**:
  - Agreement creation rejects unverified landlords or tenants with `403 Forbidden` (`NID_VERIFICATION_REQUIRED`).
  - Hashing test vectors match between TypeScript backend and Solidity contract.
  - Dual signature verification (landlord + tenant) correctly changes agreement status.
  - Relayer background job enqueued upon mutual signature completion.
- **Human Review**: Agreement terms schema bounds and legal disclaimer copy.

---

### Phase BE-4: Condition Logs and Tenancy Lifecycle
- **Scope**: Move-in room-by-room condition audit logs, photo evidence attachment, maintenance request tracking, and tenant/landlord acknowledgment.
- **Dependencies**: Phase BE-3.
- **Exit Criteria**:
  - Condition log photos correctly linked to room tags.
  - Condition log lock trigger prevents modifications once mutually confirmed.
- **Human Review**: Room condition checklist items.

---

### Phase BE-5: Payment Records and Financial Ledger
- **Scope**: Payment recording endpoints (`recordPayment`), receipt slip attachments, counterparty confirmation endpoints, rent schedule generator, and duplicate protection.
- **Dependencies**: Phase BE-3, **Phase BC-3 (Payment Record Contract)**.
- **Exit Criteria**:
  - Zero floating-point arithmetic; all calculations in integer Paisa / BDT `numeric(12,2)`.
  - Duplicate payment prevention tests pass.
  - Payment confirmed events correctly trigger receipt PDF generation.
- **Human Review**: Money math logic and duplicate prevention filters.

---

### Phase BE-6: Move-Out Settlement and Deposit Deductions
- **Scope**: Move-out comparison viewer, itemized deduction proposal workflow, tenant response choices (accept/dispute), and deposit refund status recording.
- **Dependencies**: Phase BE-4, Phase BE-5.
- **Exit Criteria**:
  - Mathematical balance invariant enforced: `Original Deposit == Deductions + Refund`.
  - Settlement PDF report generated and archived.
- **Human Review**: Deposit deduction dispute rules.

---

### Phase BE-7: Tenancy Reviews and Community Module
- **Scope**: Concluded tenancy review submission, rating bounds enforcement, right-of-reply submission, multi-channel apartment chat (`#General`, `#Notices`), and building notice broadcasting.
- **Dependencies**: Phase BE-6, **Phase BC-4 (Review Contract)**.
- **Exit Criteria**:
  - Review endpoints strictly verify that agreement status is `Ended` or `Terminated`.
  - Content hash committed on-chain while text remains in PostgreSQL.
  - Community chat rate-limiting prevents spam flooding.
- **Human Review**: Review moderation and admin revocation workflows.

---

### Phase BE-8: Background Reminders, Indexing, and E2E System Audit
- **Scope**: Automated node-cron rent due reminders, template bounds validation, event indexer reconciliation, and end-to-end user journey tests (no external AIAdapter required).
- **Dependencies**: Phases BE-1 through BE-7, **Phase BC-5 (Deployment & Indexing)**.
- **Exit Criteria**:
  - Deterministic rent schedule reminders dispatch cleanly via SMTP.
  - Background indexer keeps PostgreSQL and Sepolia in 100% sync.
  - Full Playwright E2E test passes across complete rental lifecycle.
- **Human Review**: Final architecture sign-off and student team code audit.

---

## 3. Mandatory Phase Report Template

At the conclusion of each backend implementation phase, the coding agent must output:

```text
PHASE: [Phase Identifier, e.g. Phase BE-1]
STATUS: [Complete / Blocked / Needs owner input]
DISCOVERIES: [Any architectural insights, schema adjustments, or edge cases]
FILES CREATED/UPDATED: [List of file links]
COMMANDS EXECUTED: [List of exact shell commands run]
TESTS: [Passed / Failed / Not run - with coverage %]
RISKS / BLOCKERS: [Known external dependencies or performance bottlenecks]
OWNER ACTION REQUIRED: [Decisions or configuration parameters needed]
NEXT PHASE: [Next phase identifier]
```

---

## Open Questions / Needs Verification

- **OQ-BE-01**: Establishing local mail catcher (Mailpit / MailHog) in Docker Compose for testing automated email notifications in Phase BE-8.

---

## Needs Human Review

- Review the phase breakdown and blockchain dependency mapping to confirm build sequencing is practical and testable.
