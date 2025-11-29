/**
 * Prediction Accuracy Tracking API Endpoint
 * Task 20.4: Create accuracy tracking endpoint
 * Validates: Requirements 9.1, 9.2, 9.3
 */

import { NextRequest, NextResponse } from 'next/server';
import { getBlockchainPredictionService } from '@/lib/blockchain/predictionService';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { predictionId, actualValue, recordedAt } = body;

    if (!predictionId || actualValue === undefined) {
      return NextResponse.json(
        { error: 'Prediction ID and actual value are required' },
        { status: 400 }
      );
    }

    // Get blockchain service
    const blockchainService = getBlockchainPredictionService();

    // Record outcome on blockchain
    const result = await blockchainService.recordOutcome(predictionId, actualValue);

    if (!result.success) {
      return NextResponse.json(
        { error: 'Failed to record outcome', details: result.error },
        { status: 500 }
      );
    }

    // Get updated prediction with accuracy
    const prediction = await blockchainService.getPrediction(predictionId);

    if (!prediction) {
      return NextResponse.json(
        { error: 'Prediction not found after recording outcome' },
        { status: 404 }
      );
    }

    // Calculate deviation metrics
    const deviation = prediction.actualValue! - prediction.predictedValue;
    const deviationPercentage = (Math.abs(deviation) / prediction.predictedValue) * 100;

    return NextResponse.json({
      success: true,
      predictionId,
      prediction: {
        predictedValue: prediction.predictedValue,
        actualValue: prediction.actualValue,
        deviation,
        deviationPercentage: Math.round(deviationPercentage * 100) / 100,
        accuracy: prediction.accuracy
      },
      transactionHash: result.transactionHash,
      recordedAt: prediction.outcomeTimestamp || new Date(),
      metadata: {
        predictionType: prediction.predictionType,
        hospitalId: prediction.hospitalId,
        confidence: prediction.confidence,
        predictionTimestamp: prediction.timestamp
      }
    });
  } catch (error) {
    console.error('Error tracking prediction outcome:', error);
    return NextResponse.json(
      { error: 'Failed to track outcome', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const hospitalId = searchParams.get('hospitalId');
    const days = parseInt(searchParams.get('days') || '30');

    if (!hospitalId) {
      return NextResponse.json(
        { error: 'Hospital ID is required' },
        { status: 400 }
      );
    }

    const blockchainService = getBlockchainPredictionService();

    // Get accuracy metrics
    const accuracyMetrics = await blockchainService.getHospitalAccuracy(hospitalId);

    // Get audit trail
    const auditTrail = await blockchainService.getHospitalAuditTrail(hospitalId);

    // Filter by date range
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    
    const recentPredictions = auditTrail.filter(
      p => p.timestamp >= cutoffDate
    );

    // Calculate accuracy by prediction type
    const byType: Record<string, { total: number; accurate: number; avgAccuracy: number }> = {};
    
    recentPredictions.forEach(pred => {
      if (!pred.hasOutcome) return;
      
      if (!byType[pred.predictionType]) {
        byType[pred.predictionType] = { total: 0, accurate: 0, avgAccuracy: 0 };
      }
      
      byType[pred.predictionType].total++;
      byType[pred.predictionType].avgAccuracy += pred.accuracy || 0;
      
      if ((pred.accuracy || 0) >= 70) {
        byType[pred.predictionType].accurate++;
      }
    });

    // Calculate averages
    Object.keys(byType).forEach(type => {
      byType[type].avgAccuracy = byType[type].avgAccuracy / byType[type].total;
    });

    // Check if model performance is below threshold
    const needsRetraining = accuracyMetrics.averageAccuracy < 70;

    return NextResponse.json({
      success: true,
      hospitalId,
      timeframe: `Last ${days} days`,
      overall: {
        averageAccuracy: accuracyMetrics.averageAccuracy,
        totalPredictions: accuracyMetrics.totalPredictions,
        needsRetraining
      },
      byType,
      recentPredictions: recentPredictions.slice(0, 10), // Last 10 predictions
      alert: needsRetraining ? {
        severity: 'warning',
        message: 'Model accuracy below 70% threshold. Consider retraining.',
        recommendation: 'Review recent predictions and update model parameters'
      } : null
    });
  } catch (error) {
    console.error('Error fetching accuracy metrics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch accuracy metrics', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
