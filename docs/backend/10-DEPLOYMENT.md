# 10 --- Deployment

The proposal does not specify a hosting target. **Do not assume** a
provider, domain, reverse proxy, CPU/RAM/disk, or existing services.
Phase 0 discovers what exists; the owner chooses the target
(**OWNER DECISION**).

## 1. Local development (required deliverable)

`docker compose up` must start: PostgreSQL, the API, the web app
(dev server or static build behind a simple proxy), a local Hardhat
node, a local S3-compatible store (e.g. MinIO) **or** a documented
Cloudinary dev account, and a mail catcher (e.g. MailHog/Mailpit).
Verify image versions and options against current official docs; pin
versions; do not use `latest`.

```text
services: postgres, api, web, hardhat-node, object-store, mailcatcher
volumes:  pgdata, objectdata
network:  private bridge; only web (and optionally api) published
```

Commands to provide in `README`/`Makefile`: `setup`, `dev`, `migrate`,
`seed`, `test`, `contracts:test`, `contracts:deploy:local`, `lint`.

## 2. Demonstration / production-like deployment

Choose after discovery. Typical options to present to the owner with
trade-offs: a single VPS or home server with Docker Compose; a managed
PaaS plus managed PostgreSQL. The agent proposes, the owner decides.

Requirements regardless of target:

-   HTTPS only; HSTS; secure cookies/headers (see security doc).
-   PostgreSQL on a persistent volume or managed service; not exposed to
    the internet.
-   Object storage private by default; access through short-lived
    signed URLs after authorisation checks.
-   Blockchain RPC endpoint and relayer key supplied via secrets;
    **network allow-list contains only test/private networks** and the
    app refuses to start if `CHAIN_ID` matches a known mainnet
    (maintain a deny-list in code).
-   Time zone configuration `TZ=Asia/Dhaka` for jobs; DB stays UTC.
-   Health endpoints: `/healthz` (process), `/readyz` (DB, storage,
    chain RPC, queue lag). Chain/AI degraded ≠ app down.
-   Log to stdout in structured JSON with request ids; no secrets or
    personal data in logs.
-   Reverse proxy limits request body size; upload limits enforced in
    the app too.
-   Restart policy `unless-stopped`; verify reboot persistence.

## 3. Migrations and releases

-   Migrations run as a separate step before app start; forward-only;
    re-running is safe.
-   Contracts are deployed per agreement by the app; **template
    bytecode/ABI changes require a new template version** and never
    alter deployed instances.
-   Record each release: git SHA, migration version, template versions.

## 4. Backup and restore

-   PostgreSQL: scheduled `pg_dump` (daily) plus WAL/PITR if available;
    encrypted; retention policy agreed with owner; store off the host.
-   Object storage: versioned bucket or periodic sync; anchored files
    must never be deleted or overwritten (use object lock/versioning if
    supported).
-   Secrets: documented recovery procedure for the wallet-encryption key
    — **losing it makes all platform-managed wallets unusable**; store
    securely offline.
-   Chain: test-network data is not a backup source. For a private
    chain, back up the node data directory and genesis config.
-   Provide `scripts/backup.sh` and `scripts/restore.sh` and a
    **restore drill** documented in the runbook; the drill must verify
    that integrity checks still return `verified` after restoring DB and
    files.

## 5. Resource notes for the agent

Measure, don't guess: record host CPU/RAM/disk in
`docs/host-discovery.md`. PDF rendering and AI image handling are the
heaviest tasks; keep concurrency low and configurable.
