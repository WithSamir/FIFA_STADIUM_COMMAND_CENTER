"use strict";
/**
 * @fileoverview Crowd Management Controller
 *
 * Exposes HTTP endpoints for real-time crowd density analysis,
 * status monitoring, and AI-driven gate redistribution at FIFA
 * World Cup 2026 host stadiums.
 *
 * **Endpoint design**: Each endpoint follows the same pattern:
 * 1. Extract and validate parameters (done by middleware).
 * 2. Delegate to the service layer.
 * 3. Wrap the result in a standardised `ApiResponse`.
 * 4. Let the error handler catch any unhandled exceptions.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.createCrowdController = createCrowdController;
const express_1 = require("express");
const crowd_intelligence_service_1 = require("../services/crowd-intelligence.service");
const api_types_1 = require("../types/api.types");
const stadium_types_1 = require("../types/stadium.types");
const validation_middleware_1 = require("../middleware/validation.middleware");
const rate_limiter_middleware_1 = require("../middleware/rate-limiter.middleware");
/* ------------------------------------------------------------------ */
/*  Controller Factory                                                 */
/* ------------------------------------------------------------------ */
/**
 * Creates the crowd management router with injected dependencies.
 *
 * **Why dependency injection?** The controller doesn't instantiate
 * its own services. This makes testing trivial — tests can inject
 * mocked services without touching the production Gemini API.
 *
 * @param crowdService — Injected crowd intelligence service.
 * @returns Configured Express router.
 */
function createCrowdController(crowdService) {
    const router = (0, express_1.Router)();
    /**
     * POST /api/crowd/analyze
     *
     * Triggers a full crowd density analysis using the Gemini API.
     * Accepts a stadium ID and match ID, generates (or receives)
     * density data, and returns an AI-generated crowd report.
     *
     * **Request body**:
     * ```json
     * {
     *   "stadiumId": "metlife",
     *   "matchId": "FWC2026-GS-A1",
     *   "stadiumName": "MetLife Stadium"
     * }
     * ```
     *
     * **Response**: `ApiSuccess<CrowdReport>`
     */
    router.post('/analyze', rate_limiter_middleware_1.crowdRateLimiter, validation_middleware_1.sanitizeBodyMiddleware, validation_middleware_1.validateStadiumIdMiddleware, async (req, res, next) => {
        try {
            const stadiumId = (0, stadium_types_1.createStadiumId)(req.body.stadiumId);
            const matchId = (0, stadium_types_1.createMatchId)(req.body.matchId || 'FWC2026-GS-A1');
            const stadiumName = req.body.stadiumName || 'FIFA World Cup 2026 Stadium';
            /**
             * Generate mock density data for demonstration.
             * In production, this would come from IoT sensors or
             * turnstile counters via the Firebase Firestore integration.
             */
            const densities = (0, crowd_intelligence_service_1.generateMockDensityData)();
            const report = await crowdService.generateCrowdReport(stadiumId, matchId, stadiumName, densities);
            res.json((0, api_types_1.createSuccessResponse)(report));
        }
        catch (error) {
            next(error);
        }
    });
    /**
     * GET /api/crowd/status/:stadiumId
     *
     * Returns the current crowd status for a stadium without
     * triggering a full Gemini analysis. Useful for lightweight
     * polling from the dashboard.
     *
     * **Response**: `ApiSuccess<{ zoneDensities, bottleneckZones }>`
     */
    router.get('/status/:stadiumId', rate_limiter_middleware_1.crowdRateLimiter, validation_middleware_1.validateStadiumIdMiddleware, async (_req, res, next) => {
        try {
            const densities = (0, crowd_intelligence_service_1.generateMockDensityData)();
            const bottleneckZones = crowdService.predictBottleneck(densities);
            res.json((0, api_types_1.createSuccessResponse)({
                zoneDensities: Array.from(densities.values()),
                bottleneckZones,
            }));
        }
        catch (error) {
            next(error);
        }
    });
    /**
     * POST /api/crowd/redistribute
     *
     * Requests AI-generated gate redistribution recommendations.
     *
     * **Request body**:
     * ```json
     * {
     *   "stadiumId": "sofi",
     *   "stadiumName": "SoFi Stadium"
     * }
     * ```
     *
     * **Response**: `ApiSuccess<GateRedistribution[]>`
     */
    router.post('/redistribute', rate_limiter_middleware_1.crowdRateLimiter, validation_middleware_1.sanitizeBodyMiddleware, validation_middleware_1.validateStadiumIdMiddleware, async (req, res, next) => {
        try {
            const stadiumName = req.body.stadiumName || 'FIFA World Cup 2026 Stadium';
            const densities = (0, crowd_intelligence_service_1.generateMockDensityData)();
            const redistributions = await crowdService.recommendGateRedistribution(densities, stadiumName);
            res.json((0, api_types_1.createSuccessResponse)(redistributions));
        }
        catch (error) {
            next(error);
        }
    });
    return router;
}
//# sourceMappingURL=crowd.controller.js.map