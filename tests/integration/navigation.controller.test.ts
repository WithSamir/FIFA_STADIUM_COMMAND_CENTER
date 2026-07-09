/**
 * @fileoverview Integration Tests for Navigation Controller
 *
 * Tests the full HTTP request/response cycle for route
 * calculation and transit direction endpoints.
 */

const mockNavGenerateContent = jest.fn();

jest.mock('@google/genai', () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    models: {
      generateContent: mockNavGenerateContent,
    },
  })),
  Type: {
    OBJECT: 'OBJECT',
    ARRAY: 'ARRAY',
    STRING: 'STRING',
    NUMBER: 'NUMBER',
  },
}));

/* Set env vars BEFORE importing server */
process.env.GEMINI_API_KEY = 'test-gemini-key';
process.env.GOOGLE_MAPS_API_KEY = 'test-maps-key';

/* Mock global fetch for Maps Routes API */
const mockNavFetch = jest.fn();
global.fetch = mockNavFetch as unknown as typeof fetch;

import request from 'supertest';
import { createApp } from '../../src/server';

describe('Navigation Controller Integration', () => {
  let app: ReturnType<typeof createApp>['app'];

  beforeAll(() => {
    ({ app } = createApp());
  });

  beforeEach(() => {
    jest.clearAllMocks();

    /* Default Maps API mock */
    mockNavFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        routes: [
          {
            duration: '240s',
            distanceMeters: 320,
            polyline: { encodedPolyline: 'testPolyline123' },
            legs: [{ steps: [] }],
          },
        ],
      }),
    });
  });

  /* ---- POST /api/navigate/route ---- */

  describe('POST /api/navigate/route', () => {
    it('should calculate a route between valid zones', async () => {
      const res = await request(app)
        .post('/api/navigate/route')
        .send({
          stadiumId: 'metlife',
          origin: 'MAIN_ENTRANCE',
          destination: 'NORTH_STAND',
          preference: 'FASTEST',
        })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.origin).toBe('MAIN_ENTRANCE');
      expect(res.body.data.destination).toBe('NORTH_STAND');
      expect(res.body.data.textDirections).toBeInstanceOf(Array);
      expect(res.body.data.textDirections.length).toBeGreaterThan(0);
      expect(res.body.data.estimatedDurationSeconds).toBeDefined();
    });

    it('should return cached route on duplicate request', async () => {
      /* First request */
      await request(app)
        .post('/api/navigate/route')
        .send({
          stadiumId: 'sofi',
          origin: 'PARKING_LOT',
          destination: 'EAST_STAND',
          preference: 'FASTEST',
        })
        .expect(200);

      /* Second identical request — should be served from cache */
      const res = await request(app)
        .post('/api/navigate/route')
        .send({
          stadiumId: 'sofi',
          origin: 'PARKING_LOT',
          destination: 'EAST_STAND',
          preference: 'FASTEST',
        })
        .expect(200);

      expect(res.body.success).toBe(true);
      /* fetch should only be called once (first request) */
      expect(mockNavFetch).toHaveBeenCalledTimes(1);
    });

    it('should reject invalid origin zone', async () => {
      const res = await request(app)
        .post('/api/navigate/route')
        .send({
          stadiumId: 'metlife',
          origin: 'INVALID_ZONE',
          destination: 'NORTH_STAND',
        })
        .expect(400);

      expect(res.body.code).toBe('INVALID_ORIGIN_ZONE');
    });

    it('should reject invalid destination zone', async () => {
      const res = await request(app)
        .post('/api/navigate/route')
        .send({
          stadiumId: 'metlife',
          origin: 'NORTH_STAND',
          destination: 'FAKE_ZONE',
        })
        .expect(400);

      expect(res.body.code).toBe('INVALID_DESTINATION_ZONE');
    });

    it('should reject missing stadium ID', async () => {
      const res = await request(app)
        .post('/api/navigate/route')
        .send({
          origin: 'NORTH_STAND',
          destination: 'SOUTH_STAND',
        })
        .expect(400);

      expect(res.body.code).toBe('INVALID_STADIUM_ID');
    });

    it('should support ACCESSIBLE route preference', async () => {
      const res = await request(app)
        .post('/api/navigate/route')
        .send({
          stadiumId: 'metlife',
          origin: 'MAIN_ENTRANCE',
          destination: 'VIP_LOUNGE',
          preference: 'ACCESSIBLE',
        })
        .expect(200);

      expect(res.body.data.isAccessible).toBe(true);
    });
  });

  /* ---- GET /api/navigate/transit/:stadiumId ---- */

  describe('GET /api/navigate/transit/:stadiumId', () => {
    it('should return transit options for a valid stadium', async () => {
      const res = await request(app)
        .get('/api/navigate/transit/metlife')
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeInstanceOf(Array);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(res.body.data[0].mode).toBeDefined();
      expect(res.body.data[0].lineName).toBeDefined();
      expect(res.body.data[0].recommendedGate).toBeDefined();
    });

    it('should reject invalid stadium ID', async () => {
      await request(app)
        .get('/api/navigate/transit/wembley')
        .expect(400);
    });
  });

  /* ---- POST /api/navigate/avoid-crowd ---- */

  describe('POST /api/navigate/avoid-crowd', () => {
    it('should return a crowd-aware route', async () => {
      const res = await request(app)
        .post('/api/navigate/avoid-crowd')
        .send({
          stadiumId: 'att',
          origin: 'PARKING_LOT',
          destination: 'EAST_STAND',
          avoidZones: ['CONCOURSE_NORTH'],
        })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.preference).toBe('AVOID_CROWDS');
    });
  });

  /* ---- Health Check ---- */

  describe('GET /api/health', () => {
    it('should return healthy status', async () => {
      const res = await request(app)
        .get('/api/health')
        .expect(200);

      expect(res.body.status).toBe('healthy');
      expect(res.body.service).toBe('antigravity-fifa-2026');
    });
  });

  /* ---- 404 Handling ---- */

  describe('404 handling', () => {
    it('should return 404 for unknown endpoints', async () => {
      const res = await request(app)
        .get('/api/nonexistent')
        .expect(404);

      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('NOT_FOUND');
    });
  });
});
