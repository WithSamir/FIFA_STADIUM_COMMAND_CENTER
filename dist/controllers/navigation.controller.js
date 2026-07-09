"use strict";
/**
 * @fileoverview Navigation Controller
 *
 * Exposes HTTP endpoints for stadium routing, transit directions,
 * and crowd-aware rerouting at FIFA World Cup 2026 host venues.
 *
 * All navigation responses include `textDirections` — a screen-reader-
 * friendly alternative to visual map polylines — satisfying WCAG 2.2 AA
 * requirements for accessible navigation content.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.createNavigationController = createNavigationController;
const express_1 = require("express");
const api_types_1 = require("../types/api.types");
const stadium_types_1 = require("../types/stadium.types");
const navigation_types_1 = require("../types/navigation.types");
const validation_middleware_1 = require("../middleware/validation.middleware");
const rate_limiter_middleware_1 = require("../middleware/rate-limiter.middleware");
/* ------------------------------------------------------------------ */
/*  Controller Factory                                                 */
/* ------------------------------------------------------------------ */
/**
 * Creates the navigation router with injected dependencies.
 *
 * @param mapsService  — Injected Google Maps service.
 * @param routeCache   — Injected cache for route deduplication.
 * @returns Configured Express router.
 */
function createNavigationController(mapsService, routeCache) {
    const router = (0, express_1.Router)();
    /**
     * POST /api/navigate/route
     *
     * Calculates a walking route between two stadium zones.
     *
     * **Caching**: Routes are cached for 5 minutes because stadium
     * walking paths don't change frequently. Cache keys include the
     * route preference so that FASTEST and ACCESSIBLE routes are
     * cached separately.
     *
     * **Request body**:
     * ```json
     * {
     *   "stadiumId": "metlife",
     *   "origin": "MAIN_ENTRANCE",
     *   "destination": "NORTH_STAND",
     *   "preference": "FASTEST"
     * }
     * ```
     *
     * **Response**: `ApiSuccess<StadiumRoute>`
     */
    router.post('/route', rate_limiter_middleware_1.navigationRateLimiter, validation_middleware_1.sanitizeBodyMiddleware, validation_middleware_1.validateStadiumIdMiddleware, validation_middleware_1.validateZonesMiddleware, async (req, res, next) => {
        try {
            const { stadiumId, origin, destination, preference } = req.body;
            /* Generate a cache key that captures all route parameters */
            const cacheKey = `route:${stadiumId}:${origin}:${destination}:${preference || 'FASTEST'}`;
            const cached = routeCache.get(cacheKey);
            if (cached) {
                res.json((0, api_types_1.createSuccessResponse)(cached));
                return;
            }
            const validatedStadiumId = (0, stadium_types_1.createStadiumId)(stadiumId);
            const routePreference = preference || navigation_types_1.RoutePreference.FASTEST;
            const route = await mapsService.calculateStadiumRoute(validatedStadiumId, origin, destination, routePreference);
            /* Cache the route for future identical requests */
            routeCache.set(cacheKey, route, 'routes', 300);
            res.json((0, api_types_1.createSuccessResponse)(route));
        }
        catch (error) {
            next(error);
        }
    });
    /**
     * GET /api/navigate/transit/:stadiumId
     *
     * Returns public transit options to a FIFA 2026 host stadium.
     *
     * **Response**: `ApiSuccess<TransitOption[]>`
     */
    router.get('/transit/:stadiumId', rate_limiter_middleware_1.navigationRateLimiter, validation_middleware_1.validateStadiumIdMiddleware, async (req, res, next) => {
        try {
            const stadiumId = (0, stadium_types_1.createStadiumId)(req.params.stadiumId);
            const transitOptions = await mapsService.getTransitDirections(stadiumId);
            res.json((0, api_types_1.createSuccessResponse)(transitOptions));
        }
        catch (error) {
            next(error);
        }
    });
    /**
     * POST /api/navigate/avoid-crowd
     *
     * Calculates a crowd-aware route that avoids high-density zones.
     *
     * This endpoint uses the `AVOID_CROWDS` routing preference, which
     * instructs the Maps service to factor in real-time zone density
     * data when computing the route.
     *
     * **Request body**:
     * ```json
     * {
     *   "stadiumId": "att",
     *   "origin": "PARKING_LOT",
     *   "destination": "EAST_STAND",
     *   "avoidZones": ["CONCOURSE_NORTH"]
     * }
     * ```
     *
     * **Response**: `ApiSuccess<StadiumRoute>`
     */
    router.post('/avoid-crowd', rate_limiter_middleware_1.navigationRateLimiter, validation_middleware_1.sanitizeBodyMiddleware, validation_middleware_1.validateStadiumIdMiddleware, validation_middleware_1.validateZonesMiddleware, async (req, res, next) => {
        try {
            const { stadiumId, origin, destination } = req.body;
            const validatedStadiumId = (0, stadium_types_1.createStadiumId)(stadiumId);
            const route = await mapsService.calculateStadiumRoute(validatedStadiumId, origin, destination, navigation_types_1.RoutePreference.AVOID_CROWDS);
            res.json((0, api_types_1.createSuccessResponse)(route));
        }
        catch (error) {
            next(error);
        }
    });
    return router;
}
//# sourceMappingURL=navigation.controller.js.map