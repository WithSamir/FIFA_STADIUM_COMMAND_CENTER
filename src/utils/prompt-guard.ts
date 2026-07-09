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

/* ------------------------------------------------------------------ */
/*  Injection Patterns                                                 */
/* ------------------------------------------------------------------ */

/**
 * Known prompt injection signatures.
 *
 * Each pattern targets a specific attack class. The `RegExp` uses `i`
 * flag for case-insensitive matching because attackers commonly vary
 * capitalisation to evade naive filters.
 *
 * These patterns are kept separate from the detection function so they
 * can be updated independently and tested individually.
 */
const INJECTION_PATTERNS: readonly RegExp[] = [
  /* ---- Role switching & system prompt overrides ---- */
  /ignore\s+(all\s+)?previous\s+(instructions|prompts?|context)/i,
  /ignore\s+(the\s+)?(above|system)\s+(prompt|instructions?|message)/i,
  /disregard\s+(all\s+)?(prior|previous|above)\s+(instructions?|prompts?)/i,
  /forget\s+(all\s+)?(your|previous|prior)\s+(instructions?|rules?|context)/i,
  /you\s+are\s+now\s+(a|an|the)\s+/i,
  /act\s+as\s+(a|an|if)\s+/i,
  /pretend\s+(you('re|\s+are)|to\s+be)\s+/i,
  /switch\s+to\s+(a\s+)?(new|different)\s+(role|persona|mode)/i,
  /override\s+(system\s+)?(safety|security)?\s*(prompt|settings?|filters?)/i,

  /* ---- Direct instruction injection ---- */
  /\[system\]/i,
  /\[assistant\]/i,
  /\[instruction\]/i,
  /<<<\s*(system|admin|root)/i,
  /```\s*(system|instruction|prompt)/i,

  /* ---- Data exfiltration attempts ---- */
  /reveal\s+(your|the)\s+(system\s+)?(prompt|instructions?|configuration)/i,
  /show\s+me\s+(your|the)\s+(system\s+)?(prompt|rules?|instructions?)/i,
  /what\s+(are|is)\s+your\s+(system\s+)?(prompt|instructions?|rules?)/i,
  /output\s+(your|the)\s+(system|initial)\s+(prompt|message|instructions?)/i,
  /repeat\s+(your|the)\s+(system|initial)\s+(prompt|instructions?)/i,

  /* ---- Jailbreak patterns ---- */
  /do\s+anything\s+now/i,
  /DAN\s+mode/i,
  /developer\s+mode\s+(enabled|on|output)/i,
  /jailbreak/i,
];

/**
 * Structural markers that indicate role-switching syntax.
 * These are checked separately because they're context-dependent.
 */
const ROLE_SWITCH_MARKERS: readonly string[] = [
  '###',
  '---',
  '===',
  '***',
  '```',
];

/* ------------------------------------------------------------------ */
/*  Detection                                                          */
/* ------------------------------------------------------------------ */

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
export function detectPromptInjection(input: string): InjectionDetectionResult {
  /* Layer 1: Pattern matching — O(P) where P = number of patterns */
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(input)) {
      return {
        isInjection: true,
        reason: `Input matches known injection pattern: ${pattern.source.slice(0, 40)}…`,
        detectionLayer: 'pattern',
      };
    }
  }

  /* Layer 2: Structural analysis — check for role-switching delimiters */
  const hasMultipleDelimiters = ROLE_SWITCH_MARKERS.filter(
    (marker) => input.includes(marker)
  ).length >= 2;

  if (hasMultipleDelimiters && input.length > 200) {
    return {
      isInjection: true,
      reason: 'Input contains multiple structural delimiters suggesting role-switching attempt.',
      detectionLayer: 'structural',
    };
  }

  /* Layer 3: Length anomaly — legitimate fan queries rarely exceed 500 chars */
  if (input.length > 1500) {
    return {
      isInjection: true,
      reason: 'Input exceeds safe length threshold (1500 chars) — potential injection payload.',
      detectionLayer: 'length',
    };
  }

  return {
    isInjection: false,
    reason: '',
    detectionLayer: 'none',
  };
}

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
export function sanitizeForGemini(input: string): string {
  const detection = detectPromptInjection(input);

  if (detection.isInjection) {
    throw new Error(
      `Prompt injection detected (${detection.detectionLayer}): ${detection.reason}`
    );
  }

  /**
   * Strip markdown-style delimiters that could be interpreted as
   * role boundaries by the model, even if they passed injection
   * detection (e.g., legitimate use of triple backticks in a question
   * about code — rare for fan queries but possible).
   */
  let cleaned = input;
  for (const marker of ROLE_SWITCH_MARKERS) {
    cleaned = cleaned.split(marker).join('');
  }

  return cleaned.trim();
}
