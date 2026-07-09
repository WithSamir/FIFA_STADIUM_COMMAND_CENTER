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
import { Router } from 'express';
import { MapsService } from '../services/maps.service';
import { CacheService } from '../services/cache.service';
import { StadiumRoute } from '../types/navigation.types';
/**
 * Creates the navigation router with injected dependencies.
 *
 * @param mapsService  — Injected Google Maps service.
 * @param routeCache   — Injected cache for route deduplication.
 * @returns Configured Express router.
 */
export declare function createNavigationController(mapsService: MapsService, routeCache: CacheService<StadiumRoute>): Router;
//# sourceMappingURL=navigation.controller.d.ts.map