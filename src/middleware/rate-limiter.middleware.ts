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

import rateLimit from 'express-rate-limit';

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
export function createRateLimiter(
  windowMs: number,
  maxRequests: number,
  endpointName: string
) {
  return rateLimit({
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
export const crowdRateLimiter = createRateLimiter(60_000, 30, 'crowd analysis');

/**
 * Pre-configured rate limiter for navigation endpoints.
 * 60 requests per minute — higher limit because navigation
 * is time-sensitive during peak match periods.
 */
export const navigationRateLimiter = createRateLimiter(60_000, 60, 'navigation');

/**
 * Pre-configured rate limiter for fan assistant endpoints.
 * 20 requests per minute — lower limit because each Gemini
 * call is more expensive and responses are cacheable.
 */
export const assistantRateLimiter = createRateLimiter(60_000, 20, 'fan assistant');
