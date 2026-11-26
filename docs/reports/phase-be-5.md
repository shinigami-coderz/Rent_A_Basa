# Phase BE-5: Rent Schedule & Payment Records

- **Phase**: `Phase BE-5`
- **Status**: **Complete**
- **Date**: `2026-11-22T17:26:04Z`

---

### Phase BE-5: Step 6 Completed — Payment API Route Handlers & Postman Collection

Phase BE-5 (Rent Schedule & Payment Records) is now **100% complete**.

---

### What Was Built & Verified

1. **API Route Handlers (Next.js App Router)**:
   - **`GET /api/v1/agreements/[id]/payments`** ([src/app/api/v1/agreements/[id]/payments/route.ts](file:///e:/current%20semister/SDP_4/Rent_A_Basa/src/app/api/v1/agreements/[id]/payments/route.ts)):
     - Returns chronological monthly rent schedule and payment statuses for agreement participants.
     - Automatically generates/seeds the schedule if calling against a locked agreement.
   - **`POST /api/v1/agreements/[id]/payments`** ([src/app/api/v1/agreements/[id]/payments/route.ts](file:///e:/current%20semister/SDP_4/Rent_A_Basa/src/app/api/v1/agreements/[id]/payments/route.ts)):
     - Allows tenant to record off-chain payment by specifying `paymentId` and payment submission details.
   - **`GET /api/v1/payments/[id]`** ([src/app/api/v1/payments/[id]/route.ts](file:///e:/current%20semister/SDP_4/Rent_A_Basa/src/app/api/v1/payments/[id]/route.ts)):
     - Retrieves detailed information for a single payment cycle including party metadata.
   - **`POST /api/v1/payments/[id]/record`** ([src/app/api/v1/payments/[id]/record/route.ts](file:///e:/current%20semister/SDP_4/Rent_A_Basa/src/app/api/v1/payments/[id]/record/route.ts)):
     - Tenant records off-chain rent payment submission (bKash, Nagad, Bank, Cash, etc., with TrxID, receipt URL, timestamp). Transitions status to `pending_confirmation`.
   - **`POST /api/v1/payments/[id]/confirm`** ([src/app/api/v1/payments/[id]/confirm/route.ts](file:///e:/current%20semister/SDP_4/Rent_A_Basa/src/app/api/v1/payments/[id]/confirm/route.ts)):
     - Landlord verifies and confirms receipt. Transitions status to `confirmed`.
   - **`POST /api/v1/payments/[id]/dispute`** ([src/app/api/v1/payments/[id]/dispute/route.ts](file:///e:/current%20semister/SDP_4/Rent_A_Basa/src/app/api/v1/payments/[id]/dispute/route.ts)):
     - Landlord flags a payment with a dispute reason. Transitions status to `disputed`.

2. **Postman Collection Update** ([postman_collection.json](file:///e:/current%20semister/SDP_4/Rent_A_Basa/postman_collection.json)):
   - Added `payment_id` collection variable.
   - Added new `payments/` folder with 5 pre-configured requests (Get Rent Schedule, Get Payment Details, Record Off-Chain Payment, Confirm Payment, Dispute Payment).

3. **Changelog & Quality Checks**:
   - Updated [CHANGELOG.md](file:///e:/current%20semister/SDP_4/Rent_A_Basa/CHANGELOG.md) under `[Unreleased]`.
   - Test suite: **60 passing across 20 suites** (`npm test`).
   - TypeScript: **0 compilation errors** (`npx tsc --noEmit`).

---

### Phase Status Summary

```text
PHASE: Phase BE-5 (Rent Schedule & Payment Records)
STATUS: Complete
DISCOVERIES:
  - Enforced single-source of truth where payment schedule is seeded once per agreement using deterministic money maths.
  - Counterparty authorization prevents tenants from confirming payments and landlords from submitting payments on behalf of tenants.
FILES CREATED/UPDATED:
  - src/app/api/v1/agreements/[id]/payments/route.ts
  - src/app/api/v1/payments/[id]/route.ts
  - src/app/api/v1/payments/[id]/record/route.ts
  - src/app/api/v1/payments/[id]/confirm/route.ts
  - src/app/api/v1/payments/[id]/dispute/route.ts
  - src/server/services/services.payment.ts
  - src/server/tests/tests.services.payment.test.ts
  - postman_collection.json
  - CHANGELOG.md
COMMANDS EXECUTED:
  - npm test; npx tsc --noEmit
TESTS: 60/60 Passed across 20 test suites
RISKS / BLOCKERS: None
NEXT PHASE: Phase BE-6: Move-out Deposit Settlement (Deductions, settlements table, agreement termination)
```

Please confirm to start **Phase BE-6, Step 1** (Database Migration for Move-out Deductions & Deposit Settlement).
