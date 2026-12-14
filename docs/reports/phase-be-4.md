# Phase BE-4: Condition Logs - Move-In & Move-Out Evidence

- **Phase**: `Phase BE-4`
- **Status**: **Complete**
- **Date**: `2026-11-22T17:05:42Z`

---

### Step 5 Completed: Phase BE-4 (Condition Log REST API Route Handlers & Postman Collection)

We have implemented **Step 5** of **Phase BE-4 (Condition Logs - Move-In & Move-Out Evidence)**, concluding all steps of Phase BE-4!

---

### What Was Built in Step 5

1. **Condition Log API Route Handlers**:
   - **`GET /api/v1/agreements/[id]/condition-logs`** ([route.ts](file:///e:/current%20semister/SDP_4/Rent_A_Basa/src/app/api/v1/agreements/%5Bid%5D/condition-logs/route.ts)):
     - Lists all condition inspection records (`move_in` and `move_out`) for the agreement. Requires authenticated participant (landlord or tenant).
   - **`POST /api/v1/agreements/[id]/condition-logs`** ([route.ts](file:///e:/current%20semister/SDP_4/Rent_A_Basa/src/app/api/v1/agreements/%5Bid%5D/condition-logs/route.ts)):
     - Submits a move-in or move-out condition log with area-by-area inspection ratings, ImageKit URLs, and 64-character SHA-256 evidence digests. Enforces single inspection per kind via database constraint.
   - **`POST /api/v1/condition-logs/[id]/confirm`** ([route.ts](file:///e:/current%20semister/SDP_4/Rent_A_Basa/src/app/api/v1/condition-logs/%5Bid%5D/confirm/route.ts)):
     - Allows the counterparty to mutually confirm the condition log, permanently activating the PostgreSQL immutability trigger per Hard Rule 6.
   - **`GET /api/v1/condition-logs/[id]/verify`** ([route.ts](file:///e:/current%20semister/SDP_4/Rent_A_Basa/src/app/api/v1/condition-logs/%5Bid%5D/verify/route.ts)):
     - Public verification endpoint that re-hashes all stored area evidence items and compares against `log_hash` to prove tamper-evidence (Hard Rule 9).

2. **Updated Postman Collection** (`postman_collection.json`):
   - [postman_collection.json](file:///e:/current%20semister/SDP_4/Rent_A_Basa/postman_collection.json) now includes a dedicated **`condition-logs/`** folder:
     - `List Agreement Condition Logs`
     - `Submit Condition Log` (automatically extracts and saves `condition_log_id` into collection variables)
     - `Confirm Condition Log (Counterparty)`
     - `Verify Condition Log Integrity`

3. **Test Results**:
   - `npm test`: **49/49 unit tests passing across 16 test suites**.
   - `npx tsc --noEmit`: Clean with **0 errors**.
   - Updated [CHANGELOG.md](file:///e:/current%20semister/SDP_4/Rent_A_Basa/CHANGELOG.md) under `[Unreleased]`.

---

### Phase BE-4 Complete! Ready for Phase BE-5
According to [docs/backend/07-BACKEND-EXECUTION-PLAN.md](file:///e:/current%20semister/SDP_4/Rent_A_Basa/docs/backend/07-BACKEND-EXECUTION-PLAN.md), the next backend phase is:

**Phase BE-5: Rent Schedule & Payment Records (Off-Chain Recording & Confirmation)**:
- **Hard Rule 1 reminder**: *The platform is a record-only and evidence tool; it never holds, escrows, or transfers money.*
- **Step 1:** Payment records SQL schema migration (`src/server/migrations/migrations.005_payments_schema.sql` with `NUMERIC(12,2)` BDT, rent schedule generation table, payment method tracking: `bank_transfer`, `bkash`, `nagad`, `cash`).
- **Step 2:** Rent schedule generation library (`src/server/lib/lib.rent-schedule.ts`) using deterministic money maths (testing increment rules, leap years, February date limits).
- **Step 3:** Payment domain types & validators (`src/server/types/types.payment.ts`, `src/server/validators/validators.payment.ts`).
- **Step 4:** Payment repository (`src/server/db/repositories/repositories.payment.ts`).
- **Step 5:** Payment domain services (`src/server/services/services.payment.ts`).
- **Step 6:** Payment API route handlers (`/api/v1/agreements/[id]/payments/*`) and Postman collection update.

Please confirm to begin **Phase BE-5, Step 1**!
