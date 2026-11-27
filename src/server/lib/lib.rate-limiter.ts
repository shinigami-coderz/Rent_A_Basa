/**
 * Rent_A_Basa - In-Memory Sliding Window Rate Limiter
 * File: src/server/lib/lib.rate-limiter.ts
 *
 * Description:
 *   Guards public authentication endpoints and relayer operations from brute-force
 *   attacks, credential stuffing, and gas exhaustion (SEC-06).
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { apiTooManyRequests } from "./lib.response";

interface RateLimitRecord {
  timestamps: number[];
}

// In-memory sliding window store
const rateLimitStore = new Map<string, RateLimitRecord>();

// Clean up stale entries every 5 minutes to prevent memory leaks
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, record] of rateLimitStore.entries()) {
      const active = record.timestamps.filter((ts) => now - ts < 15 * 60 * 1000);
      if (active.length === 0) {
        rateLimitStore.delete(key);
      } else {
        rateLimitStore.set(key, { timestamps: active });
      }
    }
  }, 5 * 60 * 1000).unref();
}

export interface RateLimitOptions {
  maxRequests: number; // Max allowed requests in window
  windowSeconds: number; // Window duration in seconds
  keyPrefix?: string; // Namespace prefix (e.g., 'login', 'signup', 'relayer')
}

/**
 * Checks whether an incoming request exceeds the configured rate limit.
 *
 * @param req - Incoming NextRequest
 * @param options - Limits and window configuration
 * @returns NextResponse with 429 status if rate limited, or null if allowed
 */
export function checkRateLimit(
  req: NextRequest,
  options: RateLimitOptions
): NextResponse | null {
  const { maxRequests, windowSeconds, keyPrefix = "general" } = options;

  // Extract client IP address
  const forwardedFor = req.headers.get("x-forwarded-for");
  const ip = forwardedFor ? forwardedFor.split(",")[0].trim() : "127.0.0.1";
  const rateLimitKey = `${keyPrefix}:${ip}`;

  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const cutoff = now - windowMs;

  const record = rateLimitStore.get(rateLimitKey) || { timestamps: [] };
  const recentTimestamps = record.timestamps.filter((ts) => ts > cutoff);

  if (recentTimestamps.length >= maxRequests) {
    const oldestTimestamp = recentTimestamps[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldestTimestamp + windowMs - now) / 1000));
    return apiTooManyRequests(
      `Rate limit exceeded for ${keyPrefix}. Please retry after ${retryAfterSeconds} seconds.`,
      retryAfterSeconds
    );
  }

  recentTimestamps.push(now);
  rateLimitStore.set(rateLimitKey, { timestamps: recentTimestamps });

  return null;
}
