# Blockchain and Backend Q&A Reference Guide

This document captures core architectural questions and answers regarding the **Rent_A_Basa** smart contracts, backend integration, network selection (Hardhat vs. Ganache vs. ETH), and the platform relayer / wallet model.

---

## Question 1: Smart Contract Parameters, Backend Operation & Network Selection

> **Question:**
> *Tell me all parameters of blockchain all smart contracts. Tell me how they work and what is this for.*
> *Also tell me the same for the backend part.*
> *Tell me can I use Ganache and ETH? Which is the most easy and user-friendly?*

### Part 1: All Smart Contracts, Parameters & How They Work

In Rent_A_Basa, smart contracts act as an **immutable, tamper-evident digital notary**. They do **not** hold or transfer money (Hard Rule 1); instead, they record cryptographic proofs of agreements, offline payments, and reviews.

---

#### 1. `AgreementRecord.sol` (Tenancy Agreement Anchor)
* **What it is for:** Anchors rental agreements on-chain. It enforces dual-signing (both landlord and tenant must sign) and manages the contract lifecycle (`Draft` ➔ `Active` ➔ `Concluded` / `Terminated` / `Disputed`).
* **Key Function:** `createAgreement(...)`
  | Parameter | Type | What it is & Example |
  | :--- | :--- | :--- |
  | `agreementId` | `bytes32` | Unique identifier (UUID converted to bytes32). |
  | `propertyId` | `bytes32` | Unique property identifier. |
  | `landlordWallet` | `address` | EVM wallet address of the landlord (e.g. `0x7099...`). |
  | `tenantWallet` | `address` | EVM wallet address of the tenant (e.g. `0x3C44...`). |
  | `agreementHash` | `bytes32` | SHA-256 hash of the canonical terms (rent, dates, rules). If any term is altered off-chain, the hash mismatches! (Zero PII on-chain per Hard Rule 2). |
  | `rentAmountBdt` | `uint256` | Monthly rent in Bangladeshi Taka (e.g. `25000`). |
  | `depositAmountBdt` | `uint256` | Security deposit amount in BDT (e.g. `50000`). |
  | `startTimestamp` | `uint64` | Tenancy start time as unix epoch (e.g. `1740816000`). |
  | `endTimestamp` | `uint64` | Tenancy expiration unix epoch. |
  | `noticePeriodDays`| `uint16` | Notice days required before move-out (e.g. `30`). |
  | `rentDueDay` | `uint8` | Day of the month rent is due (1 to 28). |
  | `templateType` | `uint8` | `0` = Fixed Term Residential, `1` = Periodic Month-to-Month, `2` = Commercial. |

* **Other Functions:**
  * `signAgreementDirect(agreementId)`: Landlord or tenant calls this directly with their wallet.
  * `signAgreementWithSignature(agreementId, signature)`: **Gasless signing!** The user signs an off-chain message in MetaMask; the platform relayer submits it on-chain and pays the gas.
  * `activateAgreement(agreementId)`: Automatically transitions status to `Active` once both parties have signed.
  * `concludeAgreement(agreementId)`: Marks the tenancy completed after the lease term ends.

---

#### 2. `PaymentRecord.sol` (Offline Payment Ledger)
* **What it is for:** An immutable on-chain record that an offline payment (bKash, Nagad, bank transfer, or cash) occurred and was confirmed by both parties.
* **Key Function:** `recordPayment(RecordPaymentParams params)`
  | Parameter | Type | What it is & Example |
  | :--- | :--- | :--- |
  | `paymentId` | `bytes32` | Unique payment record ID. |
  | `agreementId` | `bytes32` | The linked agreement (verified against `AgreementRecord`). |
  | `payerWallet` | `address` | Tenant wallet (or Landlord if deposit refund). |
  | `payeeWallet` | `address` | Landlord wallet (or Tenant). |
  | `paymentType` | `uint8` | `0` = Rent, `1` = Deposit, `2` = Utility, `3` = Deposit Refund, `4` = Late Fee. |
  | `amountBdt` | `uint256` | Payment amount in BDT (e.g. `25000`). |
  | `paymentPeriodMonth`| `uint8` | Rent month (1–12, or 0 for deposit). |
  | `paymentPeriodYear` | `uint16` | Rent year (e.g. `2025`). |
  | `receiptHash` | `bytes32` | SHA-256 hash of receipt data (TrxID, bank slip photo hash). |

* **Other Functions:**
  * `confirmPayment(paymentId)` / `confirmPaymentWithSignature(...)`: Payee confirms money was received in their bank/mobile wallet.
  * `disputePayment(paymentId, reasonHash)`: Payee reports non-receipt.
  * *Built-in Protection:* Prevents duplicate rent payments for the same agreement, month, and year.

---

#### 3. `TenancyReview.sol` (Reputation Anchor)
* **What it is for:** Decentralized rating and review ledger that prevents fake reviews or retaliatory deletion.
* **Key Function:** `submitReview(reviewId, agreementId, rating, reviewContentHash)`
  | Parameter | Type | What it is & Example |
  | :--- | :--- | :--- |
  | `reviewId` | `bytes32` | Unique review ID. |
  | `agreementId` | `bytes32` | The completed agreement (contract verifies agreement is `Concluded`). |
  | `rating` | `uint8` | Rating from 1 to 5 stars. |
  | `reviewContentHash`| `bytes32`| SHA-256 hash of the written feedback (no text on-chain). |

* **Other Functions:**
  * `getTrustMetrics(address party)`: Computes verified average score and count on-chain.
  * `revokeReview(reviewId, reasonHash)`: Emergency admin revocation (hate speech/extortion) that excludes it from scores while leaving an audit trail.

---

### Part 2: The Backend Subsystem & How It Works

The backend (Next.js 16 + Node.js + PostgreSQL) manages the application state and acts as the bridge between users and the blockchain:

1. **Authentication & Identity (`src/server/services/services.auth.ts`):**
   * Cookie-based HTTP-only JWT sessions.
   * **Two-Tier Verification:** Mandatory email verification + National ID (NID) review before any landlord can list a flat or any tenant can apply.
   * **Encryption at Rest:** Sensitive NID data is encrypted with AES-256-GCM before entering the database (Hard Rule 2).
2. **Canonical Hashing Engine (`src/server/lib/lib.canonical-json.ts` & `lib.hasher.ts`):**
   * Deterministically orders JSON keys so both server and smart contract calculate the exact same SHA-256 hash.
3. **Rent & Settlement Engine (`services.rent-schedule.ts` & `services.settlement.ts`):**
   * Generates month-by-month payment schedules with grace periods and fixed/capped rent increments.
   * Calculates move-out deposit deductions (damages, utility bills) and produces tamper-evident settlement statements.
4. **Blockchain Relayer & Event Indexer (`src/server/blockchain/`):**
   * **Relayer:** Submits transactions to the blockchain on behalf of users so normal users don't need to configure test networks or buy crypto.
   * **Indexer:** Listens for blockchain block events (`eth_getLogs`) and updates database statuses (`verified`, `mismatch`, `not_anchored`).

---

### Part 3: Can I use Ganache? Can I use ETH? Which is the most easy and user-friendly?

#### 1. Can you use [Ganache]?
* **Technically:** Ganache is a local Ethereum simulator.
* **Why you should NOT use Ganache for this project:**
  1. **Officially Deprecated:** Truffle Suite and Ganache were retired by Consensys in late 2023.
  2. **EVM Incompatibility:** Ganache does **not** support the latest EVM Cancun hard fork (`mcopy` opcode). The OpenZeppelin v5 contracts will fail to compile/execute on Ganache.
  3. **Hardhat Node is already built-in:** Your project already has Hardhat configured with full Cancun EVM support, automatic test accounts, and deterministic deployments.

#### 2. Can you use ETH?
* **On Testnets / Local (Hardhat 31337 or Sepolia):**
  * **YES, but ONLY for gas fees** (the small network fee to execute smart contracts).
  * On your local Hardhat node, you already have **10,000 free test ETH** on all 20 accounts.
* **For Paying Rent or Deposits:**
  * **NO (Hard Rule 1):** Rent_A_Basa never transfers crypto for rent or deposits. All money moves offline in **BDT (Bangladeshi Taka)** via bKash, Nagad, or bank accounts.
* **On Real Ethereum Mainnet:**
  * **STRICTLY BLOCKED (Hard Rule 3):** The platform includes a runtime security guard (`validateTestnetOnly`) that will refuse to start if connected to Ethereum Mainnet (ChainID 1) to prevent any risk to real funds.

---

### 🏆 Which is the Most Easy & User-Friendly Setup?

**The Winner:** **Hardhat Node (`http://127.0.0.1:8545`) + Remix IDE Desktop!**

| Feature | Hardhat Node + Remix Desktop | Ganache GUI |
| :--- | :--- | :--- |
| **Ease of Setup** | ⭐⭐⭐⭐⭐ **Instant** (`npx hardhat node` is already installed) | Requires downloading external third-party installer |
| **EVM Cancun (`mcopy`)** | ✅ **100% Supported** | ❌ **Not supported** (causes errors) |
| **Contract Interaction** | ✅ Interactive GUI (like Postman) in Remix | ❌ View-only block explorer (cannot call functions easily) |
| **Automated Deployments** | ✅ 1-command deployment (`npm run deploy:local`) | Requires manual configuration |
| **Pre-funded Test ETH** | ✅ 20 accounts with 10,000 ETH each | 10 accounts |

---

## Question 2: Relayer, MetaMask & Wallet Balances

> **Question:**
> *What is relayer and is the user need metamask wallet and balance?*

### 1. What is a Relayer?

In normal blockchains (like Ethereum), whenever someone wants to write data into a smart contract (e.g. sign a lease or confirm a payment), the blockchain charges a **gas fee** paid in cryptocurrency (ETH).

A **Relayer** is a background server wallet operated by the **Rent_A_Basa platform** that **pays 100% of the gas fees for the user**.

```text
+-----------------------+                    +-----------------------------+                    +-------------------------+
|   User (Landlord/     |                    |    Rent_A_Basa Relayer      |                    |     Smart Contract      |
|        Tenant)        |                    |      (Platform Server)      |                    |    (On Blockchain)      |
+-----------------------+                    +-----------------------------+                    +-------------------------+
           |                                                |                                                |
           |  1. Clicks "Sign Agreement"                     |                                                |
           |     (Creates a FREE digital signature)         |                                                |
           |----------------------------------------------->|                                                |
           |                                                |  2. Wraps signature into transaction           |
           |                                                |  3. PAYS THE ETH GAS FEE                       |
           |                                                |----------------------------------------------->|
           |                                                |                                                |  4. Contract verifies
           |                                                |                                                |     user's signature
           |                                                |<-----------------------------------------------|     and records state!
           |  5. UI updates: "Agreement Verified On-Chain!" |                                                |
           |<-----------------------------------------------|                                                |
```

The relayer acts like a free digital courier: the user signs the document with their digital pen, and the relayer carries it to the blockchain and pays the postage fee.

---

### 2. Does the User Need an ETH Balance?

### ❌ **NO. Zero balance is needed.**
* The user needs **0 ETH**, **0 crypto**, and **0 wallet balance**.
* They will **never** be asked to buy crypto, pay gas fees, or hold Ethereum.
* Rent and security deposits are paid offline in **BDT (Bangladeshi Taka)** via bKash, Nagad, bank transfer, or cash.

---

### 3. Does the User Need a MetaMask Wallet?

### ❌ **NO, not required for regular users.**

We designed Rent_A_Basa for Bangladeshi tenants and landlords who have never used Web3:

| User Type | Do they need MetaMask? | How signing works |
| :--- | :--- | :--- |
| **Normal User (Default)** | **NO** | When the user creates an account, the platform automatically generates a secure cryptographic keypair for them. When they click **"Sign Agreement"** or **"Confirm Payment"** on the website, it signs automatically behind the scenes. No extensions or Web3 knowledge required. |
| **Web3 User (Optional)** | **Optional** | If an advanced user prefers to use their own MetaMask, they can connect it. |

#### What happens if someone *does* use MetaMask?
Even if a user connects MetaMask:
* MetaMask will only show a **"Sign Message"** window (an EIP-191 / EIP-712 digital signature).
* Signing a message is **100% free** and requires **0 ETH balance**.
* The user's MetaMask does **not** send a blockchain transaction—it only signs a cryptographic string, which is then sent to our Relayer to execute.

---

### Summary
* **Relayer:** The platform's automated wallet that pays all blockchain gas fees behind the scenes.
* **User Balance:** **$0.00 / 0 ETH**.
* **MetaMask:** **Optional**. Regular users simply use the web app with their email, password, and NID verification.
