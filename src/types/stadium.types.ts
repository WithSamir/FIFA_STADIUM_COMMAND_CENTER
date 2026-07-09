/**
 * @fileoverview FIFA World Cup 2026 Stadium Entity Types
 *
 * Defines the core domain model for stadium operations. Every type explicitly
 * references FIFA 2026 entities — host stadiums, zones, gates, and fan passes —
 * ensuring the codebase is firmly anchored to the tournament context.
 *
 * Branded types (e.g., `MatchId`) prevent accidental misuse of plain strings
 * in positions that require validated identifiers.
 */

/* ------------------------------------------------------------------ */
/*  Branded Type Helpers                                               */
/* ------------------------------------------------------------------ */

/**
 * Branded type utility. Attaches a phantom `__brand` property so that
 * TypeScript's structural type system treats `Brand<T, B>` as distinct
 * from a bare `T`. The brand exists only at compile time — zero runtime cost.
 */
type Brand<T, B extends string> = T & { readonly __brand: B };

/** A unique match identifier, e.g. `"FWC2026-GS-A1"`. */
export type MatchId = Brand<string, 'MatchId'>;

/** A unique stadium identifier, e.g. `"metlife"`. */
export type StadiumId = Brand<string, 'StadiumId'>;

/** A unique fan pass identifier, e.g. `"FP-2026-00001"`. */
export type FanPassId = Brand<string, 'FanPassId'>;

/* ------------------------------------------------------------------ */
/*  Enums                                                              */
/* ------------------------------------------------------------------ */

/**
 * Named zones inside a FIFA 2026 host stadium.
 *
 * Zone names are standardised across all venues so that
 * the crowd-intelligence service can run uniform analytics
 * regardless of which stadium is being monitored.
 */
export enum StadiumZone {
  NORTH_STAND = 'NORTH_STAND',
  SOUTH_STAND = 'SOUTH_STAND',
  EAST_STAND = 'EAST_STAND',
  WEST_STAND = 'WEST_STAND',
  VIP_LOUNGE = 'VIP_LOUNGE',
  MEDIA_CENTER = 'MEDIA_CENTER',
  CONCOURSE_NORTH = 'CONCOURSE_NORTH',
  CONCOURSE_SOUTH = 'CONCOURSE_SOUTH',
  CONCOURSE_EAST = 'CONCOURSE_EAST',
  CONCOURSE_WEST = 'CONCOURSE_WEST',
  FOOD_COURT_A = 'FOOD_COURT_A',
  FOOD_COURT_B = 'FOOD_COURT_B',
  FIRST_AID = 'FIRST_AID',
  FAN_ZONE = 'FAN_ZONE',
  PARKING_LOT = 'PARKING_LOT',
  MAIN_ENTRANCE = 'MAIN_ENTRANCE',
}

/**
 * Ticket tiers control which zones a fan may access.
 * The hierarchy is intentionally coarse to keep gate-access
 * checks fast (O(1) set lookup).
 */
export enum TicketTier {
  GENERAL = 'GENERAL',
  CATEGORY_1 = 'CATEGORY_1',
  CATEGORY_2 = 'CATEGORY_2',
  CATEGORY_3 = 'CATEGORY_3',
  VIP = 'VIP',
  HOSPITALITY = 'HOSPITALITY',
  MEDIA = 'MEDIA',
  VOLUNTEER = 'VOLUNTEER',
}

/* ------------------------------------------------------------------ */
/*  Interfaces                                                         */
/* ------------------------------------------------------------------ */

/**
 * A physical entry/exit gate at a stadium.
 *
 * `currentThroughput` is expressed in fans-per-minute and is
 * updated in real time by the crowd-intelligence service so
 * that Gemini can recommend gate redistributions.
 */
export interface Gate {
  /** Gate identifier, e.g. `"A1"`, `"B3"`. */
  readonly gateId: string;
  /** Human-readable name shown on signage. */
  readonly name: string;
  /** Maximum fans-per-minute this gate can process. */
  readonly capacity: number;
  /** Current fans-per-minute throughput (mutable, updated in real time). */
  currentThroughput: number;
  /** The zone this gate leads into. */
  readonly zone: StadiumZone;
  /** Whether the gate is currently operational. */
  isOpen: boolean;
  /** Whether the gate is wheelchair accessible. */
  readonly isAccessible: boolean;
}

/**
 * Geographic coordinates used for Maps API integration.
 */
export interface GeoCoordinates {
  readonly latitude: number;
  readonly longitude: number;
}

/**
 * A FIFA World Cup 2026 host stadium.
 *
 * The `gates` map is keyed by gate ID for O(1) lookups when the
 * crowd-intelligence service needs to redistribute fans.
 */
export interface Stadium {
  readonly id: StadiumId;
  /** Official FIFA venue name. */
  readonly name: string;
  /** Host city. */
  readonly city: string;
  /** Host country (USA, Canada, or Mexico). */
  readonly country: 'USA' | 'Canada' | 'Mexico';
  /** Seated capacity. */
  readonly capacity: number;
  /** Centre-pitch coordinates for Maps API centering. */
  readonly coordinates: GeoCoordinates;
  /** All gates, keyed by gate ID. */
  readonly gates: ReadonlyMap<string, Gate>;
  /** Available zones in this stadium. */
  readonly zones: readonly StadiumZone[];
}

/**
 * A fan's digital pass for the tournament.
 *
 * `languagePreference` feeds into the multilingual fan-assistant
 * service so Gemini can reply in the fan's preferred language
 * without requiring explicit language selection each time.
 */
export interface FanPass {
  readonly id: FanPassId;
  readonly holderName: string;
  readonly ticketTier: TicketTier;
  /** ISO 639-1 language code, e.g. `"en"`, `"es"`, `"ar"`. */
  readonly languagePreference: string;
  /** Zones the fan is permitted to enter based on ticket tier. */
  readonly authorizedZones: readonly StadiumZone[];
  /** Match IDs this pass is valid for. */
  readonly validMatches: readonly MatchId[];
}

/**
 * A scheduled match at a specific stadium.
 */
export interface Match {
  readonly id: MatchId;
  readonly stadiumId: StadiumId;
  readonly homeTeam: string;
  readonly awayTeam: string;
  /** ISO 8601 kickoff time. */
  readonly kickoffTime: string;
  /** Match phase for operational context. */
  readonly phase: 'GROUP_STAGE' | 'ROUND_OF_32' | 'ROUND_OF_16' | 'QUARTER_FINAL' | 'SEMI_FINAL' | 'THIRD_PLACE' | 'FINAL';
  readonly expectedAttendance: number;
}

/* ------------------------------------------------------------------ */
/*  Factory Helpers                                                    */
/* ------------------------------------------------------------------ */

/**
 * Creates a validated `MatchId`. Enforces the `FWC2026-` prefix
 * convention used throughout the system.
 *
 * @throws {Error} If the raw string doesn't match the expected format.
 */
export function createMatchId(raw: string): MatchId {
  if (!/^FWC2026-[A-Z0-9-]+$/.test(raw)) {
    throw new Error(`Invalid MatchId format: "${raw}". Expected pattern FWC2026-XX-XX.`);
  }
  return raw as MatchId;
}

/**
 * Creates a validated `StadiumId`. Checks against a known set of
 * FIFA 2026 host venues to prevent typos from propagating.
 */
export function createStadiumId(raw: string): StadiumId {
  if (!VALID_STADIUM_IDS.has(raw)) {
    throw new Error(`Unknown stadium ID: "${raw}". Must be one of: ${[...VALID_STADIUM_IDS].join(', ')}`);
  }
  return raw as StadiumId;
}

/**
 * The canonical set of FIFA World Cup 2026 host stadium identifiers.
 * Used for validation throughout the application.
 */
export const VALID_STADIUM_IDS: ReadonlySet<string> = new Set([
  'metlife',        // MetLife Stadium — East Rutherford, NJ
  'sofi',           // SoFi Stadium — Inglewood, CA
  'att',            // AT&T Stadium — Arlington, TX
  'hard_rock',      // Hard Rock Stadium — Miami Gardens, FL
  'lincoln',        // Lincoln Financial Field — Philadelphia, PA
  'arrowhead',      // GEHA Field at Arrowhead — Kansas City, MO
  'nrg',            // NRG Stadium — Houston, TX
  'lumen',          // Lumen Field — Seattle, WA
  'gillette',       // Gillette Stadium — Foxborough, MA
  'mercedes_benz',  // Mercedes-Benz Stadium — Atlanta, GA
  'bc_place',       // BC Place — Vancouver, Canada
  'bmo',            // BMO Field — Toronto, Canada
  'azteca',         // Estadio Azteca — Mexico City, Mexico
  'akron',          // Estadio Akron — Guadalajara, Mexico
  'bbva',           // Estadio BBVA — Monterrey, Mexico
  'levi',           // Levi's Stadium — Santa Clara, CA
]);
