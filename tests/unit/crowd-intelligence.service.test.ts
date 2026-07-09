/**
 * @fileoverview Unit Tests for Crowd Intelligence Service
 *
 * Tests the orchestration logic that combines Gemini AI analysis
 * with zone density data. The Gemini service is fully mocked
 * so tests are deterministic.
 */

import { CrowdIntelligenceService, generateMockDensityData } from '../../src/services/crowd-intelligence.service';
import { GeminiService, GeminiCrowdAnalysis } from '../../src/services/gemini.service';
import { CacheService } from '../../src/services/cache.service';
import { CrowdDensity, CrowdReport, DensityLevel } from '../../src/types/crowd.types';
import { StadiumZone, StadiumId, MatchId } from '../../src/types/stadium.types';

/* ------------------------------------------------------------------ */
/*  Mocks                                                              */
/* ------------------------------------------------------------------ */

jest.mock('../../src/services/gemini.service');

describe('CrowdIntelligenceService', () => {
  let service: CrowdIntelligenceService;
  let mockGemini: jest.Mocked<GeminiService>;
  let cache: CacheService<CrowdReport>;

  const testStadiumId = 'metlife' as StadiumId;
  const testMatchId = 'FWC2026-GS-A1' as MatchId;

  beforeEach(() => {
    jest.clearAllMocks();
    mockGemini = new GeminiService({} as never) as jest.Mocked<GeminiService>;
    cache = new CacheService<CrowdReport>(100, 60);
    service = new CrowdIntelligenceService(mockGemini, cache);
  });

  /* ---- Bottleneck Prediction ---- */

  describe('predictBottleneck', () => {
    it('should identify zones with HIGH density as bottlenecks', () => {
      const densities = new Map<StadiumZone, CrowdDensity>([
        [StadiumZone.NORTH_STAND, {
          zone: StadiumZone.NORTH_STAND,
          currentCount: 12000,
          maxCapacity: 15000,
          occupancyPercentage: 80,
          level: DensityLevel.HIGH,
          timestamp: new Date().toISOString(),
        }],
        [StadiumZone.SOUTH_STAND, {
          zone: StadiumZone.SOUTH_STAND,
          currentCount: 3000,
          maxCapacity: 15000,
          occupancyPercentage: 20,
          level: DensityLevel.LOW,
          timestamp: new Date().toISOString(),
        }],
      ]);

      const bottlenecks = service.predictBottleneck(densities);

      expect(bottlenecks).toContain(StadiumZone.NORTH_STAND);
      expect(bottlenecks).not.toContain(StadiumZone.SOUTH_STAND);
    });

    it('should identify CRITICAL zones as bottlenecks', () => {
      const densities = new Map<StadiumZone, CrowdDensity>([
        [StadiumZone.CONCOURSE_EAST, {
          zone: StadiumZone.CONCOURSE_EAST,
          currentCount: 4800,
          maxCapacity: 5000,
          occupancyPercentage: 96,
          level: DensityLevel.CRITICAL,
          timestamp: new Date().toISOString(),
        }],
      ]);

      const bottlenecks = service.predictBottleneck(densities);

      expect(bottlenecks).toContain(StadiumZone.CONCOURSE_EAST);
    });

    it('should return empty array when no zones are at risk', () => {
      const densities = new Map<StadiumZone, CrowdDensity>([
        [StadiumZone.FAN_ZONE, {
          zone: StadiumZone.FAN_ZONE,
          currentCount: 2000,
          maxCapacity: 15000,
          occupancyPercentage: 13,
          level: DensityLevel.LOW,
          timestamp: new Date().toISOString(),
        }],
      ]);

      const bottlenecks = service.predictBottleneck(densities);

      expect(bottlenecks).toHaveLength(0);
    });
  });

  /* ---- Crowd Report Generation ---- */

  describe('generateCrowdReport', () => {
    const mockGeminiAnalysis: GeminiCrowdAnalysis = {
      summary: 'Stadium is operating at moderate capacity overall.',
      alerts: [
        {
          severity: 'WARNING',
          title: 'East Concourse elevated',
          description: 'Concourse East at 75% capacity.',
          recommendation: 'Open additional entry points.',
          affectedZones: ['CONCOURSE_EAST'],
        },
      ],
      redistributions: [
        {
          fromGateId: 'C1',
          toGateId: 'D2',
          estimatedShift: 80,
          rationale: 'Gate C1 overloaded; D2 has spare capacity.',
        },
      ],
    };

    it('should generate a full crowd report with AI analysis', async () => {
      mockGemini.analyzeCrowdDensity = jest.fn().mockResolvedValue(mockGeminiAnalysis);

      const densities = generateMockDensityData();
      const report = await service.generateCrowdReport(
        testStadiumId,
        testMatchId,
        'MetLife Stadium',
        densities
      );

      expect(report.stadiumId).toBe(testStadiumId);
      expect(report.matchId).toBe(testMatchId);
      expect(report.aiSummary).toContain('moderate');
      expect(report.alerts).toHaveLength(1);
      expect(report.redistributions).toHaveLength(1);
      expect(report.zoneDensities.length).toBeGreaterThan(0);
      expect(mockGemini.analyzeCrowdDensity).toHaveBeenCalledTimes(1);
    });

    it('should return cached report on subsequent calls', async () => {
      mockGemini.analyzeCrowdDensity = jest.fn().mockResolvedValue(mockGeminiAnalysis);

      const densities = generateMockDensityData();

      /* First call — cache miss, calls Gemini */
      await service.generateCrowdReport(testStadiumId, testMatchId, 'MetLife Stadium', densities);

      /* Second call — cache hit, should NOT call Gemini again */
      await service.generateCrowdReport(testStadiumId, testMatchId, 'MetLife Stadium', densities);

      expect(mockGemini.analyzeCrowdDensity).toHaveBeenCalledTimes(1);
    });

    it('should handle Gemini API errors', async () => {
      mockGemini.analyzeCrowdDensity = jest.fn().mockRejectedValue(
        new Error('Gemini API error: 500')
      );

      const densities = generateMockDensityData();

      await expect(
        service.generateCrowdReport(testStadiumId, testMatchId, 'MetLife Stadium', densities)
      ).rejects.toThrow('Gemini API error');
    });
  });

  /* ---- Gate Redistribution ---- */

  describe('recommendGateRedistribution', () => {
    it('should return typed redistribution recommendations', async () => {
      mockGemini.analyzeCrowdDensity = jest.fn().mockResolvedValue({
        summary: 'Test',
        alerts: [],
        redistributions: [
          {
            fromGateId: 'A1',
            toGateId: 'B3',
            estimatedShift: 200,
            rationale: 'Rebalance north-south flow.',
          },
        ],
      });

      const densities = generateMockDensityData();
      const redistributions = await service.recommendGateRedistribution(
        densities,
        'SoFi Stadium'
      );

      expect(redistributions).toHaveLength(1);
      expect(redistributions[0].fromGateId).toBe('A1');
      expect(redistributions[0].toGateId).toBe('B3');
      expect(redistributions[0].estimatedShift).toBe(200);
    });
  });

  /* ---- Mock Data Generator ---- */

  describe('generateMockDensityData', () => {
    it('should generate density data for all stadium zones', () => {
      const data = generateMockDensityData();

      expect(data.size).toBe(Object.values(StadiumZone).length);

      for (const [zone, density] of data) {
        expect(density.zone).toBe(zone);
        expect(density.currentCount).toBeGreaterThanOrEqual(0);
        expect(density.maxCapacity).toBeGreaterThan(0);
        expect(density.occupancyPercentage).toBeGreaterThanOrEqual(0);
        expect(density.occupancyPercentage).toBeLessThanOrEqual(100);
        expect(density.level).toBeDefined();
      }
    });
  });
});
