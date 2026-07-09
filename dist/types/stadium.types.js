"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.VALID_STADIUM_IDS = exports.TicketTier = exports.StadiumZone = void 0;
exports.createMatchId = createMatchId;
exports.createStadiumId = createStadiumId;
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
var StadiumZone;
(function (StadiumZone) {
    StadiumZone["NORTH_STAND"] = "NORTH_STAND";
    StadiumZone["SOUTH_STAND"] = "SOUTH_STAND";
    StadiumZone["EAST_STAND"] = "EAST_STAND";
    StadiumZone["WEST_STAND"] = "WEST_STAND";
    StadiumZone["VIP_LOUNGE"] = "VIP_LOUNGE";
    StadiumZone["MEDIA_CENTER"] = "MEDIA_CENTER";
    StadiumZone["CONCOURSE_NORTH"] = "CONCOURSE_NORTH";
    StadiumZone["CONCOURSE_SOUTH"] = "CONCOURSE_SOUTH";
    StadiumZone["CONCOURSE_EAST"] = "CONCOURSE_EAST";
    StadiumZone["CONCOURSE_WEST"] = "CONCOURSE_WEST";
    StadiumZone["FOOD_COURT_A"] = "FOOD_COURT_A";
    StadiumZone["FOOD_COURT_B"] = "FOOD_COURT_B";
    StadiumZone["FIRST_AID"] = "FIRST_AID";
    StadiumZone["FAN_ZONE"] = "FAN_ZONE";
    StadiumZone["PARKING_LOT"] = "PARKING_LOT";
    StadiumZone["MAIN_ENTRANCE"] = "MAIN_ENTRANCE";
})(StadiumZone || (exports.StadiumZone = StadiumZone = {}));
/**
 * Ticket tiers control which zones a fan may access.
 * The hierarchy is intentionally coarse to keep gate-access
 * checks fast (O(1) set lookup).
 */
var TicketTier;
(function (TicketTier) {
    TicketTier["GENERAL"] = "GENERAL";
    TicketTier["CATEGORY_1"] = "CATEGORY_1";
    TicketTier["CATEGORY_2"] = "CATEGORY_2";
    TicketTier["CATEGORY_3"] = "CATEGORY_3";
    TicketTier["VIP"] = "VIP";
    TicketTier["HOSPITALITY"] = "HOSPITALITY";
    TicketTier["MEDIA"] = "MEDIA";
    TicketTier["VOLUNTEER"] = "VOLUNTEER";
})(TicketTier || (exports.TicketTier = TicketTier = {}));
/* ------------------------------------------------------------------ */
/*  Factory Helpers                                                    */
/* ------------------------------------------------------------------ */
/**
 * Creates a validated `MatchId`. Enforces the `FWC2026-` prefix
 * convention used throughout the system.
 *
 * @throws {Error} If the raw string doesn't match the expected format.
 */
function createMatchId(raw) {
    if (!/^FWC2026-[A-Z0-9-]+$/.test(raw)) {
        throw new Error(`Invalid MatchId format: "${raw}". Expected pattern FWC2026-XX-XX.`);
    }
    return raw;
}
/**
 * Creates a validated `StadiumId`. Checks against a known set of
 * FIFA 2026 host venues to prevent typos from propagating.
 */
function createStadiumId(raw) {
    if (!exports.VALID_STADIUM_IDS.has(raw)) {
        throw new Error(`Unknown stadium ID: "${raw}". Must be one of: ${[...exports.VALID_STADIUM_IDS].join(', ')}`);
    }
    return raw;
}
/**
 * The canonical set of FIFA World Cup 2026 host stadium identifiers.
 * Used for validation throughout the application.
 */
exports.VALID_STADIUM_IDS = new Set([
    'metlife', // MetLife Stadium — East Rutherford, NJ
    'sofi', // SoFi Stadium — Inglewood, CA
    'att', // AT&T Stadium — Arlington, TX
    'hard_rock', // Hard Rock Stadium — Miami Gardens, FL
    'lincoln', // Lincoln Financial Field — Philadelphia, PA
    'arrowhead', // GEHA Field at Arrowhead — Kansas City, MO
    'nrg', // NRG Stadium — Houston, TX
    'lumen', // Lumen Field — Seattle, WA
    'gillette', // Gillette Stadium — Foxborough, MA
    'mercedes_benz', // Mercedes-Benz Stadium — Atlanta, GA
    'bc_place', // BC Place — Vancouver, Canada
    'bmo', // BMO Field — Toronto, Canada
    'azteca', // Estadio Azteca — Mexico City, Mexico
    'akron', // Estadio Akron — Guadalajara, Mexico
    'bbva', // Estadio BBVA — Monterrey, Mexico
    'levi', // Levi's Stadium — Santa Clara, CA
]);
//# sourceMappingURL=stadium.types.js.map