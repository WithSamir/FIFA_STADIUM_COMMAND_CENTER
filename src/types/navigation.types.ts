/**
 * @fileoverview Navigation & Routing Types
 *
 * Models the data structures consumed and produced by the Maps service
 * for stadium routing, transit coordination, and dynamic crowd-aware
 * rerouting. Every interface is designed for direct serialisation into
 * the Google Maps Routes API request/response format.
 */

import { StadiumId, StadiumZone, GeoCoordinates } from './stadium.types';

/* ------------------------------------------------------------------ */
/*  Enums                                                              */
/* ------------------------------------------------------------------ */

/**
 * Fan routing preference — determines which cost function the
 * Maps service optimises when computing a stadium route.
 *
 * AVOID_CROWDS is the most operationally valuable: it queries the
 * crowd-intelligence service for high-density zones and instructs
 * Maps to route around them, even if the path is slightly longer.
 */
export enum RoutePreference {
  FASTEST = 'FASTEST',
  ACCESSIBLE = 'ACCESSIBLE',
  AVOID_CROWDS = 'AVOID_CROWDS',
}

/**
 * Travel mode for Google Maps routing.
 */
export enum TravelMode {
  WALKING = 'WALKING',
  DRIVING = 'DRIVING',
  TRANSIT = 'TRANSIT',
}

/* ------------------------------------------------------------------ */
/*  Interfaces                                                         */
/* ------------------------------------------------------------------ */

/**
 * A waypoint along a stadium route.
 *
 * Waypoints carry both coordinates (for Maps rendering) and
 * a human-readable instruction (for screen-reader accessibility).
 */
export interface RouteWaypoint {
  readonly coordinates: GeoCoordinates;
  /** Turn-by-turn instruction, e.g. "Turn left at Gate B2". */
  readonly instruction: string;
  /** Estimated seconds from route start to this waypoint. */
  readonly estimatedSecondsFromStart: number;
}

/**
 * A computed stadium route from origin to destination.
 *
 * The `textDirections` array provides a screen-reader-friendly
 * fallback for the visual map polyline, satisfying WCAG 2.2 AA
 * requirements for non-visual route communication.
 */
export interface StadiumRoute {
  readonly stadiumId: StadiumId;
  readonly origin: StadiumZone;
  readonly destination: StadiumZone;
  readonly preference: RoutePreference;
  /** Ordered waypoints along the route. */
  readonly waypoints: readonly RouteWaypoint[];
  /** Total estimated travel time in seconds. */
  readonly estimatedDurationSeconds: number;
  /** Total distance in metres. */
  readonly distanceMeters: number;
  /** Encoded polyline for Google Maps rendering. */
  readonly encodedPolyline: string;
  /** Human-readable step-by-step directions for accessibility. */
  readonly textDirections: readonly string[];
  /** Whether this route is fully wheelchair-accessible. */
  readonly isAccessible: boolean;
}

/**
 * A public transit option to/from a FIFA 2026 host stadium.
 */
export interface TransitOption {
  readonly mode: string;
  readonly lineName: string;
  /** Nearest stop/station to the stadium. */
  readonly nearestStop: string;
  readonly departureTime: string;
  readonly arrivalTime: string;
  readonly estimatedDurationMinutes: number;
  /** Walking time from the transit stop to the stadium gate in minutes. */
  readonly walkingTimeToGateMinutes: number;
  /** Recommended gate for transit arrivals. */
  readonly recommendedGate: string;
}

/**
 * Request payload for computing a stadium route.
 */
export interface RouteRequest {
  readonly stadiumId: string;
  readonly origin: string;
  readonly destination: string;
  readonly preference: string;
  readonly travelMode?: string;
}

/**
 * Request payload for crowd-aware rerouting.
 */
export interface AvoidCrowdRequest {
  readonly stadiumId: string;
  readonly origin: string;
  readonly destination: string;
  /** Zones to explicitly avoid (from crowd-intelligence alerts). */
  readonly avoidZones?: readonly string[];
}
