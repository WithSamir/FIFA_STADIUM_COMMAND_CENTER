"use strict";
/**
 * @fileoverview API Request/Response Types
 *
 * Generic wrapper types for all HTTP responses returned by the
 * Antigravity App. Using a discriminated union (`success: true | false`)
 * forces consumers to handle both success and error branches —
 * the TypeScript compiler won't let you access `.data` without
 * first narrowing via the `success` discriminant.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSuccessResponse = createSuccessResponse;
exports.createErrorResponse = createErrorResponse;
/* ------------------------------------------------------------------ */
/*  Helper                                                             */
/* ------------------------------------------------------------------ */
/**
 * Factory for creating a standardised success response.
 *
 * Centralised here so that all controllers produce identical
 * envelope shapes without duplicating the timestamp logic.
 */
function createSuccessResponse(data) {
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
function createErrorResponse(message, code) {
    return {
        success: false,
        message,
        code,
        timestamp: new Date().toISOString(),
    };
}
//# sourceMappingURL=api.types.js.map