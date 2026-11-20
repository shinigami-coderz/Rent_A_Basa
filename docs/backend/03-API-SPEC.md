# 03 — API Specification

## 1. REST API Conventions

- **Base URL**: `/api/v1`
- **Content-Type**: `application/json` (except multi-part uploads)
- **Authentication**: Bearer Token or `auth_token` HttpOnly cookie.
- **Idempotency**: All mutating operations (`POST`, `PUT`) accept an optional `Idempotency-Key` header (UUID v4).
- **On-Chain Indicators**: Endpoints triggering blockchain transactions are explicitly labeled with `[ON-CHAIN ACTION]` and cross-reference the matching smart contract specification in `docs/blockchain/`.

---

## 2. Authentication and Identity Endpoints

### 2.1. `POST /api/v1/auth/signup`
- **Role**: Public
- **Request Schema**:
  ```json
  {
    "name": "Rafiq Hasan",
    "email": "rafiq@example.com",
    "phone": "+8801711000000",
    "password": "SecurePassword123!",
    "role": "tenant",
    "disclaimerAccepted": true
  }
  ```
- **Response Schema** (`201 Created`):
  ```json
  {
    "success": true,
    "user": {
      "id": "usr_9b3e104a",
      "name": "Rafiq Hasan",
      "email": "rafiq@example.com",
      "role": "tenant",
      "walletAddress": "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
    }
  }
  ```
- **Errors**: `400 Bad Request` (Zod validation), `409 Conflict` (`EMAIL_OR_PHONE_ALREADY_EXISTS`).

### 2.2. `POST /api/v1/auth/login`
- **Role**: Public
- **Request Schema**: `{ "email": "rafiq@example.com", "password": "SecurePassword123!" }`
- **Response Schema** (`200 OK`): Sets HttpOnly cookies; returns user profile object.
- **Errors**: `401 Unauthorized` (`INVALID_CREDENTIALS`).

---

## 3. Real Estate Listings Endpoints

### 3.1. `GET /api/v1/listings`
- **Role**: Public
- **Query Parameters**: `area` (string), `minPrice` (number), `maxPrice` (number), `bedrooms` (number), `propertyType` (enum), `page` (number, default 1), `limit` (number, default 9).
- **Response Schema** (`200 OK`):
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "prop-1",
        "title": "Modern 3-BHK Family Flat in Dhanmondi",
        "location": "Dhanmondi 8/A, Dhaka",
        "monthlyRentBdt": 28000,
        "depositAmountBdt": 56000,
        "bedrooms": 3,
        "bathrooms": 3,
        "sizeSqFt": 1450,
        "photos": ["https://images.rentabasa.com/prop-1/living.jpg"],
        "isVerified": true
      }
    ],
    "pagination": { "page": 1, "limit": 9, "total": 45, "totalPages": 5 }
  }
  ```

### 3.2. `GET /api/v1/listings/:id`
- **Role**: Public
- **Response Schema** (`200 OK`): Full property record including specifications, amenities, and landlord profile card.

---

## 4. Agreement and Tenancy Lifecycle Endpoints

### 4.1. `POST /api/v1/agreements`
- **Role**: Landlord / Admin
- **Description**: Drafts a new rental agreement and stores off-chain terms.
- **Request Schema**:
  ```json
  {
    "propertyId": "prop-1",
    "tenantId": "usr_9b3e104a",
    "templateType": "FixedTermTenancy",
    "monthlyRentBdt": 28000,
    "depositAmountBdt": 56000,
    "startTimestamp": "2026-12-01T00:00:00Z",
    "endTimestamp": "2027-11-30T23:59:59Z",
    "noticePeriodDays": 60,
    "rentDueDay": 5,
    "customTerms": []
  }
  ```
- **Response Schema** (`201 Created`): Returns agreement object with computed `agreementHash`.

### 4.2. `POST /api/v1/agreements/:id/sign` `[ON-CHAIN ACTION]`
- **Role**: Landlord or Tenant of agreement
- **Blockchain Trigger**: Calls `AgreementRecord.signAgreement()` (`docs/blockchain/03-AGREEMENT-CONTRACT.md`).
- **Request Schema**:
  ```json
  {
    "eip712Signature": "0x3a7b...8f",
    "signerWallet": "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
  }
  ```
- **Response Schema** (`202 Accepted`):
  ```json
  {
    "success": true,
    "jobId": "job_chain_89ab",
    "status": "pending_confirmation",
    "message": "Signature verified; transaction enqueued for Sepolia anchoring"
  }
  ```
- **Errors**: `403 Forbidden` (`NOT_A_PARTY`), `409 Conflict` (`ALREADY_SIGNED`), `422 Unprocessable` (`INVALID_EIP712_SIGNATURE`).

---

## 5. Payment and Deposit Recording Endpoints

### 5.1. `POST /api/v1/payments/record` `[ON-CHAIN ACTION]`
- **Role**: Tenant (for Rent/Utility) or Landlord (for Deposit/Refund)
- **Blockchain Trigger**: Calls `PaymentRecord.recordPayment()` (`docs/blockchain/04-PAYMENT-RECORD-CONTRACT.md`).
- **Request Schema**:
  ```json
  {
    "agreementId": "0x5a1b...89c0",
    "recordType": "RENT",
    "periodMonthYear": 202611,
    "amountBdt": 28000,
    "paymentChannel": "bKash",
    "receiptFileKey": "receipts/202611_prop1_slip.jpg"
  }
  ```
- **Response Schema** (`202 Accepted`): Returns payment record with `status: "Recorded"` and enqueued chain job.

### 5.2. `POST /api/v1/payments/:paymentId/confirm` `[ON-CHAIN ACTION]`
- **Role**: Counterparty (Landlord for rent; Tenant for deposit)
- **Blockchain Trigger**: Calls `PaymentRecord.confirmPayment()` (`docs/blockchain/04-PAYMENT-RECORD-CONTRACT.md`).
- **Response Schema** (`202 Accepted`): Payment status updated to `Confirmed`.
- **Errors**: `403 Forbidden` (`CANNOT_CONFIRM_OWN_RECORD`), `409 Conflict` (`PAYMENT_ALREADY_CONFIRMED`).

---

## 6. Review Endpoints

### 6.1. `POST /api/v1/reviews` `[ON-CHAIN ACTION]`
- **Role**: Party of completed tenancy
- **Blockchain Trigger**: Calls `TenancyReview.submitReview()` (`docs/blockchain/05-REVIEW-CONTRACT.md`).
- **Request Schema**:
  ```json
  {
    "agreementId": "0x5a1b...89c0",
    "rating": 5,
    "reviewText": "Landlord was exceptionally cooperative and returned the deposit on move-out day.",
    "categoryRatings": {
      "maintenance": 5,
      "communication": 5,
      "fairness": 5
    }
  }
  ```
- **Response Schema** (`202 Accepted`): Review saved off-chain, hash committed on-chain.
- **Errors**: `400 Bad Request` (`TENANCY_NOT_ENDED`), `409 Conflict` (`REVIEW_ALREADY_SUBMITTED`).

---

## Open Questions / Needs Verification

- **OQ-AS-01**: Should webhook endpoints be exposed for third-party rent notification integration, or remain purely internal? *(Internal only for SDP-4)*.

---

## Needs Human Review

- Review all endpoint route schemas and ensure role permissions match the RBAC matrix defined in `02-NEXTJS-DESIGN.md`.
