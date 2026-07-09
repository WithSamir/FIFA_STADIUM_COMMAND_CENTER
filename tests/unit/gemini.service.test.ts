/**
 * @fileoverview Unit Tests for Gemini Service
 *
 * Fully mocks the @google/genai SDK so tests are deterministic
 * and never make real API calls. Covers success paths, timeout
 * handling, and 401/403 credential failure scenarios.
 */

/* Mock the @google/genai module BEFORE importing the service */
const mockGenerateContent = jest.fn();

jest.mock('@google/genai', () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    models: {
      generateContent: mockGenerateContent,
    },
  })),
  Type: {
    OBJECT: 'OBJECT',
    ARRAY: 'ARRAY',
    STRING: 'STRING',
    NUMBER: 'NUMBER',
  },
}));

import { GeminiService } from '../../src/services/gemini.service';
import { EnvConfig } from '../../src/config/env';
import { StadiumZone } from '../../src/types/stadium.types';
import { CrowdDensity, DensityLevel } from '../../src/types/crowd.types';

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

describe('GeminiService', () => {
  let service: GeminiService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new GeminiService(mockConfig);
  });

  /* ---- Crowd Density Analysis ---- */

  describe('analyzeCrowdDensity', () => {
    const mockDensities = new Map<StadiumZone, CrowdDensity>([
      [StadiumZone.NORTH_STAND, {
        zone: StadiumZone.NORTH_STAND,
        currentCount: 13500,
        maxCapacity: 15000,
        occupancyPercentage: 90,
        level: DensityLevel.CRITICAL,
        timestamp: '2026-07-07T12:00:00Z',
      }],
      [StadiumZone.SOUTH_STAND, {
        zone: StadiumZone.SOUTH_STAND,
        currentCount: 6000,
        maxCapacity: 15000,
        occupancyPercentage: 40,
        level: DensityLevel.MODERATE,
        timestamp: '2026-07-07T12:00:00Z',
      }],
    ]);

    it('should return structured crowd analysis from Gemini', async () => {
      const mockResponse = {
        summary: 'North Stand is at critical capacity.',
        alerts: [
          {
            severity: 'URGENT',
            title: 'North Stand Critical',
            description: 'Zone at 90% capacity.',
            recommendation: 'Redirect fans to South Stand via Gate B2.',
            affectedZones: ['NORTH_STAND'],
          },
        ],
        redistributions: [
          {
            fromGateId: 'A1',
            toGateId: 'B2',
            estimatedShift: 150,
            rationale: 'Gate A1 feeds North Stand; B2 feeds South Stand with spare capacity.',
          },
        ],
      };

      mockGenerateContent.mockResolvedValue({
        text: JSON.stringify(mockResponse),
      });

      const result = await service.analyzeCrowdDensity(mockDensities, 'MetLife Stadium');

      expect(result.summary).toContain('North Stand');
      expect(result.alerts).toHaveLength(1);
      expect(result.alerts[0].severity).toBe('URGENT');
      expect(result.redistributions).toHaveLength(1);
      expect(result.redistributions[0].fromGateId).toBe('A1');
      expect(mockGenerateContent).toHaveBeenCalledTimes(1);
    });

    it('should handle Gemini API timeout gracefully', async () => {
      mockGenerateContent.mockRejectedValue(new Error('Request timeout'));

      await expect(
        service.analyzeCrowdDensity(mockDensities, 'MetLife Stadium')
      ).rejects.toThrow('timeout');
    });

    it('should handle 401 authentication error', async () => {
      mockGenerateContent.mockRejectedValue(
        new Error('401 Unauthorized: Invalid API key')
      );

      await expect(
        service.analyzeCrowdDensity(mockDensities, 'MetLife Stadium')
      ).rejects.toThrow('401');
    });

    it('should handle 403 forbidden error', async () => {
      mockGenerateContent.mockRejectedValue(
        new Error('403 Forbidden: API key not authorized')
      );

      await expect(
        service.analyzeCrowdDensity(mockDensities, 'MetLife Stadium')
      ).rejects.toThrow('403');
    });
  });

  /* ---- Fan Response ---- */

  describe('generateFanResponse', () => {
    it('should return response with detected language', async () => {
      mockGenerateContent.mockResolvedValue({
        text: JSON.stringify({
          response: 'The nearest restrooms are at Concourse North.',
          detectedLanguage: 'en',
        }),
      });

      const result = await service.generateFanResponse(
        'Where are the restrooms?',
        'en',
        'MetLife Stadium'
      );

      expect(result.response).toContain('restrooms');
      expect(result.detectedLanguage).toBe('en');
    });

    it('should handle multilingual queries', async () => {
      mockGenerateContent.mockResolvedValue({
        text: JSON.stringify({
          response: 'Los baños más cercanos están en el nivel del pasillo norte.',
          detectedLanguage: 'es',
        }),
      });

      const result = await service.generateFanResponse(
        '¿Dónde están los baños?'
      );

      expect(result.detectedLanguage).toBe('es');
    });

    it('should handle empty response from Gemini', async () => {
      mockGenerateContent.mockResolvedValue({ text: null });

      const result = await service.generateFanResponse('Test query');

      /* Should not throw, but parse empty JSON */
      expect(result).toBeDefined();
    });
  });

  /* ---- Operational Insight ---- */

  describe('generateOperationalInsight', () => {
    it('should return a text insight', async () => {
      mockGenerateContent.mockResolvedValue({
        text: 'Deploy additional stewards to Gate A2. Consider closing Gate A1 temporarily.',
      });

      const result = await service.generateOperationalInsight(
        'Post-match egress, heavy rain, Gates B1-B3 at reduced capacity'
      );

      expect(result).toContain('stewards');
    });

    it('should return fallback text on null response', async () => {
      mockGenerateContent.mockResolvedValue({ text: null });

      const result = await service.generateOperationalInsight('Test');

      expect(result).toBe('Unable to generate insight at this time.');
    });
  });
});
