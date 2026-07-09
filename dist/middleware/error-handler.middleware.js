"use strict";
/**
 * @fileoverview Secure Error Handler Middleware
 *
 * Global Express error handler that ensures NO raw stack traces,
 * internal error messages, or Google Cloud API error details are
 * ever leaked to the client.
 *
 * **Security model**: Internal errors are logged with full detail
 * for debugging, while external responses contain only safe,
 * generic messages. The mapping is deterministic — the same error
 * type always produces the same safe message — so error responses
 * can't be used to probe the system's internals.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandlerMiddleware = errorHandlerMiddleware;
exports.notFoundMiddleware = notFoundMiddleware;
const api_types_1 = require("../types/api.types");
/* ------------------------------------------------------------------ */
/*  Error Classification                                               */
/* ------------------------------------------------------------------ */
/**
 * Maps known error patterns to safe, user-facing messages.
 *
 * Using a `Map` for O(1) lookups when classifying errors.
 * The keys are substrings that appear in common Google API
 * error messages — matched case-insensitively.
 */
const SAFE_ERROR_MESSAGES = new Map([
    ['api key', { status: 403, message: 'Service temporarily unavailable. Please try again later.' }],
    ['401', { status: 401, message: 'Authentication error. Please contact support.' }],
    ['403', { status: 403, message: 'Access denied. Please verify your credentials.' }],
    ['429', { status: 429, message: 'Too many requests. Please wait a moment and try again.' }],
    ['quota', { status: 429, message: 'Service capacity reached. Please try again shortly.' }],
    ['timeout', { status: 504, message: 'Request timed out. Please try again.' }],
    ['econnrefused', { status: 503, message: 'Service temporarily unavailable.' }],
    ['enotfound', { status: 503, message: 'Service temporarily unavailable.' }],
    ['prompt injection', { status: 400, message: 'Your query could not be processed. Please rephrase your question.' }],
    ['invalid matchid', { status: 400, message: 'Invalid match identifier format.' }],
    ['unknown stadium', { status: 400, message: 'Invalid stadium identifier.' }],
]);
/**
 * Classifies an error into a safe status code and message.
 *
 * Searches the error message for known patterns. Returns the first
 * match, or a generic 500 response if no pattern matches.
 *
 * @param error — The caught error object.
 * @returns Safe status code and message for the client.
 */
function classifyError(error) {
    const errorMsg = error.message.toLowerCase();
    for (const [pattern, safeResponse] of SAFE_ERROR_MESSAGES) {
        if (errorMsg.includes(pattern.toLowerCase())) {
            return safeResponse;
        }
    }
    /* Default: generic server error that reveals nothing. */
    return {
        status: 500,
        message: 'An unexpected error occurred. Please try again later.',
    };
}
/* ------------------------------------------------------------------ */
/*  Middleware                                                         */
/* ------------------------------------------------------------------ */
/**
 * Global error handler middleware.
 *
 * Express identifies error handlers by their 4-parameter signature.
 * This MUST be the last middleware registered on the app.
 *
 * **Logging**: In production, errors should be forwarded to a
 * structured logging service (e.g., Cloud Logging). The `console.error`
 * call here is a placeholder that captures the full error detail
 * for local development.
 *
 * **Security**: The response body NEVER contains:
 * - Stack traces
 * - Internal file paths
 * - Google API error details
 * - Environment variable names
 */
function errorHandlerMiddleware(err, _req, res, _next) {
    /**
     * Internal logging — captures full error for debugging.
     * In production, replace with Cloud Logging or similar.
     */
    console.error('[ERROR]', {
        message: err.message,
        stack: err.stack,
        timestamp: new Date().toISOString(),
    });
    /* Classify and send safe response */
    const { status, message } = classifyError(err);
    res.status(status).json((0, api_types_1.createErrorResponse)(message));
}
/**
 * 404 handler for unmatched routes.
 *
 * Registered before the error handler to catch requests to
 * non-existent endpoints.
 */
function notFoundMiddleware(_req, res) {
    res.status(404).json((0, api_types_1.createErrorResponse)('The requested endpoint does not exist.', 'NOT_FOUND'));
}
//# sourceMappingURL=error-handler.middleware.js.map