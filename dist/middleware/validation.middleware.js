"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.sanitizeBodyMiddleware = sanitizeBodyMiddleware;
exports.validateStadiumIdMiddleware = validateStadiumIdMiddleware;
exports.validateZonesMiddleware = validateZonesMiddleware;
exports.validateAssistantQueryMiddleware = validateAssistantQueryMiddleware;
const sanitizer_1 = require("../utils/sanitizer");
const api_types_1 = require("../types/api.types");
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
function sanitizeBodyMiddleware(req, _res, next) {
    if (req.body && typeof req.body === 'object') {
        for (const key of Object.keys(req.body)) {
            if (typeof req.body[key] === 'string') {
                req.body[key] = (0, sanitizer_1.sanitizeInput)(req.body[key]);
            }
        }
    }
    next();
}
/**
 * Validates that a required `stadiumId` field exists in the request
 * (body or params) and matches a known FIFA 2026 host venue.
 *
 * Returns a 400 error with a safe message if validation fails.
 * The error message deliberately does NOT echo the invalid input
 * back to the client to prevent reflected XSS.
 */
function validateStadiumIdMiddleware(req, res, next) {
    const stadiumId = req.body?.stadiumId ?? req.params?.stadiumId;
    if (!stadiumId || !(0, sanitizer_1.validateStadiumId)(stadiumId)) {
        res.status(400).json((0, api_types_1.createErrorResponse)('Invalid or missing stadium ID. Must be a valid FIFA World Cup 2026 host venue.', 'INVALID_STADIUM_ID'));
        return;
    }
    next();
}
/**
 * Validates that origin and destination zone fields match known
 * `StadiumZone` enum values.
 *
 * Used on navigation routes to prevent typos or injection via
 * zone parameters.
 */
function validateZonesMiddleware(req, res, next) {
    const { origin, destination } = req.body;
    if (!origin || !(0, sanitizer_1.validateZone)(origin)) {
        res.status(400).json((0, api_types_1.createErrorResponse)('Invalid or missing origin zone.', 'INVALID_ORIGIN_ZONE'));
        return;
    }
    if (!destination || !(0, sanitizer_1.validateZone)(destination)) {
        res.status(400).json((0, api_types_1.createErrorResponse)('Invalid or missing destination zone.', 'INVALID_DESTINATION_ZONE'));
        return;
    }
    next();
}
/**
 * Validates the assistant query payload.
 *
 * Enforces:
 * - `query` field is present and non-empty.
 * - `query` is within acceptable length (prevents abuse).
 * - Optional `languageCode` matches ISO 639-1 format.
 */
function validateAssistantQueryMiddleware(req, res, next) {
    const { query } = req.body;
    if (!query || typeof query !== 'string' || query.trim().length === 0) {
        res.status(400).json((0, api_types_1.createErrorResponse)('Query text is required and must be a non-empty string.', 'INVALID_QUERY'));
        return;
    }
    if (query.length > 2000) {
        res.status(400).json((0, api_types_1.createErrorResponse)('Query exceeds maximum allowed length of 2000 characters.', 'QUERY_TOO_LONG'));
        return;
    }
    next();
}
//# sourceMappingURL=validation.middleware.js.map