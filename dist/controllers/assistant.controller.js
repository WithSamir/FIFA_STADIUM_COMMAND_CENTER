"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.createAssistantController = createAssistantController;
const express_1 = require("express");
const api_types_1 = require("../types/api.types");
const validation_middleware_1 = require("../middleware/validation.middleware");
const rate_limiter_middleware_1 = require("../middleware/rate-limiter.middleware");
/* ------------------------------------------------------------------ */
/*  Controller Factory                                                 */
/* ------------------------------------------------------------------ */
/**
 * Creates the fan assistant router with injected dependencies.
 *
 * @param assistantService — Injected fan assistant service.
 * @returns Configured Express router.
 */
function createAssistantController(assistantService) {
    const router = (0, express_1.Router)();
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
    router.post('/query', rate_limiter_middleware_1.assistantRateLimiter, validation_middleware_1.sanitizeBodyMiddleware, validation_middleware_1.validateAssistantQueryMiddleware, async (req, res, next) => {
        try {
            const query = {
                query: req.body.query,
                languageCode: req.body.languageCode,
                sessionId: req.body.sessionId,
                stadiumId: req.body.stadiumId,
                matchId: req.body.matchId,
            };
            const response = await assistantService.processQuery(query);
            res.json((0, api_types_1.createSuccessResponse)(response));
        }
        catch (error) {
            next(error);
        }
    });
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
    router.get('/faq', rate_limiter_middleware_1.assistantRateLimiter, async (req, res, next) => {
        try {
            const stadiumId = req.query.stadiumId;
            const faqs = await assistantService.getFrequentlyAskedQuestions(stadiumId);
            res.json((0, api_types_1.createSuccessResponse)(faqs));
        }
        catch (error) {
            next(error);
        }
    });
    return router;
}
//# sourceMappingURL=assistant.controller.js.map