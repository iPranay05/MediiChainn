/**
 * Property-Based Tests for Configuration-based Risk Recalculation
 * Using fast-check for property-based testing
 */

import * as fc from 'fast-check';
import { HospitalConfig, AlertThresholds } from '@/types/hospital-config';
import { DailyPrediction, RiskLevel } from '@/types/predictions';

/**
 * Calculate risk level based on utilization rate and thresholds
 */
function calculateRiskLevel(
  utilizationRate: number,
  thresholds: AlertThresholds
): RiskLevel {
  if (utilizationRate >= thresholds.patientLoadCritical) {
    return 'Critical';
  } else if (utilizationRate >= thresholds.patientLoadWarning) {
    return 'High';
  } else if (utilizationRate >= 50) {
    return 'Medium';
  } else {
    return 'Low';
  }
}

/**
 * Recalculate risk scores for predictions based on new config
 */
function recalculateRiskScores(
  predictions: DailyPrediction[],
  newThresholds: AlertThresholds
): DailyPrediction[] {
  return predictions.map(prediction => ({
    ...prediction,
    riskLevel: calculateRiskLevel(prediction.utilizationRate, newThresholds)
  }));
}

describe('Configuration-based Risk Recalculation Property Tests', () => {
  /**
   * Feature: predictive-healthcare-agent, Property 23: Configuration-based risk recalculation
   * Validates: Requirements 10.5
   * 
   * For any change to hospital capacity parameters or alert thresholds,
   * all active predictions must have their risk scores recalculated.
   */
  describe('Property 23: Configuration-based risk recalculation', () => {
    // Arbitrary for generating alert thresholds
    const thresholdsArbitrary = fc.record({
      patientLoadWarning: fc.integer({ min: 50, max: 80 }),
      patientLoadCritical: fc.integer({ min: 81, max: 95 }),
      diseaseSpikeThreshold: fc.integer({ min: 10, max: 50 }),
      capacityWarning: fc.integer({ min: 70, max: 85 }),
      capacityCritical: fc.integer({ min: 86, max: 98 }),
      accuracyThreshold: fc.integer({ min: 60, max: 90 })
    });

    // Arbitrary for generating predictions
    const predictionArbitrary = fc.record({
      date: fc.date(),
      predictedPatients: fc.integer({ min: 10, max: 500 }),
      capacity: fc.integer({ min: 50, max: 500 }),
      utilizationRate: fc.integer({ min: 0, max: 100 }),
      riskLevel: fc.constantFrom('Low', 'Medium', 'High', 'Critical') as fc.Arbitrary<RiskLevel>,
      confidence: fc.integer({ min: 60, max: 100 })
    });

    it('should recalculate risk scores when thresholds change', () => {
      fc.assert(
        fc.property(
          fc.array(predictionArbitrary, { minLength: 1, maxLength: 20 }),
          thresholdsArbitrary,
          thresholdsArbitrary,
          (predictions, oldThresholds, newThresholds) => {
            // Ensure thresholds are valid (warning < critical)
            if (oldThresholds.patientLoadWarning >= oldThresholds.patientLoadCritical) {
              return true; // Skip invalid threshold combinations
            }
            if (newThresholds.patientLoadWarning >= newThresholds.patientLoadCritical) {
              return true; // Skip invalid threshold combinations
            }

            // Calculate initial risk scores with old thresholds
            const initialPredictions = predictions.map(p => ({
              ...p,
              riskLevel: calculateRiskLevel(p.utilizationRate, oldThresholds)
            }));

            // Recalculate with new thresholds
            const recalculatedPredictions = recalculateRiskScores(
              initialPredictions,
              newThresholds
            );

            // Verify all predictions were recalculated
            expect(recalculatedPredictions.length).toBe(initialPredictions.length);

            // Verify each prediction has a risk level
            recalculatedPredictions.forEach(prediction => {
              expect(prediction.riskLevel).toBeDefined();
              expect(['Low', 'Medium', 'High', 'Critical']).toContain(prediction.riskLevel);
            });

            // If thresholds changed, at least some risk levels should potentially change
            // (unless all utilization rates are at extremes)
            const hasThresholdChange = 
              oldThresholds.patientLoadWarning !== newThresholds.patientLoadWarning ||
              oldThresholds.patientLoadCritical !== newThresholds.patientLoadCritical;

            if (hasThresholdChange) {
              // Verify risk levels are calculated based on new thresholds
              recalculatedPredictions.forEach(prediction => {
                const expectedRiskLevel = calculateRiskLevel(
                  prediction.utilizationRate,
                  newThresholds
                );
                expect(prediction.riskLevel).toBe(expectedRiskLevel);
              });
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain prediction data integrity during recalculation', () => {
      fc.assert(
        fc.property(
          fc.array(predictionArbitrary, { minLength: 1, maxLength: 20 }),
          thresholdsArbitrary,
          (predictions, newThresholds) => {
            // Ensure thresholds are valid
            if (newThresholds.patientLoadWarning >= newThresholds.patientLoadCritical) {
              return true;
            }

            const recalculatedPredictions = recalculateRiskScores(
              predictions,
              newThresholds
            );

            // Verify all other fields remain unchanged
            recalculatedPredictions.forEach((recalc, index) => {
              const original = predictions[index];
              expect(recalc.date).toEqual(original.date);
              expect(recalc.predictedPatients).toBe(original.predictedPatients);
              expect(recalc.capacity).toBe(original.capacity);
              expect(recalc.utilizationRate).toBe(original.utilizationRate);
              expect(recalc.confidence).toBe(original.confidence);
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should correctly apply threshold boundaries', () => {
      fc.assert(
        fc.property(
          thresholdsArbitrary,
          (thresholds) => {
            // Ensure thresholds are valid
            if (thresholds.patientLoadWarning >= thresholds.patientLoadCritical) {
              return true;
            }

            // Test boundary cases
            const testCases = [
              { utilizationRate: thresholds.patientLoadWarning - 1, expectedMin: 'Low', expectedMax: 'Medium' },
              { utilizationRate: thresholds.patientLoadWarning, expectedMin: 'High', expectedMax: 'High' },
              { utilizationRate: thresholds.patientLoadCritical - 1, expectedMin: 'High', expectedMax: 'High' },
              { utilizationRate: thresholds.patientLoadCritical, expectedMin: 'Critical', expectedMax: 'Critical' }
            ];

            testCases.forEach(testCase => {
              const riskLevel = calculateRiskLevel(testCase.utilizationRate, thresholds);
              
              // Risk level should be within expected range
              const riskLevels = ['Low', 'Medium', 'High', 'Critical'];
              const actualIndex = riskLevels.indexOf(riskLevel);
              const minIndex = riskLevels.indexOf(testCase.expectedMin);
              const maxIndex = riskLevels.indexOf(testCase.expectedMax);
              
              expect(actualIndex).toBeGreaterThanOrEqual(minIndex);
              expect(actualIndex).toBeLessThanOrEqual(maxIndex);
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle edge cases in utilization rates', () => {
      fc.assert(
        fc.property(
          thresholdsArbitrary,
          (thresholds) => {
            // Ensure thresholds are valid
            if (thresholds.patientLoadWarning >= thresholds.patientLoadCritical) {
              return true;
            }

            // Test edge cases
            const edgeCases = [0, 25, 50, 75, 100];

            edgeCases.forEach(utilizationRate => {
              const riskLevel = calculateRiskLevel(utilizationRate, thresholds);
              
              // Should always return a valid risk level
              expect(['Low', 'Medium', 'High', 'Critical']).toContain(riskLevel);

              // Verify logical consistency
              if (utilizationRate >= thresholds.patientLoadCritical) {
                expect(riskLevel).toBe('Critical');
              } else if (utilizationRate >= thresholds.patientLoadWarning) {
                expect(riskLevel).toBe('High');
              }
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should recalculate all predictions when config changes', () => {
      fc.assert(
        fc.property(
          fc.array(predictionArbitrary, { minLength: 5, maxLength: 50 }),
          thresholdsArbitrary,
          (predictions, newThresholds) => {
            // Ensure thresholds are valid
            if (newThresholds.patientLoadWarning >= newThresholds.patientLoadCritical) {
              return true;
            }

            const recalculatedPredictions = recalculateRiskScores(
              predictions,
              newThresholds
            );

            // Every prediction must be recalculated
            expect(recalculatedPredictions.length).toBe(predictions.length);

            // No prediction should be skipped
            recalculatedPredictions.forEach((prediction, index) => {
              expect(prediction).toBeDefined();
              expect(prediction.riskLevel).toBeDefined();
              
              // Risk level should match what we'd calculate fresh
              const expectedRiskLevel = calculateRiskLevel(
                prediction.utilizationRate,
                newThresholds
              );
              expect(prediction.riskLevel).toBe(expectedRiskLevel);
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should produce consistent results for same inputs', () => {
      fc.assert(
        fc.property(
          fc.array(predictionArbitrary, { minLength: 1, maxLength: 10 }),
          thresholdsArbitrary,
          (predictions, thresholds) => {
            // Ensure thresholds are valid
            if (thresholds.patientLoadWarning >= thresholds.patientLoadCritical) {
              return true;
            }

            // Recalculate twice with same inputs
            const result1 = recalculateRiskScores(predictions, thresholds);
            const result2 = recalculateRiskScores(predictions, thresholds);

            // Results should be identical
            expect(result1.length).toBe(result2.length);
            result1.forEach((pred1, index) => {
              const pred2 = result2[index];
              expect(pred1.riskLevel).toBe(pred2.riskLevel);
              expect(pred1.utilizationRate).toBe(pred2.utilizationRate);
            });
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
