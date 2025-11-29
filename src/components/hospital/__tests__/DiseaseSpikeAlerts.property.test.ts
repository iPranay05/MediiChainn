// Property-Based Tests for DiseaseSpikeAlerts - Alert Prioritization
// Feature: predictive-healthcare-agent, Property 6: Alert prioritization ordering
// Validates: Requirements 2.5

import * as fc from 'fast-check';
import { DiseaseSpikeAlert, Severity } from '@/types/alerts';

// Helper function to sort alerts (extracted from component logic)
const sortAlertsByPriority = (alerts: DiseaseSpikeAlert[]): DiseaseSpikeAlert[] => {
  return [...alerts].sort((a, b) => {
    const severityOrder = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
    const severityDiff = severityOrder[b.severity] - severityOrder[a.severity];
    if (severityDiff !== 0) return severityDiff;
    return b.confidenceScore - a.confidenceScore;
  });
};

// Arbitraries for generating test data
const severityArbitrary = fc.constantFrom<Severity>('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

const environmentalFactorArbitrary = fc.record({
  type: fc.constantFrom('weather', 'pollution', 'seasonal', 'social'),
  description: fc.string({ minLength: 10, maxLength: 100 }),
  impact: fc.integer({ min: 1, max: 100 }),
  value: fc.anything(),
  source: fc.string({ minLength: 5, maxLength: 50 })
});

const historicalPatternArbitrary = fc.record({
  period: fc.string({ minLength: 5, maxLength: 50 }),
  averageValue: fc.integer({ min: 0, max: 100 }),
  trend: fc.constantFrom('increasing', 'stable', 'decreasing'),
  seasonality: fc.option(fc.string({ minLength: 5, maxLength: 50 })),
  confidence: fc.integer({ min: 0, max: 100 })
});

const diseaseSpikeAlertArbitrary = fc.record({
  id: fc.uuid(),
  diseaseType: fc.constantFrom('dengue', 'malaria', 'influenza', 'covid-19', 'tuberculosis'),
  predictedIncrease: fc.integer({ min: 20, max: 200 }),
  confidenceScore: fc.integer({ min: 0, max: 100 }),
  affectedAreas: fc.array(fc.string({ minLength: 5, maxLength: 20 }), { minLength: 1, maxLength: 5 }),
  contributingFactors: fc.array(environmentalFactorArbitrary, { minLength: 1, maxLength: 5 }),
  historicalComparison: historicalPatternArbitrary,
  severity: severityArbitrary,
  timeframe: fc.constantFrom('next 7 days', 'next 14 days', 'next 30 days'),
  createdAt: fc.date(),
  expiresAt: fc.date()
});

describe('DiseaseSpikeAlerts Property-Based Tests', () => {
  describe('Property 6: Alert prioritization ordering', () => {
    it('should always sort CRITICAL alerts before HIGH alerts', () => {
      fc.assert(
        fc.property(
          fc.array(diseaseSpikeAlertArbitrary, { minLength: 2, maxLength: 20 }),
          (alerts) => {
            const sorted = sortAlertsByPriority(alerts);
            
            // Find indices of CRITICAL and HIGH alerts
            const criticalIndices = sorted
              .map((alert, index) => (alert.severity === 'CRITICAL' ? index : -1))
              .filter(index => index !== -1);
            
            const highIndices = sorted
              .map((alert, index) => (alert.severity === 'HIGH' ? index : -1))
              .filter(index => index !== -1);
            
            // All CRITICAL alerts should come before all HIGH alerts
            if (criticalIndices.length > 0 && highIndices.length > 0) {
              const lastCritical = Math.max(...criticalIndices);
              const firstHigh = Math.min(...highIndices);
              return lastCritical < firstHigh;
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should always sort HIGH alerts before MEDIUM alerts', () => {
      fc.assert(
        fc.property(
          fc.array(diseaseSpikeAlertArbitrary, { minLength: 2, maxLength: 20 }),
          (alerts) => {
            const sorted = sortAlertsByPriority(alerts);
            
            const highIndices = sorted
              .map((alert, index) => (alert.severity === 'HIGH' ? index : -1))
              .filter(index => index !== -1);
            
            const mediumIndices = sorted
              .map((alert, index) => (alert.severity === 'MEDIUM' ? index : -1))
              .filter(index => index !== -1);
            
            if (highIndices.length > 0 && mediumIndices.length > 0) {
              const lastHigh = Math.max(...highIndices);
              const firstMedium = Math.min(...mediumIndices);
              return lastHigh < firstMedium;
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should always sort MEDIUM alerts before LOW alerts', () => {
      fc.assert(
        fc.property(
          fc.array(diseaseSpikeAlertArbitrary, { minLength: 2, maxLength: 20 }),
          (alerts) => {
            const sorted = sortAlertsByPriority(alerts);
            
            const mediumIndices = sorted
              .map((alert, index) => (alert.severity === 'MEDIUM' ? index : -1))
              .filter(index => index !== -1);
            
            const lowIndices = sorted
              .map((alert, index) => (alert.severity === 'LOW' ? index : -1))
              .filter(index => index !== -1);
            
            if (mediumIndices.length > 0 && lowIndices.length > 0) {
              const lastMedium = Math.max(...mediumIndices);
              const firstLow = Math.min(...lowIndices);
              return lastMedium < firstLow;
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should sort alerts with same severity by confidence score (descending)', () => {
      fc.assert(
        fc.property(
          fc.array(diseaseSpikeAlertArbitrary, { minLength: 2, maxLength: 20 }),
          (alerts) => {
            const sorted = sortAlertsByPriority(alerts);
            
            // Check each severity group
            const severities: Severity[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
            
            for (const severity of severities) {
              const sameSeverityAlerts = sorted.filter(alert => alert.severity === severity);
              
              // Verify confidence scores are in descending order
              for (let i = 0; i < sameSeverityAlerts.length - 1; i++) {
                if (sameSeverityAlerts[i].confidenceScore < sameSeverityAlerts[i + 1].confidenceScore) {
                  return false;
                }
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain complete severity ordering: CRITICAL > HIGH > MEDIUM > LOW', () => {
      fc.assert(
        fc.property(
          fc.array(diseaseSpikeAlertArbitrary, { minLength: 4, maxLength: 20 }),
          (alerts) => {
            const sorted = sortAlertsByPriority(alerts);
            
            const severityOrder = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
            
            // Check that severity never increases as we go through the list
            for (let i = 0; i < sorted.length - 1; i++) {
              const currentSeverityValue = severityOrder[sorted[i].severity];
              const nextSeverityValue = severityOrder[sorted[i + 1].severity];
              
              if (currentSeverityValue < nextSeverityValue) {
                return false;
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should preserve all alerts after sorting (no loss of data)', () => {
      fc.assert(
        fc.property(
          fc.array(diseaseSpikeAlertArbitrary, { minLength: 1, maxLength: 20 }),
          (alerts) => {
            const sorted = sortAlertsByPriority(alerts);
            
            // Same length
            if (sorted.length !== alerts.length) return false;
            
            // All original IDs present
            const originalIds = new Set(alerts.map(a => a.id));
            const sortedIds = new Set(sorted.map(a => a.id));
            
            return originalIds.size === sortedIds.size &&
                   [...originalIds].every(id => sortedIds.has(id));
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should be stable: sorting twice produces same result', () => {
      fc.assert(
        fc.property(
          fc.array(diseaseSpikeAlertArbitrary, { minLength: 1, maxLength: 20 }),
          (alerts) => {
            const sorted1 = sortAlertsByPriority(alerts);
            const sorted2 = sortAlertsByPriority(sorted1);
            
            // Compare IDs in order
            return sorted1.every((alert, index) => alert.id === sorted2[index].id);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle edge case: all alerts with same severity and confidence', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 10 }),
          severityArbitrary,
          fc.integer({ min: 0, max: 100 }),
          (count, severity, confidence) => {
            const alerts: DiseaseSpikeAlert[] = Array(count).fill(null).map((_, i) => ({
              id: `alert-${i}`,
              diseaseType: 'test-disease',
              predictedIncrease: 50,
              confidenceScore: confidence,
              affectedAreas: ['Area 1'],
              contributingFactors: [],
              historicalComparison: {
                period: 'test',
                averageValue: 50,
                trend: 'stable' as const,
                confidence: 80
              },
              severity,
              timeframe: 'next 7 days',
              createdAt: new Date(),
              expiresAt: new Date()
            }));
            
            const sorted = sortAlertsByPriority(alerts);
            
            // Should maintain same length
            return sorted.length === alerts.length;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle edge case: single alert', () => {
      fc.assert(
        fc.property(
          diseaseSpikeAlertArbitrary,
          (alert) => {
            const sorted = sortAlertsByPriority([alert]);
            return sorted.length === 1 && sorted[0].id === alert.id;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle edge case: empty array', () => {
      const sorted = sortAlertsByPriority([]);
      expect(sorted).toEqual([]);
    });
  });

  describe('Severity Ordering Invariants', () => {
    it('should maintain severity hierarchy regardless of confidence scores', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 100 }),
          fc.integer({ min: 0, max: 100 }),
          (criticalConfidence, lowConfidence) => {
            const alerts: DiseaseSpikeAlert[] = [
              {
                id: 'low-alert',
                diseaseType: 'test',
                predictedIncrease: 50,
                confidenceScore: lowConfidence,
                affectedAreas: ['Area 1'],
                contributingFactors: [],
                historicalComparison: {
                  period: 'test',
                  averageValue: 50,
                  trend: 'stable',
                  confidence: 80
                },
                severity: 'LOW',
                timeframe: 'next 7 days',
                createdAt: new Date(),
                expiresAt: new Date()
              },
              {
                id: 'critical-alert',
                diseaseType: 'test',
                predictedIncrease: 50,
                confidenceScore: criticalConfidence,
                affectedAreas: ['Area 1'],
                contributingFactors: [],
                historicalComparison: {
                  period: 'test',
                  averageValue: 50,
                  trend: 'stable',
                  confidence: 80
                },
                severity: 'CRITICAL',
                timeframe: 'next 7 days',
                createdAt: new Date(),
                expiresAt: new Date()
              }
            ];
            
            const sorted = sortAlertsByPriority(alerts);
            
            // CRITICAL should always come first, regardless of confidence
            return sorted[0].severity === 'CRITICAL' && sorted[1].severity === 'LOW';
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
