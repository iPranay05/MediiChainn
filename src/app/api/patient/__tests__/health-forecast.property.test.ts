/**
 * Property-Based Tests for Enhanced Health Forecast
 * Feature: predictive-healthcare-agent, Property 29: Health forecast enhancement completeness
 * Validates: Requirements 13.3, 13.5
 */

import * as fc from 'fast-check';
import { POST } from '../health-forecast/route';
import { NextRequest } from 'next/server';
import { EnhancedHealthForecast } from '@/types/patient';

// Helper to create mock NextRequest
function createMockRequest(body: any): NextRequest {
  return {
    json: async () => body,
  } as NextRequest;
}

describe('Health Forecast Enhancement Completeness Property Tests', () => {
  /**
   * Property 29: Health forecast enhancement completeness
   * For any patient viewing the health forecast widget, it must include disease outbreak 
   * predictions, environmental risks, and preventive action recommendations
   */
  test('Property 29: All health forecasts contain required elements', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate random patient data
        fc.record({
          patientId: fc.string({ minLength: 10, maxLength: 12 }),
          location: fc.record({
            city: fc.constantFrom('Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Kolkata'),
            latitude: fc.double({ min: 8.0, max: 35.0 }),
            longitude: fc.double({ min: 68.0, max: 97.0 })
          }),
          medicalHistory: fc.array(
            fc.constantFrom('asthma', 'diabetes', 'hypertension', 'respiratory', 'immunocompromised'),
            { maxLength: 3 }
          )
        }),
        async (patientData) => {
          // Call the API endpoint
          const request = createMockRequest(patientData);
          const response = await POST(request);
          const forecast: EnhancedHealthForecast = await response.json();

          // Verify all required elements are present
          expect(forecast).toBeDefined();
          expect(forecast.outbreakWarnings).toBeDefined();
          expect(forecast.environmentalRisks).toBeDefined();
          expect(forecast.recommendations).toBeDefined();
          expect(forecast.personalizedPredictions).toBeDefined();

          // Verify outbreak warnings contain required fields
          if (forecast.outbreakWarnings.length > 0) {
            forecast.outbreakWarnings.forEach(warning => {
              expect(warning.disease).toBeDefined();
              expect(warning.localRisk).toBeGreaterThanOrEqual(0);
              expect(warning.localRisk).toBeLessThanOrEqual(100);
              expect(warning.peakDate).toBeDefined();
              expect(warning.symptoms).toBeDefined();
              expect(warning.symptoms.length).toBeGreaterThan(0);
              expect(warning.urgency).toMatch(/^(Low|Medium|High)$/);
              expect(warning.preventiveActions).toBeDefined();
              expect(warning.preventiveActions.length).toBeGreaterThan(0);
            });
          }

          // Verify environmental risks contain required fields
          if (forecast.environmentalRisks.length > 0) {
            forecast.environmentalRisks.forEach(risk => {
              expect(risk.type).toMatch(/^(air_quality|weather|seasonal)$/);
              expect(risk.description).toBeDefined();
              expect(risk.description.length).toBeGreaterThan(0);
              expect(risk.riskLevel).toBeGreaterThanOrEqual(0);
              expect(risk.riskLevel).toBeLessThanOrEqual(100);
              expect(risk.recommendations).toBeDefined();
              expect(risk.recommendations.length).toBeGreaterThan(0);
              expect(risk.validUntil).toBeDefined();
            });
          }

          // Verify recommendations are present and non-empty
          expect(forecast.recommendations.length).toBeGreaterThan(0);
          forecast.recommendations.forEach(rec => {
            expect(rec).toBeDefined();
            expect(rec.length).toBeGreaterThan(0);
          });
        }
      ),
      { numRuns: 100 } // Run 100 iterations as specified in design
    );
  });

  test('Property 29 Extension: Outbreak warnings are sorted by urgency and risk', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          patientId: fc.string({ minLength: 10, maxLength: 12 }),
          location: fc.record({
            city: fc.constantFrom('Mumbai', 'Delhi', 'Bangalore'),
            latitude: fc.double({ min: 8.0, max: 35.0 }),
            longitude: fc.double({ min: 68.0, max: 97.0 })
          }),
          medicalHistory: fc.array(fc.string(), { maxLength: 2 })
        }),
        async (patientData) => {
          const request = createMockRequest(patientData);
          const response = await POST(request);
          const forecast: EnhancedHealthForecast = await response.json();

          // Verify outbreak warnings are properly prioritized
          if (forecast.outbreakWarnings.length > 1) {
            const urgencyOrder = { 'High': 3, 'Medium': 2, 'Low': 1 };
            
            for (let i = 0; i < forecast.outbreakWarnings.length - 1; i++) {
              const current = forecast.outbreakWarnings[i];
              const next = forecast.outbreakWarnings[i + 1];
              
              const currentUrgency = urgencyOrder[current.urgency];
              const nextUrgency = urgencyOrder[next.urgency];
              
              // Current should have higher or equal urgency than next
              if (currentUrgency !== nextUrgency) {
                expect(currentUrgency).toBeGreaterThanOrEqual(nextUrgency);
              } else {
                // If urgency is same, current should have higher or equal risk
                expect(current.localRisk).toBeGreaterThanOrEqual(next.localRisk);
              }
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 29 Extension: Personalized predictions based on medical history', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          patientId: fc.string({ minLength: 10, maxLength: 12 }),
          location: fc.record({
            city: fc.string(),
            latitude: fc.double({ min: -90, max: 90 }),
            longitude: fc.double({ min: -180, max: 180 })
          }),
          medicalHistory: fc.constantFrom(
            ['asthma'],
            ['diabetes'],
            ['asthma', 'respiratory'],
            ['diabetes', 'immunocompromised'],
            []
          )
        }),
        async (patientData) => {
          const request = createMockRequest(patientData);
          const response = await POST(request);
          const forecast: EnhancedHealthForecast = await response.json();

          // If patient has relevant medical history, personalized predictions should exist
          const hasRelevantHistory = patientData.medicalHistory.some(
            condition => ['asthma', 'respiratory', 'diabetes', 'immunocompromised'].includes(condition)
          );

          if (hasRelevantHistory) {
            expect(forecast.personalizedPredictions.length).toBeGreaterThan(0);
            
            forecast.personalizedPredictions.forEach(pred => {
              expect(pred.condition).toBeDefined();
              expect(pred.riskLevel).toBeGreaterThan(0);
              expect(pred.riskLevel).toBeLessThanOrEqual(100);
              expect(pred.basedOn).toBeDefined();
              expect(pred.basedOn.length).toBeGreaterThan(0);
              expect(pred.preventiveActions).toBeDefined();
              expect(pred.preventiveActions.length).toBeGreaterThan(0);
              expect(pred.timeframe).toBeDefined();
            });
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
