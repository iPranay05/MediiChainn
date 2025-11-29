// Prediction Types and Interfaces

export type PredictionType = 'PATIENT_LOAD' | 'DISEASE_SPIKE' | 'RESOURCE_NEED';
export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';
export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface DailyPrediction {
  date: Date;
  predictedPatients: number;
  capacity: number;
  utilizationRate: number;
  riskLevel: RiskLevel;
  confidence: number;
  factors?: ContributingFactor[]; // Why this prediction was made
  reason?: string; // Human-readable summary of contributing factors
}

export interface DepartmentPrediction {
  department: string;
  predictedLoad: number;
  currentCapacity: number;
  recommendedStaff: number;
  riskLevel: RiskLevel;
}

export interface Prediction {
  id: string;
  type: PredictionType;
  hospitalId: string;
  region: string;
  targetDate: Date;
  createdAt: Date;
  confidence: number;
  value: number;
  unit: string;
  breakdown?: Record<string, number>;
  factors: ContributingFactor[];
  actualOutcome?: ActualOutcome;
  accuracy?: number;
  data?: {
    value: number;
    unit: string;
    factors: ContributingFactor[];
  };
}

export interface ContributingFactor {
  name: string;
  weight: number;
  value: any;
  source: string;
  description?: string;
}

export interface ActualOutcome {
  id: string;
  predictionId: string;
  value: number;
  recordedAt: Date;
  deviation: number;
  deviationPercentage: number;
}

export interface PredictionAccuracy {
  predictionType: PredictionType;
  accuracy: number;
  totalPredictions: number;
  timeframe: string;
  lastUpdated: Date;
}

export interface EnvironmentalFactor {
  type: 'weather' | 'pollution' | 'seasonal' | 'social';
  description: string;
  impact: number; // contribution percentage
  value: any;
  source: string;
}

export interface HistoricalPattern {
  period: string;
  averageValue: number;
  trend: 'increasing' | 'stable' | 'decreasing';
  seasonality?: string;
  confidence: number;
}

export interface HistoricalComparison {
  yearOverYear: number[]; // Historical values for same dates last year
  trend: 'increasing' | 'stable' | 'decreasing';
  trendDescription?: string;
  seasonality?: string;
  averageValue: number;
  confidence: number;
  dataPoints: number;
}