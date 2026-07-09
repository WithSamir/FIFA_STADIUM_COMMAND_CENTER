"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.CrowdIntelligenceService = void 0;
exports.generateMockDensityData = generateMockDensityData;
const crowd_types_1 = require("../types/crowd.types");
const stadium_types_1 = require("../types/stadium.types");
/* ------------------------------------------------------------------ */
/*  Service                                                            */
/* ------------------------------------------------------------------ */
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
class CrowdIntelligenceService {
    gemini;
    cache;
    /** Cache TTL in seconds — short because crowd data is real-time. */
    static CACHE_TTL_SECONDS = 60;
    /**
     * @param gemini — Gemini API service for AI analysis.
     * @param cache  — Cache service for deduplicating analysis requests.
     */
    constructor(gemini, cache) {
        this.gemini = gemini;
        this.cache = cache;
    }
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
    predictBottleneck(densities) {
        const bottleneckZones = [];
        for (const [zone, density] of densities) {
            /**
             * Flag zones at HIGH or CRITICAL level. We include HIGH (70%+)
             * as a predictive signal — by the time a zone reaches CRITICAL,
             * the bottleneck is already occurring and harder to resolve.
             */
            if (density.level === crowd_types_1.DensityLevel.HIGH ||
                density.level === crowd_types_1.DensityLevel.CRITICAL) {
                bottleneckZones.push(zone);
            }
        }
        return bottleneckZones;
    }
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
    async recommendGateRedistribution(densities, stadiumName) {
        const analysis = await this.gemini.analyzeCrowdDensity(densities, stadiumName);
        return analysis.redistributions.map((r) => ({
            fromGateId: r.fromGateId,
            toGateId: r.toGateId,
            estimatedShift: r.estimatedShift,
            rationale: r.rationale,
        }));
    }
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
    async generateCrowdReport(stadiumId, matchId, stadiumName, densities) {
        /* Check cache first to avoid redundant Gemini API calls */
        const cacheKey = `crowd-report:${stadiumId}:${matchId}`;
        const cached = this.cache.get(cacheKey);
        if (cached) {
            return cached;
        }
        /* Get Gemini analysis */
        const analysis = await this.gemini.analyzeCrowdDensity(densities, stadiumName);
        /* Map Gemini alerts to typed CrowdAlert objects */
        const alerts = analysis.alerts.map((a, index) => ({
            id: `alert-${stadiumId}-${Date.now()}-${index}`,
            stadiumId,
            matchId,
            severity: this.parseAlertSeverity(a.severity),
            title: a.title,
            description: a.description,
            recommendation: a.recommendation,
            affectedZones: a.affectedZones
                .filter((z) => Object.values(stadium_types_1.StadiumZone).includes(z))
                .map((z) => z),
            timestamp: new Date().toISOString(),
        }));
        /* Map Gemini redistributions to typed objects */
        const redistributions = analysis.redistributions.map((r) => ({
            fromGateId: r.fromGateId,
            toGateId: r.toGateId,
            estimatedShift: r.estimatedShift,
            rationale: r.rationale,
        }));
        const report = {
            stadiumId,
            matchId,
            zoneDensities: Array.from(densities.values()),
            alerts,
            redistributions,
            aiSummary: analysis.summary,
            generatedAt: new Date().toISOString(),
        };
        /* Cache the report to prevent duplicate API calls */
        this.cache.set(cacheKey, report, 'crowd-analysis', CrowdIntelligenceService.CACHE_TTL_SECONDS);
        return report;
    }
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
    parseAlertSeverity(severity) {
        const upper = severity.toUpperCase();
        if (upper in crowd_types_1.AlertSeverity) {
            return crowd_types_1.AlertSeverity[upper];
        }
        return crowd_types_1.AlertSeverity.WARNING;
    }
}
exports.CrowdIntelligenceService = CrowdIntelligenceService;
/* ------------------------------------------------------------------ */
/*  Mock Data Generator                                                */
/* ------------------------------------------------------------------ */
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
function generateMockDensityData() {
    const densities = new Map();
    const zones = Object.values(stadium_types_1.StadiumZone);
    for (const zone of zones) {
        /** Bias towards moderate density for realistic simulation. */
        const maxCapacity = zone.includes('CONCOURSE')
            ? 5000
            : zone === stadium_types_1.StadiumZone.VIP_LOUNGE
                ? 500
                : zone === stadium_types_1.StadiumZone.MEDIA_CENTER
                    ? 300
                    : 15000;
        const occupancyPercentage = Math.floor(Math.random() * 60) + 30; // 30–89%
        const currentCount = Math.floor((occupancyPercentage / 100) * maxCapacity);
        densities.set(zone, {
            zone,
            currentCount,
            maxCapacity,
            occupancyPercentage,
            level: (0, crowd_types_1.computeDensityLevel)(occupancyPercentage),
            timestamp: new Date().toISOString(),
        });
    }
    return densities;
}
//# sourceMappingURL=crowd-intelligence.service.js.map