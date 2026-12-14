/**
 * ==============================================================================
 * Rent_A_Basa - Database Migration Runner
 * File: src/server/db/db.migrate.ts
 *
 * Description:
 *   Lightweight, deterministic SQL migration runner for PostgreSQL.
 *   Reads *.sql files from `src/server/migrations/`, tracks applied migrations
 *   in `schema_migrations`, and executes pending ones inside a transaction.
 *
 * Usage:
 *   npx ts-node --compiler-options '{"module":"commonjs"}' src/server/db/db.migrate.ts
 *   or via package.json script: npm run db:migrate
 * ==============================================================================
 */

import fs from "fs";
import path from "path";
import { query, withTransaction, dbPool } from "./db.client";

/**
 * Ensures the `schema_migrations` tracking table exists.
 */
async function ensureMigrationsTable(): Promise<void> {
  await query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) UNIQUE NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

/**
 * Retrieves the list of already applied migration file names.
 */
async function getAppliedMigrations(): Promise<Set<string>> {
  const result = await query<{ name: string }>(
    "SELECT name FROM schema_migrations ORDER BY id ASC"
  );
  return new Set(result.rows.map((r) => r.name));
}

/**
 * Discovers and applies all pending migration files in alphanumeric sequence.
 */
export async function runMigrations(): Promise<{ applied: string[]; skipped: string[] }> {
  console.log("🚀 [Migration] Starting database migration process...");

  await ensureMigrationsTable();
  const appliedSet = await getAppliedMigrations();

  const migrationsDir = path.join(process.cwd(), "src", "server", "migrations");

  if (!fs.existsSync(migrationsDir)) {
    console.log("⚠️ [Migration] Migrations directory not found:", migrationsDir);
    return { applied: [], skipped: [] };
  }

  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  const applied: string[] = [];
  const skipped: string[] = [];

  for (const file of files) {
    if (appliedSet.has(file)) {
      skipped.push(file);
      console.log(`⏩ [Migration] Already applied: ${file}`);
      continue;
    }

    const filePath = path.join(migrationsDir, file);
    const sqlContent = fs.readFileSync(filePath, "utf-8");

    console.log(`⏳ [Migration] Applying: ${file}...`);

    await withTransaction(async (client) => {
      // Execute the migration DDL/DML script
      await client.query(sqlContent);
      // Record this migration in the tracking table
      await client.query(
        "INSERT INTO schema_migrations (name) VALUES ($1)",
        [file]
      );
    });

    applied.push(file);
    console.log(`✅ [Migration] Successfully applied: ${file}`);
  }

  console.log(`🏁 [Migration] Summary: ${applied.length} applied, ${skipped.length} skipped.`);
  return { applied, skipped };
}

// Allow direct CLI execution: node/ts-node
if (require.main === module) {
  runMigrations()
    .then(async () => {
      await dbPool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error("❌ [Migration Error]:", err);
      await dbPool.end();
      process.exit(1);
    });
}
