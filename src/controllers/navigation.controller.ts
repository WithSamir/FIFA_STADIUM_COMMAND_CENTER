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

import { Router, Request, Response, NextFunction } from 'express';
import { MapsService } from '../services/maps.service';
import { CacheService } from '../services/cache.service';
import { createSuccessResponse } from '../types/api.types';
import { StadiumRoute } from '../types/navigation.types';
import { createStadiumId, StadiumZone } from '../types/stadium.types';
import { RoutePreference } from '../types/navigation.types';
import {
  sanitizeBodyMiddleware,
  validateStadiumIdMiddleware,
  validateZonesMiddleware,
} from '../middleware/validation.middleware';
import { navigationRateLimiter } from '../middleware/rate-limiter.middleware';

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
export function createNavigationController(
  mapsService: MapsService,
  routeCache: CacheService<StadiumRoute>
): Router {
  const router = Router();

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
  router.post(
    '/route',
    navigationRateLimiter,
    sanitizeBodyMiddleware,
    validateStadiumIdMiddleware,
    validateZonesMiddleware,
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const { stadiumId, origin, destination, preference } = req.body;

        /* Generate a cache key that captures all route parameters */
        const cacheKey = `route:${stadiumId}:${origin}:${destination}:${preference || 'FASTEST'}`;
        const cached = routeCache.get(cacheKey);

        if (cached) {
          res.json(createSuccessResponse(cached));
          return;
        }

        const validatedStadiumId = createStadiumId(stadiumId);
        const routePreference = (preference as RoutePreference) || RoutePreference.FASTEST;

        const route = await mapsService.calculateStadiumRoute(
          validatedStadiumId,
          origin as StadiumZone,
          destination as StadiumZone,
          routePreference
        );

        /* Cache the route for future identical requests */
        routeCache.set(cacheKey, route, 'routes', 300);

        res.json(createSuccessResponse(route));
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/navigate/transit/:stadiumId
   *
   * Returns public transit options to a FIFA 2026 host stadium.
   *
   * **Response**: `ApiSuccess<TransitOption[]>`
   */
  router.get(
    '/transit/:stadiumId',
    navigationRateLimiter,
    validateStadiumIdMiddleware,
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const stadiumId = createStadiumId(req.params.stadiumId);
        const transitOptions = await mapsService.getTransitDirections(stadiumId);
        res.json(createSuccessResponse(transitOptions));
      } catch (error) {
        next(error);
      }
    }
  );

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
  router.post(
    '/avoid-crowd',
    navigationRateLimiter,
    sanitizeBodyMiddleware,
    validateStadiumIdMiddleware,
    validateZonesMiddleware,
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const { stadiumId, origin, destination } = req.body;
        const validatedStadiumId = createStadiumId(stadiumId);

        const route = await mapsService.calculateStadiumRoute(
          validatedStadiumId,
          origin as StadiumZone,
          destination as StadiumZone,
          RoutePreference.AVOID_CROWDS
        );

        res.json(createSuccessResponse(route));
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
