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

// In-memory sliding window store (bounded to prevent memory exhaustion)
const rateLimitStore = new Map<string, RateLimitRecord>();
const MAX_RATE_LIMIT_KEYS = 10000;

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
  identifier?: string; // Optional secondary identifier (e.g., normalized email)
  identifierOnly?: boolean; // When true and identifier is set, enforce identifier bucket only (IP checked separately)
}

/**
 * Extracts client IP safely, avoiding untrusted client-spoofable X-Forwarded-For
 * headers unless explicitly operating behind a trusted proxy.
 */
export function extractClientIp(req: NextRequest): string {
  const trustProxy =
    process.env.TRUST_PROXY === "true" || process.env.NODE_ENV === "test";

  if (trustProxy) {
    const forwardedFor = req.headers.get("x-forwarded-for");
    if (forwardedFor) {
      const parts = forwardedFor
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (parts.length > 0) {
        // Right-most hop is appended by the trusted proxy
        return parts[parts.length - 1];
      }
    }

    const realIp = req.headers.get("x-real-ip")?.trim();
    if (realIp) {
      return realIp;
    }
  }

  return (req as NextRequest & { ip?: string }).ip || "direct-client";
}

function checkBucket(
  rateLimitKey: string,
  maxRequests: number,
  windowMs: number,
  keyPrefix: string
): NextResponse | null {
  const now = Date.now();
  const cutoff = now - windowMs;

  const record = rateLimitStore.get(rateLimitKey) || { timestamps: [] };
  const recentTimestamps = record.timestamps.filter((ts) => ts > cutoff);

  if (recentTimestamps.length >= maxRequests) {
    const oldestTimestamp = recentTimestamps[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldestTimestamp + windowMs - now) / 1000)
    );
    return apiTooManyRequests(
      `Rate limit exceeded for ${keyPrefix}. Please retry after ${retryAfterSeconds} seconds.`,
      retryAfterSeconds
    );
  }

  // Evict oldest entry if store reaches cap
  if (!rateLimitStore.has(rateLimitKey) && rateLimitStore.size >= MAX_RATE_LIMIT_KEYS) {
    const oldestKey = rateLimitStore.keys().next().value;
    if (oldestKey !== undefined) {
      rateLimitStore.delete(oldestKey);
    }
  }

  recentTimestamps.push(now);
  rateLimitStore.set(rateLimitKey, { timestamps: recentTimestamps });

  return null;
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
  const {
    maxRequests,
    windowSeconds,
    keyPrefix = "general",
    identifier,
    identifierOnly = false,
  } = options;
  const windowMs = windowSeconds * 1000;

  if (!(identifierOnly && identifier && identifier.trim())) {
    const ip = extractClientIp(req);
    const ipBlocked = checkBucket(`${keyPrefix}:ip:${ip}`, maxRequests, windowMs, keyPrefix);
    if (ipBlocked) {
      return ipBlocked;
    }
  }

  if (identifier && identifier.trim()) {
    const normalizedId = identifier.trim().toLowerCase();
    const idBlocked = checkBucket(
      `${keyPrefix}:id:${normalizedId}`,
      maxRequests,
      windowMs,
      keyPrefix
    );
    if (idBlocked) {
      return idBlocked;
    }
  }

  return null;
}
