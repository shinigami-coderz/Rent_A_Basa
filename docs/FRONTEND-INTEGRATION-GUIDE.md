# Rent_A_Basa — Frontend Developer Integration Guide & REST API Catalog

> **Version**: 1.0.0  
> **Target Audience**: Frontend Engineers building the Next.js / React Web UI  
> **Backend Base URL**: `http://localhost:3000/api/v1`  
> **Source of Truth for Visuals**: [`docs/reference/design-mockups/`](file:///e:/current%20semister/SDP_4/Rent_A_Basa/docs/reference/design-mockups/index.html) (`.dc.html` files)

---

## 1. Core Platform Rules & Architecture

Rent_A_Basa is a **shared, tamper-evident tenancy records and evidence platform** for Bangladesh. Before implementing UI components, keep these non-negotiable rules in mind:

1. **Hard Rule 1: No Payment Movement / Escrow**  
   The platform **never** processes payments, holds funds in escrow, or provides checkout balances.  
   ❌ Never use buttons labeled *"Pay Now"*, *"Deposit to Escrow"*, or *"Checkout"*.  
   ✅ Always use *"Record Payment"*, *"Confirm Receipt"*, or *"Dispute Payment"*.

2. **Hard Rule 2: Zero Personal Data On-Chain**  
   The blockchain contracts only store `bytes32` hashes, integers (BDT Paisa amounts, dates), and pseudonymous Ethereum wallet addresses. Names, phones, emails, and photos remain strictly in PostgreSQL and ImageKit.

3. **Hard Rule 9: Honest 5-State Verification Badges**  
   Never present unverified records as blockchain-verified. Always display one of the 5 honest status tags:
   - `verified`: Green badge (`✓ Blockchain Verified`)
   - `pending_confirmation`: Amber pulsing badge (`Processing on Sepolia...`)
   - `mismatch`: Red alert banner (`CRITICAL: Cryptographic Mismatch`)
   - `not_anchored`: Neutral gray badge (`Off-chain Record`)
   - `chain_unavailable`: Muted gray badge (`Verification Offline`)

4. **Hard Rule 11: Mandatory Onboarding Disclaimer**  
   Users must accept the legal disclaimer (`docs/11-SECURITY-PRIVACY-COMPLIANCE.md`) during signup. The disclaimer must also appear verbatim on agreement previews, move-out settlements, and exported PDFs.

5. **Money & Time Formatting**  
   - **Money**: All backend amounts are in BDT (`numeric(12,2)`). Always display with the Bangladeshi Taka symbol (`৳` or `BDT`).
   - **Timezone**: Backend timestamps are UTC ISO-8601 strings. Format times in the user's browser using `Asia/Dhaka` timezone.

---

## 2. Authentication & Verification Gates

### 2.1. Cookie-Based Session Management
The backend uses secure, HTTP-only JWT cookies:
- `access_token` (Short-lived, 15 minutes)
- `refresh_token` (Long-lived, 7 days)

In your client requests (using `fetch`, `axios`, or TanStack Query), **always pass `{ credentials: "include" }`** so browsers automatically attach authentication cookies.

### 2.2. The Two Mandatory Verification Gates

```mermaid
flowchart TD
    Signup["User Signs Up"] --> Gate1["Gate 1: Email Verification"]
    Gate1 -->|Unverified| BlockApp["403 Forbidden: EMAIL_VERIFICATION_REQUIRED<br/>Redirect to /verify-email"]
    Gate1 -->|Verified| AppAccess["Full Application Access (Browsing & Profile)"]
    
    AppAccess --> Gate2["Gate 2: National ID (NID) Verification"]
    Gate2 -->|Unverified| BlockActions["403 Forbidden: NID_VERIFICATION_REQUIRED<br/>Blocked from creating listings or drafting agreements"]
    Gate2 -->|Verified| FullMarketplace["Full Marketplace Access (List & Rent Flats)"]
```

1. **Gate 1: Email Verification (Mandatory for App Access)**:
   - Users cannot access protected APIs without verifying their email address.
   - If an unverified user logs in, the backend returns `403 Forbidden` with `{ code: "EMAIL_VERIFICATION_REQUIRED" }`. Prompt the user to enter their 6-digit or UUID token from their inbox.
2. **Gate 2: National ID (NID) Verification (Mandatory for Market Operations)**:
   - Required before a landlord can publish property listings (`POST /api/v1/listings`).
   - Required before a landlord or tenant can initiate/sign tenancy agreements (`POST /api/v1/agreements`).
   - If an unverified user attempts these actions, the backend returns `403 Forbidden` with `{ code: "NID_VERIFICATION_REQUIRED" }`. Redirect the user to `/profile/verify-nid`.

---

## 3. Mockup Screen to API Endpoint Matrix

| Design Screen (`docs/reference/design-mockups/`) | Primary UI Tasks | Key Endpoints Consumed |
|---|---|---|
| **Landing Page** (`Landing page-html`) | Hero search, how-it-works, featured flats, signup modal with Hard Rule 11 disclaimer. | `GET /api/v1/listings?limit=6`<br/>`POST /api/v1/auth/signup`<br/>`POST /api/v1/auth/login` |
| **Listings Marketplace** (`Listings-html`) | Search by area/rent/division, pagination, landlord listing submission modal with ImageKit upload. | `GET /api/v1/listings`<br/>`POST /api/v1/listings`<br/>`GET /api/v1/uploads/imagekit-auth` |
| **Agreement Workspace** (`Agreement-html`) | 6-step agreement drafting wizard, preview, dual signing (wallet/gasless), blockchain verification badge. | `GET /api/v1/agreements`<br/>`POST /api/v1/agreements`<br/>`POST /api/v1/agreements/[id]/sign`<br/>`GET /api/v1/agreements/[id]/pdf` |
| **Tenancy Operations & Payments** | Condition logs (move-in/out photos), monthly rent schedule, recording offline slips, confirmation. | `GET /api/v1/agreements/[id]/condition-logs`<br/>`POST /api/v1/agreements/[id]/condition-logs`<br/>`GET /api/v1/agreements/[id]/payments`<br/>`POST /api/v1/payments/[id]/record`<br/>`POST /api/v1/payments/[id]/confirm` |
| **Move-Out Settlement** | Deduction proposals with evidence, tenant disputes, mutual settlement sign-off, settlement PDF. | `GET /api/v1/agreements/[id]/settlement`<br/>`POST /api/v1/settlements/[id]/sign`<br/>`GET /api/v1/settlements/[id]/pdf` |
| **Community & Notices** (`Community-html`) | Building announcements, tenant notice board, apartment channel discussions. | `GET /api/v1/communities`<br/>`GET /api/v1/communities/[id]/notices`<br/>`GET /api/v1/channels/[id]/messages`<br/>`POST /api/v1/channels/[id]/messages` |
| **User Profile & Verifications** (`Profile-html`) | View reputation score, submit NID photos, check verification status, manage notifications. | `GET /api/v1/auth/me`<br/>`POST /api/v1/auth/verify-nid`<br/>`GET /api/v1/auth/verification-status`<br/>`GET /api/v1/reviews?targetId=...`<br/>`GET /api/v1/notifications` |

---

## 4. Complete REST API Specification

### 4.1. Authentication & Onboarding

#### `POST /api/v1/auth/signup`
Creates a new user account.
- **Request Body**:
  ```json
  {
    "name": "Tanvir Ahmed",
    "email": "tanvir@example.com",
    "phone": "01711223344",
    "password": "SecurePassword123!",
    "role": "tenant",
    "walletAddress": "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
    "disclaimerAccepted": true
  }
  ```
- **Responses**:
  - `201 Created`: `{ "user": { "id": "...", "name": "...", "email": "...", "emailVerified": false } }`
  - `400 Bad Request`: Validation failure (weak password, invalid BD phone, disclaimer not accepted).
  - `409 Conflict`: Email or phone already registered.

#### `POST /api/v1/auth/login`
Authenticates with credentials and sets HTTP-only cookies.
- **Request Body**:
  ```json
  {
    "email": "tanvir@example.com",
    "password": "SecurePassword123!"
  }
  ```
- **Responses**:
  - `200 OK`: Sets cookies and returns `{ "user": { "id": "...", "role": "...", "emailVerified": true, "nidVerified": false } }`
  - `403 Forbidden`: `{ "error": "Email is not verified.", "code": "EMAIL_VERIFICATION_REQUIRED" }`
  - `401 Unauthorized`: Invalid credentials.

#### `GET /api/v1/auth/me`
Fetches current session user profile. Requires authenticated cookie.
- **Response `200 OK`**:
  ```json
  {
    "user": {
      "id": "c1f7a0b3-...",
      "name": "Tanvir Ahmed",
      "email": "tanvir@example.com",
      "phone": "01711223344",
      "role": "tenant",
      "walletAddress": "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
      "emailVerified": true,
      "nidVerified": false,
      "nidVerificationStatus": "pending"
    }
  }
  ```

#### `POST /api/v1/auth/logout`
Clears authentication cookies. Returns `200 OK`.

---

### 4.2. Email & National ID (NID) Verification

#### `GET / POST /api/v1/auth/verify-email`
Verifies user email via either the 6-digit code (`POST`) or the 1-click link sent to the inbox (`GET ?token=...`).
- **Request Body (`POST`)**: `{ "email": "tanvir@example.com", "code": "481923" }` or `{ "token": "a4f89c02..." }`
- **Responses**:
  - `200 OK`: `{ "success": true, "message": "Email address verified successfully." }`
  - `400 Bad Request`: Code/token expired or invalid.

#### `POST /api/v1/auth/resend-verification`
Dispatches a fresh 6-digit code and 1-click verification link via SMTP email (rate-limited).
- **Request Body**: `{ "email": "tanvir@example.com" }`
- **Response `200 OK`**: `{ "success": true, "message": "A new 6-digit verification code and verification link have been sent to your email inbox." }`

#### `POST /api/v1/auth/forgot-password`
Initiates password reset by emailing a 6-digit reset code and a 1-click reset link (15-minute expiration, rate-limited, anti-enumeration).
- **Request Body**: `{ "email": "tanvir@example.com" }`
- **Response `200 OK`**: `{ "success": true, "message": "If an account exists with this email address, password reset instructions have been sent." }`

#### `GET / POST /api/v1/auth/reset-password`
Completes password reset. Clicking the email link (`GET ?token=...`) opens a ready-to-use browser reset form; API/frontend clients `POST` the code/token and new password. Invalidates all active sessions upon success.
- **Request Body (`POST`)**: `{ "email": "tanvir@example.com", "code": "481923", "newPassword": "NewSecurePassword123!" }` or `{ "token": "<linkToken>", "newPassword": "NewSecurePassword123!" }`
- **Responses**:
  - `200 OK`: `{ "success": true, "message": "Password has been reset successfully. You may now log in with your new password." }`
  - `400 Bad Request`: `INVALID_RESET_TOKEN`

#### `POST /api/v1/jobs/cleanup-unverified`
Deletes unverified email accounts older than `UNVERIFIED_ACCOUNT_RETENTION_HOURS` (default `24`). Runs automatically once per day via the background scheduler (`users.cleanup_unverified` job) and can also be triggered manually with `Authorization: Bearer <CRON_SECRET>` or Admin JWT.

#### `POST /api/v1/auth/verify-nid`
Submits National ID details and photos for review. Requires authenticated session.
- **Request Body**:
  ```json
  {
    "nidNumber": "1994123456789",
    "dateOfBirth": "1994-05-12",
    "nidFrontPhotoUrl": "https://ik.imagekit.io/rentabasa/nid/front_xyz.jpg",
    "nidBackPhotoUrl": "https://ik.imagekit.io/rentabasa/nid/back_xyz.jpg"
  }
  ```
- **Responses**:
  - `200 OK`: `{ "status": "pending", "message": "NID submitted for review." }`
  - `400 Bad Request`: Invalid NID format (must be 10, 13, or 17 numeric digits).

#### `GET /api/v1/auth/verification-status`
Returns current standing of user verifications.
- **Response `200 OK`**:
  ```json
  {
    "emailVerified": true,
    "nidVerified": false,
    "nidVerificationStatus": "pending",
    "rejectionReason": null
  }
  ```

---

### 4.3. Property Listings & Direct Media Uploads

#### `GET /api/v1/listings`
Public property search with pagination, filtering, and sorting.
- **Query Parameters**:
  - `query` (string, e.g. "Dhanmondi")
  - `division` (Dhaka, Chittagong, Sylhet, etc.)
  - `minRent`, `maxRent` (numbers)
  - `bedrooms`, `propertyType` (apartment, sublet, room, commercial)
  - `page` (default: 1), `limit` (default: 20)
- **Response `200 OK`**:
  ```json
  {
    "listings": [
      {
        "id": "list-uuid-1",
        "title": "Modern 3-Bed Flat in Dhanmondi",
        "area": "Dhanmondi Road 8A",
        "city": "Dhaka",
        "monthlyRentBdt": 35000,
        "depositBdt": 70000,
        "photos": ["https://ik.imagekit.io/.../photo1.jpg"],
        "status": "active"
      }
    ],
    "pagination": { "page": 1, "limit": 20, "total": 45, "totalPages": 3 }
  }
  ```

#### `POST /api/v1/listings`
Creates a new listing. **Requires Landlord role and verified NID status**.
- **Request Body**:
  ```json
  {
    "title": "Sunlit 2-Bed Flat in Mirpur DOHS",
    "description": "Quiet residential flat with 2 balconies and lift.",
    "propertyType": "apartment",
    "address": "House 12, Road 4, Mirpur DOHS",
    "area": "Mirpur DOHS",
    "city": "Dhaka",
    "monthlyRentBdt": 28000,
    "depositBdt": 56000,
    "bedrooms": 2,
    "bathrooms": 2,
    "photos": ["https://ik.imagekit.io/..."]
  }
  ```

#### `GET /api/v1/uploads/imagekit-auth`
Returns cryptographic authentication parameters for direct client-to-ImageKit uploads without burdening your web server.
- **Response `200 OK`**:
  ```json
  {
    "token": "a1b2c3d4-...",
    "expire": 1700000000,
    "signature": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "publicKey": "your_imagekit_public_key",
    "urlEndpoint": "https://ik.imagekit.io/rentabasa"
  }
  ```

---

### 4.4. Tenancy Agreements & Canonical Signatures

#### `POST /api/v1/agreements`
Drafts a new agreement. **Requires NID verification for both parties**.
- **Request Body**:
  ```json
  {
    "propertyId": "optional-listing-uuid",
    "tenantId": "tenant-user-uuid",
    "templateType": "FixedTermTenancy",
    "monthlyRentBdt": 35000,
    "depositBdt": 70000,
    "startDate": "2026-12-01",
    "endDate": "2027-11-30",
    "rentDueDay": 5,
    "noticePeriodDays": 60,
    "utilities": {
      "electricity": "tenant",
      "water": "landlord",
      "gas": "tenant",
      "serviceCharge": "landlord"
    },
    "customRules": ["No smoking inside", "Quiet hours after 11 PM"]
  }
  ```
- **Response `201 Created`**: Returns drafted agreement with computed `agreementHash` and status `draft`.

#### `POST /api/v1/agreements/[id]/sign`
Submits a cryptographic signature for an agreement. Supports both direct web3 wallet signatures and ECDSA gasless meta-transactions.
- **Request Body**:
  ```json
  {
    "signature": "0x3045022100...signed_bytes"
  }
  ```
- **Responses**:
  - `200 OK`: Signature recorded. If both parties have signed, agreement state automatically transitions to `confirmed` and queues the on-chain anchor job.

#### `GET /api/v1/agreements/[id]/verify`
Checks cryptographic agreement integrity and returns live blockchain status badge data.
- **Response `200 OK`**:
  ```json
  {
    "agreementId": "...",
    "agreementHash": "0x4b7c...",
    "chainStatus": "verified",
    "chainTxHash": "0x8f2d...",
    "chainBlockNumber": 105422,
    "isTamperFree": true
  }
  ```

#### `GET /api/v1/agreements/[id]/pdf`
Generates and downloads the official PDF copy with verbatim legal disclaimers and blockchain verification hashes.

---

### 4.5. Offline Rent Payments & Confirmations

#### `GET /api/v1/agreements/[id]/payments`
Retrieves all 12 scheduled monthly rent periods with status (`upcoming`, `pending_confirmation`, `confirmed`, `overdue`, `disputed`).

#### `POST /api/v1/payments/[id]/record`
Tenant submits evidence of an offline payment (bKash/Nagad/Bank).
- **Request Body**:
  ```json
  {
    "paymentMethod": "bkash",
    "transactionReference": "TRX99887766",
    "receiptFileUrl": "https://ik.imagekit.io/.../slip.jpg",
    "paidAt": "2026-11-05T10:30:00Z",
    "notes": "November rent paid via bKash personal"
  }
  ```

#### `POST /api/v1/payments/[id]/confirm`
Landlord confirms receipt of payment. Triggers blockchain event.
- **Request Body**: `{ "notes": "Received in full." }`

#### `POST /api/v1/payments/[id]/dispute`
Landlord disputes a payment slip (e.g. invalid TrxID). Automatically unlocks the rent period for corrected re-submission.
- **Request Body**: `{ "reason": "TrxID TRX99887766 not found in bKash statement." }`

---

### 4.6. Move-In/Move-Out Condition Logs

#### `GET /api/v1/agreements/[id]/condition-logs`
Lists all move-in or move-out inspection photo logs with room labels and integrity hashes.

#### `POST /api/v1/agreements/[id]/condition-logs`
Uploads a condition evidence log item with photos.
- **Request Body**:
  ```json
  {
    "logType": "move_in",
    "roomArea": "Master Bedroom",
    "itemCondition": "good",
    "notes": "Wall paint clean, minor hairline scuff near window.",
    "photoUrls": ["https://ik.imagekit.io/.../room1.jpg"]
  }
  ```

#### `POST /api/v1/condition-logs/[id]/confirm`
Counterparty confirms inspection log accuracy. Once both confirm, the log becomes permanently immutable (Hard Rule 6).

---

### 4.7. Move-Out Settlement & Deposit Deductions

#### `GET /api/v1/agreements/[id]/settlement`
Fetches deposit deductions breakdown, proposed deductions, tenant item-by-item responses, and net refund balance.

#### `POST /api/v1/deduction-proposals/[id]/respond`
Tenant responds to a proposed deduction item (`agreed` or `disputed`).
- **Request Body**: `{ "response": "agreed", "tenantNotes": "Fair deduction for broken blind." }`

#### `GET /api/v1/settlements/[id]/pdf`
Generates and downloads the official Deposit Settlement Certificate PDF.

---

### 4.8. Tenancy Reviews & Community Channels

#### `POST /api/v1/reviews`
Submits a review upon tenancy conclusion.
- **Request Body**:
  ```json
  {
    "agreementId": "agreement-uuid-1",
    "rating": 5,
    "reviewText": "Excellent landlord, promptly resolved plumbing maintenance.",
    "categoryRatings": {
      "communication": 5,
      "maintenance": 5,
      "depositRefundPunctuality": 5
    }
  }
  ```

#### `GET /api/v1/channels/[id]/messages`
Retrieves chat messages in a residential community building channel.
- **Query Parameters**: `limit=50&before=...`

#### `POST /api/v1/channels/[id]/messages`
Sends a message to an apartment channel.
- **Request Body**: `{ "content": "Water pump maintenance scheduled for 3 PM today." }`

---

## 5. Web3 Wallet Signing Guide (For Frontend Engineers)

For gasless meta-transactions (where the platform pays gas fees while the user signs with their personal wallet), construct the standardized digest using EIP-191 personal signing.

### 5.1. Ethers.js v6 Example
```typescript
import { ethers } from "ethers";

// 1. Request wallet connection (MetaMask / Rabby / WalletConnect)
const provider = new ethers.BrowserProvider(window.ethereum);
const signer = await provider.getSigner();

// 2. Agreement Signing Digest
export async function signAgreementDigest(agreementId: string): Promise<string> {
  const digest = ethers.keccak256(
    ethers.solidityPacked(["bytes32", "string"], [agreementId, "SIGN_AGREEMENT"])
  );
  // User signs personal_sign message
  return await signer.signMessage(ethers.getBytes(digest));
}

// 3. Payment Confirmation Digest
export async function signPaymentConfirmDigest(paymentId: string): Promise<string> {
  const digest = ethers.keccak256(
    ethers.solidityPacked(["bytes32", "string"], [paymentId, "CONFIRM_PAYMENT"])
  );
  return await signer.signMessage(ethers.getBytes(digest));
}

// 4. Tenancy Review Digest
export async function signReviewDigest(
  reviewId: string,
  agreementId: string,
  rating: number,
  reviewContentHash: string
): Promise<string> {
  const digest = ethers.keccak256(
    ethers.solidityPacked(
      ["bytes32", "bytes32", "uint8", "bytes32", "string"],
      [reviewId, agreementId, rating, reviewContentHash, "SUBMIT_REVIEW"]
    )
  );
  return await signer.signMessage(ethers.getBytes(digest));
}
```

---

## 6. ImageKit Direct Upload Flow

To upload property photos, NID documents, and payment receipts directly from the browser:

```typescript
// 1. Fetch authentication parameters from backend
const authRes = await fetch("/api/v1/uploads/imagekit-auth", { credentials: "include" });
const { token, expire, signature, publicKey, urlEndpoint } = await authRes.json();

// 2. Prepare FormData
const formData = new FormData();
formData.append("file", fileObject); // File from <input type="file" />
formData.append("fileName", `photo_${Date.now()}.jpg`);
formData.append("publicKey", publicKey);
formData.append("signature", signature);
formData.append("expire", expire);
formData.append("token", token);
formData.append("folder", "/rent_a_basa/listings");

// 3. Upload directly to ImageKit API
const uploadRes = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
  method: "POST",
  body: formData,
});
const { url, fileId } = await uploadRes.json();

// 4. Send returned URL to Rent_A_Basa backend API
await fetch("/api/v1/listings", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ ...listingData, photos: [url] }),
});
```

---

## 7. UI Blockchain Verification Badges (Hard Rule 9)

Use this reference table to render the verification tag in React components:

| Status (`chainStatus`) | Visual Badge | Icon | Tooltip / Description |
|---|:---:|:---:|---|
| `verified` | **Green** (`bg-emerald-100 text-emerald-800 border-emerald-300`) | Shield Check (`✓`) | *"Cryptographically verified on Ethereum Sepolia testnet."* |
| `pending_confirmation` | **Amber** (`bg-amber-100 text-amber-800 border-amber-300 animate-pulse`) | Clock / Spinner | *"Transaction broadcasted; awaiting block confirmation."* |
| `mismatch` | **Red** (`bg-rose-100 text-rose-800 border-rose-300`) | Alert Triangle (`⚠`) | *"CRITICAL: On-chain record does not match off-chain terms."* |
| `not_anchored` | **Gray** (`bg-slate-100 text-slate-700 border-slate-300`) | File Text | *"Off-chain record; not yet submitted to blockchain."* |
| `chain_unavailable` | **Muted** (`bg-zinc-100 text-zinc-500 border-zinc-200`) | Cloud Off | *"Verification status temporarily offline."* |

---

## 8. Common Error Codes Reference

All error responses from the backend follow a predictable JSON structure:
```json
{
  "error": "Human-readable error description in plain English or Bangla",
  "code": "MACHINE_READABLE_ERROR_CODE",
  "details": []
}
```

| HTTP Status | Error Code | Meaning / Action Required |
|:---:|---|---|
| `401` | `UNAUTHORIZED` | User is not logged in or cookie expired. Prompt login modal. |
| `403` | `EMAIL_VERIFICATION_REQUIRED` | User must verify email before accessing app features. Redirect to `/verify-email`. |
| `403` | `NID_VERIFICATION_REQUIRED` | User must submit NID for review before creating listings or agreements. Redirect to `/profile/verify-nid`. |
| `400` | `VALIDATION_ERROR` | Request payload failed Zod schema checks. Inspect `details` array for field errors. |
| `404` | `NOT_FOUND` | Referenced entity does not exist or user does not have permission to view it. |
| `409` | `CONFLICT` | Unique key violation (e.g. duplicate email, duplicate agreement signature, or duplicate payment for period). |
| `422` | `IMMUTABLE_RECORD` | Record is finalized and locked (Hard Rule 6). Updates are strictly forbidden. |

---

*This integration guide is maintained under `docs/FRONTEND-INTEGRATION-GUIDE.md` per Rent_A_Basa SDP-4 specification standards.*
