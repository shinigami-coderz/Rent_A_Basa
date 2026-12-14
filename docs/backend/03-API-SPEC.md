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
    "message": "Account created. A verification email has been dispatched. Please verify your email to access the application.",
    "user": {
      "id": "usr_9b3e104a",
      "name": "Rafiq Hasan",
      "email": "rafiq@example.com",
      "role": "tenant",
      "emailVerified": false,
      "nidVerified": false,
      "walletAddress": "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
    }
  }
  ```
- **Errors**: `400 Bad Request` (Zod validation), `409 Conflict` (`EMAIL_OR_PHONE_ALREADY_EXISTS`).

### 2.2. `GET / POST /api/v1/auth/verify-email`
- **Role**: Public
- **Description**: Verifies a user's email address using either the 1-click verification link (`GET ?token=...`, renders confirmation page) or the 6-digit code (`POST`).
- **Request Schema (`POST`)**: `{ "token": "a4f89c02b3e8..." }` or `{ "email": "rafiq@example.com", "code": "481923" }`
- **Response Schema** (`200 OK`):
  ```json
  {
    "success": true,
    "message": "Email address verified successfully. You may now access the platform."
  }
  ```
- **Errors**: `400 Bad Request` (`INVALID_TOKEN`).

### 2.3. `POST /api/v1/auth/resend-verification`
- **Role**: Public (Rate-limited: max 3 requests per minute per IP)
- **Description**: Re-sends a fresh 6-digit code and 1-click verification link to an unverified account.
- **Request Schema**: `{ "email": "rafiq@example.com" }`
- **Response Schema** (`200 OK`): `{ "success": true, "message": "A new 6-digit verification code and verification link have been sent to your email inbox." }`
- **Errors**: `400 Bad Request` (`ALREADY_VERIFIED`), `429 Too Many Requests` (`RATE_LIMIT_EXCEEDED`).

### 2.3a. `POST /api/v1/auth/forgot-password`
- **Role**: Public (Rate-limited: max 3 requests per minute per IP)
- **Description**: Dispatches a password reset email containing a single-use 6-digit code and 1-click link (15-minute TTL, SHA-256 hashed in DB). Returns a generic 200 response regardless of email existence to prevent user enumeration.
- **Request Schema**: `{ "email": "rafiq@example.com" }`
- **Response Schema** (`200 OK`): `{ "success": true, "message": "If an account exists with this email address, password reset instructions have been sent." }`

### 2.3b. `GET / POST /api/v1/auth/reset-password`
- **Role**: Public (`POST` rate-limited: max 5 requests per minute per IP)
- **Description**: `GET ?token=...` renders a browser password-reset form when opened from the email link. `POST` validates the single-use code/token hash, enforces strong password rules, updates `password_hash`, and revokes all active sessions.
- **Request Schema (`POST`)**: `{ "token": "<linkToken>", "newPassword": "NewPassword123" }` or `{ "email": "rafiq@example.com", "code": "481923", "newPassword": "NewPassword123" }`
- **Response Schema** (`200 OK`): `{ "success": true, "message": "Password has been reset successfully. You may now log in with your new password." }`
- **Errors**: `400 Bad Request` (`INVALID_RESET_TOKEN`), `422 Unprocessable Entity` (`VALIDATION_ERROR`), `429 Too Many Requests`.

### 2.4. `POST /api/v1/auth/login`
- **Role**: Public
- **Request Schema**: `{ "email": "rafiq@example.com", "password": "SecurePassword123!" }`
- **Response Schema** (`200 OK`): Sets HttpOnly cookies; returns user profile object.
- **Errors**:
  - `401 Unauthorized` (`INVALID_CREDENTIALS`).
  - `403 Forbidden` (`EMAIL_VERIFICATION_REQUIRED`: "Please verify your email before using the application. Check your inbox for the verification link.").

### 2.5. `POST /api/v1/auth/verify-nid`
- **Role**: Authenticated User (Tenant or Landlord with verified email)
- **Description**: Submits Bangladeshi National Identity Card details for administrative verification.
- **Request Schema**:
  ```json
  {
    "nidNumber": "19901234567890123",
    "fullName": "Rafiq Hasan",
    "dateOfBirth": "1990-05-15",
    "nidFrontPhotoUrl": "https://ik.imagekit.io/rentabasa/nid/front_123.jpg",
    "nidBackPhotoUrl": "https://ik.imagekit.io/rentabasa/nid/back_123.jpg"
  }
  ```
- **Response Schema** (`202 Accepted`):
  ```json
  {
    "success": true,
    "message": "National Identity (NID) details submitted successfully. An administrator will review your documents within 24 hours.",
    "status": "pending"
  }
  ```
- **Errors**: `400 Bad Request` (Invalid NID format / missing photos), `409 Conflict` (`NID_ALREADY_SUBMITTED_OR_VERIFIED`).

### 2.6. `GET /api/v1/auth/verification-status`
- **Role**: Authenticated User
- **Response Schema** (`200 OK`):
  ```json
  {
    "success": true,
    "data": {
      "emailVerified": true,
      "nidVerified": false,
      "nidStatus": "pending",
      "nidRejectionReason": null
    }
  }
  ```

### 2.7. `GET /api/v1/admin/verifications`
- **Role**: Platform Administrator
- **Query Parameters**: `status` (`pending`, `verified`, `rejected`), `page`, `limit`.
- **Response Schema** (`200 OK`): Paginated queue of NID verification requests with user profiles and document links.

### 2.8. `POST /api/v1/admin/verifications/:id/review`
- **Role**: Platform Administrator
- **Request Schema**: `{ "action": "approve" }` or `{ "action": "reject", "rejectionReason": "NID photo unreadable" }`
- **Response Schema** (`200 OK`): `{ "success": true, "message": "NID verification request reviewed", "status": "verified" }`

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

### 3.3. `POST /api/v1/listings`
- **Role**: Authenticated Landlord with verified email AND verified NID (`email_verified = true` and `nid_verified = true`)
- **Description**: Creates a new real estate property listing.
- **Request Schema**:
  ```json
  {
    "title": "Modern 3-BHK Family Flat in Dhanmondi",
    "description": "Spacious flat with generator, lift, and parking.",
    "area": "Dhanmondi",
    "address": "House 12, Road 8/A, Dhanmondi, Dhaka",
    "propertyType": "flat",
    "bedrooms": 3,
    "bathrooms": 3,
    "sizeSqFt": 1450,
    "monthlyRentBdt": 28000,
    "depositAmountBdt": 56000,
    "availableFrom": "2026-12-01",
    "amenities": ["lift", "parking", "generator", "gas"],
    "photos": ["https://ik.imagekit.io/rentabasa/prop-1/living.jpg"]
  }
  ```
- **Response Schema** (`201 Created`): Returns newly created listing object.
- **Errors**:
  - `400 Bad Request` (Validation errors).
  - `401 Unauthorized` (Not authenticated).
  - `403 Forbidden` (`EMAIL_VERIFICATION_REQUIRED`: "Verify your email to perform actions in Rent_A_Basa").
  - `403 Forbidden` (`NID_VERIFICATION_REQUIRED`: "Only NID-verified landlords can create property listings. Please submit your NID for verification first.").

### 3.4. `POST /api/v1/listings/:id/apply`
- **Role**: Authenticated Tenant with verified email AND verified NID (`email_verified = true` and `nid_verified = true`)
- **Description**: Submits an application to rent the specified property.
- **Request Schema**: `{ "message": "Interested in moving in on Dec 1st." }`
- **Response Schema** (`201 Created`): `{ "success": true, "message": "Rental application submitted" }`
- **Errors**:
  - `403 Forbidden` (`NID_VERIFICATION_REQUIRED`: "Only NID-verified tenants can apply to rent properties. Please submit your NID for verification first.").

---

## 4. Agreement and Tenancy Lifecycle Endpoints

### 4.1. `POST /api/v1/agreements`
- **Role**: Landlord / Admin (Requires verified email and verified NID for both Landlord and Tenant)
- **Description**: Drafts a new rental agreement and stores off-chain terms. Both participating parties must have `nid_verified = true`.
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
- **Errors**:
  - `400 Bad Request` (Zod validation).
  - `403 Forbidden` (`NID_VERIFICATION_REQUIRED`: "Both the landlord and the tenant must be NID-verified to initiate a rental agreement.").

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

## 7. Maintenance & Background Job Endpoints

### 7.1. `POST /api/v1/jobs/cleanup-unverified`
- **Role**: System Cron (`Authorization: Bearer <CRON_SECRET>`) or Admin
- **Description**: Purges unverified email accounts (`email_verified = FALSE`, non-admin, no restricted records) older than `UNVERIFIED_ACCOUNT_RETENTION_HOURS` (default `24`). Also executed automatically every 24 hours by `lib.scheduler.ts` via the `users.cleanup_unverified` job.
- **Query Parameter**: `?retentionHours=24` (optional override)
- **Response Schema** (`200 OK`): `{ "success": true, "message": "Purged N unverified account(s)...", "data": { "deletedCount": 0, "retentionHours": 24 } }`

---

## Open Questions / Needs Verification

- **OQ-AS-01**: Should webhook endpoints be exposed for third-party rent notification integration, or remain purely internal? *(Internal only for SDP-4)*.

---

## Needs Human Review

- Review all endpoint route schemas and ensure role permissions match the RBAC matrix defined in `02-NEXTJS-DESIGN.md`.
