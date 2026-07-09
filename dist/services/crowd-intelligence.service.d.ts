/**
 * @fileoverview Crowd Intelligence Service
 *
 * Orchestrates the Gemini API and zone density data to provide
 * AI-powered crowd management intelligence. This is the core
 * operational service that stadium command centres rely on for
 * real-time decision support.
 *
 * **Architecture**: This service sits between the controllers and
 * the Gemini/Maps services, combining data from multiple sources
 * before presenting a unified analysis to the ops team.
 *
 * **Data structures**: Uses `Map<StadiumZone, CrowdDensity>` for
 * O(1) zone lookups instead of array scans, which is critical
 * when processing density updates for 16 zones simultaneously.
 */
import { GeminiService } from './gemini.service';
import { CacheService } from './cache.service';
import { CrowdDensity, CrowdReport, GateRedistribution } from '../types/crowd.types';
import { StadiumId, StadiumZone, MatchId } from '../types/stadium.types';
/**
 * AI-powered crowd intelligence service for FIFA 2026 stadium operations.
 *
 * Combines real-time zone density data with Gemini API analysis to:
 * 1. Predict bottlenecks before they occur.
 * 2. Recommend gate redistributions for crowd balancing.
 * 3. Generate executive summaries for the ops dashboard.
 *
 * Results are cached with short TTLs (60 seconds) because crowd
 * conditions change rapidly but consecutive API calls within a
 * minute are wasteful — the situation won't have changed meaningfully.
 */
export declare class CrowdIntelligenceService {
    private readonly gemini;
    private readonly cache;
    /** Cache TTL in seconds — short because crowd data is real-time. */
    private static readonly CACHE_TTL_SECONDS;
    /**
     * @param gemini — Gemini API service for AI analysis.
     * @param cache  — Cache service for deduplicating analysis requests.
     */
    constructor(gemini: GeminiService, cache: CacheService<CrowdReport>);
    /**
     * Predicts bottleneck zones based on current density trends.
     *
     * **Algorithm**: Scans all zones for HIGH or CRITICAL density levels
     * using the `Map.entries()` iterator. The O(N) scan is acceptable
     * because N (number of zones) is bounded at 16, making it effectively
     * O(1) in practice.
     *
     * @param densities — Current zone density map.
     * @returns Array of zones at risk of bottleneck.
     */
    predictBottleneck(densities: ReadonlyMap<StadiumZone, CrowdDensity>): readonly StadiumZone[];
    /**
     * Generates AI-driven gate redistribution recommendations.
     *
     * Delegates to the Gemini API for intelligent analysis, then
     * maps the raw Gemini output into typed `GateRedistribution`
     * objects. The Gemini model considers the full picture — not
     * just which gates are overloaded, but which nearby gates have
     * spare capacity and accessible paths.
     *
     * @param densities   — Current zone density map.
     * @param stadiumName — Stadium name for Gemini prompt context.
     * @returns Array of redistribution recommendations.
     */
    recommendGateRedistribution(densities: ReadonlyMap<StadiumZone, CrowdDensity>, stadiumName: string): Promise<readonly GateRedistribution[]>;
    /**
     * Generates a comprehensive crowd report for a stadium during a match.
     *
     * This is the main entry point called by the crowd controller.
     * It produces a full `CrowdReport` containing:
     * - Per-zone density snapshots
     * - AI-generated alerts for high-density zones
     * - Gate redistribution suggestions
     * - An executive summary from Gemini
     *
     * **Caching**: Reports are cached for 60 seconds keyed by
     * `stadiumId:matchId`. This prevents redundant Gemini API calls
     * when multiple dashboard clients request the same data within
     * a short window.
     *
     * @param stadiumId   — Stadium identifier.
     * @param matchId     — Current match identifier.
     * @param stadiumName — Stadium name for Gemini context.
     * @param densities   — Current zone density data.
     * @returns Complete crowd analysis report.
     */
    generateCrowdReport(stadiumId: StadiumId, matchId: MatchId, stadiumName: string, densities: ReadonlyMap<StadiumZone, CrowdDensity>): Promise<CrowdReport>;
    /**
     * Parses a severity string from Gemini into the typed enum.
     *
     * Falls back to WARNING if the string doesn't match, because
     * an unrecognised severity from the AI should err on the side
     * of caution — better to over-alert than under-alert.
     *
     * @param severity — Raw severity string from Gemini.
     * @returns Typed `AlertSeverity` enum value.
     */
    private parseAlertSeverity;
}
/**
 * Generates simulated crowd density data for all stadium zones.
 *
 * Used in development and testing to produce realistic density
 * distributions without requiring live sensor feeds. The random
 * distribution is biased towards moderate density to simulate
 * a typical match-day scenario.
 *
 * @returns Map of zone densities suitable for analysis.
 */
export declare function generateMockDensityData(): Map<StadiumZone, CrowdDensity>;
//# sourceMappingURL=crowd-intelligence.service.d.ts.map