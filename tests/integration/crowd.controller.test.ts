/**
 * @fileoverview Integration Tests for Crowd Controller
 *
 * Tests the full HTTP request/response cycle using supertest.
 * All Google services are mocked so tests are deterministic
 * and network-independent.
 */

const mockCrowdGenerateContent = jest.fn();

jest.mock('@google/genai', () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    models: {
      generateContent: mockCrowdGenerateContent,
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

import request from 'supertest';
import { createApp } from '../../src/server';

describe('Crowd Controller Integration', () => {
  let app: ReturnType<typeof createApp>['app'];

  beforeAll(() => {
    ({ app } = createApp());
  });

  beforeEach(() => {
    jest.clearAllMocks();

    /* Default Gemini mock — returns valid crowd analysis */
    mockCrowdGenerateContent.mockResolvedValue({
      text: JSON.stringify({
        summary: 'Stadium operating at moderate capacity.',
        alerts: [
          {
            severity: 'WARNING',
            title: 'Test Alert',
            description: 'Test description.',
            recommendation: 'Test recommendation.',
            affectedZones: ['NORTH_STAND'],
          },
        ],
        redistributions: [
          {
            fromGateId: 'A1',
            toGateId: 'B2',
            estimatedShift: 100,
            rationale: 'Rebalance.',
          },
        ],
      }),
    });
  });

  /* ---- POST /api/crowd/analyze ---- */

  describe('POST /api/crowd/analyze', () => {
    it('should return a crowd report for a valid stadium', async () => {
      const res = await request(app)
        .post('/api/crowd/analyze')
        .send({
          stadiumId: 'metlife',
          matchId: 'FWC2026-GS-A1',
          stadiumName: 'MetLife Stadium',
        })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.stadiumId).toBe('metlife');
      expect(res.body.data.aiSummary).toBeDefined();
      expect(res.body.data.alerts).toBeInstanceOf(Array);
      expect(res.body.data.redistributions).toBeInstanceOf(Array);
      expect(res.body.data.zoneDensities).toBeInstanceOf(Array);
    });

    it('should reject invalid stadium ID with 400', async () => {
      const res = await request(app)
        .post('/api/crowd/analyze')
        .send({
          stadiumId: 'fake_stadium',
          matchId: 'FWC2026-GS-A1',
        })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('INVALID_STADIUM_ID');
    });

    it('should reject missing stadium ID with 400', async () => {
      const res = await request(app)
        .post('/api/crowd/analyze')
        .send({
          matchId: 'FWC2026-GS-A1',
        })
        .expect(400);

      expect(res.body.success).toBe(false);
    });
  });

  /* ---- GET /api/crowd/status/:stadiumId ---- */

  describe('GET /api/crowd/status/:stadiumId', () => {
    it('should return zone densities and bottleneck zones', async () => {
      const res = await request(app)
        .get('/api/crowd/status/metlife')
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.zoneDensities).toBeInstanceOf(Array);
      expect(res.body.data.bottleneckZones).toBeInstanceOf(Array);
    });

    it('should reject invalid stadium ID', async () => {
      await request(app)
        .get('/api/crowd/status/wembley')
        .expect(400);
    });
  });

  /* ---- POST /api/crowd/redistribute ---- */

  describe('POST /api/crowd/redistribute', () => {
    it('should return redistribution recommendations', async () => {
      const res = await request(app)
        .post('/api/crowd/redistribute')
        .send({
          stadiumId: 'sofi',
          stadiumName: 'SoFi Stadium',
        })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeInstanceOf(Array);
    });
  });

  /* ---- Error Handling ---- */

  describe('Error handling', () => {
    it('should return safe error on Gemini failure', async () => {
      mockCrowdGenerateContent.mockRejectedValue(
        new Error('401 Unauthorized: Invalid API key for Gemini')
      );

      const res = await request(app)
        .post('/api/crowd/analyze')
        .send({
          stadiumId: 'sofi',
          matchId: 'FWC2026-GS-A1',
        });

      /* Error handler should map to safe message */
      expect(res.body.success).toBe(false);
      /* Should NOT contain raw error details */
      expect(JSON.stringify(res.body)).not.toContain('Invalid API key');
    });
  });
});
