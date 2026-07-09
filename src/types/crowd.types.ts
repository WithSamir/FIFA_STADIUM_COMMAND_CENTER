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

import { StadiumId, StadiumZone, MatchId } from './stadium.types';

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
export enum DensityLevel {
  LOW = 'LOW',
  MODERATE = 'MODERATE',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

/**
 * Alert severity for operational notifications.
 */
export enum AlertSeverity {
  INFO = 'INFO',
  WARNING = 'WARNING',
  URGENT = 'URGENT',
  EMERGENCY = 'EMERGENCY',
}

/* ------------------------------------------------------------------ */
/*  Interfaces                                                         */
/* ------------------------------------------------------------------ */

/**
 * Real-time crowd density snapshot for a single stadium zone.
 *
 * `occupancyPercentage` is the primary metric the Gemini API
 * receives when analyzing crowd conditions — it's more meaningful
 * than raw counts because zone capacities vary widely (e.g.,
 * a 500-person VIP lounge vs. a 20,000-seat stand).
 */
export interface CrowdDensity {
  readonly zone: StadiumZone;
  /** Absolute count of fans currently in this zone. */
  readonly currentCount: number;
  /** Maximum safe capacity for this zone. */
  readonly maxCapacity: number;
  /** `currentCount / maxCapacity * 100`, pre-computed for Gemini prompts. */
  readonly occupancyPercentage: number;
  /** Computed density tier — used for UI colour coding and alert thresholds. */
  readonly level: DensityLevel;
  /** ISO 8601 timestamp of this reading. */
  readonly timestamp: string;
}

/**
 * An AI-generated crowd alert produced by the Gemini API.
 *
 * The `recommendation` field contains the Gemini model's natural-language
 * suggestion (e.g., "Redirect fans from Gate A2 to Gate B1"), which is
 * displayed in the operations dashboard inside an `aria-live` region.
 */
export interface CrowdAlert {
  readonly id: string;
  readonly stadiumId: StadiumId;
  readonly matchId: MatchId;
  readonly severity: AlertSeverity;
  /** Human-readable alert title, e.g. "North Stand approaching capacity". */
  readonly title: string;
  /** Detailed Gemini-generated explanation of the situation. */
  readonly description: string;
  /** Gemini-generated actionable recommendation. */
  readonly recommendation: string;
  /** Zones involved in this alert. */
  readonly affectedZones: readonly StadiumZone[];
  readonly timestamp: string;
}

/**
 * A gate redistribution suggestion from the Gemini crowd-intelligence engine.
 *
 * Each suggestion tells operations staff which gate to divert fans *from*
 * and *to*, along with the expected throughput improvement.
 */
export interface GateRedistribution {
  /** Gate ID to divert fans away from. */
  readonly fromGateId: string;
  /** Gate ID to redirect fans towards. */
  readonly toGateId: string;
  /** Estimated fans-per-minute that would shift. */
  readonly estimatedShift: number;
  /** Gemini-generated rationale for this specific redistribution. */
  readonly rationale: string;
}

/**
 * A complete crowd analysis report for a stadium during a match.
 *
 * This is the top-level response object returned by the
 * `CrowdIntelligenceService.generateCrowdReport()` method.
 */
export interface CrowdReport {
  readonly stadiumId: StadiumId;
  readonly matchId: MatchId;
  /** Per-zone density snapshots. */
  readonly zoneDensities: readonly CrowdDensity[];
  /** AI-generated alerts (may be empty if all zones are safe). */
  readonly alerts: readonly CrowdAlert[];
  /** AI-generated gate redistribution suggestions. */
  readonly redistributions: readonly GateRedistribution[];
  /** Gemini-generated executive summary for the ops dashboard. */
  readonly aiSummary: string;
  readonly generatedAt: string;
}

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
export function computeDensityLevel(occupancyPercentage: number): DensityLevel {
  if (occupancyPercentage >= 90) return DensityLevel.CRITICAL;
  if (occupancyPercentage >= 70) return DensityLevel.HIGH;
  if (occupancyPercentage >= 40) return DensityLevel.MODERATE;
  return DensityLevel.LOW;
}
