/**
 * ==============================================================================
 * Rent_A_Basa - Health Diagnostic Route Handler
 * Endpoint: GET /api/health
 *
 * Description:
 *   Health check endpoint consumed by Docker, load balancers, and monitoring.
 *   Returns process uptime and executes a live PostgreSQL connection probe.
 *   Responds with HTTP 200 when healthy, or HTTP 503 if database is disconnected.
 * ==============================================================================
 */

import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/server/db/db.client";

/**
 * Handle GET requests for health check probing.
 */
export async function GET() {
  const dbHealth = await checkDatabaseHealth();
  const exposeDetails = process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test";

  const responseBody = {
    status: dbHealth.connected ? "healthy" : "degraded",
    message: dbHealth.connected
      ? "Rent_A_Basa backend services and database are healthy"
      : exposeDetails
      ? `Health check failed: Database disconnected (${dbHealth.error || "connection timeout"})`
      : "Health check failed: Database unavailable",
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: dbHealth.connected
      ? {
          status: "connected",
          latencyMs: dbHealth.latencyMs,
        }
      : {
          status: "disconnected",
          ...(exposeDetails ? { error: dbHealth.error } : {}),
        },
  };

  // Return HTTP 200 if connected, HTTP 503 Service Unavailable if database is unreachable
  return NextResponse.json(responseBody, {
    status: dbHealth.connected ? 200 : 503,
  });
}
