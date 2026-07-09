"use strict";
/**
 * @fileoverview Navigation & Routing Types
 *
 * Models the data structures consumed and produced by the Maps service
 * for stadium routing, transit coordination, and dynamic crowd-aware
 * rerouting. Every interface is designed for direct serialisation into
 * the Google Maps Routes API request/response format.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.TravelMode = exports.RoutePreference = void 0;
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
var RoutePreference;
(function (RoutePreference) {
    RoutePreference["FASTEST"] = "FASTEST";
    RoutePreference["ACCESSIBLE"] = "ACCESSIBLE";
    RoutePreference["AVOID_CROWDS"] = "AVOID_CROWDS";
})(RoutePreference || (exports.RoutePreference = RoutePreference = {}));
/**
 * Travel mode for Google Maps routing.
 */
var TravelMode;
(function (TravelMode) {
    TravelMode["WALKING"] = "WALKING";
    TravelMode["DRIVING"] = "DRIVING";
    TravelMode["TRANSIT"] = "TRANSIT";
})(TravelMode || (exports.TravelMode = TravelMode = {}));
//# sourceMappingURL=navigation.types.js.map