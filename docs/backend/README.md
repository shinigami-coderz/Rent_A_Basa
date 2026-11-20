# Next.js Backend Design Documentation — Rent_A_Basa

## 1. Purpose and Scope

This directory contains the comprehensive technical architecture and backend specification for **Rent_A_Basa **.

The Next.js backend serves as the complete off-chain application engine. In accordance with the project's hard constraints, the Next.js backend owns all business logic, data persistence, user identity, and integrations, while strictly **three records** (Agreement, Payment record, Review) are anchored to the blockchain:

### Responsibilities Owned by Next.js Backend:

1. **Authentication & Identity**: User accounts, JWT session tokens, encrypted passwords (bcrypt/argon2), and role-based access control (RBAC).
2. **Listings & Property Data**: Landlord listing management, search, filtering, geo-coordinates, amenities, and photos.
3. **Tenancy Lifecycle**: Applications, drafting agreements, move-in condition audits, maintenance requests, and move-out inspections.
4. **Deposit Settlements**: Condition comparison, damage itemization, mutual deduction negotiations, and final settlement calculation.
5. **Community Module**: Apartment building channels (`#General`, `#Notices`, `#Maintenance`, `#Events`), admin notices, and discussions.
6. **File Storage & Media**: ImageKit cloud media service for optimized condition photos, receipt slips, and generated PDFs.
7. **100% Online Digital Tenancy (Zero AI)**: All contracts, house rules, condition logs, and rent schedules are created directly online through structured web forms and signed digitally online (EIP-712). Zero paper document uploads; zero AI services.
8. **Background Jobs & Reminders**: Database-backed asynchronous queue for rent reminders, email notifications, PDF generation, and blockchain transaction relaying.
9. **Data Persistence & Audit Log**: Relational PostgreSQL database acting as the primary source of truth for all off-chain workflows and immutable append-only audit trail.

---

## 2. Reading Order

Read the backend specification suite in the following order:

1. [01-BACKEND-ARCHITECTURE.md](01-BACKEND-ARCHITECTURE.md) — System overview, Mermaid component diagram, module boundaries, architectural decisions, and error handling.
2. [02-NEXTJS-DESIGN.md](02-NEXTJS-DESIGN.md) — Route Handlers architecture, 3-tier layering (Route -> Service -> Repository), RBAC matrix, file upload pipeline, and background queue.
3. [03-API-SPEC.md](03-API-SPEC.md) — Exhaustive REST API endpoint catalog, role requirements, request/response schemas, error codes, and smart contract linkages.
4. [04-DATA-MODEL-AND-CHAIN-SYNC.md](04-DATA-MODEL-AND-CHAIN-SYNC.md) — PostgreSQL database schema, relational tables, and chain-to-database reconciliation model.
5. [05-BACKEND-SECURITY-AND-THREAT-MODEL.md](05-BACKEND-SECURITY-AND-THREAT-MODEL.md) — Authorization bypass defenses, malicious file upload prevention, AI prompt injection shields, and PII protection.
6. [06-BACKEND-TEST-PLAN.md](06-BACKEND-TEST-PLAN.md) — Unit, integration, API contract, and blockchain consistency testing matrix.
7. [07-BACKEND-EXECUTION-PLAN.md](07-BACKEND-EXECUTION-PLAN.md) — Phase-by-phase implementation roadmap aligned with the blockchain build schedule.

> [!NOTE]
> This suite builds upon and formalizes the initial specs in [`05-DATABASE.md`](05-DATABASE.md), [`06-API-AND-WORKFLOWS.md`](06-API-AND-WORKFLOWS.md), [`08-NOTIFICATIONS-REPORTS.md`](08-NOTIFICATIONS-REPORTS.md), and [`10-DEPLOYMENT.md`](10-DEPLOYMENT.md).

---

## 3. Core Architectural Invariants

1. **No Money Movement**: The backend records payments and deposit statuses. It never integrates payment gateways, wallet balance deductions, or fund custody.
2. **Deterministic Money Maths**: All financial values are modeled in whole BDT or Paisa using PostgreSQL `numeric(12,2)` and JavaScript `BigInt` / integer arithmetic. Floating-point numbers are strictly forbidden.
3. **Time Zone Standard**: All database timestamps are stored in UTC (`TIMESTAMPTZ`). User interfaces and notification schedules format output in Bangladesh Standard Time (`Asia/Dhaka`).
4. **Resilient Background Execution**: All external operations (blockchain RPCs, SMTP emails, PDF rendering) execute asynchronously via a durable database-backed queue with exponential backoff and idempotency keys.
5. **Append-Only Auditing**: Any state mutation on agreements, condition logs, payments, or administrative overrides writes a non-repudiable entry to `audit_logs`.

---

## Open Questions / Needs Verification

- **OQ-BE-01**: Determination of whether session tokens should be distributed as HttpOnly SameSite Secure cookies (recommended for browser XSS protection) or Authorization Bearer headers (standard for native mobile API clients). _(Addressed as Candidate Decision D28 in `02-NEXTJS-DESIGN.md`)_.

---

## Needs Human Review

- Review the module boundary partitioning to ensure complete separation of duties between the Next.js server runtime and client UI components.
