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
import { Router } from 'express';
import { FanAssistantService } from '../services/fan-assistant.service';
/**
 * Creates the fan assistant router with injected dependencies.
 *
 * @param assistantService — Injected fan assistant service.
 * @returns Configured Express router.
 */
export declare function createAssistantController(assistantService: FanAssistantService): Router;
//# sourceMappingURL=assistant.controller.d.ts.map