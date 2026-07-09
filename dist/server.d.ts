/**
 * @fileoverview Express Server Entry Point
 *
 * Bootstraps the Antigravity App — FIFA World Cup 2026 Stadium
 * Operations Platform. Wires together all services, middleware,
 * and controllers using dependency injection.
 *
 * **Startup order**:
 * 1. Load and validate environment variables (fail-fast on missing keys).
 * 2. Instantiate services (cache, Gemini, Maps, intelligence, assistant).
 * 3. Create Express app with security middleware.
 * 4. Mount route controllers.
 * 5. Register error handlers.
 * 6. Start listening.
 */
/**
 * Creates and configures the Express application.
 *
 * Exported as a function (not a side effect) so that integration
 * tests can create isolated app instances without starting the
 * HTTP listener.
 */
export declare function createApp(): {
    app: import("express-serve-static-core").Express;
    config: import("./config/env").EnvConfig;
};
//# sourceMappingURL=server.d.ts.map