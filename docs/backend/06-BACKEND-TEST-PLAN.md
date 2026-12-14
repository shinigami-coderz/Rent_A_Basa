# 06 — Backend Test Plan

## 1. Testing Strategy and Test Pyramid

The Rent_A_Basa backend test strategy ensures high reliability across complex multi-step financial workflows, relational database constraints, and asynchronous blockchain anchoring.

```text
       /\
      /  \     E2E Acceptance Tests (10%)
     /----\    (Full Tenancy Journeys with Playwright)
    /      \
   /--------\   Integration & API Contract Tests (30%)
  /          \  (Next.js Route Handlers + Real PostgreSQL via Supertest)
 /------------\
/              \ Unit Tests & Money Arithmetic (60%)
----------------  (Services, Canonical Hashing, Zod Schemas via Vitest)
```

---

## 2. Test Execution Levels

### 2.1. Level 1: Unit Tests (`tests/unit/**`)
- **Framework**: **Vitest** (Native ESM and TypeScript execution).
- **Scope**:
  - RFC 8785 JSON canonicalization and hash generation.
  - Money mathematics (Paisa to BDT conversions, rent schedule generation, late fee limits).
  - Zod request validation schemas.
  - Template schema parsing and parameter bounding checks.
- **Speed**: < 2 seconds for complete suite execution.

### 2.2. Level 2: API Contract and Database Integration Tests (`tests/integration/**`)
- **Scope**:
  - Direct execution of Route Handlers with live PostgreSQL test database (Docker).
  - Verifies RBAC enforcement: Tenants cannot call landlord endpoints; unauthenticated users receive `401`.
  - Verifies transactional rollback on errors (e.g., if database insert fails, no file records are orphaned).
  - Database trigger tests verifying that signed agreements reject `UPDATE` statements.

### 2.3. Level 3: Chain-DB Consistency Tests (`tests/consistency/**`)
- **Scope**:
  - Emulates blockchain transaction mining and verifies that `chain_jobs` transitions from `submitted` to `confirmed`.
  - Simulates blockchain reorgs and asserts that the event indexer maintains idempotent database state without duplicate rows.
  - Tests mismatch detection: Deliberately mutating a database terms row must cause the verification service to transition `chain_status` to `mismatch`.

---

## 3. Module Acceptance Criteria Matrix

| Module | Critical Acceptance Criteria | Target Coverage |
|---|---|---|
| **Auth & RBAC** | - Password hashing with bcrypt ($\ge 12$ rounds).<br/>- Expired JWT correctly rejected with `401`.<br/>- Cross-tenant IDOR access attempts blocked with `403`. | 100% |
| **Agreements** | - Terms hash matches identical Solidity `keccak256` output.<br/>- Cannot sign an agreement without prior onboarding disclaimer acceptance.<br/>- Finalized agreement cannot be edited. | $\ge 95\%$ |
| **Rent Schedule** | - Rent increment calculations (capped, percentage, fixed) execute deterministically.<br/>- Rent due days between 1 and 28 only.<br/>- Money stored as `numeric(12,2)`, zero floating-point math. | 100% |
| **Payments** | - Duplicate rent payment for same month and tenancy rejected with `409`.<br/>- Counterparty cannot confirm their own payment.<br/>- Unconfirmed payments display pending indicator. | $\ge 95\%$ |
| **Move-Out Settlement** | - Sum of deductions + refund equals original deposit amount.<br/>- Deductions require itemized photo proof link. | $\ge 90\%$ |
| **Reviews** | - Cannot submit review for active or draft tenancy.<br/>- Ratings outside 1–5 rejected by validation. | 100% |

---

## 4. Automated CI Execution Commands

```bash
# 1. Run unit tests
npm run test:unit

# 2. Run database integration tests with local PostgreSQL
docker compose up -d postgres-test
npm run test:integration

# 3. Run blockchain reconciliation consistency tests
npm run test:chain-sync
```

---

## Open Questions / Needs Verification

- **OQ-TP-01**: Configuring GitHub Actions test matrix with ephemeral PostgreSQL service containers vs. SQLite in-memory mocks. *(Recommended: Always use real PostgreSQL in CI to test exact SQL triggers and `numeric` types)*.

---

## Needs Human Review

- Review module acceptance criteria and ensure coverage requirements satisfy course project guidelines.
