/**
 * @fileoverview Prompt Injection Detection & Guard
 *
 * Detects and neutralises prompt injection attempts before user input
 * is forwarded to the Google Gemini API. Prompt injection is a critical
 * risk for GenAI applications because an attacker can trick the model
 * into ignoring its system prompt and executing arbitrary instructions.
 *
 * **Strategy**: Multi-layer detection combining:
 * 1. Pattern matching against known injection signatures.
 * 2. Structural analysis (e.g., detecting role-switching syntax).
 * 3. Content length anomaly detection.
 *
 * **Why not rely on Gemini's built-in safety?** Defence in depth.
 * Model-side guardrails can be bypassed with novel prompts. Server-side
 * pre-filtering catches the vast majority of known attack vectors before
 * they reach the API, reducing both risk and wasted billing tokens.
 */
/**
 * Result of prompt injection analysis.
 */
export interface InjectionDetectionResult {
    /** Whether injection was detected. */
    readonly isInjection: boolean;
    /** Human-readable reason if injection was detected. */
    readonly reason: string;
    /** Which detection layer triggered (for logging/monitoring). */
    readonly detectionLayer: 'pattern' | 'structural' | 'length' | 'none';
}
/**
 * Analyses user input for prompt injection attempts.
 *
 * Runs three detection layers in order of increasing cost:
 * 1. **Pattern matching** — fast regex scan against known signatures.
 * 2. **Structural analysis** — checks for role-switching delimiters.
 * 3. **Length anomaly** — unusually long inputs are suspicious
 *    because legitimate fan queries are typically short.
 *
 * Returns on the first positive detection to minimise CPU time.
 * The `detectionLayer` field supports monitoring which attack
 * classes are most common in production.
 *
 * @param input — The user's raw query text (already sanitised by
 *                the sanitiser middleware for HTML/XSS, but not
 *                yet checked for prompt injection).
 * @returns Detection result with reason if flagged.
 */
export declare function detectPromptInjection(input: string): InjectionDetectionResult;
/**
 * Sanitises user input specifically for Gemini API consumption.
 *
 * This is a higher-level wrapper that:
 * 1. Checks for prompt injection (and rejects if detected).
 * 2. Strips any remaining structural markers that could confuse
 *    the model's role parsing.
 *
 * @param input — Pre-sanitised user input (HTML already stripped).
 * @returns Cleaned input safe for inclusion in a Gemini prompt.
 * @throws {Error} If prompt injection is detected.
 */
export declare function sanitizeForGemini(input: string): string;
//# sourceMappingURL=prompt-guard.d.ts.map