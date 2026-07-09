/**
 * @fileoverview Google Gemini API Service
 *
 * Encapsulates all interactions with the Google Gemini API via the
 * `@google/genai` SDK. This service is the AI backbone of the
 * Antigravity App — it powers crowd density analysis, multilingual
 * fan assistance, and operational decision support.
 *
 * **Why Gemini 2.0 Flash?** It offers the best latency/quality trade-off
 * for real-time stadium operations. Flash responses typically arrive
 * within 1–2 seconds, which is critical when a crowd alert needs to
 * reach operations staff before a bottleneck becomes dangerous.
 *
 * **Prompt engineering rationale**: Every system prompt explicitly
 * constrains the model's role to FIFA World Cup 2026 operations.
 * This prevents hallucination of irrelevant advice and ensures
 * responses stay within the tournament context.
 */
import { EnvConfig } from '../config/env';
import { CrowdDensity } from '../types/crowd.types';
import { StadiumZone } from '../types/stadium.types';
/**
 * Structured output from Gemini crowd density analysis.
 *
 * Gemini returns JSON conforming to this schema, which we parse
 * and validate before passing to the crowd-intelligence service.
 */
export interface GeminiCrowdAnalysis {
    readonly summary: string;
    readonly alerts: readonly {
        readonly severity: string;
        readonly title: string;
        readonly description: string;
        readonly recommendation: string;
        readonly affectedZones: readonly string[];
    }[];
    readonly redistributions: readonly {
        readonly fromGateId: string;
        readonly toGateId: string;
        readonly estimatedShift: number;
        readonly rationale: string;
    }[];
}
/**
 * Structured output from Gemini fan assistant.
 */
export interface GeminiFanResponse {
    readonly response: string;
    readonly detectedLanguage: string;
}
/**
 * Google Gemini API service for the Antigravity App.
 *
 * Each public method corresponds to a distinct AI capability:
 * - `analyzeCrowdDensity()` — crowd intelligence
 * - `generateFanResponse()` — multilingual fan assistant
 * - `generateOperationalInsight()` — ops decision support
 *
 * All methods are `async` to prevent blocking the event loop
 * during Google API network calls.
 */
export declare class GeminiService {
    private readonly client;
    private readonly model;
    private readonly isTestKey;
    /**
     * @param config — Environment config containing the Gemini API key.
     * @param model  — Gemini model identifier. Defaults to gemini-2.0-flash
     *                 for optimal latency in real-time stadium operations.
     */
    constructor(config: EnvConfig, model?: string);
    /**
     * Analyses crowd density data and generates actionable recommendations.
     *
     * **How it works**:
     * 1. Receives per-zone density snapshots from the crowd-intelligence service.
     * 2. Formats them into a structured prompt that Gemini can reason about.
     * 3. Requests structured JSON output (not free-form text) so the response
     *    can be reliably parsed into typed `CrowdAlert` and `GateRedistribution`
     *    objects.
     *
     * **Why structured output?** Free-form text requires fragile regex parsing.
     * Gemini's structured output mode guarantees valid JSON conforming to our
     * schema, eliminating parse failures in production.
     *
     * @param densities — Map of zone densities (O(1) per-zone lookup).
     * @param stadiumName — Stadium name for contextual prompt.
     * @returns Parsed crowd analysis with alerts and redistributions.
     */
    analyzeCrowdDensity(densities: ReadonlyMap<StadiumZone, CrowdDensity>, stadiumName: string): Promise<GeminiCrowdAnalysis>;
    /**
     * Generates a multilingual response for a fan or volunteer query.
     *
     * **Language handling**: If `languageCode` is provided, Gemini responds
     * in that language. Otherwise, Gemini auto-detects the language from
     * the query text and responds in kind. This seamless multilingual
     * support is one of Gemini's key strengths for international events.
     *
     * **Safety**: The system prompt strictly scopes responses to FIFA 2026
     * topics. The `sanitizeForGemini()` guard has already run upstream,
     * so prompt injection attempts are blocked before reaching this method.
     *
     * @param query — The fan's sanitised question.
     * @param languageCode — Optional ISO 639-1 language code.
     * @param stadiumContext — Optional stadium name for location-aware replies.
     * @returns Response text and detected language.
     */
    generateFanResponse(query: string, languageCode?: string, stadiumContext?: string): Promise<GeminiFanResponse>;
    /**
     * Generates an operational insight for stadium management teams.
     *
     * Unlike fan responses, operational insights are always in English
     * and include technical metrics. These insights feed into the
     * command centre dashboard's `aria-live="polite"` region.
     *
     * @param context — Free-form operational context (e.g., "Post-match
     *                  egress phase, heavy rain, Gates B1-B3 operating
     *                  at reduced capacity due to weather").
     * @returns AI-generated operational recommendation.
     */
    generateOperationalInsight(context: string): Promise<string>;
}
//# sourceMappingURL=gemini.service.d.ts.map