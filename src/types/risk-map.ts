// Risk Map Types

export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';
export type TrendDirection = 'increasing' | 'stable' | 'decreasing';

export interface DiseaseRisk {
  diseaseType: string;
  riskPercentage: number;
  trendDirection: TrendDirection;
  contributingFactors: string[];
  predictedCases: number;
  confidence: number;
}

export interface RiskRegion {
  id: string;
  name: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  mapPosition: {
    top: string;
    left: string;
  };
  riskLevel: RiskLevel;
  diseases: DiseaseRisk[];
  population: number;
  lastUpdated: Date;
}

export interface RiskMapData {
  regions: RiskRegion[];
  lastUpdated: Date;
  updateFrequency: number; // minutes
}

export interface RiskDetailPanel {
  region: RiskRegion;
  primaryDisease: DiseaseRisk;
  allDiseases: DiseaseRisk[];
  recommendations: string[];
}

export interface MapFilter {
  diseaseType: string;
  enabled: boolean;
}
