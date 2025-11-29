/**
 * Recommendation Generation API Endpoint
 * Task 20.3: Create recommendation generation endpoint
 * Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5
 */

import { NextRequest, NextResponse } from 'next/server';

export interface ResourceRecommendation {
  id: string;
  category: 'staff' | 'supplies' | 'beds' | 'emergency';
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  recommendations: Recommendation[];
  justification: string;
  estimatedCost?: number;
  timeframe: string;
}

export interface Recommendation {
  action: string;
  quantity: number;
  department: string;
  timeframe: string;
  reasoning: string;
  currentValue?: number;
  targetValue?: number;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { hospitalId, predictions, diseaseSpikes, currentResources } = body;

    if (!hospitalId) {
      return NextResponse.json(
        { error: 'Hospital ID is required' },
        { status: 400 }
      );
    }

    // Generate recommendations
    const recommendations = await generateRecommendations({
      hospitalId,
      predictions: predictions || {},
      diseaseSpikes: diseaseSpikes || [],
      currentResources: currentResources || {}
    });

    // Prioritize recommendations (Task 3.5)
    const prioritized = prioritizeRecommendations(recommendations);

    return NextResponse.json({
      success: true,
      hospitalId,
      recommendationCount: prioritized.length,
      recommendations: prioritized,
      generatedAt: new Date(),
      summary: {
        urgent: prioritized.filter(r => r.priority === 'Urgent').length,
        high: prioritized.filter(r => r.priority === 'High').length,
        medium: prioritized.filter(r => r.priority === 'Medium').length,
        low: prioritized.filter(r => r.priority === 'Low').length
      }
    });
  } catch (error) {
    console.error('Error generating recommendations:', error);
    return NextResponse.json(
      { error: 'Failed to generate recommendations', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

/**
 * Generate resource recommendations based on predictions and current state
 */
async function generateRecommendations(data: {
  hospitalId: string;
  predictions: any;
  diseaseSpikes: any[];
  currentResources: any;
}): Promise<ResourceRecommendation[]> {
  const recommendations: ResourceRecommendation[] = [];

  // Task 3.1: Staffing recommendations
  const staffingRec = generateStaffingRecommendations(data);
  if (staffingRec) recommendations.push(staffingRec);

  // Task 3.2: Supply recommendations
  const supplyRecs = generateSupplyRecommendations(data);
  recommendations.push(...supplyRecs);

  // Task 3.3: Bed allocation recommendations
  const bedRec = generateBedAllocationRecommendations(data);
  if (bedRec) recommendations.push(bedRec);

  // Task 3.4: Emergency preparedness
  const emergencyRec = generateEmergencyRecommendations(data);
  if (emergencyRec) recommendations.push(emergencyRec);

  return recommendations;
}

/**
 * Task 3.1: Generate staffing recommendations
 */
function generateStaffingRecommendations(data: any): ResourceRecommendation | null {
  const predictedLoad = data.predictions.predictedPatients || 400;
  const currentStaff = data.currentResources.staff || { doctors: 50, nurses: 150, support: 80 };

  // Calculate required staff (1 doctor per 8 patients, 1 nurse per 3 patients)
  const requiredDoctors = Math.ceil(predictedLoad / 8);
  const requiredNurses = Math.ceil(predictedLoad / 3);
  const requiredSupport = Math.ceil(predictedLoad / 5);

  const recommendations: Recommendation[] = [];

  if (requiredDoctors > currentStaff.doctors) {
    recommendations.push({
      action: 'Increase doctor staffing',
      quantity: requiredDoctors - currentStaff.doctors,
      department: 'All departments',
      timeframe: 'Next 48 hours',
      reasoning: `Predicted patient load of ${predictedLoad} requires ${requiredDoctors} doctors`,
      currentValue: currentStaff.doctors,
      targetValue: requiredDoctors
    });
  }

  if (requiredNurses > currentStaff.nurses) {
    recommendations.push({
      action: 'Increase nursing staff',
      quantity: requiredNurses - currentStaff.nurses,
      department: 'All departments',
      timeframe: 'Next 48 hours',
      reasoning: `Patient-to-nurse ratio requires ${requiredNurses} nurses`,
      currentValue: currentStaff.nurses,
      targetValue: requiredNurses
    });
  }

  if (recommendations.length === 0) return null;

  return {
    id: `REC-STAFF-${Date.now()}`,
    category: 'staff',
    priority: 'High',
    recommendations,
    justification: `Based on predicted patient load of ${predictedLoad}, additional staff is required to maintain quality care`,
    estimatedCost: recommendations.reduce((sum, r) => sum + (r.quantity * 5000), 0),
    timeframe: 'Next 48 hours'
  };
}

/**
 * Task 3.2: Generate supply recommendations
 */
function generateSupplyRecommendations(data: any): ResourceRecommendation[] {
  const recommendations: ResourceRecommendation[] = [];
  const diseaseSpikes = data.diseaseSpikes || [];

  for (const spike of diseaseSpikes) {
    const supplies: Recommendation[] = [];

    if (spike.diseaseType === 'Dengue Fever') {
      supplies.push({
        action: 'Stock dengue test kits',
        quantity: 500,
        department: 'Laboratory',
        timeframe: 'Within 24 hours',
        reasoning: `${spike.predictedIncrease}% increase in dengue cases predicted`
      });
      supplies.push({
        action: 'Stock IV fluids',
        quantity: 200,
        department: 'Emergency',
        timeframe: 'Within 24 hours',
        reasoning: 'Required for dengue patient management'
      });
    }

    if (spike.diseaseType === 'Respiratory Infections') {
      supplies.push({
        action: 'Stock N95 masks',
        quantity: 2000,
        department: 'All departments',
        timeframe: 'Within 12 hours',
        reasoning: `${spike.predictedIncrease}% increase in respiratory infections`
      });
      supplies.push({
        action: 'Stock antibiotics',
        quantity: 1000,
        department: 'Pharmacy',
        timeframe: 'Within 24 hours',
        reasoning: 'Increased demand for respiratory infection treatment'
      });
    }

    if (supplies.length > 0) {
      recommendations.push({
        id: `REC-SUPPLY-${spike.diseaseType}-${Date.now()}`,
        category: 'supplies',
        priority: spike.severity === 'CRITICAL' ? 'Urgent' : 'High',
        recommendations: supplies,
        justification: `Predicted ${spike.diseaseType} spike requires additional medical supplies`,
        estimatedCost: supplies.reduce((sum, s) => sum + (s.quantity * 50), 0),
        timeframe: 'Within 24 hours'
      });
    }
  }

  return recommendations;
}

/**
 * Task 3.3: Generate bed allocation recommendations
 */
function generateBedAllocationRecommendations(data: any): ResourceRecommendation | null {
  const predictedLoad = data.predictions.predictedPatients || 400;
  const totalBeds = data.currentResources.totalBeds || 500;
  const utilizationRate = (predictedLoad / totalBeds) * 100;

  // Trigger at 80% capacity
  if (utilizationRate < 80) return null;

  const recommendations: Recommendation[] = [
    {
      action: 'Reallocate beds from low-utilization departments',
      quantity: Math.ceil((utilizationRate - 75) * totalBeds / 100),
      department: 'Bed Management',
      timeframe: 'Within 24 hours',
      reasoning: `Predicted utilization of ${utilizationRate.toFixed(1)}% exceeds 80% threshold`
    },
    {
      action: 'Prepare overflow areas',
      quantity: 20,
      department: 'Facilities',
      timeframe: 'Within 48 hours',
      reasoning: 'Additional capacity may be needed for surge'
    }
  ];

  return {
    id: `REC-BEDS-${Date.now()}`,
    category: 'beds',
    priority: utilizationRate > 90 ? 'Urgent' : 'High',
    recommendations,
    justification: `Bed capacity at ${utilizationRate.toFixed(1)}% requires reallocation to prevent overcrowding`,
    timeframe: 'Within 24-48 hours'
  };
}

/**
 * Task 3.4: Generate emergency preparedness recommendations
 */
function generateEmergencyRecommendations(data: any): ResourceRecommendation | null {
  const erLoad = data.predictions.emergencyLoad || 0;
  
  if (erLoad < 50) return null;

  return {
    id: `REC-EMERGENCY-${Date.now()}`,
    category: 'emergency',
    priority: 'Urgent',
    recommendations: [
      {
        action: 'Activate emergency response protocol',
        quantity: 1,
        department: 'Emergency',
        timeframe: 'Immediate',
        reasoning: `Predicted ER load of ${erLoad} patients requires enhanced readiness`
      },
      {
        action: 'Ensure ambulance availability',
        quantity: 5,
        department: 'Transport',
        timeframe: 'Within 6 hours',
        reasoning: 'Increased patient transfers expected'
      }
    ],
    justification: `High emergency room load predicted requires enhanced preparedness`,
    timeframe: 'Immediate to 6 hours'
  };
}

/**
 * Task 3.5: Prioritize recommendations by urgency and impact
 */
function prioritizeRecommendations(recommendations: ResourceRecommendation[]): ResourceRecommendation[] {
  const priorityOrder = { 'Urgent': 4, 'High': 3, 'Medium': 2, 'Low': 1 };
  
  return recommendations.sort((a, b) => {
    // Sort by priority first
    const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
    if (priorityDiff !== 0) return priorityDiff;
    
    // Then by estimated cost (higher cost = higher impact)
    return (b.estimatedCost || 0) - (a.estimatedCost || 0);
  });
}
