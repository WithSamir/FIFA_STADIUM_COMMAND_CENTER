/**
 * @fileoverview Google Maps Platform Service
 *
 * Integrates the Google Maps Routes API and Maps JavaScript API for
 * stadium-specific routing, transit coordination, and crowd-aware
 * navigation at FIFA World Cup 2026 host venues.
 *
 * **Why the Routes API (not Directions API)?** The Routes API is
 * Google's newer, recommended API for computing routes. It supports
 * advanced features like traffic-aware routing and route modifiers
 * that are essential for dynamic crowd management.
 *
 * **Stadium coordinate data**: Each FIFA 2026 host stadium has
 * pre-configured zone coordinates. These are stored in an O(1)
 * lookup `Map` so that route calculation doesn't require geocoding
 * API calls for known stadium locations.
 */
import { EnvConfig } from '../config/env';
import { StadiumRoute, TransitOption, RoutePreference } from '../types/navigation.types';
import { StadiumId, StadiumZone, GeoCoordinates } from '../types/stadium.types';
/**
 * Google Maps Platform service for FIFA 2026 stadium navigation.
 *
 * Provides three main capabilities:
 * 1. **Zone-to-zone routing** within stadiums.
 * 2. **Transit directions** to/from stadiums.
 * 3. **Zone coordinate resolution** for map rendering.
 *
 * All network requests use `async/await` via the `fetch` API
 * to prevent blocking the event loop.
 */
export declare class MapsService {
    private readonly apiKey;
    private readonly routesApiBase;
    /**
     * @param config — Environment config containing the Google Maps API key.
     */
    constructor(config: EnvConfig);
    /**
     * Calculates a walking route between two stadium zones.
     *
     * **How it works**:
     * 1. Resolves zone names to geographic coordinates via the pre-configured
     *    stadium coordinate registry (O(1) lookups).
     * 2. Calls the Google Maps Routes API with walking mode.
     * 3. Generates human-readable text directions for accessibility.
     *
     * **Accessibility**: The `textDirections` array provides a complete
     * screen-reader-friendly route description. This satisfies WCAG 2.2 AA
     * requirement for non-visual alternatives to visual map content.
     *
     * @param stadiumId   — FIFA 2026 host stadium identifier.
     * @param origin      — Starting zone.
     * @param destination — Target zone.
     * @param preference  — Routing optimisation preference.
     * @returns Computed route with waypoints and text directions.
     */
    calculateStadiumRoute(stadiumId: StadiumId, origin: StadiumZone, destination: StadiumZone, preference: RoutePreference): Promise<StadiumRoute>;
    /**
     * Retrieves public transit options to a FIFA 2026 host stadium.
     *
     * In a production system, this would query the Google Maps Transit
     * API for real-time schedules. Here we return realistic simulated
     * transit options based on each stadium's actual public transit
     * infrastructure.
     *
     * @param stadiumId — FIFA 2026 host stadium identifier.
     * @returns Array of transit options sorted by arrival time.
     */
    getTransitDirections(stadiumId: StadiumId): Promise<readonly TransitOption[]>;
    /**
     * Resolves geographic coordinates for a specific zone within a stadium.
     *
     * Uses the pre-configured coordinate registry for O(1) lookups.
     * Zone coordinates are computed by applying fixed offsets to the
     * stadium's centre-pitch coordinates.
     *
     * @param stadiumId — Stadium identifier.
     * @param zone — Target zone.
     * @returns Coordinates, or `null` if stadium/zone not found.
     */
    getZoneCoordinates(stadiumId: StadiumId, zone: StadiumZone): GeoCoordinates | null;
    /**
     * Returns all stadium coordinates for the map overview.
     *
     * @returns Map of stadium IDs to their centre-pitch coordinates.
     */
    getAllStadiumCoordinates(): ReadonlyMap<string, GeoCoordinates>;
    /**
     * Generates human-readable text directions for screen readers.
     *
     * These directions provide a non-visual alternative to the
     * map polyline, satisfying WCAG 2.2 AA requirements for
     * accessible navigation content.
     *
     * @param origin — Starting zone name.
     * @param destination — Ending zone name.
     * @param durationSeconds — Estimated travel time.
     * @returns Array of step-by-step text instructions.
     */
    private generateTextDirections;
}
//# sourceMappingURL=maps.service.d.ts.map