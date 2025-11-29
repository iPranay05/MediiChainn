import { NextRequest, NextResponse } from 'next/server';
import { EnhancedHealthForecast, OutbreakWarning, EnvironmentalRisk, PersonalPrediction } from '@/types/patient';

// Mock disease outbreak data - in production, this would come from prediction engine
const mockOutbreakData: OutbreakWarning[] = [
  {
    disease: 'Dengue Fever',
    localRisk: 75,
    peakDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000), // 4 days from now
    symptoms: ['High fever', 'Severe headache', 'Joint pain', 'Rash'],
    urgency: 'High',
    preventiveActions: ['Use mosquito repellent', 'Eliminate standing water', 'Wear long sleeves']
  },
  {
    disease: 'Seasonal Flu',
    localRisk: 45,
    peakDate: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000), // 6 days from now
    symptoms: ['Fever', 'Cough', 'Sore throat', 'Body aches'],
    urgency: 'Medium',
    preventiveActions: ['Get flu vaccine', 'Wash hands frequently', 'Avoid crowded places']
  },
  {
    disease: 'Respiratory Infections',
    localRisk: 60,
    peakDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
    symptoms: ['Cough', 'Difficulty breathing', 'Chest congestion'],
    urgency: 'High',
    preventiveActions: ['Wear N95 mask outdoors', 'Use air purifier', 'Stay hydrated']
  }
];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { patientId, location, medicalHistory = [] } = body;

    // Fetch environmental data
    const environmentalRisks: EnvironmentalRisk[] = [];
    
    // Mock AQI data
    const aqi = Math.floor(Math.random() * 200) + 100; // 100-300 range
    if (aqi > 150) {
      environmentalRisks.push({
        type: 'air_quality',
        description: `High Air Pollution (AQI: ${aqi})`,
        riskLevel: Math.min(95, aqi / 3),
        recommendations: ['Wear N95 mask outdoors', 'Limit outdoor activities', 'Use air purifier indoors'],
        validUntil: new Date(Date.now() + 24 * 60 * 60 * 1000)
      });
    }

    // Mock weather data
    const temperature = Math.floor(Math.random() * 15) + 25; // 25-40°C
    if (temperature > 35) {
      environmentalRisks.push({
        type: 'weather',
        description: `Extreme Heat Warning (${temperature}°C)`,
        riskLevel: 70,
        recommendations: ['Stay hydrated', 'Avoid midday sun', 'Wear light clothing'],
        validUntil: new Date(Date.now() + 48 * 60 * 60 * 1000)
      });
    }

    // Task 15.2: Implement local disease spike highlighting
    // Filter and prioritize outbreaks based on patient location
    const localOutbreaks = mockOutbreakData.map(outbreak => {
      // Check if patient location matches high-risk areas
      const isLocalSpike = location?.city === 'Mumbai' && 
                          (outbreak.disease === 'Dengue Fever' || outbreak.disease === 'Respiratory Infections');
      
      return {
        ...outbreak,
        // Boost local risk for diseases in patient's area
        localRisk: isLocalSpike ? Math.min(100, outbreak.localRisk + 15) : outbreak.localRisk,
        urgency: isLocalSpike && outbreak.localRisk > 60 ? 'High' as const : outbreak.urgency
      };
    }).sort((a, b) => {
      // Sort by urgency first, then by local risk
      const urgencyOrder = { 'High': 3, 'Medium': 2, 'Low': 1 };
      if (urgencyOrder[a.urgency] !== urgencyOrder[b.urgency]) {
        return urgencyOrder[b.urgency] - urgencyOrder[a.urgency];
      }
      return b.localRisk - a.localRisk;
    });

    // Task 15.3: Implement personalized susceptibility highlighting
    const personalizedPredictions: PersonalPrediction[] = [];
    
    // Analyze medical history for susceptibility
    if (medicalHistory.includes('asthma') || medicalHistory.includes('respiratory')) {
      personalizedPredictions.push({
        condition: 'Respiratory Infections',
        riskLevel: 85,
        basedOn: ['Asthma history', 'High AQI levels', 'Seasonal patterns'],
        preventiveActions: ['Keep inhaler handy', 'Monitor air quality', 'Avoid outdoor exercise'],
        timeframe: 'Next 7 days'
      });
    }

    if (medicalHistory.includes('diabetes') || medicalHistory.includes('immunocompromised')) {
      personalizedPredictions.push({
        condition: 'Dengue Fever',
        riskLevel: 80,
        basedOn: ['Weakened immune system', 'High local incidence', 'Monsoon season'],
        preventiveActions: ['Extra mosquito protection', 'Monitor fever closely', 'Consult doctor if symptoms appear'],
        timeframe: 'Next 7 days'
      });
    }

    // Generate general recommendations
    const recommendations: string[] = [
      'Maintain good hand hygiene',
      'Stay up to date with vaccinations',
      'Monitor your symptoms daily using the symptom logger'
    ];

    if (aqi > 150) {
      recommendations.push('Check AQI before outdoor activities');
    }

    if (localOutbreaks.some(o => o.urgency === 'High')) {
      recommendations.push('Avoid crowded areas during peak outbreak periods');
      recommendations.push('Seek medical attention immediately if symptoms develop');
    }

    const enhancedForecast: EnhancedHealthForecast = {
      personalizedPredictions,
      outbreakWarnings: localOutbreaks,
      environmentalRisks,
      recommendations
    };

    return NextResponse.json(enhancedForecast);
  } catch (error) {
    console.error('Error generating enhanced health forecast:', error);
    return NextResponse.json(
      { error: 'Failed to generate health forecast' },
      { status: 500 }
    );
  }
}
