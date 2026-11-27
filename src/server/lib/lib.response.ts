/**
 * Rent_A_Basa - Standardized API Response Utilities
 * File: src/server/lib/lib.response.ts
 *
 * Description:
 *   Standardizes error and success JSON responses across all Next.js API route handlers.
 *   Ensures that EVERY failed API response explicitly provides a clear, human-readable `message`
 *   explaining exactly why the request failed (e.g. formatted validation errors, unauthorized,
 *   forbidden, not found, or internal errors).
 *
 * Complies with:
 *   - Consistency across frontend, mobile, and API consumers
 *   - Preserves both `message` and `error` properties for complete backwards compatibility
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextResponse } from "next/server";
import { ZodError } from "zod";

/**
 * Standard structured API error payload
 */
export interface ApiErrorPayload {
  success: false;
  message: string;
  error: string;
  code?: string;
  details?: Record<string, any> | any[];
}

/**
 * Returns a generic standardized API error response.
 *
 * @param message - Descriptive failure message
 * @param status - HTTP status code (defaults to 400)
 * @param code - Error code (defaults to "BAD_REQUEST")
 * @param details - Optional extra error details
 */
export function apiError(
  message: string,
  status: number = 400,
  code: string = "BAD_REQUEST",
  details?: any
): NextResponse<ApiErrorPayload> {
  return NextResponse.json(
    {
      success: false,
      message,
      error: message,
      code,
      ...(details !== undefined ? { details } : {}),
    },
    { status }
  );
}

/**
 * Returns a standardized 409 Conflict error response.
 *
 * @param message - Descriptive conflict message
 * @param details - Optional extra error details
 */
export function apiConflict(
  message: string,
  details?: any
): NextResponse<ApiErrorPayload> {
  return apiError(message, 409, "CONFLICT", details);
}

/**
 * Extracts a concise, human-readable explanation from a Zod validation error.
 * Formats issues like "monthlyRentBdt: Monthly rent must be a positive BDT amount; rentDueDay: Rent due day must be between 1 and 28".
 *
 * @param error - The ZodError object
 * @returns Formatted string explaining which fields failed and why
 */
export function formatZodError(error: ZodError): string {
  if (!error.issues || error.issues.length === 0) {
    return "Invalid input data";
  }

  const fieldMessages = error.issues.map((issue) => {
    const fieldPath = issue.path
      .filter((segment) => typeof segment === "string" || typeof segment === "number")
      .join(".");
    return fieldPath ? `${fieldPath}: ${issue.message}` : issue.message;
  });

  return fieldMessages.join("; ");
}

/**
 * Returns a standardized 400 or 422 response for Zod validation failures with the exact failure reasons in `message`.
 *
 * @param error - The ZodError encountered during safeParse
 * @param customPrefix - Optional custom prefix (defaults to "Validation failed")
 * @param status - HTTP status code (defaults to 400)
 */
export function apiValidationError(
  error: ZodError,
  customPrefix: string = "Validation failed",
  status: number = 400
): NextResponse<ApiErrorPayload> {
  const reason = formatZodError(error);
  const fullMessage = reason ? `${customPrefix}: ${reason}` : customPrefix;
  const fieldErrors = error.flatten ? error.flatten().fieldErrors : undefined;

  return NextResponse.json(
    {
      success: false,
      message: fullMessage,
      error: fullMessage,
      code: "VALIDATION_ERROR",
      details: fieldErrors,
    },
    { status }
  );
}

/**
 * Returns a standardized 401 Unauthorized error response explaining why authorization failed.
 *
 * @param message - Descriptive failure message
 */
export function apiUnauthorized(
  message: string = "Unauthorized: A valid authentication token is required to access this resource"
): NextResponse<ApiErrorPayload> {
  return NextResponse.json(
    {
      success: false,
      message,
      error: message,
      code: "UNAUTHORIZED",
    },
    { status: 401 }
  );
}

/**
 * Returns a standardized 403 Forbidden error response explaining why the action was rejected.
 *
 * @param message - Descriptive failure message
 */
export function apiForbidden(
  message: string = "Forbidden: You do not have permission to access or modify this resource"
): NextResponse<ApiErrorPayload> {
  return NextResponse.json(
    {
      success: false,
      message,
      error: message,
      code: "FORBIDDEN",
    },
    { status: 403 }
  );
}

/**
 * Returns a standardized 404 Not Found error response identifying what resource is missing.
 *
 * @param message - Descriptive failure message identifying the missing entity
 */
export function apiNotFound(
  message: string = "Resource not found"
): NextResponse<ApiErrorPayload> {
  return NextResponse.json(
    {
      success: false,
      message,
      error: message,
      code: "NOT_FOUND",
    },
    { status: 404 }
  );
}

/**
 * Returns a standardized 400 Bad Request error response.
 *
 * @param message - Descriptive failure message
 * @param code - Optional error code (defaults to "BAD_REQUEST")
 * @param details - Optional extra error details
 */
export function apiBadRequest(
  message: string,
  code: string = "BAD_REQUEST",
  details?: any
): NextResponse<ApiErrorPayload> {
  return NextResponse.json(
    {
      success: false,
      message,
      error: message,
      code,
      ...(details !== undefined ? { details } : {}),
    },
    { status: 400 }
  );
}

/**
 * Returns a standardized 500 Internal Server Error response.
 *
 * @param error - The caught error
 * @param defaultMessage - Fallback message if error has no message
 */
export function apiInternalError(
  error: any,
  defaultMessage: string = "An unexpected internal server error occurred"
): NextResponse<ApiErrorPayload> {
  const exposeDetails =
    process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test";

  const errorMessage =
    exposeDetails && error instanceof Error && error.message
      ? error.message
      : exposeDetails && typeof error === "string"
      ? error
      : defaultMessage;

  return NextResponse.json(
    {
      success: false,
      message: errorMessage,
      error: errorMessage,
      code: "INTERNAL_SERVER_ERROR",
    },
    { status: 500 }
  );
}

/**
 * Returns a standardized 429 Too Many Requests response for rate-limiting enforcement.
 *
 * @param message - User-facing rate limit explanation
 * @param retryAfterSeconds - Seconds client must wait before retrying
 */
export function apiTooManyRequests(
  message: string = "Too many requests. Please try again later.",
  retryAfterSeconds: number = 60
): NextResponse<ApiErrorPayload> {
  const response = apiError(message, 429, "RATE_LIMIT_EXCEEDED", {
    retryAfterSeconds,
  });
  response.headers.set("Retry-After", String(retryAfterSeconds));
  return response;
}
