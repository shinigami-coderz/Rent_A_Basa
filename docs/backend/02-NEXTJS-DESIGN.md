# 02 — Next.js Design and Layering

## 1. Architectural Pattern: Route Handlers vs. Server Actions

### Decision D28: REST Route Handlers for Core API
- **Decision**: Primary backend endpoints are implemented as **Next.js App Router Route Handlers (`app/api/**/route.ts`)** using standard REST semantics.
- **Rationale**:
  1. Standard REST endpoints allow clean integration with external webhooks, mobile clients, and automated API testing tools (Postman, Supertest).
  2. Enables explicit middleware execution for authentication, rate-limiting, and idempotency key caching.
  3. Clear decoupling between HTTP transport, business logic, and database persistence.
- **Role of Server Actions**: Reserved exclusively for lightweight, form-bound mutations on purely off-chain UI components (e.g. updating user UI theme, dismissing in-app notifications).

---

## 2. Three-Tier Clean Layering

Code is organized into three strictly separated layers to prevent leaky abstractions:

```mermaid
graph TD
    A["Transport Layer: Route Handler<br/>(app/api/*/route.ts)"] -->|Parses request, validates Zod schema| B["Business Logic Layer: Service<br/>(server/services/*.ts)"]
    B -->|Enforces business rules, state machines| C["Persistence Layer: Repository<br/>(server/db/repositories/*.ts)"]
    C -->|Executes SQL queries, transactions| D[("PostgreSQL Database")]
    B -->|Enqueues async work| E["Job Queue (pg-boss)"]
```

1. **Transport Layer (`app/api/**/route.ts`)**:
   - Parses HTTP body and query parameters.
   - Validates input using strongly-typed **Zod** schemas.
   - Extracts authenticated user context from JWT cookies/headers.
   - Handles HTTP status formatting.
2. **Business Logic Layer (`server/services/**.ts`)**:
   - Pure TypeScript business rules.
   - Enforces state machine transitions (e.g. cannot sign agreement if status != `DRAFT`).
   - Computes canonical RFC 8785 JSON terms hashes.
   - Dispatches background jobs (e.g. relayer submission, notifications).
3. **Data Access Layer (`server/db/repositories/**.ts`)**:
   - Executes parameterized SQL queries.
   - Manages database transactions (`BEGIN ... COMMIT`).
   - Completely agnostic of HTTP request/response objects.

---

## 3. Authentication, Sessions, and RBAC Matrix

### 3.1. Authentication Architecture
- **Stateless JWT**: Access tokens carry `userId`, `role`, and `walletAddress` signed with `JWT_ACCESS_SECRET` (15-minute expiration).
- **Refresh Token Rotation**: Refresh tokens (14-day validity) stored as hashed values in `user_sessions` table with automatic family revocation on reuse.
- **Security**: Tokens transmitted in `HttpOnly`, `SameSite=Strict`, `Secure` cookies.

### 3.2. Role-Based Access Control (RBAC) & Verification Matrix

> **Core Verification Rule**: All authenticated actions require `email_verified = true`. Unverified email users are restricted to email verification endpoints.
> **Marketplace Gating Rule**: Only NID-verified users (`nid_verified = true`) can list properties (landlords) or apply/rent (tenants).

| Resource / Action | Public / Visitor | Tenant (Email Verified) | Tenant (NID Verified) | Landlord (Email Verified) | Landlord (NID Verified) | Platform Admin |
|---|---|---|---|---|---|---|
| Browse & View Listings | **Yes** | **Yes** | **Yes** | **Yes** | **Yes** | **Yes** |
| Submit NID for Verification | No | **Yes** | Already Verified | **Yes** | Already Verified | No |
| Create Property Listing | No | No | No | No (NID Required) | **Yes** | **Yes** |
| Apply for Listing / Rent | No | No (NID Required) | **Yes** | No | No | No |
| Draft Rental Agreement | No | No | No | No (NID Required) | **Yes** (with NID Tenant) | **Yes** |
| Sign Rental Agreement | No | No (NID Required) | **Yes** (Tenant) | No (NID Required) | **Yes** (Landlord) | No |
| Move-in Condition Upload | No | **Yes** | **Yes** | **Yes** | **Yes** | No |
| Record Rent Payment | No | **Yes** (Payer) | **Yes** (Payer) | **Yes** (Payee) | **Yes** (Payee) | No |
| Confirm Rent Payment | No | **Yes** | **Yes** | **Yes** | **Yes** | No |
| Propose Move-out Deduction | No | No | No | **Yes** | **Yes** | No |
| Accept/Dispute Deduction | No | **Yes** | **Yes** | No | No | No |
| Submit Tenancy Review | No | **Yes** | **Yes** | **Yes** | **Yes** | No |
| Review NID Verifications | No | No | No | No | No | **Yes** (Admin Only) |
| Revoke Defamatory Review | No | No | No | No | No | **Yes** (Admin Only) |
| View System Audit Logs | No | No | No | No | No | **Yes** (Admin Only) |

---

## 4. File Upload and Media Pipeline

Condition logs, property photos, and payment receipts require fast image optimization and delivery without exposing the application server to large binary payloads. Rent_A_Basa utilizes **ImageKit** as the dedicated storage and CDN service.

### 4.1. Direct-to-ImageKit Authenticated Upload Pattern
```mermaid
sequenceDiagram
    autonumber
    actor Client as Web Browser
    participant API as Next.js API (/api/v1/uploads/imagekit-auth)
    participant IK as ImageKit Cloud Storage

    Client->>API: GET /uploads/imagekit-auth
    Note over API: 1. Verifies user authentication & rate limit<br/>2. Generates auth parameters (token, expire, signature)
    API-->>Client: Returns { token, expire, signature, publicKey }
    Client->>IK: Direct POST [file + auth parameters]
    IK-->>Client: 200 OK { fileId, url, filePath, name }
    Client->>API: POST /condition-logs/photos { fileId, fileUrl, room, caption }
    API->>API: Verifies file existence & records metadata in PostgreSQL
```

---

## 5. Background Jobs and Queue Architecture

Asynchronous background operations (email dispatch, PDF rendering, and blockchain transaction relaying) are strictly decoupled from the HTTP request-response cycle using **pg-boss** (a PostgreSQL-backed job queue):

### Queue Topics
1. `chain.tx.submit`: Transmits raw signed transaction to Ethereum Sepolia RPC.
2. `chain.tx.poll`: Monitors mempool and block confirmations.
3. `email.notification`: Sends transaction receipts, rent reminders, and agreement updates via SMTP.
4. `pdf.generate.agreement`: Renders signed agreement and dispute timelines to immutable PDF.

### Worker Reliability Policies
- **Max Retries**: 5 attempts with exponential backoff (`delay = 2^attempt * 5000ms`).
- **Idempotency**: Every job payload carries an `idempotencyKey` stored with a unique database constraint.

---

## 6. Rate Limiting and DoS Defense

Rate limiting is enforced at the Next.js edge/middleware layer using an in-memory token bucket or PostgreSQL sliding-window cache:

- **Public Endpoints** (`GET /api/v1/listings`): 60 requests / minute per IP.
- **Authentication Endpoints** (`POST /api/v1/auth/login`): 5 requests / minute per IP (prevents brute-force credential stuffing).
- **Blockchain Relayer Actions** (`POST /api/v1/agreements/:id/sign`): 3 requests / minute per authenticated user.

---

## Open Questions / Needs Verification

- **OQ-ND-01**: Should `pg-boss` use the primary application database pool or a dedicated connection pool to prevent worker queries from starving user API requests? *(Recommended: Dedicated connection pool of 5 connections for background workers)*.
- **OQ-ND-02**: Evaluating file virus scanning (e.g. ClamAV integration) for uploaded PDF contracts.

---

## Needs Human Review

- Review the RBAC permissions matrix and ImageKit direct upload architecture with the security lead.
