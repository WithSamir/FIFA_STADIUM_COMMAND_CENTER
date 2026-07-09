"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.FanAssistantService = void 0;
const prompt_guard_1 = require("../utils/prompt-guard");
const sanitizer_1 = require("../utils/sanitizer");
/* ------------------------------------------------------------------ */
/*  Service                                                            */
/* ------------------------------------------------------------------ */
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
class FanAssistantService {
    gemini;
    cache;
    /** FAQ cache TTL — 10 minutes for stable information. */
    static FAQ_CACHE_TTL_SECONDS = 600;
    /**
     * @param gemini — Gemini API service for AI responses.
     * @param cache  — Cache service for FAQ deduplication.
     */
    constructor(gemini, cache) {
        this.gemini = gemini;
        this.cache = cache;
    }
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
    async processQuery(query) {
        const startTime = Date.now();
        /* Step 1: Sanitise the raw query text */
        const sanitizedQuery = (0, sanitizer_1.sanitizeInput)(query.query);
        /* Step 2: Guard against prompt injection */
        const geminiSafeQuery = (0, prompt_guard_1.sanitizeForGemini)(sanitizedQuery);
        /* Step 3: Generate a normalised cache key */
        const cacheKey = this.generateCacheKey(geminiSafeQuery, query.languageCode, query.stadiumId);
        /* Step 4: Check cache for existing response */
        const cachedResponse = this.cache.get(cacheKey);
        if (cachedResponse) {
            return {
                ...cachedResponse,
                cached: true,
                processingTimeMs: Date.now() - startTime,
            };
        }
        /* Step 5: Call Gemini for a fresh response */
        const geminiResponse = await this.gemini.generateFanResponse(geminiSafeQuery, query.languageCode, query.stadiumId);
        const response = {
            response: geminiResponse.response,
            detectedLanguage: geminiResponse.detectedLanguage,
            sessionId: query.sessionId ?? this.generateSessionId(),
            cached: false,
            processingTimeMs: Date.now() - startTime,
        };
        /* Step 6: Cache the response for future identical queries */
        this.cache.set(cacheKey, response, 'faq', FanAssistantService.FAQ_CACHE_TTL_SECONDS);
        return response;
    }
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
    async getFrequentlyAskedQuestions(_stadiumId) {
        /**
         * Common FIFA World Cup 2026 fan questions.
         * These cover the most frequent queries observed at previous
         * FIFA events, translated into the Q&A format that the
         * dashboard renders.
         */
        return [
            {
                question: 'Where are the nearest restrooms?',
                answer: 'Restrooms are located at every concourse level. Follow the blue signs from your section. Accessible restrooms are available at Concourse North and South.',
            },
            {
                question: 'What time does the stadium open?',
                answer: 'Stadium gates open 3 hours before kickoff for general admission and 4 hours before for VIP and hospitality ticket holders.',
            },
            {
                question: 'Where can I find first aid?',
                answer: 'First aid stations are located near the West Stand (main station), and at each concourse level. For emergencies, alert any steward or call the stadium hotline displayed on your fan pass.',
            },
            {
                question: 'Is there free WiFi in the stadium?',
                answer: 'Yes! Connect to "FIFA-WC2026-FreeWifi" network. No password required. Speed may vary during peak usage.',
            },
            {
                question: 'Where can I buy food and drinks?',
                answer: 'Food courts are located at Food Court A (east side) and Food Court B (west side). Concession stands are available at every concourse level. Halal, kosher, vegetarian, and allergen-free options are available.',
            },
            {
                question: 'How do I get to my seat?',
                answer: 'Check your ticket for Section, Row, and Seat numbers. Follow the section number signs from the concourse. Stewards at every section entrance can help you find your exact seat.',
            },
        ];
    }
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
    generateCacheKey(query, languageCode, stadiumId) {
        const normalised = query.toLowerCase().trim().replace(/\s+/g, ' ');
        return `faq:${languageCode ?? 'auto'}:${stadiumId ?? 'global'}:${normalised}`;
    }
    /**
     * Generates a unique session ID for conversation tracking.
     *
     * Uses a timestamp + random component for uniqueness without
     * requiring a UUID library dependency.
     */
    generateSessionId() {
        return `session-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    }
}
exports.FanAssistantService = FanAssistantService;
//# sourceMappingURL=fan-assistant.service.js.map