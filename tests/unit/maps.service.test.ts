/**
 * @fileoverview Unit Tests for Maps Service
 *
 * Mocks the global fetch API to simulate Google Maps Routes API
 * responses. Tests cover successful route calculation, transit
 * queries, coordinate resolution, and error scenarios.
 */

import { MapsService } from '../../src/services/maps.service';
import { EnvConfig } from '../../src/config/env';
import { StadiumZone, StadiumId } from '../../src/types/stadium.types';
import { RoutePreference } from '../../src/types/navigation.types';

/* ------------------------------------------------------------------ */
/*  Test Setup                                                         */
/* ------------------------------------------------------------------ */

const mockConfig: EnvConfig = {
  geminiApiKey: 'test-gemini-key',
  googleMapsApiKey: 'test-maps-key',
  port: 3000,
  nodeEnv: 'test',
  firebaseProjectId: 'test-project',
  rateLimitWindowMs: 60000,
  rateLimitMaxRequests: 100,
  cacheDefaultTtlSeconds: 300,
  cacheMaxEntries: 1000,
};

/* Mock global fetch */
const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

describe('MapsService', () => {
  let service: MapsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new MapsService(mockConfig);
  });

  /* ---- Route Calculation ---- */

  describe('calculateStadiumRoute', () => {
    const mockRoutesApiResponse = {
      routes: [
        {
          duration: '180s',
          distanceMeters: 250,
          polyline: { encodedPolyline: 'abc123encodedPolyline' },
          legs: [
            {
              steps: [
                {
                  navigationInstruction: {
                    instructions: 'Walk north along the concourse',
                  },
                },
              ],
            },
          ],
        },
      ],
    };

    it('should calculate a walking route between stadium zones', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => mockRoutesApiResponse,
      });

      const route = await service.calculateStadiumRoute(
        'metlife' as StadiumId,
        StadiumZone.MAIN_ENTRANCE,
        StadiumZone.NORTH_STAND,
        RoutePreference.FASTEST
      );

      expect(route.stadiumId).toBe('metlife');
      expect(route.origin).toBe(StadiumZone.MAIN_ENTRANCE);
      expect(route.destination).toBe(StadiumZone.NORTH_STAND);
      expect(route.estimatedDurationSeconds).toBe(180);
      expect(route.distanceMeters).toBe(250);
      expect(route.textDirections).toBeDefined();
      expect(route.textDirections.length).toBeGreaterThan(0);
      expect(route.encodedPolyline).toBe('abc123encodedPolyline');
    });

    it('should include text directions for accessibility', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => mockRoutesApiResponse,
      });

      const route = await service.calculateStadiumRoute(
        'metlife' as StadiumId,
        StadiumZone.PARKING_LOT,
        StadiumZone.FOOD_COURT_A,
        RoutePreference.ACCESSIBLE
      );

      /* Text directions must be non-empty for WCAG compliance */
      expect(route.textDirections.length).toBeGreaterThanOrEqual(2);
      expect(route.textDirections[0]).toContain('parking lot');
      expect(route.isAccessible).toBe(true);
    });

    it('should handle Maps API errors gracefully', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({ error: { message: 'Invalid request' } }),
      });

      await expect(
        service.calculateStadiumRoute(
          'metlife' as StadiumId,
          StadiumZone.NORTH_STAND,
          StadiumZone.SOUTH_STAND,
          RoutePreference.FASTEST
        )
      ).rejects.toThrow('Maps API error');
    });

    it('should handle network timeout', async () => {
      mockFetch.mockRejectedValue(new Error('Network request timeout'));

      await expect(
        service.calculateStadiumRoute(
          'sofi' as StadiumId,
          StadiumZone.MAIN_ENTRANCE,
          StadiumZone.VIP_LOUNGE,
          RoutePreference.FASTEST
        )
      ).rejects.toThrow('timeout');
    });

    it('should throw for unknown stadium coordinates', async () => {
      await expect(
        service.calculateStadiumRoute(
          'unknown_stadium' as StadiumId,
          StadiumZone.NORTH_STAND,
          StadiumZone.SOUTH_STAND,
          RoutePreference.FASTEST
        )
      ).rejects.toThrow('Cannot resolve coordinates');
    });

    it('should send correct request headers including FieldMask', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => mockRoutesApiResponse,
      });

      await service.calculateStadiumRoute(
        'metlife' as StadiumId,
        StadiumZone.MAIN_ENTRANCE,
        StadiumZone.NORTH_STAND,
        RoutePreference.FASTEST
      );

      const fetchCall = mockFetch.mock.calls[0];
      const headers = fetchCall[1].headers;

      expect(headers['X-Goog-Api-Key']).toBe('test-maps-key');
      expect(headers['X-Goog-FieldMask']).toBeDefined();
      expect(headers['Content-Type']).toBe('application/json');
    });
  });

  /* ---- Transit Directions ---- */

  describe('getTransitDirections', () => {
    it('should return transit options for a valid stadium', async () => {
      const options = await service.getTransitDirections('metlife' as StadiumId);

      expect(options.length).toBeGreaterThan(0);
      expect(options[0].mode).toBeDefined();
      expect(options[0].lineName).toBeDefined();
      expect(options[0].estimatedDurationMinutes).toBeGreaterThan(0);
      expect(options[0].recommendedGate).toBeDefined();
    });

    it('should throw for unknown stadium', async () => {
      await expect(
        service.getTransitDirections('fake_stadium' as StadiumId)
      ).rejects.toThrow('Unknown stadium');
    });
  });

  /* ---- Zone Coordinates ---- */

  describe('getZoneCoordinates', () => {
    it('should return coordinates for valid stadium and zone', () => {
      const coords = service.getZoneCoordinates(
        'metlife' as StadiumId,
        StadiumZone.NORTH_STAND
      );

      expect(coords).not.toBeNull();
      expect(coords!.latitude).toBeCloseTo(40.8138, 3);
      expect(coords!.longitude).toBeCloseTo(-74.0742, 3);
    });

    it('should return null for unknown stadium', () => {
      const coords = service.getZoneCoordinates(
        'nonexistent' as StadiumId,
        StadiumZone.NORTH_STAND
      );

      expect(coords).toBeNull();
    });
  });

  /* ---- Stadium Coordinate Registry ---- */

  describe('getAllStadiumCoordinates', () => {
    it('should return all 16 FIFA 2026 host stadiums', () => {
      const coords = service.getAllStadiumCoordinates();

      expect(coords.size).toBe(16);
      expect(coords.has('metlife')).toBe(true);
      expect(coords.has('sofi')).toBe(true);
      expect(coords.has('azteca')).toBe(true);
      expect(coords.has('bc_place')).toBe(true);
    });
  });
});
