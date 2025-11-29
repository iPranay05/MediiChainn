/**
 * Disease Spike Detection API Endpoint
 * Task 20.2: Create disease spike detection endpoint
 * Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5
 */

import { NextRequest, NextResponse } from 'next/server';
import { DiseaseSpikeAlert } from '@/types/alerts';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const region = searchParams.get('region') || 'Mumbai';
    const threshold = parseInt(searchParams.get('threshold') || '20');

    // Run spike detection algorithm
    const alerts = await detectDiseaseSpikes(region, threshold);

    // Sort by severity then confidence (Task 2.5)
    const sortedAlerts = alerts.sort((a, b) => {
      const severityOrder = { 'CRITICAL': 4, 'HIGH': 3, 'MEDIUM': 2, 'LOW': 1 };
      const severityDiff = severityOrder[b.severity] - severityOrder[a.severity];
      
      if (severityDiff !== 0) return severityDiff;
      return b.confidenceScore - a.confidenceScore;
    });

    return NextResponse.json({
      success: true,
      region,
      threshold,
      alertCount: sortedAlerts.length,
      alerts: sortedAlerts,
      generatedAt: new Date()
    });
  } catch (error) {
    console.error('Error detecting disease spikes:', error);
    return NextResponse.json(
      { error: 'Failed to detect disease spikes', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

/**
 * Mock disease spike detection algorithm
 * In production, use actual epidemiological models
 */
async function detectDiseaseSpikes(
  region: string,
  threshold: number
): Promise<DiseaseSpikeAlert[]> {
  const alerts: DiseaseSpikeAlert[] = [];

  // Mock disease data with environmental factors
  const diseases = [
    {
      diseaseType: 'Dengue Fever',
      baseIncidence: 50,
      seasonalFactor: 1.8, // Monsoon season
      weatherImpact: 0.3,
      pollutionImpact: 0.1
    },
    {
      diseaseType: 'Respiratory Infections',
      baseIncidence: 80,
      seasonalFactor: 1.2,
      weatherImpact: 0.2,
      pollutionImpact: 0.5 // High AQI impact
    },
    {
      diseaseType: 'Seasonal Flu',
      baseIncidence: 60,
      seasonalFactor: 1.4,
      weatherImpact: 0.3,
      pollutionImpact: 0.1
    },
    {
      diseaseType: 'Gastroenteritis',
      baseIncidence: 40,
      seasonalFactor: 1.1,
      weatherImpact: 0.4, // Temperature related
      pollutionImpact: 0.05
    }
  ];

  // Mock environmental data
  const temperature = 32; // Celsius
  const aqi = 180; // High pollution
  const humidity = 85; // High humidity
  const rainfall = 150; // mm

  for (const disease of diseases) {
    // Calculate predicted increase based on environmental factors
    let predictedIncrease = disease.baseIncidence * disease.seasonalFactor;
    
    // Weather impact
    if (temperature > 30) {
      predictedIncrease += disease.baseIncidence * disease.weatherImpact;
    }
    
    // Pollution impact
    if (aqi > 150) {
      predictedIncrease += disease.baseIncidence * disease.pollutionImpact;
    }

    const percentageIncrease = ((predictedIncrease - disease.baseIncidence) / disease.baseIncidence) * 100;

    // Only create alert if above threshold
    if (percentageIncrease >= threshold) {
      // Calculate confidence score based on data quality
      const confidence = Math.min(95, 70 + Math.random() * 20);

      // Determine severity
      let severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
      if (percentageIncrease > 80) severity = 'CRITICAL';
      else if (percentageIncrease > 50) severity = 'HIGH';
      else if (percentageIncrease > 30) severity = 'MEDIUM';
      else severity = 'LOW';

      // Contributing factors
      const contributingFactors = [];
      
      if (disease.seasonalFactor > 1.3) {
        contributingFactors.push({
          type: 'seasonal' as const,
          description: 'Monsoon season increases disease transmission',
          impact: Math.round((disease.seasonalFactor - 1) * 100),
          value: 'Monsoon',
          source: 'Seasonal patterns'
        });
      }

      if (aqi > 150 && disease.pollutionImpact > 0.2) {
        contributingFactors.push({
          type: 'pollution' as const,
          description: `High air pollution (AQI: ${aqi})`,
          impact: Math.round(disease.pollutionImpact * 100),
          value: aqi,
          source: 'AQI monitoring'
        });
      }

      if (temperature > 30) {
        contributingFactors.push({
          type: 'weather' as const,
          description: `High temperature (${temperature}°C) and humidity (${humidity}%)`,
          impact: Math.round(disease.weatherImpact * 100),
          value: { temperature, humidity },
          source: 'Weather data'
        });
      }

      const alert: DiseaseSpikeAlert = {
        id: `ALERT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        diseaseType: disease.diseaseType,
        predictedIncrease: Math.round(percentageIncrease),
        confidenceScore: Math.round(confidence),
        affectedAreas: [region, `${region} Suburbs`],
        contributingFactors,
        historicalComparison: {
          period: 'Last year same period',
          averageValue: disease.baseIncidence,
          trend: 'increasing',
          seasonality: 'Monsoon peak',
          confidence: Math.round(confidence)
        },
        severity,
        timeframe: 'next 7 days',
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      };

      alerts.push(alert);
    }
  }

  return alerts;
}
