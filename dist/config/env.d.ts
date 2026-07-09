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
/**
 * Typed configuration object.
 *
 * All properties are `readonly` to prevent accidental mutation
 * after initialisation. Sensitive keys (API keys) are stored as
 * regular strings because they need to be passed to SDK constructors,
 * but they are never logged or serialised by the error handler.
 */
export interface EnvConfig {
    /** Google Gemini API key — required for AI features. */
    readonly geminiApiKey: string;
    /** Google Maps Platform API key — required for routing. */
    readonly googleMapsApiKey: string;
    /** Express server port. Defaults to 3000. */
    readonly port: number;
    /** Runtime environment. Defaults to 'development'. */
    readonly nodeEnv: string;
    /** Firebase project ID (optional — stubs used if absent). */
    readonly firebaseProjectId: string;
    /** Rate-limit window in milliseconds. Defaults to 60 000 (1 minute). */
    readonly rateLimitWindowMs: number;
    /** Maximum requests per rate-limit window. Defaults to 100. */
    readonly rateLimitMaxRequests: number;
    /** Default cache TTL in seconds. Defaults to 300 (5 minutes). */
    readonly cacheDefaultTtlSeconds: number;
    /** Maximum cache entries before LRU eviction. Defaults to 1 000. */
    readonly cacheMaxEntries: number;
}
/**
 * Loads and validates all environment variables into a frozen config object.
 *
 * The function is NOT called at module scope so that test files can
 * set `process.env` values before calling `loadEnvConfig()` explicitly.
 * In production, `server.ts` calls this once at startup.
 */
export declare function loadEnvConfig(): EnvConfig;
//# sourceMappingURL=env.d.ts.map