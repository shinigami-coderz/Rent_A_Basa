# 01 — Backend Architecture

## 1. System Overview and Connection Model

Rent_A_Basa is engineered as a unified full-stack TypeScript platform powered by Next.js App Router. It bridges real-time web experiences with durable relational storage and an independent EVM blockchain witness.

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Layer (Responsive React 19)"]
        UI_Tenant["Tenant Browser / Mobile"]
        UI_Landlord["Landlord Browser / Mobile"]
        UI_Admin["Admin Governance Portal"]
    end

    subgraph NextBackend ["Next.js Backend Engine (Node.js Runtime)"]
        Routes["Next.js Route Handlers (/api/v1/*)"]
        AuthMiddleware["JWT & RBAC Middleware"]
        Services["Core Service Layer (Business Logic)"]
        Queue["Database-Backed Job Queue (pg-boss / node-cron)"]
        
        Routes --> AuthMiddleware --> Services
        Services --> Queue
    end

    subgraph StorageLayer ["Off-Chain Persistence"]
        Postgres[("PostgreSQL 16<br/>(Source of Truth & Audit Logs)")]
        ImageKitStorage[("ImageKit Cloud Storage<br/>(Photos, PDFs, Receipts)")]
        
        Services --> Postgres
        Services --> ImageKitStorage
        Queue --> Postgres
    end

    subgraph ExternalServices ["External Service Adapters"]
        SMTPAdapter["Mail Adapter<br/>(SMTP / Resend)"]
        PDFEngine["Server-Side PDF Generator<br/>(Puppeteer / PDFKit)"]
        
        Queue --> SMTPAdapter
        Queue --> PDFEngine
    end

    subgraph BlockchainBackend ["Blockchain Backend (EVM Sepolia / Local Hardhat)"]
        Relayer["Platform Gas Relayer Worker"]
        AgreementContract["AgreementRecord Contract"]
        PaymentContract["PaymentRecord Contract"]
        ReviewContract["TenancyReview Contract"]
        Indexer["Block Event Listener / Sync Service"]
        
        Queue --> Relayer --> BlockchainBackend
        Indexer --> Postgres
    end

    UI_Tenant --> Routes
    UI_Landlord --> Routes
    UI_Admin --> Routes
```

---

## 2. Core Architectural Decisions

### Decision D18: Unified Next.js Backend vs. Standalone Express
- **Decision**: **Next.js Route Handlers (`app/api/**/route.ts`)** in a single repository.
- **Rationale**:
  1. Consolidates frontend and backend in one end-to-end type-safe TypeScript codebase (`src/types/index.ts`).
  2. Simplifies deployment and infrastructure (single container or Vercel/Node deployment).
  3. Eliminates CORS overhead and dual-server maintenance.
  4. Server-Side Rendering (SSR) pages can invoke database repository methods directly without HTTP roundtrips.

### Decision D19: PostgreSQL with Knex.js / Kysely vs. Heavy ORM
- **Decision**: Type-safe query builder (**Kysely** or **Knex.js**) with raw SQL migrations.
- **Rationale**:
  - Full control over complex relational joins, `numeric(12,2)` money types, and database triggers.
  - Avoids Prisma's heavy client runtime overhead and connection pool exhaustion in serverless/container environments.

### Decision D10: Storage Service — ImageKit vs. S3 Bucket
- **Decision**: **ImageKit** (`imagekit` SDK & CDN) is the chosen cloud media and file storage service (supersedes AWS S3 and MinIO).
- **Rationale**:
  1. Built-in real-time image optimization, resizing, and WebP conversion for low-bandwidth mobile devices in Bangladesh.
  2. Client-side direct upload via secure authentication parameters (`token`, `expire`, `signature`), eliminating large binary transfer bottlenecks through the Next.js server.
  3. Integrated global CDN delivery without managing CloudFront / S3 bucket policies.

### Decision D29: Zero AI & 100% Online Digital Tenancy
- **Decision**: **No AI is used in the project**. Users do not upload physical paper contracts for OCR extraction. All tenancy agreements, house rules, condition logs, and payments are created directly online through structured web forms and signed digitally/cryptographically online (EIP-712).
- **Rationale**:
  1. Completely eliminates prompt injection, hallucinated terms, model API costs, and latency.
  2. Guarantees deterministic, structured data input verified immediately by both landlord and tenant.
  3. Complies with Hard Rule 4 ("AI never writes contract code and never makes binding decisions").
  4. Keeps backend infrastructure lightweight, predictable, and zero-cost for university project deployment.

### Decision D30: Two-Tier User Verification Gates
- **Decision**: Enforce a strict two-tier verification architecture:
  1. **Tier 1 (Email Verification)**: Every registered user must verify their email address via a secure token/OTP before accessing protected features. Middleware blocks unverified accounts (`email_verified = false`) with `403 Forbidden` (`EMAIL_VERIFICATION_REQUIRED`).
  2. **Tier 2 (National Identity / NID Verification)**: Only NID-verified users (`nid_verified = true`) can create property listings (landlords) or apply for/enter into rental agreements (tenants).
  3. **Privacy Compliance (Hard Rule 2)**: NID numbers are encrypted at rest with AES-256/pgcrypto; document photos reside in private cloud storage accessible solely via short-lived signed URLs for admin verification; **zero NID or identity data is stored on-chain**.

---

## 3. Directory and Module Boundaries

```text
src/
├── app/                              # Next.js App Router (Pages & Route Handlers)
│   ├── api/                          # REST API Endpoints
│   │   ├── auth/                     # Authentication & session routes
│   │   ├── listings/                 # Property listing CRUD & search
│   │   ├── agreements/               # Agreement drafting & signing
│   │   ├── condition-logs/           # Move-in/move-out condition logs
│   │   ├── payments/                 # Payment records & confirmation
│   │   ├── deductions/               # Move-out damage & deposit settlement
│   │   ├── reviews/                  # Tenancy reviews
│   │   ├── community/                # Chat messages & notice board
│   │   └── webhooks/                 # External callbacks
│   ├── (auth)/                       # Auth pages (login, signup)
│   ├── listings/                     # Listings browse & view pages
│   ├── agreement/                    # Agreement preview & signing pages
│   ├── profile/                      # Tenancy ledger & receipts page
│   └── community/                    # Building discussion page
├── server/                           # Backend Business Logic (Server Only)
│   ├── services/                     # 3-tier service layer (business logic)
│   │   ├── authService.ts
│   │   ├── agreementService.ts
│   │   ├── paymentService.ts
│   │   ├── conditionLogService.ts
│   │   ├── deductionService.ts
│   │   ├── reviewService.ts
│   │   ├── storageService.ts         # ImageKit auth & upload management
│   │   └── chainService.ts
│   ├── db/                           # Database client & schema
│   │   ├── client.ts                 # PostgreSQL connection pool
│   │   ├── migrations/               # Raw SQL migration files
│   │   └── repositories/             # Data access layer (SQL queries)
│   ├── queue/                        # Asynchronous job queue & workers
│   │   ├── jobQueue.ts               # Job enqueueing & worker registry
│   │   └── workers/                  # Workers (chain, email, pdf)
│   └── blockchain/                   # Web3 & smart contract adapter
│       ├── relayer.ts                # EIP-712 signer and tx broadcaster
│       ├── indexer.ts                # Event log poller
│       └── artifacts/                # Contract ABIs & addresses
├── lib/                              # Shared utility libraries
│   ├── canonicalize.ts               # RFC 8785 JSON canonicalizer
│   ├── crypto.ts                     # Password & file hashing
│   └── env.ts                        # Type-safe environment validation
└── types/                            # Shared domain TypeScript types
```

---

## 4. Structured Logging and Observability

All backend operations emit structured JSON logs to `stdout` conforming to standard logging formats:

```json
{
  "timestamp": "2026-11-19T12:00:00.000Z",
  "level": "info",
  "requestId": "req_c4a8f1e2",
  "userId": "usr_9b3e104a",
  "module": "agreements",
  "action": "agreement.sign.submitted",
  "details": {
    "agreementId": "0x5a1b...89c0",
    "role": "tenant",
    "chainId": 11155111
  }
}
```

### Logging Rules
1. **Never Log Secrets**: Passwords, JWT secrets, private keys, and session cookies are strictly redacted.
2. **Never Log PII**: User National IDs, phone numbers, and full street addresses are omitted from application logs.
3. **Correlation ID**: Every HTTP request receives an `X-Request-Id` header that traces through database queries, background jobs, and blockchain transactions.

---

## 5. Universal Error Handling Contract

API responses conform to a strict, predictable JSON schema:

```typescript
export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;       // Machine-readable uppercase code (e.g. "AGREEMENT_NOT_ACTIVE")
    message: string;    // Human-readable English message
    messageBn?: string; // Human-readable Bengali translation
    details?: unknown;  // Optional field validation breakdown
  };
  requestId: string;
}
```

### Standard HTTP Status Mapping
- `400 Bad Request`: Validation failure (Zod schema mismatch).
- `401 Unauthorized`: Missing, expired, or invalid JWT token.
- `403 Forbidden`: RBAC authorization failure (e.g., Tenant attempting Landlord action).
- `404 Not Found`: Entity does not exist.
- `409 Conflict`: State machine violation (e.g. signing an already finalized agreement).
- `422 Unprocessable`: Cryptographic signature invalid or hash mismatch.
- `429 Too Many Requests`: Rate limit exceeded.
- `500 Internal Error`: Unhandled exception (details masked from client, logged to stderr).

---

## Open Questions / Needs Verification

- **OQ-BA-01**: Choice of background job queue: `pg-boss` (PostgreSQL-native queue, zero Redis required) vs. custom database queue table with `SKIP LOCKED`. *(Recommended: `pg-boss` for zero additional infrastructure dependencies)*.
- **OQ-BA-02**: Deciding between Kysely and Knex for SQL type generation.

---

## Needs Human Review

- Review the unified Next.js architecture decision (D18) to confirm alignment with course project submission guidelines.
