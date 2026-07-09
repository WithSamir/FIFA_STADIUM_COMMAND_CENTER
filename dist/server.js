"use strict";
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const compression_1 = __importDefault(require("compression"));
const path_1 = __importDefault(require("path"));
const env_1 = require("./config/env");
const gemini_service_1 = require("./services/gemini.service");
const maps_service_1 = require("./services/maps.service");
const crowd_intelligence_service_1 = require("./services/crowd-intelligence.service");
const fan_assistant_service_1 = require("./services/fan-assistant.service");
const cache_service_1 = require("./services/cache.service");
const crowd_controller_1 = require("./controllers/crowd.controller");
const navigation_controller_1 = require("./controllers/navigation.controller");
const assistant_controller_1 = require("./controllers/assistant.controller");
const error_handler_middleware_1 = require("./middleware/error-handler.middleware");
/* ------------------------------------------------------------------ */
/*  Bootstrap                                                          */
/* ------------------------------------------------------------------ */
/**
 * Creates and configures the Express application.
 *
 * Exported as a function (not a side effect) so that integration
 * tests can create isolated app instances without starting the
 * HTTP listener.
 */
function createApp() {
    /* Step 1: Load environment configuration */
    const config = (0, env_1.loadEnvConfig)();
    /* Step 2: Instantiate services with dependency injection */
    const crowdCache = new cache_service_1.CacheService(config.cacheMaxEntries, config.cacheDefaultTtlSeconds);
    const routeCache = new cache_service_1.CacheService(config.cacheMaxEntries, config.cacheDefaultTtlSeconds);
    const faqCache = new cache_service_1.CacheService(config.cacheMaxEntries, config.cacheDefaultTtlSeconds);
    const geminiService = new gemini_service_1.GeminiService(config);
    const mapsService = new maps_service_1.MapsService(config);
    const crowdService = new crowd_intelligence_service_1.CrowdIntelligenceService(geminiService, crowdCache);
    const assistantService = new fan_assistant_service_1.FanAssistantService(geminiService, faqCache);
    /* Step 3: Create Express app with security middleware */
    const app = (0, express_1.default)();
    /**
     * Trust the first proxy hop (Cloud Run's Google Frontend).
     * Required for express-rate-limit to read client IPs from
     * the X-Forwarded-For header set by Cloud Run's load balancer.
     * Without this, rate-limit throws ERR_ERL_UNEXPECTED_X_FORWARDED_FOR.
     */
    app.set('trust proxy', 1);
    /**
     * Helmet sets security headers (CSP, X-Frame-Options, etc.).
     * Configured to allow Google Maps and Google Fonts resources.
     */
    app.use((0, helmet_1.default)({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "'unsafe-inline'", 'https://maps.googleapis.com'],
                styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
                fontSrc: ["'self'", 'https://fonts.gstatic.com'],
                imgSrc: ["'self'", 'https://maps.googleapis.com', 'https://maps.gstatic.com', 'data:'],
                connectSrc: ["'self'", 'https://routes.googleapis.com', 'https://generativelanguage.googleapis.com'],
            },
        },
    }));
    app.use((0, cors_1.default)());
    app.use((0, compression_1.default)());
    app.use(express_1.default.json({ limit: '10kb' }));
    app.use(express_1.default.urlencoded({ extended: false, limit: '10kb' }));
    /* Serve static frontend files */
    app.use(express_1.default.static(path_1.default.join(__dirname, 'public')));
    /* Step 4: Mount API routes */
    app.use('/api/crowd', (0, crowd_controller_1.createCrowdController)(crowdService));
    app.use('/api/navigate', (0, navigation_controller_1.createNavigationController)(mapsService, routeCache));
    app.use('/api/assistant', (0, assistant_controller_1.createAssistantController)(assistantService));
    /**
     * Health check endpoint — used by load balancers and monitoring.
     * Returns minimal data to avoid leaking configuration details.
     */
    app.get('/api/health', (_req, res) => {
        res.json({
            status: 'healthy',
            service: 'antigravity-fifa-2026',
            timestamp: new Date().toISOString(),
        });
    });
    /* Step 5: Register error handlers (must be LAST) */
    app.use(error_handler_middleware_1.notFoundMiddleware);
    app.use(error_handler_middleware_1.errorHandlerMiddleware);
    return { app, config };
}
/* ------------------------------------------------------------------ */
/*  Start Server                                                       */
/* ------------------------------------------------------------------ */
/**
 * Start the HTTP server only when run directly (not imported by tests).
 *
 * The `require.main === module` check prevents the server from
 * auto-starting when imported by test files.
 */
if (require.main === module) {
    try {
        const { app, config } = createApp();
        app.listen(config.port, () => {
            console.log(`
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║   ⚽  ANTIGRAVITY APP — FIFA World Cup 2026                  ║
║   Stadium Operations Platform                                ║
║                                                              ║
║   Server running on http://localhost:${config.port}                ║
║   Environment: ${config.nodeEnv.padEnd(44)}║
║                                                              ║
║   API Endpoints:                                             ║
║   • POST /api/crowd/analyze                                  ║
║   • GET  /api/crowd/status/:stadiumId                        ║
║   • POST /api/crowd/redistribute                             ║
║   • POST /api/navigate/route                                 ║
║   • GET  /api/navigate/transit/:stadiumId                    ║
║   • POST /api/navigate/avoid-crowd                           ║
║   • POST /api/assistant/query                                ║
║   • GET  /api/assistant/faq                                  ║
║   • GET  /api/health                                         ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
      `);
        });
    }
    catch (error) {
        console.error('Failed to start server:', error.message);
        process.exit(1);
    }
}
//# sourceMappingURL=server.js.map