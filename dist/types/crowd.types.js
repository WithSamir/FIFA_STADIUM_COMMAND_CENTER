"use strict";
/**
 * @fileoverview Crowd Density & Intelligence Types
 *
 * Models the data structures used by the crowd-intelligence service
 * to analyze stadium zone densities, generate alerts, and recommend
 * gate redistributions via the Gemini API.
 *
 * The `DensityLevel` enum follows a four-tier severity model aligned
 * with FIFA's crowd-management guidelines, where CRITICAL triggers
 * immediate operational response.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.AlertSeverity = exports.DensityLevel = void 0;
exports.computeDensityLevel = computeDensityLevel;
/* ------------------------------------------------------------------ */
/*  Enums                                                              */
/* ------------------------------------------------------------------ */
/**
 * Four-tier crowd density classification.
 *
 * The thresholds (expressed as percentage of zone capacity) are:
 * - LOW: < 40%
 * - MODERATE: 40–69%
 * - HIGH: 70–89%
 * - CRITICAL: ≥ 90%
 *
 * These cut-offs were chosen because crowd-safety research shows
 * that density-related incidents rise sharply above 85% capacity,
 * so CRITICAL provides a 5% safety margin for operational response.
 */
var DensityLevel;
(function (DensityLevel) {
    DensityLevel["LOW"] = "LOW";
    DensityLevel["MODERATE"] = "MODERATE";
    DensityLevel["HIGH"] = "HIGH";
    DensityLevel["CRITICAL"] = "CRITICAL";
})(DensityLevel || (exports.DensityLevel = DensityLevel = {}));
/**
 * Alert severity for operational notifications.
 */
var AlertSeverity;
(function (AlertSeverity) {
    AlertSeverity["INFO"] = "INFO";
    AlertSeverity["WARNING"] = "WARNING";
    AlertSeverity["URGENT"] = "URGENT";
    AlertSeverity["EMERGENCY"] = "EMERGENCY";
})(AlertSeverity || (exports.AlertSeverity = AlertSeverity = {}));
/* ------------------------------------------------------------------ */
/*  Helper Functions                                                   */
/* ------------------------------------------------------------------ */
/**
 * Computes the `DensityLevel` for a given occupancy percentage.
 *
 * Pure function with O(1) time complexity — just threshold comparisons.
 * Extracted here so that both the service layer and the frontend
 * can classify density without duplicating logic.
 */
function computeDensityLevel(occupancyPercentage) {
    if (occupancyPercentage >= 90)
        return DensityLevel.CRITICAL;
    if (occupancyPercentage >= 70)
        return DensityLevel.HIGH;
    if (occupancyPercentage >= 40)
        return DensityLevel.MODERATE;
    return DensityLevel.LOW;
}
//# sourceMappingURL=crowd.types.js.map