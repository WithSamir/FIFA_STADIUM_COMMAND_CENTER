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

import { Router, Request, Response, NextFunction } from 'express';
import { CrowdIntelligenceService, generateMockDensityData } from '../services/crowd-intelligence.service';
import { createSuccessResponse } from '../types/api.types';
import { createStadiumId, createMatchId } from '../types/stadium.types';
import {
  sanitizeBodyMiddleware,
  validateStadiumIdMiddleware,
} from '../middleware/validation.middleware';
import { crowdRateLimiter } from '../middleware/rate-limiter.middleware';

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
export function createCrowdController(
  crowdService: CrowdIntelligenceService
): Router {
  const router = Router();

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
  router.post(
    '/analyze',
    crowdRateLimiter,
    sanitizeBodyMiddleware,
    validateStadiumIdMiddleware,
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const stadiumId = createStadiumId(req.body.stadiumId);
        const matchId = createMatchId(req.body.matchId || 'FWC2026-GS-A1');
        const stadiumName = req.body.stadiumName || 'FIFA World Cup 2026 Stadium';

        /**
         * Generate mock density data for demonstration.
         * In production, this would come from IoT sensors or
         * turnstile counters via the Firebase Firestore integration.
         */
        const densities = generateMockDensityData();

        const report = await crowdService.generateCrowdReport(
          stadiumId,
          matchId,
          stadiumName,
          densities
        );

        res.json(createSuccessResponse(report));
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/crowd/status/:stadiumId
   *
   * Returns the current crowd status for a stadium without
   * triggering a full Gemini analysis. Useful for lightweight
   * polling from the dashboard.
   *
   * **Response**: `ApiSuccess<{ zoneDensities, bottleneckZones }>`
   */
  router.get(
    '/status/:stadiumId',
    crowdRateLimiter,
    validateStadiumIdMiddleware,
    async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const densities = generateMockDensityData();
        const bottleneckZones = crowdService.predictBottleneck(densities);

        res.json(
          createSuccessResponse({
            zoneDensities: Array.from(densities.values()),
            bottleneckZones,
          })
        );
      } catch (error) {
        next(error);
      }
    }
  );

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
  router.post(
    '/redistribute',
    crowdRateLimiter,
    sanitizeBodyMiddleware,
    validateStadiumIdMiddleware,
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const stadiumName = req.body.stadiumName || 'FIFA World Cup 2026 Stadium';
        const densities = generateMockDensityData();

        const redistributions = await crowdService.recommendGateRedistribution(
          densities,
          stadiumName
        );

        res.json(createSuccessResponse(redistributions));
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
