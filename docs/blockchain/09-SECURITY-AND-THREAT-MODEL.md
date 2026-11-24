# 09 — Blockchain Security and Threat Model

## 1. Threat Matrix and Mitigations

| Threat Vector | Attack Scenario | Impact | Mitigation Strategy | Status |
|---|---|---|---|---|
| **Reentrancy** | External malicious contract called during execution attempts to re-enter state. | State corruption | Zero external calls; no ether transfers. OpenZeppelin `ReentrancyGuard` applied on all state-changing functions. | Mitigated |
| **Signature Replay** | Attacker intercepts a signed EIP-712 payload and replays it on another chain or contract. | Unauthorized actions | EIP-712 domain separator includes `chainId` and `verifyingContract`. Per-address incremental nonces and submission deadlines. | Mitigated |
| **Front-Running / MEV** | Malicious actor front-runs agreement signing or payment confirmation. | Ordering manipulation | All state functions verify exact cryptographic signatories (`msg.sender` or verified `ecrecover`). Front-running offers zero profit since contracts hold zero funds. | Mitigated |
| **Double-Recording Payments** | Accidental or malicious submission of identical rent payments. | Corrupted rent ledger | Idempotency mapping on unique `paymentId`. Composite uniqueness constraint on `(agreementId, periodMonthYear, recordType)`. | Mitigated |
| **Hash Canonicalization Bugs** | Whitespace or key order discrepancies cause off-chain JSON to fail hash verification. | False mismatch alarms | Deterministic RFC 8785 JSON Canonicalization Scheme (JCS) enforced with automated cross-language unit tests. | Mitigated |
| **PII Data Leakage** | Tenant/landlord personal data or property street address written to smart contract. | Privacy breach | Strictly zero PII on-chain. Field-by-field audit gate in CI rejects any contract with string fields for names/addresses. | Mitigated |
| **Relayer Key Compromise** | Platform relayer private key extracted from server environment. | Testnet gas exhaustion | Relayer wallet holds minimal testnet funds. Relayer address has zero admin privileges to mutate agreement states directly without user signatures. | Mitigated |
| **Denial of Service (DoS)** | Attacker floods contract with dummy agreements to bloat state or exhaust gas. | Performance degradation | Relayer rate-limits transaction preparation by authenticated user ID. Agreements require counterparty signature to become active. | Mitigated |

---

## 2. Access Control Architecture

Contracts utilize OpenZeppelin `Ownable2Step` for administrative controls (such as deploying new contract versions or executing legally ordered review revocations).

### Access Hierarchy
1. **Parties Only (`onlyParties`)**:
   - `signAgreement`: Only `landlordWallet` or `tenantWallet`.
   - `confirmPayment`: Only the counterparty who did not record the payment.
   - `submitReview`: Only the registered parties of a concluded tenancy.
2. **Platform Governance (`onlyOwner` / Multi-sig)**:
   - `revokeReview`: Platform administrator invoking court/legal takedowns.
   - Can never alter the terms hash of an existing signed agreement.
3. **Public / Relayer**:
   - May submit meta-transactions carrying valid cryptographic EIP-712 user signatures.

---

## 3. Static Analysis and Automated Security Tooling

The CI pipeline runs automated static analysis and vulnerability scanners on every contract modification:

### 3.1. Verified Tools (Verified against Official Documentation)
1. **Slither (`trailofbits/slither`)**: Static analyzer identifying reentrancy, uninitialized storage, dead code, and access control bugs.
   ```bash
   slither . --checklist --filter-paths "node_modules|contracts/test"
   ```
2. **Aderyn (`Cyfrin/aderyn`)**: Rust-based static analyzer for Solidity smart contracts.
   ```bash
   aderyn .
   ```
3. **Hardhat Compiler Built-in Checks**: Compiles with Solidity `0.8.24` where arithmetic overflow and underflow checks are native and enforced by default.

---

## 4. Smart Contract Audit Checklist

Before any contract deployment to public testnet:

- [ ] All functions have explicit visibility (`external` / `internal`).
- [ ] No `payable` functions or ether fallback functions exist in any contract.
- [ ] Zero strings storing names, phone numbers, NID, or street addresses.
- [ ] All loops have bounded bounds (no unbounded dynamic array iterations).
- [ ] EIP-712 domain separator includes immutable `chainId` and contract address.
- [ ] Nonce mapping increments before state updates (Checks-Effects-Interactions pattern).
- [ ] Custom errors used instead of generic `require(..., "string")` to conserve gas and provide typed diagnostics.
- [ ] Reentrancy guards present on all multi-step functions.
- [ ] Slither reports zero high or medium severity issues.
- [ ] Unit and integration test coverage meets or exceeds 100% on business logic branches.

---

## Open Questions / Needs Verification

- **OQ-SM-01**: Should `TenancyReview.revokeReview()` require a 2-of-3 multi-sig (e.g. using a Gnosis Safe on Sepolia) for administrative revocation, or is an admin key sufficient for course project evaluation?
- **OQ-SM-02**: Verification of Slither CI GitHub Actions runner compatibility with Hardhat workspaces.

---

## Needs Human Review

- Security review of the dual-signatory verification logic in `AgreementRecord.sol` and confirmation of anti-replay protections.
