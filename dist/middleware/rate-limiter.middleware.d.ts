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
export declare function createRateLimiter(windowMs: number, maxRequests: number, endpointName: string): import("express-rate-limit").RateLimitRequestHandler;
/**
 * Pre-configured rate limiter for crowd analysis endpoints.
 * 30 requests per minute — balances real-time needs with API costs.
 */
export declare const crowdRateLimiter: import("express-rate-limit").RateLimitRequestHandler;
/**
 * Pre-configured rate limiter for navigation endpoints.
 * 60 requests per minute — higher limit because navigation
 * is time-sensitive during peak match periods.
 */
export declare const navigationRateLimiter: import("express-rate-limit").RateLimitRequestHandler;
/**
 * Pre-configured rate limiter for fan assistant endpoints.
 * 20 requests per minute — lower limit because each Gemini
 * call is more expensive and responses are cacheable.
 */
export declare const assistantRateLimiter: import("express-rate-limit").RateLimitRequestHandler;
//# sourceMappingURL=rate-limiter.middleware.d.ts.map