# 02 — Hardhat Project Setup

## 1. Project Directory Layout (Decision D21 Candidate)

To maintain absolute separation between off-chain Next.js frontend/backend code and on-chain Solidity contracts, the Hardhat project resides in an isolated directory: `packages/contracts/` (or root `contracts/`).

```text
Rent_A_Basa/
├── contracts/                        # Smart contract workspace
│   ├── contracts/                    # Solidity source files
│   │   ├── AgreementRecord.sol       # Agreement anchoring contract
│   │   ├── PaymentRecord.sol         # Payment and deposit ledger
│   │   ├── TenancyReview.sol         # Tenancy review contract
│   │   ├── interfaces/               # Solidity interfaces
│   │   │   ├── IAgreementRecord.sol
│   │   │   ├── IPaymentRecord.sol
│   │   │   └── ITenancyReview.sol
│   │   └── common/                   # Shared libraries and errors
│   │       ├── Errors.sol            # Custom revert errors
│   │       └── Types.sol             # Shared struct definitions
│   ├── ignition/                     # Hardhat Ignition deployment modules
│   │   └── modules/
│   │       └── RentABasaModule.ts    # Deployment pipeline module
│   ├── test/                         # TypeScript test suite
│   │   ├── AgreementRecord.test.ts
│   │   ├── PaymentRecord.test.ts
│   │   ├── TenancyReview.test.ts
│   │   └── fixtures/                 # Test accounts, canonical payloads
│   ├── scripts/                      # Utility scripts (e.g. export ABI)
│   │   └── export-artifacts.ts       # Copies ABIs to src/blockchain/artifacts
│   ├── hardhat.config.ts             # Hardhat runtime configuration
│   ├── tsconfig.json                 # TypeScript compiler configuration
│   └── package.json                  # Contract package dependencies
```

---

## 2. Dependency Policy and Tooling

All dependencies are strictly pinned to audited stable versions. Use of `latest` or loose semver ranges (`*` or `>`) is forbidden.

### 2.1. Core Tooling Stack (Verified against Official Docs)
- **Hardhat**: `hardhat ^2.22.x` (Standard EVM development environment)
- **Hardhat Toolbox**: `@nomicfoundation/hardhat-toolbox ^5.0.0` (includes Ethers.js v6, Hardhat Ignition, TypeChain, Mocha, Chai, Gas Reporter)
- **Hardhat Ignition**: `@nomicfoundation/hardhat-ignition-ethers ^0.15.x` (Declarative deployment system)
- **OpenZeppelin Contracts**: `@openzeppelin/contracts ^5.0.x` (Standard access controls, reentrancy guards, cryptographic utilities)
- **TypeChain**: `@typechain/hardhat ^9.1.x` and `@typechain/ethers-v6 ^0.5.x` (Generates strongly-typed TypeScript bindings from ABIs)
- **Solidity Compiler**: `0.8.24` (or `0.8.28`) with Shanghai / Cancun EVM target

```json
{
  "name": "@rent-a-basa/contracts",
  "version": "1.0.0",
  "private": true,
  "devDependencies": {
    "@nomicfoundation/hardhat-toolbox": "^5.0.0",
    "@openzeppelin/contracts": "^5.0.2",
    "@typechain/ethers-v6": "^0.5.1",
    "@typechain/hardhat": "^9.1.0",
    "@types/chai": "^4.3.16",
    "@types/mocha": "^10.0.6",
    "@types/node": "^20.12.7",
    "dotenv": "^16.4.5",
    "hardhat": "^2.22.5",
    "hardhat-gas-reporter": "^2.1.1",
    "solidity-coverage": "^0.8.12",
    "ts-node": "^10.9.2",
    "typechain": "^8.3.2",
    "typescript": "^5.4.5"
  }
}
```

---

## 3. Hardhat Configuration (`hardhat.config.ts`)

```typescript
import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import * as dotenv from "dotenv";

dotenv.config();

const SEPOLIA_RPC_URL = process.env.SEPOLIA_RPC_URL || "https://rpc.sepolia.org";
const RELAYER_PRIVATE_KEY = process.env.RELAYER_PRIVATE_KEY || "0x0000000000000000000000000000000000000000000000000000000000000001";
const ETHERSCAN_API_KEY = process.env.ETHERSCAN_API_KEY || "";

const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
      evmVersion: "cancun",
    },
  },
  networks: {
    hardhat: {
      chainId: 31337,
    },
    localhost: {
      url: "http://127.0.0.1:8545",
      chainId: 31337,
    },
    sepolia: {
      url: SEPOLIA_RPC_URL,
      accounts: [RELAYER_PRIVATE_KEY],
      chainId: 11155111,
    },
  },
  etherscan: {
    apiKey: {
      sepolia: ETHERSCAN_API_KEY,
    },
  },
  gasReporter: {
    enabled: process.env.REPORT_GAS === "true",
    currency: "USD",
  },
  typechain: {
    outDir: "typechain-types",
    target: "ethers-v6",
  },
};

export default config;
```

---

## 4. Mainnet Guard and Reproducible Builds

### 4.1. Runtime Chain ID Denial Filter
To enforce Hard Rule 3 ("Never add mainnet config or real funds"), the deployment scripts and the Next.js blockchain adapter contain a mandatory hardcoded rejection list:

```typescript
const FORBIDDEN_MAINNET_CHAIN_IDS = new Set([
  1,     // Ethereum Mainnet
  56,    // BNB Smart Chain Mainnet
  137,   // Polygon PoS Mainnet
  42161, // Arbitrum One Mainnet
  10,    // Optimism Mainnet
  8453,  // Base Mainnet
]);

export function validateTestnetOnly(chainId: number): void {
  if (FORBIDDEN_MAINNET_CHAIN_IDS.has(chainId)) {
    throw new Error(
      `CRITICAL SECURITY VIOLATION: Execution attempted on mainnet chainId ${chainId}. Rent_A_Basa is restricted to test networks only.`
    );
  }
}
```

### 4.2. Artifact Synchronization Pipeline
When contracts are compiled (`npx hardhat compile`), TypeChain outputs TypeScript types, and an automated export script copies ABI JSON files into `src/blockchain/artifacts/` inside the Next.js application, preventing copy-paste divergence.

---

## Open Questions / Needs Verification

- **OQ-HP-01**: Should `contracts/` use npm/pnpm workspaces linked to the root Next.js `package.json`, or operate as an independent standalone package with its own `node_modules`? *(Standalone avoids dependency conflicts between Next.js React 19 and Hardhat)*.
- **OQ-HP-02**: Verification of Sepolia RPC rate limits on public endpoints vs. requiring an Alchemy/Infura API key.

---

## Needs Human Review

- Review of `hardhat.config.ts` optimizer settings (200 runs) and verification that no private keys or secrets are committed.
