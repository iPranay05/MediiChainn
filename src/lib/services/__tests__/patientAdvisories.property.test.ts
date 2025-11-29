/**
 * Property-Based Tests for Patient Advisory System
 * Using fast-check for property-based testing
 */

import * as fc from 'fast-check';
import { HealthAdvisory } from '@/types/advisories';

interface PersonalizedAdvisory extends HealthAdvisory {
  urgencyScore: number;
  matchesMedicalHistory: boolean;
}

/**
 * Filter advisories by patient location
 */
function filterByLocation(
  advisories: HealthAdvisory[],
  patientLocation: string
): HealthAdvisory[] {
  return advisories.filter(advisory =>
    advisory.affectedArea.toLowerCase().includes(patientLocation.toLowerCase()) ||
    advisory.affectedArea.toLowerCase() === 'citywide' ||
    advisory.affectedArea.toLowerCase().includes('all areas')
  );
}

/**
 * Check if advisory matches patient's medical history
 */
function matchesMedicalHistory(
  advisory: HealthAdvisory,
  medicalHistory: string[]
): boolean {
  if (medicalHistory.length === 0) return false;

  const diseaseKeywords: Record<string, string[]> = {
    'Dengue': ['dengue', 'fever', 'tropical'],
    'Influenza': ['flu', 'respiratory', 'asthma', 'copd'],
    'Respiratory': ['asthma', 'copd', 'respiratory', 'lung'],
    'Gastroenteritis': ['gastro', 'stomach', 'digestive'],
    'Malaria': ['malaria', 'tropical', 'fever']
  };

  const keywords = diseaseKeywords[advisory.diseaseType] || [];
  
  return medicalHistory.some(condition =>
    keywords.some(keyword =>
      condition.toLowerCase().includes(keyword.toLowerCase())
    )
  );
}

/**
 * Personalize advisories based on patient data
 */
function personalizeAdvisories(
  advisories: HealthAdvisory[],
  patientLocation: string,
  medicalHistory: string[]
): PersonalizedAdvisory[] {
  return advisories.map(advisory => {
    const matches = matchesMedicalHistory(advisory, medicalHistory);
    const inLocation = advisory.affectedArea.toLowerCase().includes(patientLocation.toLowerCase());

    let relevanceScore = advisory.relevanceScore;
    if (matches) relevanceScore = Math.min(100, relevanceScore + 15);
    if (inLocation) relevanceScore = Math.min(100, relevanceScore + 10);

    return {
      ...advisory,
      urgencyScore: 50,
      matchesMedicalHistory: matches,
      personalized: matches,
      relevanceScore
    };
  });
}

describe('Patient Advisory System Property Tests', () => {
  /**
   * Feature: predictive-healthcare-agent, Property 15: Patient advisory targeting
   * Validates: Requirements 7.1, 7.2
   * 
   * For any disease spike or environmental risk in a geographic area,
   * all patients in that area must receive relevant advisories.
   */
  describe('Property 15: Patient advisory targeting', () => {
    // Arbitrary for generating advisories
    const advisoryArbitrary = fc.record({
      id: fc.uuid(),
      title: fc.string({ minLength: 10, maxLength: 50 }),
      description: fc.string({ minLength: 20, maxLength: 200 }),
      severity: fc.constantFrom('Info', 'Warning', 'Alert', 'Critical') as fc.Arbitrary<'Info' | 'Warning' | 'Alert' | 'Critical'>,
      diseaseType: fc.oneof(
        fc.constant('Dengue'),
        fc.constant('Influenza'),
        fc.constant('Respiratory'),
        fc.constant('Gastroenteritis'),
        fc.constant('Malaria')
      ),
      preventiveActions: fc.array(fc.string({ minLength: 10, maxLength: 50 }), { minLength: 2, maxLength: 5 }),
      affectedArea: fc.oneof(
        fc.constant('Downtown'),
        fc.constant('Riverside'),
        fc.constant('East Valley'),
        fc.constant('Citywide'),
        fc.constant('North District')
      ),
      validUntil: fc.date({ min: new Date(), max: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }),
      personalized: fc.boolean(),
      relevanceScore: fc.integer({ min: 50, max: 100 })
    });

    it('should include all advisories for patients in affected area', () => {
      fc.assert(
        fc.property(
          fc.array(advisoryArbitrary, { minLength: 1, maxLength: 20 }),
          fc.oneof(
            fc.constant('Downtown'),
            fc.constant('Riverside'),
            fc.constant('East Valley')
          ),
          (advisories, patientLocation) => {
            const filtered = filterByLocation(advisories, patientLocation);

            // All filtered advisories should be relevant to the patient's location
            filtered.forEach(advisory => {
              const isRelevant = 
                advisory.affectedArea.toLowerCase().includes(patientLocation.toLowerCase()) ||
                advisory.affectedArea.toLowerCase() === 'citywide' ||
                advisory.affectedArea.toLowerCase().includes('all areas');
              
              expect(isRelevant).toBe(true);
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should include citywide advisories for all patients', () => {
      fc.assert(
        fc.property(
          fc.array(advisoryArbitrary, { minLength: 1, maxLength: 20 }),
          fc.string({ minLength: 3, maxLength: 20 }),
          (advisories, patientLocation) => {
            // Add a citywide advisory
            const citywideAdvisory: HealthAdvisory = {
              id: 'citywide_1',
              title: 'Citywide Health Alert',
              description: 'This affects all areas',
              severity: 'Warning',
              diseaseType: 'Influenza',
              preventiveActions: ['Action 1', 'Action 2'],
              affectedArea: 'Citywide',
              validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
              personalized: false,
              relevanceScore: 80
            };

            const allAdvisories = [...advisories, citywideAdvisory];
            const filtered = filterByLocation(allAdvisories, patientLocation);

            // Citywide advisory should always be included
            const hasCitywide = filtered.some(a => a.affectedArea.toLowerCase() === 'citywide');
            expect(hasCitywide).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not include advisories from other areas', () => {
      fc.assert(
        fc.property(
          fc.array(advisoryArbitrary, { minLength: 1, maxLength: 20 }),
          fc.constant('Downtown'),
          (advisories, patientLocation) => {
            const filtered = filterByLocation(advisories, patientLocation);

            // No advisory should be from a completely different area
            filtered.forEach(advisory => {
              const isFromOtherArea = 
                !advisory.affectedArea.toLowerCase().includes(patientLocation.toLowerCase()) &&
                advisory.affectedArea.toLowerCase() !== 'citywide' &&
                !advisory.affectedArea.toLowerCase().includes('all areas');
              
              expect(isFromOtherArea).toBe(false);
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain all advisory properties after filtering', () => {
      fc.assert(
        fc.property(
          fc.array(advisoryArbitrary, { minLength: 1, maxLength: 20 }),
          fc.string({ minLength: 3, maxLength: 20 }),
          (advisories, patientLocation) => {
            const filtered = filterByLocation(advisories, patientLocation);

            // All filtered advisories should have complete data
            filtered.forEach(advisory => {
              expect(advisory.id).toBeDefined();
              expect(advisory.title).toBeDefined();
              expect(advisory.description).toBeDefined();
              expect(advisory.severity).toBeDefined();
              expect(advisory.diseaseType).toBeDefined();
              expect(advisory.preventiveActions).toBeDefined();
              expect(advisory.preventiveActions.length).toBeGreaterThan(0);
              expect(advisory.affectedArea).toBeDefined();
              expect(advisory.validUntil).toBeDefined();
            });
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  /**
   * Feature: predictive-healthcare-agent, Property 16: Advisory personalization
   * Validates: Requirements 7.3, 13.4
   * 
   * For any patient with relevant medical history, advisories should be
   * customized to highlight diseases they are more susceptible to.
   */
  describe('Property 16: Advisory personalization', () => {
    const medicalHistoryArbitrary = fc.array(
      fc.oneof(
        fc.constant('asthma'),
        fc.constant('copd'),
        fc.constant('respiratory condition'),
        fc.constant('dengue history'),
        fc.constant('tropical disease'),
        fc.constant('digestive issues'),
        fc.constant('gastro problems')
      ),
      { minLength: 0, maxLength: 3 }
    );

    const advisoryArbitrary = fc.record({
      id: fc.uuid(),
      title: fc.string({ minLength: 10, maxLength: 50 }),
      description: fc.string({ minLength: 20, maxLength: 200 }),
      severity: fc.constantFrom('Info', 'Warning', 'Alert', 'Critical') as fc.Arbitrary<'Info' | 'Warning' | 'Alert' | 'Critical'>,
      diseaseType: fc.oneof(
        fc.constant('Dengue'),
        fc.constant('Influenza'),
        fc.constant('Respiratory'),
        fc.constant('Gastroenteritis')
      ),
      preventiveActions: fc.array(fc.string({ minLength: 10, maxLength: 50 }), { minLength: 2, maxLength: 5 }),
      affectedArea: fc.constant('Downtown'),
      validUntil: fc.date({ min: new Date(), max: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }),
      personalized: fc.boolean(),
      relevanceScore: fc.integer({ min: 50, max: 100 })
    });

    it('should mark advisories as personalized when matching medical history', () => {
      fc.assert(
        fc.property(
          fc.array(advisoryArbitrary, { minLength: 1, maxLength: 20 }),
          fc.constant('Downtown'),
          medicalHistoryArbitrary,
          (advisories, location, medicalHistory) => {
            const personalized = personalizeAdvisories(advisories, location, medicalHistory);

            personalized.forEach((advisory, index) => {
              const originalAdvisory = advisories[index];
              const shouldMatch = matchesMedicalHistory(originalAdvisory, medicalHistory);

              expect(advisory.matchesMedicalHistory).toBe(shouldMatch);
              expect(advisory.personalized).toBe(shouldMatch);
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should increase relevance score for matching medical history', () => {
      fc.assert(
        fc.property(
          fc.array(advisoryArbitrary, { minLength: 1, maxLength: 20 }),
          fc.constant('Downtown'),
          medicalHistoryArbitrary,
          (advisories, location, medicalHistory) => {
            if (medicalHistory.length === 0) return true; // Skip if no medical history

            const personalized = personalizeAdvisories(advisories, location, medicalHistory);

            personalized.forEach((advisory, index) => {
              const originalAdvisory = advisories[index];
              
              if (advisory.matchesMedicalHistory) {
                // Relevance score should be higher for matched advisories
                expect(advisory.relevanceScore).toBeGreaterThanOrEqual(originalAdvisory.relevanceScore);
              }
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should correctly match respiratory conditions', () => {
      fc.assert(
        fc.property(
          fc.array(advisoryArbitrary, { minLength: 1, maxLength: 20 }),
          fc.constant('Downtown'),
          (advisories, location) => {
            const respiratoryHistory = ['asthma', 'copd'];
            const personalized = personalizeAdvisories(advisories, location, respiratoryHistory);

            personalized.forEach((advisory, index) => {
              const originalAdvisory = advisories[index];
              
              if (originalAdvisory.diseaseType === 'Respiratory' || originalAdvisory.diseaseType === 'Influenza') {
                // Should match respiratory conditions
                expect(advisory.matchesMedicalHistory).toBe(true);
                expect(advisory.personalized).toBe(true);
              }
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not personalize when no medical history provided', () => {
      fc.assert(
        fc.property(
          fc.array(advisoryArbitrary, { minLength: 1, maxLength: 20 }),
          fc.constant('Downtown'),
          (advisories, location) => {
            const personalized = personalizeAdvisories(advisories, location, []);

            personalized.forEach(advisory => {
              expect(advisory.matchesMedicalHistory).toBe(false);
              expect(advisory.personalized).toBe(false);
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain original advisory data during personalization', () => {
      fc.assert(
        fc.property(
          fc.array(advisoryArbitrary, { minLength: 1, maxLength: 20 }),
          fc.constant('Downtown'),
          medicalHistoryArbitrary,
          (advisories, location, medicalHistory) => {
            const personalized = personalizeAdvisories(advisories, location, medicalHistory);

            personalized.forEach((advisory, index) => {
              const original = advisories[index];
              
              // Core fields should remain unchanged
              expect(advisory.id).toBe(original.id);
              expect(advisory.title).toBe(original.title);
              expect(advisory.description).toBe(original.description);
              expect(advisory.severity).toBe(original.severity);
              expect(advisory.diseaseType).toBe(original.diseaseType);
              expect(advisory.affectedArea).toBe(original.affectedArea);
              expect(advisory.preventiveActions).toEqual(original.preventiveActions);
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should boost relevance for location match', () => {
      fc.assert(
        fc.property(
          fc.array(advisoryArbitrary, { minLength: 1, maxLength: 20 }),
          fc.constant('Downtown'),
          (advisories, location) => {
            const personalized = personalizeAdvisories(advisories, location, []);

            personalized.forEach((advisory, index) => {
              const original = advisories[index];
              
              if (advisory.affectedArea.toLowerCase().includes(location.toLowerCase())) {
                // Should have boosted relevance for location match
                expect(advisory.relevanceScore).toBeGreaterThanOrEqual(original.relevanceScore);
              }
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should cap relevance score at 100', () => {
      fc.assert(
        fc.property(
          fc.array(advisoryArbitrary, { minLength: 1, maxLength: 20 }),
          fc.constant('Downtown'),
          medicalHistoryArbitrary,
          (advisories, location, medicalHistory) => {
            const personalized = personalizeAdvisories(advisories, location, medicalHistory);

            personalized.forEach(advisory => {
              expect(advisory.relevanceScore).toBeLessThanOrEqual(100);
              expect(advisory.relevanceScore).toBeGreaterThanOrEqual(0);
            });
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
