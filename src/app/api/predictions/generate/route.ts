/**
 * Prediction Generation API Endpoint
 * Task 20.1: Create prediction generation endpoint
 * Validates: Requirements 1.1, 1.2, 1.3, 1.4
 */

import { NextRequest, NextResponse } from 'next/server';
import { getBlockchainPredictionService } from '@/lib/blockchain/predictionService';
import { DailyPrediction, DepartmentPrediction } from '@/types/predictions';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { hospitalId, days = 7, departments } = body;

    if (!hospitalId) {
      return NextResponse.json(
        { error: 'Hospital ID is required' },
        { status: 400 }
      );
    }

    // Generate predictions using mock prediction engine
    // In production, this would use actual ML models
    const predictions = await generatePredictions(hospitalId, days, departments);

    // Store predictions on blockchain
    const blockchainService = getBlockchainPredictionService();
    
    for (const prediction of predictions.daily) {
      await blockchainService.storePrediction({
        predictionId: `PRED-${hospitalId}-${prediction.date.getTime()}`,
        predictionType: 'patient_load',
        hospitalId,
        predictedValue: prediction.predictedPatients,
        confidence: prediction.confidence
      });
    }

    return NextResponse.json({
      success: true,
      hospitalId,
      predictions: predictions.daily,
      departmentBreakdown: predictions.departments,
      riskScore: predictions.riskScore,
      lastUpdated: new Date(),
      metadata: {
        generatedAt: new Date(),
        horizon: `${days} days`,
        confidence: predictions.averageConfidence
      }
    });
  } catch (error) {
    console.error('Error generating predictions:', error);
    return NextResponse.json(
      { error: 'Failed to generate predictions', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

/**
 * Mock prediction engine
 * In production, replace with actual ML model
 */
async function generatePredictions(
  hospitalId: string,
  days: number,
  departments?: string[]
): Promise<{
  daily: DailyPrediction[];
  departments: DepartmentPrediction[];
  riskScore: 'Low' | 'Medium' | 'High';
  averageConfidence: number;
}> {
  const daily: DailyPrediction[] = [];
  const departmentPredictions: DepartmentPrediction[] = [];

  // Mock hospital capacity
  const totalCapacity = 500;
  const baseLoad = 350;

  // Generate daily predictions
  for (let i = 0; i < days; i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);

    // Add some randomness and trend
    const trend = i * 5; // Increasing trend
    const randomVariation = Math.floor(Math.random() * 40) - 20;
    const predictedPatients = Math.max(0, baseLoad + trend + randomVariation);
    
    const utilizationRate = (predictedPatients / totalCapacity) * 100;
    
    let riskLevel: 'Low' | 'Medium' | 'High';
    if (utilizationRate < 70) riskLevel = 'Low';
    else if (utilizationRate < 85) riskLevel = 'Medium';
    else riskLevel = 'High';

    const confidence = 95 - (i * 2); // Confidence decreases for further predictions

    daily.push({
      date,
      predictedPatients,
      capacity: totalCapacity,
      utilizationRate,
      riskLevel,
      confidence
    });
  }

  // Generate department predictions
  const depts = departments || ['Emergency', 'ICU', 'General Ward', 'Pediatrics'];
  
  for (const dept of depts) {
    const deptCapacity = Math.floor(totalCapacity / depts.length);
    const deptLoad = Math.floor(baseLoad / depts.length) + Math.floor(Math.random() * 20);
    const utilizationRate = (deptLoad / deptCapacity) * 100;

    let riskLevel: 'Low' | 'Medium' | 'High';
    if (utilizationRate < 70) riskLevel = 'Low';
    else if (utilizationRate < 85) riskLevel = 'Medium';
    else riskLevel = 'High';

    departmentPredictions.push({
      department: dept,
      predictedLoad: deptLoad,
      currentCapacity: deptCapacity,
      recommendedStaff: Math.ceil(deptLoad / 10),
      riskLevel
    });
  }

  // Calculate overall risk score
  const avgUtilization = daily.reduce((sum, d) => sum + d.utilizationRate, 0) / daily.length;
  let riskScore: 'Low' | 'Medium' | 'High';
  if (avgUtilization < 70) riskScore = 'Low';
  else if (avgUtilization < 85) riskScore = 'Medium';
  else riskScore = 'High';

  const averageConfidence = daily.reduce((sum, d) => sum + d.confidence, 0) / daily.length;

  return {
    daily,
    departments: departmentPredictions,
    riskScore,
    averageConfidence
  };
}
