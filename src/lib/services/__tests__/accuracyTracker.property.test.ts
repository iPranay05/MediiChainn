// Property-Based Tests for Accuracy Tracking
// Feature: predictive-healthcare-agent, Property 20: Prediction outcome tracking

import fc from 'fast-check';
import { AccuracyTracker } from '../accuracyTracker';
import { Prediction } from '@/types/predictions';

describe('AccuracyTracker Property Tests', () => {
  let accuracyTracker: AccuracyTracker;

  beforeEach(() => {
    accuracyTracker = new AccuracyTracker();
    accuracyTracker.clearCache();
  });

  describe('Property 20: Prediction outcome tracking', () => {
    /**
     * **Validates: Requirements 9.1**
     * For any prediction made by the system, actual outcomes must be tracked and compared to predicted values
     */
    it('should track all predictions with unique IDs', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(
            fc.record({
              type: fc.constantFrom('PATIENT_LOAD', 'DISEASE_SPIKE', 'RESOURCE_NEED'),
              hospitalId: fc.string({ minLength: 1, maxLength: 20 }),
              region: fc.string({ minLength: 1, maxLength: 20 }),
              targetDate: fc.date({ min: new Date(), max: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }),
              createdAt: fc.date({ min: new Date(Date.now() - 24 * 60 * 60 * 1000), max: new Date() }),
              confidence: fc.float({ min: 0.1, max: 0.95 }),
              value: fc.float({ min: 1, max: 1000 }),
              unit: fc.constantFrom('patients', 'cases', 'percentage'),
              factors: fc.array(fc.record({
                name: fc.string(),
                weight: fc.float({ min: 0, max: 1 }),
                value: fc.anything(),
                source: fc.string()
              }))
            }),
            { minLength: 1, maxLength: 10 }
          ),
          async (predictionData) => {
            const storedIds: string[] = [];
            
            // Store all predictions
            for (const data of predictionData) {
              const predictionId = await accuracyTracker.storePrediction(data);
              
              // Each prediction should get a unique ID
              expect(typeof predictionId).toBe('string');
              expect(predictionId.length).toBeGreaterThan(0);
              expect(storedIds).not.toContain(predictionId);
              
              storedIds.push(predictionId);
            }
            
            // All IDs should be unique
            expect(storedIds.length).toBe(predictionData.length);
            expect(new Set(storedIds).size).toBe(storedIds.length);
            
            return true;
          }
        ),
        { numRuns: 50 }
      );
    });

    it('should correctly calculate accuracy for any predicted vs actual values', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 0.1, max: 1000 }), // predictedValue (avoid zero)
          fc.float({ min: 0.1, max: 1000 }), // actualValue
          (predictedValue, actualValue) => {
            // Test the accuracy calculation method
            const accuracy = (accuracyTracker as any).calculateAccuracy(predictedValue, actualValue);
            
            // Accuracy should be between 0 and 1
            expect(accuracy).toBeGreaterThanOrEqual(0);
            expect(accuracy).toBeLessThanOrEqual(1);
            
            // Perfect prediction should have accuracy of 1
            if (Math.abs(predictedValue - actualValue) < 0.001) {
              expect(accuracy).toBeCloseTo(1, 3);
            }
            
            // Accuracy should be 0 when actual is very different from predicted
            const error = Math.abs(predictedValue - actualValue) / Math.abs(predictedValue);
            if (error >= 1) {
              expect(accuracy).toBe(0);
            }
            
            // Accuracy should decrease as error increases
            const smallerError = error * 0.5;
            const smallerActual = predictedValue + (actualValue - predictedValue) * 0.5;
            const higherAccuracy = (accuracyTracker as any).calculateAccuracy(predictedValue, smallerActual);
            
            if (error > 0.001) {
              expect(higherAccuracy).toBeGreaterThanOrEqual(accuracy);
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle edge cases in accuracy calculation', () => {
      const edgeCases = [
        { predicted: 100, actual: 100, expectedAccuracy: 1 },     // Perfect match
        { predicted: 100, actual: 50, expectedAccuracy: 0.5 },    // 50% error = 50% accuracy
        { predicted: 100, actual: 0, expectedAccuracy: 0 },       // 100% error = 0% accuracy
        { predicted: 100, actual: 200, expectedAccuracy: 0 },     // 100% error = 0% accuracy
        { predicted: 50, actual: 75, expectedAccuracy: 0.5 },     // 50% error = 50% accuracy
      ];

      edgeCases.forEach(({ predicted, actual, expectedAccuracy }) => {
        const accuracy = (accuracyTracker as any).calculateAccuracy(predicted, actual);
        expect(accuracy).toBeCloseTo(expectedAccuracy, 2);
      });
    });

    it('should correctly calculate deviation and deviation percentage', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            type: fc.constantFrom('PATIENT_LOAD', 'DISEASE_SPIKE', 'RESOURCE_NEED'),
            hospitalId: fc.string({ minLength: 1 }),
            region: fc.string({ minLength: 1 }),
            targetDate: fc.date(),
            createdAt: fc.date(),
            confidence: fc.float({ min: 0.1, max: 0.95 }),
            value: fc.float({ min: 1, max: 1000 }),
            unit: fc.string(),
            factors: fc.array(fc.anything())
          }),
          fc.float({ min: 0.1, max: 1000 }),
          async (predictionData, actualValue) => {
            // Store prediction
            const predictionId = await accuracyTracker.storePrediction(predictionData);
            
            // Update with actual outcome
            const outcome = await accuracyTracker.updateWithActualOutcome(predictionId, actualValue);
            
            // Verify deviation calculations
            const expectedDeviation = actualValue - predictionData.value;
            const expectedDeviationPercentage = (expectedDeviation / predictionData.value) * 100;
            
            expect(outcome.deviation).toBeCloseTo(expectedDeviation, 5);
            expect(outcome.deviationPercentage).toBeCloseTo(expectedDeviationPercentage, 5);
            
            // Verify outcome properties
            expect(outcome.predictionId).toBe(predictionId);
            expect(outcome.value).toBe(actualValue);
            expect(outcome.recordedAt).toBeInstanceOf(Date);
            
            return true;
          }
        ),
        { numRuns: 50 }
      );
    });
  });

  describe('Property 21: Accuracy metrics consistency', () => {
    /**
     * Accuracy metrics should be calculated consistently across different scenarios
     */
    it('should calculate consistent accuracy metrics for any set of predictions', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(
            fc.record({
              predictionData: fc.record({
                type: fc.constantFrom('PATIENT_LOAD', 'DISEASE_SPIKE', 'RESOURCE_NEED'),
                hospitalId: fc.string({ minLength: 1 }),
                region: fc.string({ minLength: 1 }),
                targetDate: fc.date(),
                createdAt: fc.date(),
                confidence: fc.float({ min: 0.1, max: 0.95 }),
                value: fc.float({ min: 1, max: 1000 }),
                unit: fc.string(),
                factors: fc.array(fc.anything())
              }),
              actualValue: fc.float({ min: 0.1, max: 1000 })
            }),
            { minLength: 1, maxLength: 5 }
          ),
          async (testCases) => {
            const predictionIds: string[] = [];
            
            // Store all predictions and update with outcomes
            for (const testCase of testCases) {
              const predictionId = await accuracyTracker.storePrediction(testCase.predictionData);
              await accuracyTracker.updateWithActualOutcome(predictionId, testCase.actualValue);
              predictionIds.push(predictionId);
            }
            
            // Get accuracy metrics
            const metrics = await accuracyTracker.getAccuracyMetrics(30);
            
            // Verify metrics properties
            expect(metrics.predictionType).toBe('ALL');
            expect(metrics.totalPredictions).toBe(testCases.length);
            expect(metrics.accuracy).toBeGreaterThanOrEqual(0);
            expect(metrics.accuracy).toBeLessThanOrEqual(100);
            expect(metrics.lastUpdated).toBeInstanceOf(Date);
            
            // If we have predictions, accuracy should be calculated
            if (testCases.length > 0) {
              expect(typeof metrics.accuracy).toBe('number');
              expect(Number.isFinite(metrics.accuracy)).toBe(true);
            }
            
            return true;
          }
        ),
        { numRuns: 30 }
      );
    });
  });

  describe('Property 22: Model performance thresholds', () => {
    /**
     * Model performance checks should consistently apply thresholds
     */
    it('should correctly identify when retraining is needed based on threshold', async () => {
      // Test with known accuracy values
      const testCases = [
        { accuracy: 85, threshold: 70, shouldRetrain: false },
        { accuracy: 65, threshold: 70, shouldRetrain: true },
        { accuracy: 70, threshold: 70, shouldRetrain: false }, // Exactly at threshold
        { accuracy: 50, threshold: 60, shouldRetrain: true },
        { accuracy: 95, threshold: 80, shouldRetrain: false }
      ];

      for (const testCase of testCases) {
        // Mock environment variable
        process.env.MODEL_ACCURACY_THRESHOLD_PERCENT = testCase.threshold.toString();
        
        // Create a new tracker to pick up the new environment variable
        const tracker = new AccuracyTracker();
        
        // Mock the accuracy metrics to return our test accuracy
        jest.spyOn(tracker, 'getAccuracyMetrics').mockResolvedValue({
          predictionType: 'ALL',
          accuracy: testCase.accuracy,
          totalPredictions: 10,
          timeframe: '30 days',
          lastUpdated: new Date()
        });
        
        const performance = await tracker.checkModelPerformance();
        
        expect(performance.needsRetraining).toBe(testCase.shouldRetrain);
        expect(performance.currentAccuracy).toBe(testCase.accuracy);
        expect(performance.threshold).toBe(testCase.threshold);
        expect(Array.isArray(performance.recommendations)).toBe(true);
        expect(performance.recommendations.length).toBeGreaterThan(0);
      }
    });
  });

  describe('Property 23: Prediction ID uniqueness', () => {
    /**
     * All generated prediction IDs should be unique across time and instances
     */
    it('should generate unique prediction IDs consistently', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 10, max: 100 }),
          async (numPredictions) => {
            const ids: string[] = [];
            
            // Generate multiple predictions rapidly
            const promises = Array.from({ length: numPredictions }, async () => {
              const predictionData = {
                type: 'PATIENT_LOAD' as const,
                hospitalId: 'test_hospital',
                region: 'test_region',
                targetDate: new Date(),
                createdAt: new Date(),
                confidence: 0.8,
                value: 100,
                unit: 'patients',
                factors: []
              };
              
              return await accuracyTracker.storePrediction(predictionData);
            });
            
            const generatedIds = await Promise.all(promises);
            
            // All IDs should be unique
            expect(generatedIds.length).toBe(numPredictions);
            expect(new Set(generatedIds).size).toBe(numPredictions);
            
            // All IDs should be strings with reasonable length
            generatedIds.forEach(id => {
              expect(typeof id).toBe('string');
              expect(id.length).toBeGreaterThan(10);
              expect(id).toMatch(/^pred_\d+_[a-z0-9]+$/);
            });
            
            return true;
          }
        ),
        { numRuns: 20 }
      );
    });
  });
});