"use strict";
/**
 * @fileoverview API Rate Limiter Middleware
 *
 * Protects Google API budgets by limiting the number of requests
 * per client per time window. Uses `express-rate-limit` for
 * production-grade rate limiting.
 *
 * **Per-endpoint configuration**: Navigation routes get higher
 * limits (time-sensitive during a match) while AI chat routes
 * get lower limits (more expensive per call due to Gemini billing).
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.assistantRateLimiter = exports.navigationRateLimiter = exports.crowdRateLimiter = void 0;
exports.createRateLimiter = createRateLimiter;
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
/**
 * Creates a rate limiter with the specified configuration.
 *
 * **Why function factory instead of a static instance?** Different
 * endpoints need different rate limits. The factory pattern lets
 * each controller register its own limiter while sharing the
 * configuration logic.
 *
 * @param windowMs     — Time window in milliseconds.
 * @param maxRequests  — Maximum requests per window.
 * @param endpointName — Human-readable name for error messages.
 * @returns Configured express-rate-limit middleware.
 */
function createRateLimiter(windowMs, maxRequests, endpointName) {
    return (0, express_rate_limit_1.default)({
        windowMs,
        max: maxRequests,
        /**
         * Standard headers communicate rate limit status to clients.
         * This allows frontend code to show "please wait" messages
         * before hitting the hard limit.
         */
        standardHeaders: true,
        legacyHeaders: false,
        /**
         * Custom error response that matches our ApiError shape.
         * Never reveals internal rate limit configuration.
         */
        message: {
            success: false,
            message: `Too many requests to ${endpointName}. Please try again later.`,
            code: 'RATE_LIMIT_EXCEEDED',
            timestamp: new Date().toISOString(),
        },
    });
}
/**
 * Pre-configured rate limiter for crowd analysis endpoints.
 * 30 requests per minute — balances real-time needs with API costs.
 */
exports.crowdRateLimiter = createRateLimiter(60_000, 30, 'crowd analysis');
/**
 * Pre-configured rate limiter for navigation endpoints.
 * 60 requests per minute — higher limit because navigation
 * is time-sensitive during peak match periods.
 */
exports.navigationRateLimiter = createRateLimiter(60_000, 60, 'navigation');
/**
 * Pre-configured rate limiter for fan assistant endpoints.
 * 20 requests per minute — lower limit because each Gemini
 * call is more expensive and responses are cacheable.
 */
exports.assistantRateLimiter = createRateLimiter(60_000, 20, 'fan assistant');
//# sourceMappingURL=rate-limiter.middleware.js.map