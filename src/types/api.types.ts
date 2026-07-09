/**
 * @fileoverview API Request/Response Types
 *
 * Generic wrapper types for all HTTP responses returned by the
 * Antigravity App. Using a discriminated union (`success: true | false`)
 * forces consumers to handle both success and error branches —
 * the TypeScript compiler won't let you access `.data` without
 * first narrowing via the `success` discriminant.
 */

/* ------------------------------------------------------------------ */
/*  Response Wrappers                                                  */
/* ------------------------------------------------------------------ */

/**
 * Successful API response.
 *
 * The generic `T` allows controllers to return strongly-typed
 * payloads (e.g., `ApiSuccess<CrowdReport>`) while keeping the
 * outer envelope consistent across all endpoints.
 */
export interface ApiSuccess<T> {
  readonly success: true;
  readonly data: T;
  readonly timestamp: string;
}

/**
 * Error API response.
 *
 * The `message` is always a safe, user-facing string — never a raw
 * stack trace or internal Google API error. The optional `code`
 * provides a machine-readable error identifier for frontend handling.
 */
export interface ApiError {
  readonly success: false;
  readonly message: string;
  readonly code?: string;
  readonly timestamp: string;
}

/**
 * Discriminated union of success and error responses.
 * Controllers always return this type, ensuring exhaustive handling.
 */
export type ApiResponse<T> = ApiSuccess<T> | ApiError;

/**
 * Paginated list response for endpoints that return collections.
 */
export interface PaginatedResponse<T> {
  readonly success: true;
  readonly data: readonly T[];
  readonly pagination: {
    readonly page: number;
    readonly pageSize: number;
    readonly totalItems: number;
    readonly totalPages: number;
  };
  readonly timestamp: string;
}

/* ------------------------------------------------------------------ */
/*  Request Types                                                      */
/* ------------------------------------------------------------------ */

/**
 * Fan assistant chat query payload.
 *
 * `sessionId` groups messages into a conversation so that Gemini
 * can maintain context across turns. `languageCode` is optional —
 * if omitted, the fan-assistant service asks Gemini to auto-detect
 * the language from the query text.
 */
export interface AssistantQuery {
  readonly query: string;
  /** ISO 639-1 code, e.g. `"en"`, `"es"`, `"ar"`. Optional. */
  readonly languageCode?: string;
  /** Groups messages into a conversation for context continuity. */
  readonly sessionId?: string;
  /** Stadium context for location-aware responses. */
  readonly stadiumId?: string;
  /** Current match for schedule-aware responses. */
  readonly matchId?: string;
}

/**
 * Fan assistant response payload.
 *
 * `detectedLanguage` is always populated — either from the request
 * or via Gemini auto-detection — so the frontend can update its
 * UI language accordingly.
 */
export interface AssistantResponse {
  readonly response: string;
  readonly detectedLanguage: string;
  readonly sessionId: string;
  /** Whether this response was served from cache. */
  readonly cached: boolean;
  /** Processing time in milliseconds (for performance monitoring). */
  readonly processingTimeMs: number;
}

/* ------------------------------------------------------------------ */
/*  Helper                                                             */
/* ------------------------------------------------------------------ */

/**
 * Factory for creating a standardised success response.
 *
 * Centralised here so that all controllers produce identical
 * envelope shapes without duplicating the timestamp logic.
 */
export function createSuccessResponse<T>(data: T): ApiSuccess<T> {
  return {
    success: true,
    data,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Factory for creating a standardised error response.
 *
 * The `message` parameter should already be sanitised — this
 * function does NOT perform additional sanitisation because the
 * error-handler middleware is responsible for that boundary.
 */
export function createErrorResponse(message: string, code?: string): ApiError {
  return {
    success: false,
    message,
    code,
    timestamp: new Date().toISOString(),
  };
}
