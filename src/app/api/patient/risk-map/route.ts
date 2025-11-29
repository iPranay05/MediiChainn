import { NextRequest, NextResponse } from 'next/server';
import { RiskRegion, DiseaseRisk, RiskMapData } from '@/types/risk-map';

export async function GET(request: NextRequest) {
  try {
    // In production, fetch from database and aggregate risk data
    const riskMapData = await generateRiskMapData();

    return NextResponse.json(riskMapData);
  } catch (error) {
    console.error('Error fetching risk map data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch risk map data' },
      { status: 500 }
    );
  }
}

async function generateRiskMapData(): Promise<RiskMapData> {
  // Mock data - in production, aggregate from predictions and alerts
  const regions: RiskRegion[] = [
    {
      id: 'region_1',
      name: 'Downtown',
      coordinates: { latitude: 40.7128, longitude: -74.0060 },
      mapPosition: { top: '45%', left: '40%' },
      riskLevel: 'High',
      diseases: [
        {
          diseaseType: 'Dengue',
          riskPercentage: 75,
          trendDirection: 'increasing',
          contributingFactors: ['Heavy rainfall', 'Standing water', 'High temperature'],
          predictedCases: 150,
          confidence: 85
        },
        {
          diseaseType: 'Influenza',
          riskPercentage: 45,
          trendDirection: 'stable',
          contributingFactors: ['Seasonal pattern', 'Indoor crowding'],
          predictedCases: 80,
          confidence: 78
        }
      ],
      population: 125000,
      lastUpdated: new Date()
    },
    {
      id: 'region_2',
      name: 'Riverside',
      coordinates: { latitude: 40.7200, longitude: -74.0100 },
      mapPosition: { top: '35%', left: '50%' },
      riskLevel: 'Critical',
      diseases: [
        {
          diseaseType: 'Dengue',
          riskPercentage: 85,
          trendDirection: 'increasing',
          contributingFactors: ['Proximity to water', 'Recent flooding', 'Poor drainage'],
          predictedCases: 200,
          confidence: 90
        },
        {
          diseaseType: 'Malaria',
          riskPercentage: 60,
          trendDirection: 'increasing',
          contributingFactors: ['Mosquito breeding sites', 'Warm weather'],
          predictedCases: 45,
          confidence: 75
        },
        {
          diseaseType: 'Gastroenteritis',
          riskPercentage: 55,
          trendDirection: 'stable',
          contributingFactors: ['Water quality concerns', 'Food safety'],
          predictedCases: 90,
          confidence: 70
        }
      ],
      population: 98000,
      lastUpdated: new Date()
    },
    {
      id: 'region_3',
      name: 'North District',
      coordinates: { latitude: 40.7300, longitude: -74.0050 },
      mapPosition: { top: '25%', left: '45%' },
      riskLevel: 'Medium',
      diseases: [
        {
          diseaseType: 'Respiratory',
          riskPercentage: 50,
          trendDirection: 'stable',
          contributingFactors: ['Air quality', 'Pollen levels'],
          predictedCases: 120,
          confidence: 80
        },
        {
          diseaseType: 'Influenza',
          riskPercentage: 40,
          trendDirection: 'decreasing',
          contributingFactors: ['Vaccination campaign', 'Seasonal decline'],
          predictedCases: 65,
          confidence: 82
        }
      ],
      population: 150000,
      lastUpdated: new Date()
    },
    {
      id: 'region_4',
      name: 'East Valley',
      coordinates: { latitude: 40.7150, longitude: -74.0150 },
      mapPosition: { top: '55%', left: '60%' },
      riskLevel: 'High',
      diseases: [
        {
          diseaseType: 'Gastroenteritis',
          riskPercentage: 70,
          trendDirection: 'increasing',
          contributingFactors: ['Recent outbreak', 'Food contamination'],
          predictedCases: 110,
          confidence: 85
        },
        {
          diseaseType: 'Dengue',
          riskPercentage: 55,
          trendDirection: 'stable',
          contributingFactors: ['Mosquito control efforts', 'Community awareness'],
          predictedCases: 75,
          confidence: 75
        }
      ],
      population: 87000,
      lastUpdated: new Date()
    },
    {
      id: 'region_5',
      name: 'West End',
      coordinates: { latitude: 40.7100, longitude: -73.9950 },
      mapPosition: { top: '50%', left: '30%' },
      riskLevel: 'Low',
      diseases: [
        {
          diseaseType: 'Influenza',
          riskPercentage: 25,
          trendDirection: 'decreasing',
          contributingFactors: ['High vaccination rate', 'Good healthcare access'],
          predictedCases: 30,
          confidence: 88
        },
        {
          diseaseType: 'Respiratory',
          riskPercentage: 30,
          trendDirection: 'stable',
          contributingFactors: ['Good air quality', 'Low pollution'],
          predictedCases: 40,
          confidence: 80
        }
      ],
      population: 110000,
      lastUpdated: new Date()
    },
    {
      id: 'region_6',
      name: 'South Harbor',
      coordinates: { latitude: 40.7050, longitude: -74.0080 },
      mapPosition: { top: '65%', left: '45%' },
      riskLevel: 'Medium',
      diseases: [
        {
          diseaseType: 'Respiratory',
          riskPercentage: 55,
          trendDirection: 'increasing',
          contributingFactors: ['Industrial area', 'Air pollution', 'Traffic'],
          predictedCases: 95,
          confidence: 78
        },
        {
          diseaseType: 'Dengue',
          riskPercentage: 35,
          trendDirection: 'stable',
          contributingFactors: ['Coastal area', 'Moderate mosquito activity'],
          predictedCases: 50,
          confidence: 72
        }
      ],
      population: 92000,
      lastUpdated: new Date()
    }
  ];

  // Calculate overall risk level for each region based on diseases
  regions.forEach(region => {
    const maxRisk = Math.max(...region.diseases.map(d => d.riskPercentage));
    if (maxRisk >= 80) {
      region.riskLevel = 'Critical';
    } else if (maxRisk >= 60) {
      region.riskLevel = 'High';
    } else if (maxRisk >= 40) {
      region.riskLevel = 'Medium';
    } else {
      region.riskLevel = 'Low';
    }
  });

  return {
    regions,
    lastUpdated: new Date(),
    updateFrequency: 5 // minutes
  };
}
