# 10 — Testing with Hardhat

## 1. Testing Philosophy and Targets

Smart contract execution is immutable: once deployed, bugs cannot be hotfixed without data migration. Consequently, test suites adhere to rigorous coverage and correctness thresholds.

### 1.1. Coverage Targets
- **Line Coverage**: 100%
- **Branch Coverage**: $\ge 95\%$
- **Function Coverage**: 100%
- **Statement Coverage**: 100%

---

## 2. Test Architecture and Fixtures

Tests are written in TypeScript using Mocha, Chai, and Ethers.js v6 via `@nomicfoundation/hardhat-toolbox`.

### 2.1. Test Suite Organization
```text
test/
├── AgreementRecord.test.ts   # Creation, signing, activation, conclusion, termination
├── PaymentRecord.test.ts     # Rent recording, confirmation, duplicate rejection
├── TenancyReview.test.ts     # Review gating, rating bounds, revocation
└── fixtures/
    ├── deployFixture.ts      # Hardhat network snapshot helper
    └── canonicalPayloads.ts  # Test vectors matching Next.js hashing
```

### 2.2. Deterministic Network Snapshots (`loadFixture`)
Tests utilize `loadFixture` from `@nomicfoundation/hardhat-network-helpers` to snapshot blockchain state, eliminating slow repeated redeployments:

```typescript
import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";

describe("AgreementRecord State Transitions", () => {
  async function deployContractsFixture() {
    const [owner, landlord, tenant, outsider] = await ethers.getSigners();
    const AgreementFactory = await ethers.getContractFactory("AgreementRecord");
    const agreement = await AgreementFactory.deploy();
    return { agreement, owner, landlord, tenant, outsider };
  }

  it("should prevent unauthorized parties from signing", async () => {
    const { agreement, outsider } = await loadFixture(deployContractsFixture);
    // Assertion testing custom error revert
    await expect(
      agreement.connect(outsider).signAgreement(ethers.ZeroHash, "0x")
    ).to.be.revertedWithCustomError(agreement, "UnauthorizedSigner");
  });
});
```

---

## 3. Mandatory Test Scenarios

### 3.1. Unit and State-Machine Tests
1. **Agreement Lifecycle**:
   - `Draft` -> `Signed` (verifies transition only after both landlord and tenant signatures).
   - Attempting activation before `startTimestamp` must revert with `TenancyNotYetCommenced`.
   - Normal conclusion before `endTimestamp` must revert with `TenancyPeriodNotElapsed`.
   - Mutual early termination succeeds only when dual signatures are provided.
2. **Payment Recording & Confirmations**:
   - Recording rent payment registers status as `Recorded`.
   - Counterparty confirmation transitions status to `Confirmed`.
   - Attempting to record duplicate rent for the same `(agreementId, periodMonthYear)` reverts with `RentAlreadyRecordedForPeriod`.
   - Recorder cannot confirm their own payment (reverts with `UnauthorizedConfirmParty`).
3. **Review Gating**:
   - Review submission against an `Active` agreement must revert with `TenancyNotConcluded`.
   - Rating outside `1` to `5` must revert with `InvalidRatingOutOfRange`.
   - Submitting a second review for the same tenancy reverts with `ReviewAlreadySubmitted`.
   - Administrative revocation correctly sets `isRevoked = true`.

### 3.2. Event Verification Tests
Every state transition test must explicitly assert that expected events are emitted with exact indexed arguments:
```typescript
await expect(agreement.connect(landlord).createAgreement(...))
  .to.emit(agreement, "AgreementCreated")
  .withArgs(agreementId, landlord.address, tenant.address, agreementHash);
```

### 3.3. Fuzz and Invariant Testing
Using Hardhat or Echidna/Foundry property tests (where configured):
- **Property 1 (Solvency)**: Contract ETH balance is identically `0` at all times (`address(contract).balance == 0`).
- **Property 2 (State Progression)**: An agreement in `Ended` or `Terminated` status can never transition back to `Active` or `Draft`.
- **Property 3 (Signature Uniqueness)**: Consumed EIP-712 nonces can never be reused.

---

## 4. Gas Profiling and Benchmarking

`hardhat-gas-reporter` runs automatically on test execution (`REPORT_GAS=true npm run test`):

| Contract Function | Target Gas Limit | Maximum Allowed Gas |
|---|---|---|
| `createAgreement` | $\le 120,000$ | 150,000 |
| `signAgreement` | $\le 65,000$ | 85,000 |
| `activateAgreement` | $\le 45,000$ | 60,000 |
| `recordPayment` | $\le 95,000$ | 120,000 |
| `confirmPayment` | $\le 50,000$ | 65,000 |
| `submitReview` | $\le 80,000$ | 100,000 |

Any pull request exceeding these gas ceilings fails automated CI gas regression checks.

---

## 5. CI Pipeline Integration

The CI GitHub Actions workflow executes the following sequence on every pull request touching `packages/contracts/**`:

```bash
# 1. Check formatting and linting
npx prettier --check 'contracts/**/*.sol'
npx solhint 'contracts/**/*.sol'

# 2. Compile contracts and generate TypeChain types
npx hardhat compile

# 3. Execute test suite with gas reporter
REPORT_GAS=true npx hardhat test

# 4. Generate coverage report
npx hardhat coverage

# 5. Run static analysis
slither . --checklist
```

---

## Open Questions / Needs Verification

- **OQ-TH-01**: Should Foundry (`forge test`) be integrated side-by-side with Hardhat for ultra-fast property fuzzing? *(Hardhat alone is sufficient for SDP-4; Foundry can be added as an optional verification tool)*.
- **OQ-TH-02**: Securing a CoinMarketCap API key for real-time BDT/USD gas cost reporting in `hardhat-gas-reporter`.

---

## Needs Human Review

- Review gas target thresholds and test scenarios with team developers to confirm test coverage criteria are satisfied.
