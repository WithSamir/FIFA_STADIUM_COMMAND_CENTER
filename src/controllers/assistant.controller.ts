/**
 * @fileoverview Fan Assistant Controller
 *
 * Exposes HTTP endpoints for the multilingual AI chatbot that
 * helps fans and volunteers during FIFA World Cup 2026 matches.
 *
 * **Accessibility**: All AI-generated responses are designed to
 * be displayed inside `aria-live="polite"` regions on the frontend,
 * so screen readers automatically announce new messages without
 * interrupting the user's current task.
 */

import { Router, Request, Response, NextFunction } from 'express';
import { FanAssistantService } from '../services/fan-assistant.service';
import { createSuccessResponse } from '../types/api.types';
import { AssistantQuery } from '../types/api.types';
import {
  sanitizeBodyMiddleware,
  validateAssistantQueryMiddleware,
} from '../middleware/validation.middleware';
import { assistantRateLimiter } from '../middleware/rate-limiter.middleware';

/* ------------------------------------------------------------------ */
/*  Controller Factory                                                 */
/* ------------------------------------------------------------------ */

/**
 * Creates the fan assistant router with injected dependencies.
 *
 * @param assistantService — Injected fan assistant service.
 * @returns Configured Express router.
 */
export function createAssistantController(
  assistantService: FanAssistantService
): Router {
  const router = Router();

  /**
   * POST /api/assistant/query
   *
   * Processes a fan or volunteer query and returns an AI response.
   *
   * **Security flow**:
   * 1. Rate limiter prevents abuse.
   * 2. Body sanitiser strips HTML/XSS.
   * 3. Query validator ensures non-empty, bounded-length input.
   * 4. Fan assistant service applies prompt injection detection.
   * 5. Only clean input reaches the Gemini API.
   *
   * **Request body**:
   * ```json
   * {
   *   "query": "Where can I find halal food?",
   *   "languageCode": "en",
   *   "stadiumId": "metlife",
   *   "sessionId": "session-123"
   * }
   * ```
   *
   * **Response**: `ApiSuccess<AssistantResponse>`
   */
  router.post(
    '/query',
    assistantRateLimiter,
    sanitizeBodyMiddleware,
    validateAssistantQueryMiddleware,
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const query: AssistantQuery = {
          query: req.body.query,
          languageCode: req.body.languageCode,
          sessionId: req.body.sessionId,
          stadiumId: req.body.stadiumId,
          matchId: req.body.matchId,
        };

        const response = await assistantService.processQuery(query);
        res.json(createSuccessResponse(response));
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/assistant/faq
   *
   * Returns cached frequently asked questions.
   *
   * These are pre-generated answers to the most common fan queries,
   * served without any Gemini API calls. The frontend renders these
   * as "suggested questions" below the chat input.
   *
   * **Query params**:
   * - `stadiumId` (optional): Filter FAQs by stadium.
   *
   * **Response**: `ApiSuccess<{ question, answer }[]>`
   */
  router.get(
    '/faq',
    assistantRateLimiter,
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const stadiumId = req.query.stadiumId as string | undefined;
        const faqs = await assistantService.getFrequentlyAskedQuestions(stadiumId);
        res.json(createSuccessResponse(faqs));
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
