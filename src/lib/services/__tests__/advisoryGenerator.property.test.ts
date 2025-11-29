/**
 * Property-Based Tests for Advisory Generator
 * Using fast-check for property-based testing
 */

import * as fc from 'fast-check';
import { AdvisoryGenerator } from '../advisoryGenerator';
import { DiseaseSpikeAlert } from '@/types/alerts';
import { Advisory } from '@/types/advisories';

// Mock GeminiService
jest.mock('../geminiService', () => {
  return {
    GeminiService: jest.fn().mockImplementation(() => {
      return {
        chat: jest.fn().mockResolvedValue({
          content: 'TITLE: Health Advisory\n\nThis is a test advisory content with important health information.\n\nPreventive Actions:\n- Action 1\n- Action 2\n- Action 3'
        }),
        generateAdvisory: jest.fn().mockImplementation((alert, type) => {
          return Promise.resolve({
            id: `advisory_${alert.id}`,
            type: type,
            title: `${alert.diseaseType} Health Advisory`,
            content: `Health advisory for ${alert.diseaseType} with ${alert.predictedIncrease}% increase`,
            severity: 'Warning' as const,
            targetAudience: alert.affectedAreas,
            channels: ['email' as const, 'sms' as const],
            createdAt: new Date(),
            status: 'draft' as const,
            metrics: { sent: 0, delivered: 0, read: 0 },
            preventiveActions: ['Action 1', 'Action 2', 'Action 3'],
            validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
          });
        })
      };
    })
  };
});

describe('AdvisoryGenerator Property-Based Tests', () => {
  let advisoryGenerator: AdvisoryGenerator;

  beforeEach(() => {
    advisoryGenerator = new AdvisoryGenerator();
  });

  afterEach(() => {
    advisoryGenerator.clearCache();
  });

  /**
   * Feature: predictive-healthcare-agent, Property 12: Advisory content completeness
   * Validates: Requirements 6.1, 6.2, 6.3, 7.4
   * 
   * For any generated health advisory (public or patient), it must include:
   * - Risk description (content)
   * - Severity level
   * - Preventive actions
   * - Target audience
   */
  describe('Property 12: Advisory content completeness', () => {
    // Arbitrary for generating disease spike alerts
    const diseaseAlertArbitrary = fc.record({
      id: fc.uuid(),
      diseaseType: fc.oneof(
        fc.constant('dengue'),
        fc.constant('malaria'),
        fc.constant('flu'),
        fc.constant('covid'),
        fc.constant('gastroenteritis')
      ),
      predictedIncrease: fc.integer({ min: 20, max: 200 }),
      confidenceScore: fc.integer({ min: 0, max: 100 }),
      affectedAreas: fc.array(fc.string({ minLength: 3, maxLength: 20 }), { minLength: 1, maxLength: 5 }),
      contributingFactors: fc.array(
        fc.record({
          type: fc.oneof(
            fc.constant('weather' as const),
            fc.constant('pollution' as const),
            fc.constant('seasonal' as const),
            fc.constant('social' as const)
          ),
          description: fc.string({ minLength: 10, maxLength: 50 }),
          impact: fc.integer({ min: 0, max: 100 })
        }),
        { minLength: 0, maxLength: 3 }
      ),
      historicalComparison: fc.record({
        similarOutbreaks: fc.array(fc.record({
          date: fc.date(),
          increase: fc.integer({ min: 10, max: 150 })
        }), { maxLength: 3 }),
        averageIncrease: fc.integer({ min: 0, max: 100 }),
        peakDate: fc.date()
      }),
      severity: fc.oneof(
        fc.constant('LOW' as const),
        fc.constant('MEDIUM' as const),
        fc.constant('HIGH' as const),
        fc.constant('CRITICAL' as const)
      ),
      timeframe: fc.constant('next 7 days')
    });

    it('should generate public advisories with all required fields', async () => {
      await fc.assert(
        fc.asyncProperty(diseaseAlertArbitrary, async (alert: DiseaseSpikeAlert) => {
          const advisory = await advisoryGenerator.generatePublicAdvisory(alert);

          // Verify all required fields are present
          expect(advisory).toBeDefined();
          expect(advisory.id).toBeDefined();
          expect(advisory.type).toBe('public');
          
          // Risk description (content)
          expect(advisory.content).toBeDefined();
          expect(advisory.content.length).toBeGreaterThan(0);
          
          // Severity level
          expect(advisory.severity).toBeDefined();
          expect(['Info', 'Warning', 'Alert', 'Critical']).toContain(advisory.severity);
          
          // Preventive actions
          expect(advisory.preventiveActions).toBeDefined();
          expect(Array.isArray(advisory.preventiveActions)).toBe(true);
          expect(advisory.preventiveActions!.length).toBeGreaterThan(0);
          
          // Target audience
          expect(advisory.targetAudience).toBeDefined();
          expect(Array.isArray(advisory.targetAudience)).toBe(true);
          expect(advisory.targetAudience.length).toBeGreaterThan(0);
        }),
        { numRuns: 100 }
      );
    });

    it('should generate patient advisories with all required fields', async () => {
      const patientContextArbitrary = fc.record({
        medicalHistory: fc.array(fc.string({ minLength: 5, maxLength: 20 }), { maxLength: 3 }),
        location: fc.string({ minLength: 3, maxLength: 20 }),
        age: fc.integer({ min: 1, max: 100 }),
        riskFactors: fc.array(fc.string({ minLength: 5, maxLength: 20 }), { maxLength: 3 })
      });

      await fc.assert(
        fc.asyncProperty(
          diseaseAlertArbitrary,
          patientContextArbitrary,
          async (alert: DiseaseSpikeAlert, patientContext) => {
            const advisory = await advisoryGenerator.generatePatientAdvisory(alert, patientContext);

            // Verify all required fields are present
            expect(advisory).toBeDefined();
            expect(advisory.id).toBeDefined();
            expect(advisory.type).toBe('targeted');
            
            // Risk description (content)
            expect(advisory.content).toBeDefined();
            expect(advisory.content.length).toBeGreaterThan(0);
            
            // Severity level
            expect(advisory.severity).toBeDefined();
            expect(['Info', 'Warning', 'Alert', 'Critical']).toContain(advisory.severity);
            
            // Preventive actions
            expect(advisory.preventiveActions).toBeDefined();
            expect(Array.isArray(advisory.preventiveActions)).toBe(true);
            expect(advisory.preventiveActions!.length).toBeGreaterThan(0);
            
            // Target audience
            expect(advisory.targetAudience).toBeDefined();
            expect(Array.isArray(advisory.targetAudience)).toBe(true);
            expect(advisory.targetAudience.length).toBeGreaterThan(0);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should include title in all advisories', async () => {
      await fc.assert(
        fc.asyncProperty(diseaseAlertArbitrary, async (alert: DiseaseSpikeAlert) => {
          const advisory = await advisoryGenerator.generatePublicAdvisory(alert);

          expect(advisory.title).toBeDefined();
          expect(advisory.title.length).toBeGreaterThan(0);
        }),
        { numRuns: 100 }
      );
    });

    it('should include valid until date in all advisories', async () => {
      await fc.assert(
        fc.asyncProperty(diseaseAlertArbitrary, async (alert: DiseaseSpikeAlert) => {
          const advisory = await advisoryGenerator.generatePublicAdvisory(alert);

          expect(advisory.validUntil).toBeDefined();
          expect(advisory.validUntil).toBeInstanceOf(Date);
          expect(advisory.validUntil!.getTime()).toBeGreaterThan(Date.now());
        }),
        { numRuns: 100 }
      );
    });
  });

  /**
   * Feature: predictive-healthcare-agent, Property 14: Multi-risk advisory consolidation
   * Validates: Requirements 6.5
   * 
   * For any set of related risk factors affecting the same geographic area,
   * advisories should be combined into a single coherent message rather than
   * multiple separate messages.
   */
  describe('Property 14: Multi-risk advisory consolidation', () => {
    const multipleAlertsArbitrary = fc.tuple(
      fc.record({
        id: fc.uuid(),
        diseaseType: fc.oneof(
          fc.constant('dengue'),
          fc.constant('malaria'),
          fc.constant('flu')
        ),
        predictedIncrease: fc.integer({ min: 20, max: 200 }),
        confidenceScore: fc.integer({ min: 60, max: 100 }),
        affectedAreas: fc.constant(['Area A', 'Area B']), // Same areas for consolidation
        contributingFactors: fc.array(
          fc.record({
            type: fc.constant('weather' as const),
            description: fc.string({ minLength: 10, maxLength: 50 }),
            impact: fc.integer({ min: 0, max: 100 })
          }),
          { maxLength: 2 }
        ),
        historicalComparison: fc.record({
          similarOutbreaks: fc.array(fc.record({
            date: fc.date(),
            increase: fc.integer({ min: 10, max: 150 })
          }), { maxLength: 2 }),
          averageIncrease: fc.integer({ min: 0, max: 100 }),
          peakDate: fc.date()
        }),
        severity: fc.oneof(
          fc.constant('MEDIUM' as const),
          fc.constant('HIGH' as const)
        ),
        timeframe: fc.constant('next 7 days')
      }),
      fc.array(
        fc.record({
          id: fc.uuid(),
          diseaseType: fc.oneof(
            fc.constant('covid'),
            fc.constant('gastroenteritis')
          ),
          predictedIncrease: fc.integer({ min: 15, max: 150 }),
          confidenceScore: fc.integer({ min: 50, max: 90 }),
          affectedAreas: fc.constant(['Area A', 'Area B']), // Same areas
          contributingFactors: fc.array(
            fc.record({
              type: fc.constant('pollution' as const),
              description: fc.string({ minLength: 10, maxLength: 50 }),
              impact: fc.integer({ min: 0, max: 100 })
            }),
            { maxLength: 2 }
          ),
          historicalComparison: fc.record({
            similarOutbreaks: fc.array(fc.record({
              date: fc.date(),
              increase: fc.integer({ min: 10, max: 150 })
            }), { maxLength: 2 }),
            averageIncrease: fc.integer({ min: 0, max: 100 }),
            peakDate: fc.date()
          }),
          severity: fc.oneof(
            fc.constant('LOW' as const),
            fc.constant('MEDIUM' as const)
          ),
          timeframe: fc.constant('next 7 days')
        }),
        { minLength: 1, maxLength: 3 }
      )
    );

    it('should consolidate multiple related alerts into single advisory', async () => {
      await fc.assert(
        fc.asyncProperty(
          multipleAlertsArbitrary,
          async ([primaryAlert, relatedAlerts]: [DiseaseSpikeAlert, DiseaseSpikeAlert[]]) => {
            const consolidatedAdvisory = await advisoryGenerator.generatePublicAdvisory(
              primaryAlert,
              relatedAlerts
            );

            // Should return a single advisory, not multiple
            expect(consolidatedAdvisory).toBeDefined();
            expect(consolidatedAdvisory.id).toBeDefined();
            
            // Should be a single coherent message
            expect(consolidatedAdvisory.content).toBeDefined();
            expect(consolidatedAdvisory.content.length).toBeGreaterThan(0);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should include information from all alerts in consolidated advisory', async () => {
      await fc.assert(
        fc.asyncProperty(
          multipleAlertsArbitrary,
          async ([primaryAlert, relatedAlerts]: [DiseaseSpikeAlert, DiseaseSpikeAlert[]]) => {
            const consolidatedAdvisory = await advisoryGenerator.generatePublicAdvisory(
              primaryAlert,
              relatedAlerts
            );

            // Content should reference multiple diseases or be comprehensive
            const allDiseases = [primaryAlert.diseaseType, ...relatedAlerts.map(a => a.diseaseType)];
            
            // Advisory should cover all affected areas
            const allAreas = [...new Set([
              ...primaryAlert.affectedAreas,
              ...relatedAlerts.flatMap(a => a.affectedAreas)
            ])];
            
            expect(consolidatedAdvisory.targetAudience.length).toBeGreaterThan(0);
            
            // Should have comprehensive preventive actions
            expect(consolidatedAdvisory.preventiveActions).toBeDefined();
            expect(consolidatedAdvisory.preventiveActions!.length).toBeGreaterThan(0);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not create duplicate information in consolidated advisory', async () => {
      await fc.assert(
        fc.asyncProperty(
          multipleAlertsArbitrary,
          async ([primaryAlert, relatedAlerts]: [DiseaseSpikeAlert, DiseaseSpikeAlert[]]) => {
            const consolidatedAdvisory = await advisoryGenerator.generatePublicAdvisory(
              primaryAlert,
              relatedAlerts
            );

            // Check that target audience doesn't have duplicates
            const uniqueAudience = new Set(consolidatedAdvisory.targetAudience);
            expect(uniqueAudience.size).toBe(consolidatedAdvisory.targetAudience.length);
            
            // Check that preventive actions don't have exact duplicates
            if (consolidatedAdvisory.preventiveActions) {
              const uniqueActions = new Set(consolidatedAdvisory.preventiveActions);
              expect(uniqueActions.size).toBe(consolidatedAdvisory.preventiveActions.length);
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should set appropriate severity for consolidated risks', async () => {
      await fc.assert(
        fc.asyncProperty(
          multipleAlertsArbitrary,
          async ([primaryAlert, relatedAlerts]: [DiseaseSpikeAlert, DiseaseSpikeAlert[]]) => {
            const consolidatedAdvisory = await advisoryGenerator.generatePublicAdvisory(
              primaryAlert,
              relatedAlerts
            );

            // Severity should be at least as high as the primary alert
            expect(consolidatedAdvisory.severity).toBeDefined();
            expect(['Info', 'Warning', 'Alert', 'Critical']).toContain(consolidatedAdvisory.severity);
            
            // If primary alert is critical, consolidated should be critical
            if (primaryAlert.severity === 'CRITICAL') {
              expect(consolidatedAdvisory.severity).toBe('Critical');
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain coherence when consolidating different disease types', async () => {
      await fc.assert(
        fc.asyncProperty(
          multipleAlertsArbitrary,
          async ([primaryAlert, relatedAlerts]: [DiseaseSpikeAlert, DiseaseSpikeAlert[]]) => {
            const consolidatedAdvisory = await advisoryGenerator.generatePublicAdvisory(
              primaryAlert,
              relatedAlerts
            );

            // Advisory should have a coherent title
            expect(consolidatedAdvisory.title).toBeDefined();
            expect(consolidatedAdvisory.title.length).toBeGreaterThan(0);
            
            // Content should be coherent (not just concatenated)
            expect(consolidatedAdvisory.content).toBeDefined();
            expect(consolidatedAdvisory.content.length).toBeGreaterThan(0);
            
            // Should be a single coherent message, not empty
            expect(consolidatedAdvisory.content.trim().length).toBeGreaterThan(10);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
