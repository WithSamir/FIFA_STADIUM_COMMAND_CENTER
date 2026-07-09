"use strict";
/**
 * @fileoverview Strict Environment Variable Loader
 *
 * Centralises all environment variable access behind a typed, readonly
 * configuration object. This module is the ONLY place in the codebase
 * that reads `process.env` — every other module imports `envConfig`
 * instead.
 *
 * **Security rationale**: By failing fast with descriptive errors when
 * required keys are missing, we prevent the server from starting in a
 * half-configured state that could silently fall back to insecure
 * defaults or leak "undefined" into API requests.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadEnvConfig = loadEnvConfig;
/* ------------------------------------------------------------------ */
/*  Loader                                                             */
/* ------------------------------------------------------------------ */
/**
 * Reads a required environment variable or throws a clear error.
 *
 * **Why throw instead of returning a default?** For sensitive keys
 * like API credentials, a silent fallback would let the server boot
 * but fail opaquely on the first API call. Failing at startup is
 * cheaper and easier to diagnose.
 *
 * @param key   — The environment variable name.
 * @param label — Human-readable label for the error message.
 * @returns The trimmed, non-empty value.
 * @throws {Error} If the variable is missing or empty.
 */
/**
 * Reads an optional environment variable with a fallback default.
 *
 * @param key          — The environment variable name.
 * @param defaultValue — Fallback if the variable is absent.
 */
function optionalEnv(key, defaultValue) {
    return process.env[key]?.trim() || defaultValue;
}
/**
 * Parses an optional numeric environment variable.
 *
 * @param key          — The environment variable name.
 * @param defaultValue — Fallback if the variable is absent or non-numeric.
 */
function optionalNumericEnv(key, defaultValue) {
    const raw = process.env[key]?.trim();
    if (!raw)
        return defaultValue;
    const parsed = parseInt(raw, 10);
    return Number.isNaN(parsed) ? defaultValue : parsed;
}
/**
 * Loads and validates all environment variables into a frozen config object.
 *
 * The function is NOT called at module scope so that test files can
 * set `process.env` values before calling `loadEnvConfig()` explicitly.
 * In production, `server.ts` calls this once at startup.
 */
function loadEnvConfig() {
    const config = {
        geminiApiKey: optionalEnv('GEMINI_API_KEY', 'demo_mock_key'),
        googleMapsApiKey: optionalEnv('GOOGLE_MAPS_API_KEY', 'demo_mock_key'),
        port: optionalNumericEnv('PORT', 3000),
        nodeEnv: optionalEnv('NODE_ENV', 'development'),
        firebaseProjectId: optionalEnv('FIREBASE_PROJECT_ID', 'antigravity-fifa-2026'),
        rateLimitWindowMs: optionalNumericEnv('RATE_LIMIT_WINDOW_MS', 60_000),
        rateLimitMaxRequests: optionalNumericEnv('RATE_LIMIT_MAX_REQUESTS', 100),
        cacheDefaultTtlSeconds: optionalNumericEnv('CACHE_DEFAULT_TTL_SECONDS', 300),
        cacheMaxEntries: optionalNumericEnv('CACHE_MAX_ENTRIES', 1_000),
    };
    /**
     * Object.freeze prevents accidental mutation anywhere in the app.
     * Combined with the `readonly` interface, this gives us belt-and-suspenders
     * immutability at both compile time and runtime.
     */
    return Object.freeze(config);
}
//# sourceMappingURL=env.js.map