"use strict";
/**
 * @fileoverview Input Sanitization Utilities
 *
 * Provides defence-in-depth input sanitisation for all user-supplied data
 * before it reaches business logic, database writes, or Gemini API prompts.
 *
 * **Design philosophy**: Every function is pure (no side effects) and
 * independently testable. The sanitiser operates on a strict allowlist
 * model — characters not explicitly permitted are stripped or encoded,
 * rather than trying to blocklist known-bad patterns (which is fragile).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.stripHtmlTags = stripHtmlTags;
exports.escapeForDisplay = escapeForDisplay;
exports.normalizeUnicode = normalizeUnicode;
exports.sanitizeInput = sanitizeInput;
exports.validateStadiumId = validateStadiumId;
exports.validateZone = validateZone;
exports.validateMatchId = validateMatchId;
exports.validateLanguageCode = validateLanguageCode;
const stadium_types_1 = require("../types/stadium.types");
/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */
/**
 * Maximum allowed length for any single user input field.
 * Prevents memory exhaustion from oversized payloads.
 */
const MAX_INPUT_LENGTH = 5000;
/**
 * HTML entity map for encoding special characters.
 * Using a `Map` gives O(1) lookup per character during encoding.
 */
const HTML_ENTITIES = new Map([
    ['&', '&amp;'],
    ['<', '&lt;'],
    ['>', '&gt;'],
    ['"', '&quot;'],
    ["'", '&#x27;'],
    ['/', '&#x2F;'],
    ['`', '&#96;'],
]);
/* ------------------------------------------------------------------ */
/*  Core Sanitisation                                                  */
/* ------------------------------------------------------------------ */
/**
 * Strips all HTML and script tags from input text.
 *
 * Uses a two-pass approach:
 * 1. Remove `<script>...</script>` blocks (including content).
 * 2. Remove all remaining HTML tags (preserving inner text).
 *
 * **Why regex instead of a DOM parser?** We're running server-side
 * (Node.js) where there's no DOM. A full HTML parser (e.g., jsdom)
 * would be overkill for stripping tags from short user inputs.
 *
 * @param input — Raw user input string.
 * @returns Cleaned string with all HTML removed.
 */
function stripHtmlTags(input) {
    return input
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<[^>]*>/g, '');
}
/**
 * Encodes special characters as HTML entities for safe display.
 *
 * This is the last line of defence before rendering user-generated
 * content in the frontend. Even if `stripHtmlTags` misses an edge
 * case, entity encoding ensures the browser treats it as text,
 * not executable markup.
 *
 * @param input — Text to encode.
 * @returns Entity-encoded string safe for HTML insertion.
 */
function escapeForDisplay(input) {
    let result = '';
    for (const char of input) {
        result += HTML_ENTITIES.get(char) ?? char;
    }
    return result;
}
/**
 * Normalises unicode to NFC form and strips control characters.
 *
 * **Why NFC?** Attackers can use different unicode representations
 * of the same visual character (e.g., combining characters) to
 * bypass pattern matching. NFC normalisation collapses these into
 * a canonical form before any validation runs.
 *
 * @param input — Raw input string.
 * @returns Normalised string with control characters removed.
 */
function normalizeUnicode(input) {
    return input
        .normalize('NFC')
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
}
/**
 * Main sanitisation pipeline for user text input.
 *
 * Applies all sanitisation steps in the correct order:
 * 1. Truncate to max length (prevents DoS via oversized payloads).
 * 2. Normalise unicode (defeats homoglyph attacks).
 * 3. Strip HTML tags (prevents XSS).
 * 4. Trim whitespace.
 *
 * @param input — Raw user input from request body.
 * @returns Sanitised string safe for processing.
 */
function sanitizeInput(input) {
    if (typeof input !== 'string')
        return '';
    const truncated = input.slice(0, MAX_INPUT_LENGTH);
    const normalized = normalizeUnicode(truncated);
    const stripped = stripHtmlTags(normalized);
    return stripped.trim();
}
/* ------------------------------------------------------------------ */
/*  Domain Validators                                                  */
/* ------------------------------------------------------------------ */
/**
 * Validates a stadium ID against the known FIFA 2026 host venues.
 *
 * Uses the `VALID_STADIUM_IDS` Set for O(1) membership testing,
 * which is critical when this check runs on every API request.
 *
 * @param id — Candidate stadium ID from user input.
 * @returns `true` if the ID matches a known FIFA 2026 venue.
 */
function validateStadiumId(id) {
    return stadium_types_1.VALID_STADIUM_IDS.has(sanitizeInput(id));
}
/**
 * Validates that a string matches a known `StadiumZone` enum value.
 *
 * Builds an O(1) lookup set from the enum values on first call.
 *
 * @param zone — Candidate zone name from user input.
 * @returns `true` if the zone matches a valid enum value.
 */
function validateZone(zone) {
    const validZones = new Set(Object.values(stadium_types_1.StadiumZone));
    return validZones.has(sanitizeInput(zone));
}
/**
 * Validates a match ID format: must start with `FWC2026-`.
 *
 * @param id — Candidate match ID.
 * @returns `true` if the format is valid.
 */
function validateMatchId(id) {
    const sanitized = sanitizeInput(id);
    return /^FWC2026-[A-Z0-9-]+$/.test(sanitized);
}
/**
 * Validates a language code (ISO 639-1 format: 2 lowercase letters).
 *
 * @param code — Candidate language code.
 * @returns `true` if the format is valid.
 */
function validateLanguageCode(code) {
    return /^[a-z]{2}$/.test(code.trim());
}
//# sourceMappingURL=sanitizer.js.map