# 05 — Backend Security and Threat Model

## 1. Threat Matrix and Defense-in-Depth

| Threat Category | Attack Vector | Potential Impact | Layered Defense Strategy |
|---|---|---|---|
| **Authorization Bypass (IDOR)** | Attacker changes `agreementId` or `userId` in API URL to view or sign another user's contract. | Unauthorized data disclosure / forged consent | Repository layer validates `(id = $1 AND (landlord_id = $2 OR tenant_id = $2))`. Route handlers never rely on client-supplied user IDs. |
| **Malicious File Uploads** | Attacker uploads an executable or HTML/SVG file disguised as a JPEG/PDF to achieve XSS or RCE. | Server compromise or stored XSS | ImageKit authenticated uploads strictly whitelist `image/jpeg`, `image/png`, `application/pdf`. Files served with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`. |
| **Tampered Agreement Input** | Malicious party submits invalid or negative numbers or corrupted custom terms. | Financial corruption | Pre-written deterministic templates validated strictly against Zod schemas. Zero unconstrained LLM text generation; no AIAdapter used. |
| **Credential Stuffing & Brute Force** | Automated dictionary attacks against `/api/v1/auth/login`. | Account takeover | Sliding-window rate limiting (5 attempts/min/IP). Passwords hashed using bcrypt/Argon2 with high cost factors. |
| **PII Data Exposure** | Accidental exposure of National ID numbers or phone numbers in logs or public listings. | Privacy violation / legal liability | PII encrypted at rest using AES-256-GCM. PII fields explicitly excluded from logging sanitizers and API serialization views. |
| **Secret Exfiltration** | `.env` file or API keys leaked in git commits or public error traces. | System compromise | Pre-commit hooks block git commits containing secret patterns. Production error handlers suppress stack traces from client responses. |

---

## 2. Template-Driven Security Architecture (Zero AIAdapter Risks)

Rent_A_Basa deliberately **does not use an AIAdapter** for smart contract creation or business logic. All rental agreements are instantiated from pre-audited, deterministic templates (`FixedTermTenancy`, `SubletRoom`, `CommercialShop`).

### Defensive Design
1. **No LLM Injection Surfaces**: Because no external AIAdapter parses, interprets, or generates contract terms, arbitrary prompt injection and jailbreak attacks are impossible by design.
2. **Deterministic Schema Bounds**: The Next.js service layer asserts strict validation rules via Zod:
   - `monthlyRentBdt > 0 && monthlyRentBdt <= 10000000`
   - `rentDueDay >= 1 && rentDueDay <= 28`
   - `startDate < endDate`
3. **Mutual Human Consent**: Both landlord and tenant must explicitly review and cryptographically sign the exact terms hash before any agreement can become active.

---

## 3. Data Privacy and PII Protection

In accordance with Bangladeshi data protection standards:
1. **National ID Encryption**: National ID numbers and image scans are encrypted in PostgreSQL using `pgcrypto` (`AES-256-GCM`) with keys managed in environment variables.
2. **Zero PII to Third Parties**: Personal identifying data remains strictly on-chain/off-chain private; no PII is transmitted to external AI providers or third parties.
3. **Right to Erasure Compliance**: Upon verified account termination (and after mandatory rental record retention requirements have elapsed), personal data is redacted or replaced with synthetic hashes while maintaining mathematical agreement integrity.

---

## Open Questions / Needs Verification

- **OQ-BS-01**: Implementation of two-factor authentication (2FA) via SMS OTP or authenticator apps (TOTP). *(Recommended: TOTP authenticator app option for landlords)*.
- **OQ-BS-02**: Evaluating Cloudflare Turnstile CAPTCHA integration on `/api/v1/auth/signup` to prevent automated bot registrations.

---

## Needs Human Review

- Security review of ImageKit upload token expiry duration and AES-256-GCM key rotation procedures.
