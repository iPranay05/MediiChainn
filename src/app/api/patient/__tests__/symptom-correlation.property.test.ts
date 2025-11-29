/**
 * Property-Based Tests for Symptom Correlation
 * Feature: predictive-healthcare-agent
 * Property 31: Symptom-outbreak correlation - Validates: Requirements 14.1
 * Property 32: Symptom match alerting - Validates: Requirements 14.2, 14.4
 */

import * as fc from 'fast-check';
import { POST } from '../log-symptom/route';
import { NextRequest } from 'next/server';
import { SymptomCorrelation } from '@/types/patient';

// Helper to create mock NextRequest
function createMockRequest(body: any): NextRequest {
  return {
    json: async () => body,
  } as NextRequest;
}

describe('Symptom Correlation Property Tests', () => {
  /**
   * Property 31: Symptom-outbreak correlation
   * For any logged patient symptom, the system must check for correlation with 
   * predicted disease spikes in the patient's area
   */
  test('Property 31: Correlation check occurs for all logged symptoms', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate random symptom log data
        fc.record({
          patientId: fc.string({ minLength: 10, maxLength: 12 }),
          symptom: fc.constantFrom('Fever', 'Cough', 'Breathing', 'Headache', 'Body Aches'),
          severity: fc.constantFrom('mild', 'moderate', 'severe'),
          location: fc.record({
            city: fc.constantFrom('Mumbai', 'Delhi', 'Bangalore', 'Chennai'),
            latitude: fc.double({ min: 8.0, max: 35.0 }),
            longitude: fc.double({ min: 68.0, max: 97.0 })
          })
        }),
        async (symptomData) => {
          // Call the API endpoint
          const request = createMockRequest(symptomData);
          const response = await POST(request);
          const correlation: SymptomCorrelation = await response.json();

          // Verify correlation check was performed
          expect(correlation).toBeDefined();
          expect(correlation.loggedSymptoms).toBeDefined();
          expect(correlation.loggedSymptoms.length).toBeGreaterThan(0);
          
          // Verify the logged symptom matches input
          const loggedSymptom = correlation.loggedSymptoms[0];
          expect(loggedSymptom.name).toBe(symptomData.symptom);
          expect(loggedSymptom.severity).toBeDefined();
          expect(loggedSymptom.loggedAt).toBeDefined();

          // Verify matched outbreaks field exists (may be empty array)
          expect(correlation.matchedOutbreaks).toBeDefined();
          expect(Array.isArray(correlation.matchedOutbreaks)).toBe(true);

          // Verify recommended actions field exists
          expect(correlation.recommendedActions).toBeDefined();
          expect(Array.isArray(correlation.recommendedActions)).toBe(true);

          // Verify contribution score is calculated
          expect(correlation.contributionScore).toBeDefined();
          expect(correlation.contributionScore).toBeGreaterThan(0);
        }
      ),
      { numRuns: 100 } // Run 100 iterations as specified in design
    );
  });

  /**
   * Property 32: Symptom match alerting
   * For any symptom pattern matching a predicted outbreak, an alert must be generated 
   * with severity level and recommended actions
   */
  test('Property 32: Alerts generated when symptoms match outbreaks', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          patientId: fc.string({ minLength: 10, maxLength: 12 }),
          // Use symptoms known to match outbreaks
          symptom: fc.constantFrom('Fever', 'Cough', 'Breathing'),
          severity: fc.constantFrom('moderate', 'severe'),
          location: fc.record({
            city: fc.constant('Mumbai'), // Use consistent location for outbreak matching
            latitude: fc.constant(19.0760),
            longitude: fc.constant(72.8777)
          })
        }),
        async (symptomData) => {
          const request = createMockRequest(symptomData);
          const response = await POST(request);
          const correlation: SymptomCorrelation = await response.json();

          // If there are matched outbreaks, verify alert properties
          if (correlation.matchedOutbreaks.length > 0) {
            correlation.matchedOutbreaks.forEach(match => {
              // Verify all required fields are present
              expect(match.disease).toBeDefined();
              expect(match.disease.length).toBeGreaterThan(0);
              
              // Verify match percentage is valid
              expect(match.matchPercentage).toBeGreaterThan(0);
              expect(match.matchPercentage).toBeLessThanOrEqual(100);
              
              // Verify local incidence is present
              expect(match.localIncidence).toBeDefined();
              expect(match.localIncidence).toBeGreaterThanOrEqual(0);
              
              // Verify urgency level is valid
              expect(match.urgency).toMatch(/^(Low|Medium|High)$/);
              
              // Verify recommendation is provided
              expect(match.recommendation).toBeDefined();
              expect(match.recommendation.length).toBeGreaterThan(0);
            });

            // Verify recommended actions are provided when matches exist
            expect(correlation.recommendedActions.length).toBeGreaterThan(0);
            
            correlation.recommendedActions.forEach(action => {
              // Verify action type is valid
              expect(action.type).toMatch(/^(test|consult|monitor|isolate)$/);
              
              // Verify description is provided
              expect(action.description).toBeDefined();
              expect(action.description.length).toBeGreaterThan(0);
              
              // Verify urgency is valid
              expect(action.urgency).toMatch(/^(Low|Medium|High)$/);
              
              // Verify timeframe is provided
              expect(action.timeframe).toBeDefined();
              expect(action.timeframe.length).toBeGreaterThan(0);
            });
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 32 Extension: High urgency matches generate immediate action recommendations', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          patientId: fc.string({ minLength: 10, maxLength: 12 }),
          symptom: fc.constantFrom('Fever', 'Breathing'), // Symptoms likely to match high-risk outbreaks
          severity: fc.constant('severe'),
          location: fc.record({
            city: fc.constant('Mumbai'),
            latitude: fc.constant(19.0760),
            longitude: fc.constant(72.8777)
          })
        }),
        async (symptomData) => {
          const request = createMockRequest(symptomData);
          const response = await POST(request);
          const correlation: SymptomCorrelation = await response.json();

          // Find high urgency matches
          const highUrgencyMatches = correlation.matchedOutbreaks.filter(
            match => match.urgency === 'High' && match.matchPercentage > 70
          );

          if (highUrgencyMatches.length > 0) {
            // Verify that high urgency actions are recommended
            const highUrgencyActions = correlation.recommendedActions.filter(
              action => action.urgency === 'High'
            );

            expect(highUrgencyActions.length).toBeGreaterThan(0);

            // Verify immediate timeframes for high urgency
            const hasImmediateAction = correlation.recommendedActions.some(
              action => action.timeframe.toLowerCase().includes('24 hours') ||
                       action.timeframe.toLowerCase().includes('today') ||
                       action.timeframe.toLowerCase().includes('immediate')
            );

            expect(hasImmediateAction).toBe(true);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 31 Extension: Contribution score increases for early detection', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          patientId: fc.string({ minLength: 10, maxLength: 12 }),
          symptom: fc.constantFrom('Fever', 'Cough', 'Breathing'),
          severity: fc.constantFrom('mild', 'moderate', 'severe'),
          location: fc.record({
            city: fc.string(),
            latitude: fc.double({ min: -90, max: 90 }),
            longitude: fc.double({ min: -180, max: 180 })
          })
        }),
        async (symptomData) => {
          const request = createMockRequest(symptomData);
          const response = await POST(request);
          const correlation: SymptomCorrelation = await response.json();

          // Base XP should always be at least 50
          expect(correlation.contributionScore).toBeGreaterThanOrEqual(50);

          // If there are high-risk matches, contribution score should be higher
          const hasHighRiskMatch = correlation.matchedOutbreaks.some(
            match => match.urgency === 'High'
          );

          if (hasHighRiskMatch) {
            // Should have bonus for high-risk area reporting
            expect(correlation.contributionScore).toBeGreaterThan(50);
          }

          // Contribution score should never exceed reasonable bounds
          expect(correlation.contributionScore).toBeLessThanOrEqual(200);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 32 Extension: Match percentage correlates with symptom relevance', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          patientId: fc.string({ minLength: 10, maxLength: 12 }),
          symptom: fc.constantFrom('Fever', 'Cough', 'Breathing', 'Headache'),
          severity: fc.constantFrom('mild', 'moderate', 'severe'),
          location: fc.record({
            city: fc.constant('Mumbai'),
            latitude: fc.constant(19.0760),
            longitude: fc.constant(72.8777)
          })
        }),
        async (symptomData) => {
          const request = createMockRequest(symptomData);
          const response = await POST(request);
          const correlation: SymptomCorrelation = await response.json();

          // Verify matches are sorted by match percentage (descending)
          if (correlation.matchedOutbreaks.length > 1) {
            for (let i = 0; i < correlation.matchedOutbreaks.length - 1; i++) {
              const current = correlation.matchedOutbreaks[i];
              const next = correlation.matchedOutbreaks[i + 1];
              
              expect(current.matchPercentage).toBeGreaterThanOrEqual(next.matchPercentage);
            }
          }

          // Verify only significant matches (>50%) are included
          correlation.matchedOutbreaks.forEach(match => {
            expect(match.matchPercentage).toBeGreaterThan(50);
          });
        }
      ),
      { numRuns: 100 }
    );
  });
});
