import { NextRequest, NextResponse } from 'next/server';
import { SymptomCorrelation, OutbreakMatch, Action, Symptom } from '@/types/patient';

// Task 16.2: Symptom-to-disease mapping
const symptomDiseaseMapping: Record<string, { diseases: string[], weight: number }> = {
  'Fever': {
    diseases: ['Dengue Fever', 'Malaria', 'Typhoid', 'Seasonal Flu', 'COVID-19'],
    weight: 0.8
  },
  'Cough': {
    diseases: ['Seasonal Flu', 'COVID-19', 'Tuberculosis', 'Respiratory Infections', 'Bronchitis'],
    weight: 0.7
  },
  'Breathing': {
    diseases: ['Respiratory Infections', 'COVID-19', 'Asthma', 'Pneumonia', 'Bronchitis'],
    weight: 0.9
  },
  'Headache': {
    diseases: ['Dengue Fever', 'Malaria', 'Seasonal Flu', 'Typhoid'],
    weight: 0.5
  },
  'Body Aches': {
    diseases: ['Dengue Fever', 'Seasonal Flu', 'Chikungunya'],
    weight: 0.6
  }
};

// Mock local outbreak data - in production, this would come from prediction engine
const mockLocalOutbreaks = [
  {
    disease: 'Dengue Fever',
    symptoms: ['Fever', 'Headache', 'Body Aches', 'Rash'],
    localIncidence: 245,
    riskLevel: 75,
    urgency: 'High' as const
  },
  {
    disease: 'Respiratory Infections',
    symptoms: ['Cough', 'Breathing', 'Chest Pain'],
    localIncidence: 180,
    riskLevel: 60,
    urgency: 'High' as const
  },
  {
    disease: 'Seasonal Flu',
    symptoms: ['Fever', 'Cough', 'Body Aches', 'Sore Throat'],
    localIncidence: 120,
    riskLevel: 45,
    urgency: 'Medium' as const
  },
  {
    disease: 'COVID-19',
    symptoms: ['Fever', 'Cough', 'Breathing', 'Loss of Taste'],
    localIncidence: 50,
    riskLevel: 30,
    urgency: 'Medium' as const
  }
];

// Task 16.3: Symptom data aggregation storage (in-memory for MVP)
const symptomAggregation: Map<string, { count: number; locations: string[]; timestamp: Date }[]> = new Map();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { patientId, symptom, severity, location } = body;

    // Create symptom log entry
    const loggedSymptom: Symptom = {
      name: symptom,
      severity: severity || 'moderate',
      duration: 'recent',
      loggedAt: new Date()
    };

    // Task 16.3: Aggregate symptom data by geographic area
    const locationKey = location?.city || 'Unknown';
    if (!symptomAggregation.has(symptom)) {
      symptomAggregation.set(symptom, []);
    }
    
    const symptomData = symptomAggregation.get(symptom)!;
    symptomData.push({
      count: 1,
      locations: [locationKey],
      timestamp: new Date()
    });

    // Clean up old data (keep last 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    symptomAggregation.set(
      symptom,
      symptomData.filter(d => d.timestamp > sevenDaysAgo)
    );

    // Task 16.2: Calculate symptom-outbreak matching
    const matchedOutbreaks: OutbreakMatch[] = [];
    
    const symptomMapping = symptomDiseaseMapping[symptom];
    if (symptomMapping) {
      for (const outbreak of mockLocalOutbreaks) {
        // Check if symptom matches this disease
        if (symptomMapping.diseases.includes(outbreak.disease)) {
          // Calculate match percentage based on symptom weight and disease symptoms
          const diseaseSymptoms = outbreak.symptoms;
          const matchPercentage = Math.round(
            (symptomMapping.weight * 100 + 
            (diseaseSymptoms.includes(symptom) ? 20 : 0)) / 1.2
          );

          if (matchPercentage > 50) {
            // Generate recommendation based on urgency
            let recommendation = '';
            if (outbreak.urgency === 'High' && matchPercentage > 70) {
              recommendation = `High correlation with ${outbreak.disease}. Seek immediate medical consultation.`;
            } else if (outbreak.urgency === 'High') {
              recommendation = `Possible ${outbreak.disease} infection. Monitor symptoms and consult doctor if worsening.`;
            } else {
              recommendation = `Symptoms match ${outbreak.disease} pattern. Continue monitoring and maintain preventive measures.`;
            }

            matchedOutbreaks.push({
              disease: outbreak.disease,
              matchPercentage,
              localIncidence: outbreak.localIncidence,
              recommendation,
              urgency: outbreak.urgency
            });
          }
        }
      }
    }

    // Sort matches by match percentage
    matchedOutbreaks.sort((a, b) => b.matchPercentage - a.matchPercentage);

    // Generate recommended actions based on matches
    const recommendedActions: Action[] = [];
    
    if (matchedOutbreaks.length > 0) {
      const topMatch = matchedOutbreaks[0];
      
      if (topMatch.urgency === 'High' && topMatch.matchPercentage > 70) {
        recommendedActions.push({
          type: 'test',
          description: `Get tested for ${topMatch.disease} at nearest healthcare facility`,
          urgency: 'High',
          timeframe: 'Within 24 hours'
        });
        recommendedActions.push({
          type: 'consult',
          description: 'Consult with a doctor immediately',
          urgency: 'High',
          timeframe: 'Today'
        });
      } else if (topMatch.urgency === 'High') {
        recommendedActions.push({
          type: 'monitor',
          description: 'Monitor symptoms closely and log any changes',
          urgency: 'Medium',
          timeframe: 'Next 48 hours'
        });
        recommendedActions.push({
          type: 'consult',
          description: 'Schedule doctor consultation if symptoms worsen',
          urgency: 'Medium',
          timeframe: 'Within 2-3 days'
        });
      } else {
        recommendedActions.push({
          type: 'monitor',
          description: 'Continue monitoring symptoms',
          urgency: 'Low',
          timeframe: 'Next few days'
        });
      }

      // Add isolation recommendation for contagious diseases
      if (['COVID-19', 'Seasonal Flu', 'Tuberculosis'].includes(topMatch.disease)) {
        recommendedActions.push({
          type: 'isolate',
          description: 'Minimize contact with others to prevent spread',
          urgency: topMatch.urgency,
          timeframe: 'Until symptoms resolve'
        });
      }
    }

    // Task 16.4: Calculate XP bonus based on contribution
    let contributionScore = 50; // Base XP
    
    // Check if this symptom data is valuable for outbreak detection
    const recentSymptomCount = symptomData.filter(
      d => d.timestamp > new Date(Date.now() - 24 * 60 * 60 * 1000)
    ).length;

    // Bonus for early reporting (first few cases)
    if (recentSymptomCount <= 5) {
      contributionScore += 30; // Early detection bonus
    }

    // Bonus for high-risk area reporting
    if (matchedOutbreaks.some(m => m.urgency === 'High')) {
      contributionScore += 20; // High-risk area bonus
    }

    const correlation: SymptomCorrelation = {
      loggedSymptoms: [loggedSymptom],
      matchedOutbreaks,
      recommendedActions,
      contributionScore
    };

    return NextResponse.json(correlation);
  } catch (error) {
    console.error('Error processing symptom log:', error);
    return NextResponse.json(
      { error: 'Failed to process symptom log' },
      { status: 500 }
    );
  }
}
