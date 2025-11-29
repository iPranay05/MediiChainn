import { NextRequest, NextResponse } from 'next/server';
import { PredictionAccuracy } from '@/types/predictions';

interface AccuracyData {
  overall: number;
  byType: PredictionAccuracy[];
  trend: {
    date: string;
    accuracy: number;
  }[];
  confidenceIntervals: {
    lower: number;
    upper: number;
  };
  alerts: {
    type: string;
    message: string;
    severity: 'info' | 'warning' | 'error';
  }[];
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const hospitalId = searchParams.get('hospitalId');
    const timeframe = parseInt(searchParams.get('timeframe') || '30');

    if (!hospitalId) {
      return NextResponse.json(
        { error: 'Hospital ID is required' },
        { status: 400 }
      );
    }

    // In production, fetch actual accuracy data from database
    const data = await calculateAccuracyMetrics(hospitalId, timeframe);

    return NextResponse.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Error fetching accuracy metrics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch accuracy metrics' },
      { status: 500 }
    );
  }
}

async function calculateAccuracyMetrics(
  hospitalId: string,
  timeframe: number
): Promise<AccuracyData> {
  // Mock implementation - in production, calculate from actual predictions
  
  // Generate mock accuracy by type
  const byType: PredictionAccuracy[] = [
    {
      predictionType: 'PATIENT_LOAD',
      accuracy: 82.5,
      totalPredictions: 150,
      timeframe: `${timeframe} days`,
      lastUpdated: new Date()
    },
    {
      predictionType: 'DISEASE_SPIKE',
      accuracy: 76.3,
      totalPredictions: 45,
      timeframe: `${timeframe} days`,
      lastUpdated: new Date()
    },
    {
      predictionType: 'RESOURCE_NEED',
      accuracy: 88.1,
      totalPredictions: 120,
      timeframe: `${timeframe} days`,
      lastUpdated: new Date()
    }
  ];

  // Calculate overall accuracy (weighted by number of predictions)
  const totalPredictions = byType.reduce((sum, type) => sum + type.totalPredictions, 0);
  const overall = byType.reduce(
    (sum, type) => sum + (type.accuracy * type.totalPredictions),
    0
  ) / totalPredictions;

  // Generate trend data
  const trend: { date: string; accuracy: number }[] = [];
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - timeframe);

  for (let i = 0; i < timeframe; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    
    // Simulate accuracy trend with some variation
    const baseAccuracy = overall;
    const variation = (Math.random() - 0.5) * 10;
    const accuracy = Math.max(60, Math.min(95, baseAccuracy + variation));
    
    trend.push({
      date: date.toISOString().split('T')[0],
      accuracy
    });
  }

  // Calculate confidence intervals (simplified)
  const stdDev = 5; // Mock standard deviation
  const confidenceIntervals = {
    lower: Math.max(0, overall - 1.96 * stdDev),
    upper: Math.min(100, overall + 1.96 * stdDev)
  };

  // Generate alerts based on accuracy
  const alerts: AccuracyData['alerts'] = [];

  if (overall < 70) {
    alerts.push({
      type: 'Model Performance',
      message: 'Overall accuracy is below the 70% threshold. Model retraining is recommended.',
      severity: 'error'
    });
  } else if (overall < 80) {
    alerts.push({
      type: 'Model Performance',
      message: 'Overall accuracy is below target. Consider reviewing model parameters.',
      severity: 'warning'
    });
  }

  byType.forEach(type => {
    if (type.accuracy < 70) {
      alerts.push({
        type: type.predictionType.replace(/_/g, ' '),
        message: `${type.predictionType.replace(/_/g, ' ')} predictions are below threshold (${type.accuracy.toFixed(1)}%). Review and retrain this model.`,
        severity: 'error'
      });
    }
  });

  // Check for declining trend
  const recentTrend = trend.slice(-7);
  const trendSlope = (recentTrend[recentTrend.length - 1].accuracy - recentTrend[0].accuracy) / 7;
  
  if (trendSlope < -1) {
    alerts.push({
      type: 'Accuracy Trend',
      message: 'Accuracy has been declining over the past week. Monitor closely.',
      severity: 'warning'
    });
  }

  if (alerts.length === 0) {
    alerts.push({
      type: 'Model Performance',
      message: 'All models are performing within acceptable ranges.',
      severity: 'info'
    });
  }

  return {
    overall,
    byType,
    trend,
    confidenceIntervals,
    alerts
  };
}
