// Patient Portal Types

export interface PatientPreference {
  patientId: string; // Aadhar number
  location: {
    latitude: number;
    longitude: number;
    address: string;
    city: string;
    state: string;
  };
  medicalHistory: MedicalCondition[];
  notificationPreferences: {
    channels: ('sms' | 'email' | 'push')[];
    frequency: 'immediate' | 'daily' | 'weekly';
    severityThreshold: 'Info' | 'Warning' | 'Alert' | 'Critical';
  };
  advisorySettings: {
    personalizeBasedOnHistory: boolean;
    includePreventiveTips: boolean;
    showRiskScores: boolean;
  };
}

export interface MedicalCondition {
  condition: string;
  severity: 'mild' | 'moderate' | 'severe';
  diagnosedDate: Date;
  medications?: string[];
  notes?: string;
}

export interface DiseaseRiskMap {
  regions: RiskRegion[];
  selectedRegion: RiskRegion | null;
  filters: MapFilter[];
  legend: RiskLegend;
}

export interface RiskRegion {
  id: string;
  name: string;
  coordinates: [number, number];
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  diseases: DiseaseRisk[];
  population: number;
}

export interface DiseaseRisk {
  diseaseType: string;
  riskPercentage: number;
  trendDirection: 'increasing' | 'stable' | 'decreasing';
  contributingFactors: string[];
  peakDate?: Date;
}

export interface MapFilter {
  type: 'disease' | 'severity' | 'timeframe';
  value: string;
  active: boolean;
}

export interface RiskLegend {
  low: { color: string; range: string };
  medium: { color: string; range: string };
  high: { color: string; range: string };
  critical: { color: string; range: string };
}

export interface EnhancedHealthForecast {
  personalizedPredictions: PersonalPrediction[];
  outbreakWarnings: OutbreakWarning[];
  environmentalRisks: EnvironmentalRisk[];
  recommendations: string[];
}

export interface PersonalPrediction {
  condition: string;
  riskLevel: number;
  basedOn: string[]; // medical history factors
  preventiveActions: string[];
  timeframe: string;
}

export interface OutbreakWarning {
  disease: string;
  localRisk: number;
  peakDate: Date;
  symptoms: string[];
  urgency: 'Low' | 'Medium' | 'High';
  preventiveActions: string[];
}

export interface EnvironmentalRisk {
  type: 'air_quality' | 'weather' | 'seasonal';
  description: string;
  riskLevel: number;
  recommendations: string[];
  validUntil: Date;
}

export interface SymptomCorrelation {
  loggedSymptoms: Symptom[];
  matchedOutbreaks: OutbreakMatch[];
  recommendedActions: Action[];
  contributionScore: number; // XP bonus
}

export interface Symptom {
  name: string;
  severity: 'mild' | 'moderate' | 'severe';
  duration: string;
  loggedAt: Date;
}

export interface OutbreakMatch {
  disease: string;
  matchPercentage: number;
  localIncidence: number;
  recommendation: string;
  urgency: 'Low' | 'Medium' | 'High';
}

export interface Action {
  type: 'test' | 'consult' | 'monitor' | 'isolate';
  description: string;
  urgency: 'Low' | 'Medium' | 'High';
  timeframe: string;
}