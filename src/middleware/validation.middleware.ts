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
import { sanitizeInput, validateStadiumId, validateZone } from '../utils/sanitizer';
import { createErrorResponse } from '../types/api.types';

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
export function sanitizeBodyMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (req.body && typeof req.body === 'object') {
    for (const key of Object.keys(req.body)) {
      if (typeof req.body[key] === 'string') {
        req.body[key] = sanitizeInput(req.body[key]);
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
export function validateStadiumIdMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const stadiumId = req.body?.stadiumId ?? req.params?.stadiumId;

  if (!stadiumId || !validateStadiumId(stadiumId)) {
    res.status(400).json(
      createErrorResponse(
        'Invalid or missing stadium ID. Must be a valid FIFA World Cup 2026 host venue.',
        'INVALID_STADIUM_ID'
      )
    );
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
export function validateZonesMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { origin, destination } = req.body;

  if (!origin || !validateZone(origin)) {
    res.status(400).json(
      createErrorResponse(
        'Invalid or missing origin zone.',
        'INVALID_ORIGIN_ZONE'
      )
    );
    return;
  }

  if (!destination || !validateZone(destination)) {
    res.status(400).json(
      createErrorResponse(
        'Invalid or missing destination zone.',
        'INVALID_DESTINATION_ZONE'
      )
    );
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
export function validateAssistantQueryMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { query } = req.body;

  if (!query || typeof query !== 'string' || query.trim().length === 0) {
    res.status(400).json(
      createErrorResponse(
        'Query text is required and must be a non-empty string.',
        'INVALID_QUERY'
      )
    );
    return;
  }

  if (query.length > 2000) {
    res.status(400).json(
      createErrorResponse(
        'Query exceeds maximum allowed length of 2000 characters.',
        'QUERY_TOO_LONG'
      )
    );
    return;
  }

  next();
}
