# 07 — Deployment and Networks

## 1. Network Strategy and Candidate Decision D2

Rent_A_Basa operates strictly across two verified testing environments:

| Environment | Network | Chain ID | RPC Endpoint | Explorer | Gas Currency |
|---|---|---|---|---|---|
| **Local Dev** | Hardhat Local Node | `31337` | `http://127.0.0.1:8545` | Hardhat console / internal | Test ETH (instant faucet) |
| **Public Demo** | **Ethereum Sepolia** | `11155111` | Public RPC / Infura / Alchemy | [sepolia.etherscan.io](https://sepolia.etherscan.io) | SepoliaETH (Free faucets) |

### 1.1. Mainnet Deny-List Enforced at Build and Runtime
The application will hard-crash if started on any of the following chain IDs:
`1` (Ethereum), `56` (BNB Chain), `137` (Polygon), `42161` (Arbitrum), `10` (Optimism), `8453` (Base).

---

## 2. Hardhat Ignition Deployment System

Contracts are deployed deterministically using **Hardhat Ignition** (`@nomicfoundation/hardhat-ignition`). Ignition guarantees idempotent, resumable deployments and prevents duplicate contract deployments.

### 2.1. Ignition Module (`ignition/modules/RentABasaModule.ts`)
```typescript
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("RentABasaModule", (m) => {
  // 1. Deploy AgreementRecord
  const agreementRecord = m.contract("AgreementRecord", []);

  // 2. Deploy PaymentRecord (references AgreementRecord address)
  const paymentRecord = m.contract("PaymentRecord", [agreementRecord]);

  // 3. Deploy TenancyReview (references AgreementRecord address)
  const tenancyReview = m.contract("TenancyReview", [agreementRecord]);

  return { agreementRecord, paymentRecord, tenancyReview };
});
```

### 2.2. Deployment Commands
```bash
# 1. Start local Hardhat node
npx hardhat node

# 2. Deploy to local network
npx hardhat ignition deploy ./ignition/modules/RentABasaModule.ts --network localhost

# 3. Deploy to Sepolia testnet
npx hardhat ignition deploy ./ignition/modules/RentABasaModule.ts --network sepolia --verify
```

---

## 3. Upgradeability Architecture (Decision D26 Candidate)

### Decision: Immutable Contracts (No Upgrade Proxy)
- **Rationale**: For an evidence and witness tool, upgradeable proxies (e.g., ERC-1967 Transparent or UUPS proxies) introduce serious governance and security vulnerabilities: an administrator could theoretically change contract logic retroactively to alter agreement rules or payment statuses.
- **Immutability Policy**:
  - `AgreementRecord`, `PaymentRecord`, and `TenancyReview` are **strictly non-upgradeable**.
  - If a bug or major specification change occurs, a new contract version (e.g. `v2`) is deployed.
  - Active agreements on `v1` continue to finality, while new agreements are created on `v2`.
  - The Next.js database maintains a `contract_versions` table mapping agreement creation dates to their corresponding contract addresses.

---

## 4. Contract Address, ABI, and TypeChain Management

To eliminate manual file copying and type mismatches between Solidity and Next.js:

1. **Compilation Step**: Running `npm run contracts:compile` outputs:
   - TypeChain TypeScript bindings in `packages/contracts/typechain-types/`.
   - Contract artifacts in `packages/contracts/artifacts/`.
2. **Export Automation**: An automated script (`scripts/export-artifacts.ts`) generates:
   - `src/blockchain/artifacts/AgreementRecord.json`
   - `src/blockchain/artifacts/PaymentRecord.json`
   - `src/blockchain/artifacts/TenancyReview.json`
   - `src/blockchain/config/addresses.json` (keyed by chain ID `31337` and `11155111`).

```json
{
  "31337": {
    "AgreementRecord": "0x5FbDB2315678afecb367f032d93F642f64180aa3",
    "PaymentRecord": "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512",
    "TenancyReview": "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
  },
  "11155111": {
    "AgreementRecord": "0x...",
    "PaymentRecord": "0x...",
    "TenancyReview": "0x..."
  }
}
```

---

## 5. Explorer Verification and Secret Handling

### 5.1. Etherscan Verification
Hardhat Ignition executes automated bytecode and source code verification on Sepolia Etherscan:
```bash
npx hardhat verify --network sepolia <CONTRACT_ADDRESS> <CONSTRUCTOR_ARGS>
```
Once verified, evaluators and users can inspect the exact Solidity source code and verified events on Sepolia Etherscan.

### 5.2. Key and Secret Management Rules
- **Relayer Private Key**: `RELAYER_PRIVATE_KEY` is loaded exclusively from environment variables.
- **Never Committed**: `.env` is ignored by `.gitignore`. The repository contains only `.env.example` with zero-balance placeholders.
- **Faucets**: Evaluators can acquire Sepolia testnet ETH from official authenticated faucets (e.g. Google Cloud Web3 Sepolia Faucet or Infura Faucet).

---

## Open Questions / Needs Verification

- **OQ-DN-01**: Verification of whether Polygon Amoy (`chainId: 80002`) should be configured as a secondary fallback if Sepolia public RPCs experience congestion or rate limits.
- **OQ-DN-02**: Securing an automated Etherscan API key for automated CI verification.

---

## Needs Human Review

- Review the decision against upgradeable proxies (opting for immutable versioned contracts) to confirm it satisfies course criteria for cryptographic tamper-evidence.
