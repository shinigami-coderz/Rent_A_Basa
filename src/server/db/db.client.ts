/**
 * ==============================================================================
 * Rent_A_Basa - PostgreSQL Database Client & Connection Pool
 * File: src/server/db/db.client.ts
 *
 * Description:
 *   Manages the PostgreSQL connection pool using `pg`. Implements a global
 *   singleton pattern to prevent socket exhaustion during Next.js App Router
 *   hot-reloading in development. Provides transaction utilities and
 *   connectivity health diagnostic checks.
 * ==============================================================================
 */

import { Pool, PoolClient, QueryResult, QueryResultRow } from "pg";
import { env } from "../config/config.env";

// Declare global variable for Node.js global scope to persist pool across HMR
declare global {
  // eslint-disable-next-line no-var
  var __postgresPool: Pool | undefined;
}

/**
 * Creates and configures a new PostgreSQL Connection Pool.
 * Configured with bounds suitable for containerized and serverless environments.
 */
function createPool(): Pool {
  // If connecting to remote DBs (like Neon or AWS), enable SSL with production certificate validation (SEC-05)
  const isSsl = env.DATABASE_URL.includes("sslmode=require") || env.NODE_ENV === "production";
  const isProduction = env.NODE_ENV === "production";
  const allowInsecureTls = process.env.DB_SSL_ALLOW_INSECURE === "true";

  const sslOption = isSsl
    ? {
        rejectUnauthorized: isProduction ? !allowInsecureTls : false,
        ca: process.env.DB_CA_CERT,
      }
    : undefined;

  return new Pool({
    connectionString: env.DATABASE_URL,
    max: 10,                     // Maximum number of active connections in the pool
    idleTimeoutMillis: 30000,   // Close idle connections after 30 seconds
    connectionTimeoutMillis: 10000, // Timeout connection attempts after 10 seconds
    ssl: sslOption,
  });
}

/**
 * Singleton database connection pool instance.
 * Reuses the existing pool on global scope in development to prevent leaks.
 */
export const dbPool = global.__postgresPool || createPool();

if (env.NODE_ENV !== "production") {
  global.__postgresPool = dbPool;
}

/**
 * Execute a parameterized SQL query safely through the pool.
 *
 * @template R - The expected row shape conforming to QueryResultRow
 * @param text - Parameterized SQL statement (e.g. `SELECT * FROM users WHERE id = $1`)
 * @param params - Array of parameter values preventing SQL injection
 * @returns QueryResult containing rows and row count
 *
 * @example
 * const result = await query<UserRow>("SELECT * FROM users WHERE email = $1", [email]);
 */
export async function query<R extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<R>> {
  const start = Date.now();
  const res = await dbPool.query<R>(text, params);
  const duration = Date.now() - start;

  if (env.NODE_ENV === "development") {
    // Log normalized query in development for performance and debugging audit
    const sanitizedQuery = text.replace(/\s+/g, " ").trim();
    console.log(`[DB] ${sanitizedQuery} | Execution: ${duration}ms | Rows: ${res.rowCount ?? 0}`);
  }

  return res;
}

/**
 * Execute a group of database operations atomically within a transaction block.
 * Automatically issues BEGIN, commits on completion, or rolls back on any thrown exception.
 *
 * @template T - Return type of the transactional callback
 * @param callback - Async function receiving a dedicated PoolClient to run queries
 * @returns The resolved value of the callback function
 *
 * @example
 * const order = await withTransaction(async (client) => {
 *   await client.query("UPDATE accounts SET balance = balance - $1 WHERE id = $2", [100, senderId]);
 *   await client.query("UPDATE accounts SET balance = balance + $1 WHERE id = $2", [100, receiverId]);
 *   return { success: true };
 * });
 */
export async function withTransaction<T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await dbPool.connect();
  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    // Always release the acquired client back to the pool
    client.release();
  }
}

/**
 * Performs a lightweight health check probe (`SELECT 1`) to assess PostgreSQL connectivity.
 *
 * @returns Object indicating connection status, roundtrip latency in ms, or error message
 */
export async function checkDatabaseHealth(): Promise<{
  connected: boolean;
  latencyMs?: number;
  error?: string;
}> {
  try {
    const start = Date.now();
    await dbPool.query("SELECT 1 AS health");
    const latencyMs = Date.now() - start;
    return { connected: true, latencyMs };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { connected: false, error: message };
  }
}
