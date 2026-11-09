# Title: add-migration
# Description: Add a PostgreSQL migration for Rent_A_Basa safely and test it on a fresh database.

Step 1: Re-read the relevant tables in `docs/05-DATABASE.md`. Decide the
smallest change needed.

Step 2: Create a forward-only migration in `db/migrations/` with a
timestamped name. Use `IF NOT EXISTS`-safe patterns where the tool
allows; no data loss; no destructive change without owner approval.

Step 3: Keep conventions: uuid keys, `timestamptz`, `numeric(12,2)` for
money, `created_at/updated_at`, indexes for filter/sort columns, unique
`dedupe_key` where duplicates must be impossible.

Step 4: For locked/immutable tables add or update the protective trigger.
`audit_log` stays append-only.

Step 5: Run migrations on a brand-new database, then run them again to
confirm re-running is safe. Run `seed` with synthetic data.

Step 6: Add or update repository/service tests and update
`docs/05-DATABASE.md` if the design changed.
