/**
 * @fileoverview Input Validation Middleware
 *
 * Express middleware that validates and sanitises all incoming request
 * bodies before they reach controllers. Acts as the first line of
 * defence against XSS, injection, and malformed payloads.
 *
 * **Design**: Each validator is a higher-order function that returns
 * an Express middleware. This pattern allows validators to be composed
 * on a per-route basis — the navigation controller can require
 * stadium ID validation while the assistant controller validates
 * query text length.
 */
import { Request, Response, NextFunction } from 'express';
/**
 * Middleware that sanitises all string fields in the request body.
 *
 * Iterates over every string property in `req.body` and applies
 * the `sanitizeInput()` pipeline (truncate → normalise unicode →
 * strip HTML → trim). Non-string fields are left untouched.
 *
 * **Why mutate req.body?** Express middleware conventionally mutates
 * the request object for downstream handlers. Creating a new object
 * would break middleware composition patterns.
 */
export declare function sanitizeBodyMiddleware(req: Request, _res: Response, next: NextFunction): void;
/**
 * Validates that a required `stadiumId` field exists in the request
 * (body or params) and matches a known FIFA 2026 host venue.
 *
 * Returns a 400 error with a safe message if validation fails.
 * The error message deliberately does NOT echo the invalid input
 * back to the client to prevent reflected XSS.
 */
export declare function validateStadiumIdMiddleware(req: Request, res: Response, next: NextFunction): void;
/**
 * Validates that origin and destination zone fields match known
 * `StadiumZone` enum values.
 *
 * Used on navigation routes to prevent typos or injection via
 * zone parameters.
 */
export declare function validateZonesMiddleware(req: Request, res: Response, next: NextFunction): void;
/**
 * Validates the assistant query payload.
 *
 * Enforces:
 * - `query` field is present and non-empty.
 * - `query` is within acceptable length (prevents abuse).
 * - Optional `languageCode` matches ISO 639-1 format.
 */
export declare function validateAssistantQueryMiddleware(req: Request, res: Response, next: NextFunction): void;
//# sourceMappingURL=validation.middleware.d.ts.map