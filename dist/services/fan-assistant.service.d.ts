/**
 * @fileoverview Multilingual Fan Assistant Service
 *
 * Powers the AI chatbot that helps fans and volunteers navigate the
 * FIFA World Cup 2026 experience. Built on the Gemini API with
 * automatic language detection and caching for common FAQs.
 *
 * **Multilingual design**: Gemini natively handles 40+ languages.
 * Rather than maintaining separate language-specific FAQ databases,
 * we let Gemini detect the query language and respond in kind.
 * This means a Spanish-speaking fan can ask "¿Dónde está la
 * salida más cercana?" and get a Spanish response — no UI
 * language switching required.
 *
 * **Caching strategy**: Common FAQs (e.g., "Where are the toilets?")
 * are semantically similar across languages. We cache responses by
 * a normalised key that includes the language code, so the same
 * question in Spanish and English get separate cache entries but
 * repeated Spanish questions hit the cache.
 */
import { GeminiService } from './gemini.service';
import { CacheService } from './cache.service';
import { AssistantQuery, AssistantResponse } from '../types/api.types';
/**
 * Fan assistant service for multilingual stadium support.
 *
 * Flow for each query:
 * 1. Sanitise input (XSS + prompt injection).
 * 2. Check FAQ cache for a matching response.
 * 3. If cache miss, forward to Gemini for a fresh response.
 * 4. Cache the response for future queries.
 * 5. Return the response with detected language and timing.
 */
export declare class FanAssistantService {
    private readonly gemini;
    private readonly cache;
    /** FAQ cache TTL — 10 minutes for stable information. */
    private static readonly FAQ_CACHE_TTL_SECONDS;
    /**
     * @param gemini — Gemini API service for AI responses.
     * @param cache  — Cache service for FAQ deduplication.
     */
    constructor(gemini: GeminiService, cache: CacheService<AssistantResponse>);
    /**
     * Processes a fan or volunteer query and returns an AI response.
     *
     * **Security pipeline**:
     * 1. `sanitizeInput()` strips HTML/XSS vectors.
     * 2. `sanitizeForGemini()` detects and blocks prompt injection.
     * 3. Only clean text reaches the Gemini API.
     *
     * **Performance pipeline**:
     * 1. Normalise query for cache key generation.
     * 2. Check cache — if hit, return immediately (0ms Gemini cost).
     * 3. On cache miss, call Gemini and cache the response.
     *
     * @param query — The fan's query payload.
     * @returns AI-generated response with language and timing metadata.
     * @throws {Error} If prompt injection is detected.
     */
    processQuery(query: AssistantQuery): Promise<AssistantResponse>;
    /**
     * Returns pre-cached FAQ responses for the stadium.
     *
     * These are the most common fan queries, pre-generated and cached
     * so that the first fan to ask each question gets a fast response.
     * Subsequent identical queries are served from cache with zero
     * Gemini API cost.
     *
     * @param stadiumId — Optional stadium ID for location-specific FAQs.
     * @returns Array of common questions and their cached answers.
     */
    getFrequentlyAskedQuestions(_stadiumId?: string): Promise<readonly {
        question: string;
        answer: string;
    }[]>;
    /**
     * Generates a normalised cache key from query parameters.
     *
     * The key combines a lowercased, trimmed version of the query
     * with the language and stadium context. This ensures that
     * "Where are toilets?" and "where are toilets?" hit the same
     * cache entry, but the same question in different languages
     * gets separate entries.
     *
     * @param query        — Sanitised query text.
     * @param languageCode — Optional language code.
     * @param stadiumId    — Optional stadium context.
     * @returns Normalised cache key string.
     */
    private generateCacheKey;
    /**
     * Generates a unique session ID for conversation tracking.
     *
     * Uses a timestamp + random component for uniqueness without
     * requiring a UUID library dependency.
     */
    private generateSessionId;
}
//# sourceMappingURL=fan-assistant.service.d.ts.map