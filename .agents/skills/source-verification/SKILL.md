---
name: source-verification
description: Use before integrating any external dependency in Rent_A_Basa (AI provider and model, blockchain network or RPC, storage, email, ID verification, payment-related or legal claim). Verifies from official docs and records provenance instead of relying on memory.
---

# Source verification

## Goal
No external fact enters the code from memory. Verify it, record it, or
mark it blocked.

## Steps
1. State precisely what you need to know (e.g. "does provider X accept
   PDF input in Bangla and return JSON-schema output; what are the
   rate limits and data-retention terms").
2. Find the **official** documentation or terms page; note URL and the
   date you read it. Prefer the vendor's own docs over blog posts.
3. Append an entry to `docs/source-register.md`:
   - Dependency, purpose, version/model id
   - Capabilities and limits relied upon
   - Terms: data retention, training use, permitted use
   - Cost estimate and quota
   - Status: **Verified** / **Blocked (unknown)** / **Owner decision**
   - Link and date checked
4. For AI providers, test with synthetic Bangla and English fixtures and
   record observed quality; never use real documents.
5. If terms forbid the use case or cannot be found, stop at the adapter
   interface, mark **Blocked**, and ask the owner.

## Constraints
- No legal conclusions (stamp duty, registration, evidentiary status).
  Record only what an authoritative source states and flag for the
  owner's legal review.
- Do not sign up for services, enter payment details or fund wallets;
  ask the owner.
