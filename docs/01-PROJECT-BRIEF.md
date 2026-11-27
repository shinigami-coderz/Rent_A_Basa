# 01 --- Project Brief

## 1. Project name

**Rent_A_Basa — Rental Agreement and Deposit Tracker**

Course context: Software Development Project (SDP-4). Design
prototype repository: `Rent_A_Basa_WebDesign`. Use the identifier
`rent-a-basa` for repos and packages, `rent_a_basa` for database and
code identifiers, and "Rent_A_Basa " as the display name.

## 2. Problem

Renting is the most common housing arrangement in Dhaka and other large
Bangladeshi cities, yet tenancies run on paper agreements, verbal
promises and phone calls.

- Tenants cannot recover advance deposits because nobody recorded the
  flat's condition at move-in.
- Landlords cannot prove damage at move-out.
- Notice periods, rent-increase conditions and payment histories are
  forgotten or disputed.
- Finding a home or a reliable tenant depends on word of mouth, social
  media and brokers, with little verified information on either side.

## 3. Purpose

Build a web platform that connects landlords and tenants and keeps a
shared, tamper-evident record of the whole tenancy through this
workflow:

1.  **Listing and discovery** — landlords publish vacancies or tenant
    requests (photos, rent, location, conditions); people browse,
    filter and apply; landlords review and shortlist.
2.  **Agreement setup** — terms entered manually or extracted by AI from
    an uploaded Bangla/English agreement, then reviewed and confirmed
    by both parties.
3.  **AI smart-contract generation** — AI maps confirmed terms onto a
    vetted contract template, explains it in plain language, and both
    parties review and sign.
4.  **Blockchain-anchored records** — agreement hash and key events are
    recorded on-chain; photos and personal data stay off-chain, hashes
    only.
5.  **Tenancy management** — condition logs with timestamped photos,
    rent and utility records, maintenance requests, automated reminders.
6.  **Move-out and deposit settlement** — move-out photos compared with
    move-in, landlord proposes deductions with evidence, tenant
    responds item by item, outcome signed and recorded.

## 4. Target users and roles

| Role     | Capabilities                                                                                                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tenant   | Search, apply, post tenant requests, sign agreements, confirm condition logs, record payments, raise maintenance, respond to deductions                      |
| Landlord | Post listings, review/shortlist applicants, draft agreements, sign, confirm condition logs, record rent receipt, manage maintenance, propose deductions      |
| Admin    | Verify listings and users (per owner-decided method), moderate content, manage contract templates, view audit logs; building admin for Community (see below) |

## 5. Target environment

- Responsive web app, usable on low-end mobile browsers and slow
  networks. Bangla and English UI.
- Currency: Bangladeshi taka (৳). Time zone: `Asia/Dhaka`.
- Hosting: **not specified in the proposal**. Do not assume provider,
  domain, CPU/RAM or existing services. See `10-DEPLOYMENT.md`.
- Blockchain: EVM-compatible **test network or private permissioned
  chain only**.

## 6. Main capabilities

1.  Authentication and profiles (tenant, landlord, admin) with a two-tier verification model:
    - **Email Verification**: Mandatory for all registered users before application usage is permitted.
    - **National Identity (NID) Verification**: Mandatory for landlords before creating/publishing property listings, and mandatory for tenants before applying for properties, taking rent, or signing tenancy agreements.
2.  Rental listings and tenant requests (NID-verified landlords create listings; NID-verified tenants submit applications).
3.  House search, filters, saved listings, applications, shortlisting.
4.  Agreement record with AI term extraction and manual verification.
5.  AI smart-contract generation with plain-language preview, simulation
    and two-party signing.
6.  Blockchain recording of agreement and key transactions.
7.  Move-in condition log with timestamped photos and two-party
    confirmation.
8.  Rent and utility payment log with bill-splitting for shared flats.
9.  Maintenance request tracker (Open / In Progress / Resolved).
10. Move-out comparison with AI-suggested differences and item-by-item
    deposit deduction workflow.
11. Automated reminders for rent, renewals and notice deadlines.
12. Dispute timeline export (PDF) with integrity verification status.
13. Community space for a building (notice board and channels). It is
    one of the five designed screens but **not in the proposal text**;
    it is in scope and built last. See `02-REQUIREMENTS.md` FR-16.

## 7. Non-goals

- No legal advice. A blockchain record or smart contract does **not**
  replace a registered rental agreement or a qualified legal
  professional.
- No holding, escrow, processing or transfer of money. Rent and
  deposits are only recorded.
- No real cryptocurrency, mainnet deployment, tokens or wallets
  holding value.
- No personal data on-chain.
- No AI-written free-form Solidity.
- No automatic dispute rulings; AI comparison output is a suggestion.
- No bypassing the safeguards of any third-party service.
- No claiming records are "legally binding" or "court-admissible".

## 8. User-configurable settings

- Interface and notification language (Bangla / English).
- Notification channels (email, in-app) and reminder lead times.
- Rent due day, grace and late-fee rules (inside an agreement).
- Notice period, rent-increment rule (never / fixed / percentage),
  optional rent cap.
- Utilities included, house rules, custom conditions.
- Profile visibility and listing visibility.

## 9. Expected deliverables

- Frontend (React) and backend (Node.js/Express) applications.
- PostgreSQL migrations and seed/fixture data.
- Solidity contract templates, Hardhat tests, deployment scripts.
- AI service layer with prompts, JSON schemas and evaluation fixtures.
- Docker Compose for local development (and deployment files once the
  owner picks a host).
- Server-side PDF dispute timeline.
- Design document, database schema, contract templates documentation,
  evaluation results and user guide (proposal §8).
- Mandatory onboarding disclaimer (proposal §9).
- `.env.example` with placeholders only.
- Backup/restore instructions and operations runbook.
