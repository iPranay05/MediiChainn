// Hospital Predictions API Endpoint
import { NextRequest, NextResponse } from 'next/server';
import { DailyPrediction, DepartmentPrediction, HistoricalComparison } from '@/types/predictions';

// Mock data generator for predictions
function generateMockPredictions(hospitalId: string) {
  const today = new Date();
  const predictions: DailyPrediction[] = [];
  
  // Generate 7-day forecast
  for (let i = 0; i < 7; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() + i);
    
    // Simulate varying patient loads with some randomness
    const baseLoad = 150 + Math.floor(Math.random() * 50);
    const capacity = 200;
    const predictedPatients = baseLoad + Math.floor(Math.sin(i) * 20);
    const utilizationRate = (predictedPatients / capacity) * 100;
    
    // Determine risk level based on utilization
    let riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
    if (utilizationRate < 70) {
      riskLevel = 'Low';
    } else if (utilizationRate < 85) {
      riskLevel = 'Medium';
    } else if (utilizationRate < 95) {
      riskLevel = 'High';
    } else {
      riskLevel = 'Critical';
    }
    
    // Generate contributing factors based on day and conditions
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
    const isMonday = date.getDay() === 1;
    const dayOfWeek = date.toLocaleDateString('en-US', { weekday: 'long' });
    
    const factors = [];
    
    // Historical patterns factor
    const historicalWeight = 0.35;
    factors.push({
      name: 'Historical Patterns',
      weight: historicalWeight,
      value: `${dayOfWeek} average`,
      source: 'Past 12 months data',
      description: `${dayOfWeek}s typically see ${predictedPatients > 180 ? 'higher' : 'moderate'} patient volumes based on historical trends`
    });
    
    // Seasonal factor
    const month = date.getMonth();
    const isWinterMonth = month === 11 || month === 0 || month === 1;
    const seasonalWeight = isWinterMonth ? 0.25 : 0.15;
    factors.push({
      name: isWinterMonth ? 'Winter Season Impact' : 'Seasonal Trends',
      weight: seasonalWeight,
      value: isWinterMonth ? 'High' : 'Moderate',
      source: 'Seasonal analysis',
      description: isWinterMonth 
        ? 'Winter months show increased respiratory illnesses and flu cases'
        : 'Current season shows typical patient flow patterns'
    });
    
    // Day of week factor
    if (isMonday) {
      factors.push({
        name: 'Monday Effect',
        weight: 0.20,
        value: 'High',
        source: 'Weekly pattern analysis',
        description: 'Mondays typically see 15-20% higher patient loads due to weekend accumulation'
      });
    } else if (isWeekend) {
      factors.push({
        name: 'Weekend Pattern',
        weight: 0.15,
        value: 'Moderate',
        source: 'Weekly pattern analysis',
        description: 'Weekend days show reduced elective visits but increased emergency cases'
      });
    } else {
      factors.push({
        name: 'Weekday Pattern',
        weight: 0.15,
        value: 'Normal',
        source: 'Weekly pattern analysis',
        description: 'Mid-week days show consistent patient flow with scheduled appointments'
      });
    }
    
    // Local events/conditions
    const eventWeight = 0.15;
    const events = [
      { name: 'Flu Season Peak', desc: 'Regional flu activity is elevated', impact: 'High' },
      { name: 'Air Quality Alert', desc: 'Poor air quality may increase respiratory cases', impact: 'Moderate' },
      { name: 'Local Festival', desc: 'Community event may affect patient flow', impact: 'Low' },
      { name: 'Weather Conditions', desc: 'Favorable weather conditions', impact: 'Low' }
    ];
    const selectedEvent = events[i % events.length];
    factors.push({
      name: selectedEvent.name,
      weight: eventWeight,
      value: selectedEvent.impact,
      source: 'Local health monitoring',
      description: selectedEvent.desc
    });
    
    // Recent trends
    const trendWeight = 0.10;
    factors.push({
      name: 'Recent Trend',
      weight: trendWeight,
      value: i < 3 ? 'Increasing' : 'Stable',
      source: 'Last 7 days analysis',
      description: i < 3 
        ? 'Patient volumes have been gradually increasing over the past week'
        : 'Patient volumes have stabilized after initial increase'
    });
    
    // Generate human-readable reason
    const topFactors = factors.slice(0, 2);
    const reason = `Expected ${predictedPatients} patients due to ${topFactors.map(f => f.name.toLowerCase()).join(' and ')}. ${
      riskLevel === 'High' || riskLevel === 'Critical' 
        ? 'Consider additional staffing.' 
        : 'Normal capacity expected.'
    }`;
    
    predictions.push({
      date,
      predictedPatients,
      capacity,
      utilizationRate,
      riskLevel,
      confidence: 75 + Math.floor(Math.random() * 20),
      factors,
      reason
    });
  }
  
  // Generate department predictions
  const departments = [
    'Emergency',
    'ICU',
    'General Ward',
    'Pediatrics',
    'Surgery',
    'Cardiology'
  ];
  
  const departmentPredictions: DepartmentPrediction[] = departments.map(dept => {
    const predictedLoad = 20 + Math.floor(Math.random() * 30);
    const currentCapacity = 40 + Math.floor(Math.random() * 20);
    const utilization = (predictedLoad / currentCapacity) * 100;
    
    let riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
    if (utilization < 70) {
      riskLevel = 'Low';
    } else if (utilization < 85) {
      riskLevel = 'Medium';
    } else if (utilization < 95) {
      riskLevel = 'High';
    } else {
      riskLevel = 'Critical';
    }
    
    return {
      department: dept,
      predictedLoad,
      currentCapacity,
      recommendedStaff: Math.ceil(predictedLoad / 10),
      riskLevel
    };
  });
  
  // Generate historical comparison data
  const historicalComparison: HistoricalComparison = {
    yearOverYear: predictions.map(p => {
      // Simulate last year's data (slightly lower)
      return Math.floor(p.predictedPatients * (0.85 + Math.random() * 0.2));
    }),
    trend: 'increasing',
    trendDescription: 'Patient load is trending upward compared to last year, likely due to seasonal factors',
    seasonality: 'Winter Peak',
    averageValue: 145,
    confidence: 82,
    dataPoints: 365
  };
  
  return {
    predictions,
    departmentPredictions,
    historicalComparison,
    lastUpdated: new Date(),
    accuracy: 87
  };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const hospitalId = searchParams.get('hospitalId');
    
    if (!hospitalId) {
      return NextResponse.json(
        { success: false, error: 'Hospital ID is required' },
        { status: 400 }
      );
    }
    
    // In a real implementation, this would fetch from a database or prediction service
    // For now, we'll generate mock data
    const data = generateMockPredictions(hospitalId);
    
    return NextResponse.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Error fetching predictions:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to fetch predictions' 
      },
      { status: 500 }
    );
  }
}
