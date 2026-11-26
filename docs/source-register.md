# Source Register

Record of verified external dependencies, government/regulatory specifications, APIs, and models per Hard Rule 5 and `docs/15-DEVELOPER-RULES.md`.

## 1. Identity Verification & National Identity (NID)

| Category | Detail |
| :--- | :--- |
| **Issuing Authority** | Bangladesh Election Commission (National Identity Registration Wing / NIDW). |
| **Document Formats** | (1) 10-digit Smart National Identity Card; (2) 17-digit NID (birth year + 13-digit number); (3) 13-digit legacy NID. |
| **Official Verification API Reference** | Porichoy Gateway (`porichoy.gov.bd`), operated by the Information and Communication Technology (ICT) Division, Government of Bangladesh. Provides national identity verification services for registered institutional and enterprise entities. |
| **Rent_A_Basa Integration Strategy** | Since government KYC/Porichoy credentials require formal institutional registration and commercial vetting, the platform uses an **in-house document verification pipeline**: (a) user submits NID number, full name, DOB, and front/back card photos; (b) NID number is encrypted at rest using AES-256 / `BYTEA`; (c) document photos are stored privately off-chain in ImageKit; (d) platform administrators review submissions via `verification_requests` admin queue; (e) an extensible `NidVerificationAdapter` interface allows seamless integration of live Porichoy API credentials if acquired in production. |
| **Blockchain Compliance** | Strict adherence to **Hard Rule 2**: No personal data (NID numbers, photos, names, or birth dates) is ever stored or referenced on-chain. |

## 2. Email Delivery & Verification

| Category | Detail |
| :--- | :--- |
| **Protocol Standards** | RFC 5322 (Internet Message Format), RFC 6531 (SMTP Extension for Internationalized Email). |
| **Token Generation** | Cryptographically secure pseudo-random tokens generated via Node.js native `crypto.randomBytes(32).toString('hex')` or 6-digit numeric OTPs. |
| **Expiration & Rate Limiting** | Email verification tokens expire after 24 hours; resend requests are rate-limited to at most 3 requests per 15 minutes per IP/email address. |
| **Delivery Engine** | Asynchronous background worker queue (`jobs` table with `FOR UPDATE SKIP LOCKED`) dispatching via SMTP (`nodemailer`). Local development uses mail catcher / mock transport. |

## 3. Storage & CDN

| Category | Detail |
| :--- | :--- |
| **Service** | ImageKit (`imagekit` SDK & Global CDN). |
| **Authentication Pattern** | Direct client-to-ImageKit authenticated upload via HMAC-SHA1 signature token (`token`, `expire`, `signature`). Private folders for sensitive documents (NID photos). |
| **Decided in** | Decision D10 (`docs/decisions.md`). |

## 4. Blockchain & Smart Contracts

| Category | Detail |
| :--- | :--- |
| **Network Scope** | EVM test networks (Sepolia) or local Hardhat network (`chainId: 31337`). Strictly no mainnet or real funds (Hard Rule 3). |
| **Cryptographic Standards** | RFC 8785 (Canonical JSON), Keccak-256 / SHA-256 bytes32 hashes, EIP-712 structured data signing. |
| **Decided in** | Decisions D19, D20, D25, D26 (`docs/decisions.md`). |
