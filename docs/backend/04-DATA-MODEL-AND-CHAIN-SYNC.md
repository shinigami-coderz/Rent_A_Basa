# 04 — Data Model and Blockchain Synchronization

## 1. Relational Database Schema (PostgreSQL 16)

The PostgreSQL database acts as the primary source of truth for all rich application data, user identity, media metadata, and off-chain agreements.

```mermaid
erDiagram
    USERS ||--o{ PROPERTIES : owns
    USERS ||--o{ AGREEMENTS : participates
    PROPERTIES ||--o{ AGREEMENTS : targets
    AGREEMENTS ||--o{ CONDITION_LOGS : contains
    AGREEMENTS ||--o{ PAYMENTS : records
    AGREEMENTS ||--o{ DEDUCTIONS : settles
    AGREEMENTS ||--o{ REVIEWS : evaluates
    AGREEMENTS ||--o{ CHAIN_JOBS : triggers
```

### 1.1. Core Tables

#### `users` Table
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(32) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL CHECK (role IN ('tenant', 'landlord', 'admin')),
    wallet_address VARCHAR(42) NOT NULL,
    nid_number_encrypted BYTEA,
    is_verified BOOLEAN DEFAULT FALSE,
    disclaimer_accepted_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### `agreements` Table
```sql
CREATE TABLE agreements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID REFERENCES properties(id),
    landlord_id UUID REFERENCES users(id),
    tenant_id UUID REFERENCES users(id),
    template_type VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'draft',
    monthly_rent_bdt NUMERIC(12,2) NOT NULL,
    deposit_amount_bdt NUMERIC(12,2) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    notice_period_days INT NOT NULL DEFAULT 60,
    rent_due_day INT NOT NULL CHECK (rent_due_day BETWEEN 1 AND 28),
    terms_json JSONB NOT NULL,
    agreement_hash VARCHAR(66) NOT NULL,
    landlord_signed_at TIMESTAMPTZ,
    tenant_signed_at TIMESTAMPTZ,
    chain_tx_hash VARCHAR(66),
    chain_status VARCHAR(32) DEFAULT 'not_anchored',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### `payments` Table
```sql
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agreement_id UUID REFERENCES agreements(id),
    record_type VARCHAR(32) NOT NULL CHECK (record_type IN ('RENT', 'DEPOSIT', 'DEPOSIT_REFUND', 'UTILITY')),
    period_month_year INT NOT NULL, -- e.g. 202611
    amount_bdt NUMERIC(12,2) NOT NULL,
    payer_id UUID REFERENCES users(id),
    payee_id UUID REFERENCES users(id),
    status VARCHAR(32) NOT NULL DEFAULT 'recorded',
    payment_channel VARCHAR(64) NOT NULL, -- bKash, Nagad, Bank
    receipt_file_key VARCHAR(512),
    receipt_hash VARCHAR(66),
    chain_tx_hash VARCHAR(66),
    chain_status VARCHAR(32) DEFAULT 'not_anchored',
    recorded_at TIMESTAMPTZ DEFAULT NOW(),
    confirmed_at TIMESTAMPTZ
);
```

#### `chain_jobs` Table (Transaction Queue)
```sql
CREATE TABLE chain_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_type VARCHAR(64) NOT NULL,
    payload JSONB NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'prepared', -- prepared, submitted, pending, confirmed, failed
    tx_hash VARCHAR(66),
    nonce BIGINT,
    gas_price_gwei NUMERIC(12,4),
    error_reason TEXT,
    retry_count INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 2. Chain-to-Database Reconciliation Model

*(For event indexer architecture and block reorganization handling, see [docs/blockchain/08-EVENT-INDEXING-AND-SYNC-INTERFACE.md](../blockchain/08-EVENT-INDEXING-AND-SYNC-INTERFACE.md))*.

### 2.1. Pending Transaction Lifecycle in UI
When a user executes an action that commits on-chain (e.g., signing an agreement or recording a payment):

```mermaid
flowchart TD
    Submit["User submits signature"] --> Enqueue["API inserts DB record & enqueues chain_job"]
    Enqueue --> ReturnUI["API returns immediately (HTTP 202 Accepted)"]
    ReturnUI --> UIState["UI displays: 'Processing on Sepolia...' (amber badge)"]
    
    Relayer["Relayer broadcasts tx"] --> Pending["chain_jobs: status = 'pending'"]
    Pending --> Indexer["Indexer catches confirmed block event"]
    Indexer --> VerifyHash["Cross-checks on-chain hash with Postgres hash"]
    
    VerifyHash -->|Match| VerifiedState["DB chain_status = 'verified'<br/>UI displays green 'Blockchain Verified'"]
    VerifyHash -->|Mismatch| MismatchState["DB chain_status = 'mismatch'<br/>UI displays red alert & flags security audit"]
```

### 2.2. Source of Truth Matrix

| Field / State | Off-Chain DB | On-Chain Contract | Prevailing Source in Case of Dispute |
|---|---|---|---|
| User Full Name / Phone | Stored | Not stored | **Off-Chain DB** |
| Agreement Signed State | Stored | Stored | **On-Chain Contract** |
| Canonical Agreement Hash | Stored | Stored | **On-Chain Contract** |
| Payment Confirmation State| Stored | Stored | **On-Chain Contract** |
| Condition Photos / Inspection| Stored in ImageKit | Not stored | **Off-Chain DB & ImageKit** |
| Review Rating & Legitimacy | Stored | Stored | **On-Chain Contract** |

---

## Open Questions / Needs Verification

- **OQ-DS-01**: Should PostgreSQL database triggers enforce immutability on finalized rows (`status = 'signed'`), raising an SQL exception if an `UPDATE` statement is attempted? *(Recommended: Yes, implement row-level update prevention triggers on `agreements` and `payments`)*.

---

## Needs Human Review

- Review database schemas, table column types, and foreign key relationships with the database administrator.
