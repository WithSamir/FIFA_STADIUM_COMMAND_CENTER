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
import { Router } from 'express';
import { CrowdIntelligenceService } from '../services/crowd-intelligence.service';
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
export declare function createCrowdController(crowdService: CrowdIntelligenceService): Router;
//# sourceMappingURL=crowd.controller.d.ts.map