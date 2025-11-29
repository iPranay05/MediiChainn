// Alert and Disease Spike Types

export type AlertType = 'DISEASE_SPIKE' | 'CAPACITY_WARNING' | 'ENVIRONMENTAL_RISK';
export type ActionType = 'NOTIFY' | 'ORDER' | 'ADVISORY' | 'ALLOCATE';
export type ActionStatus = 'PENDING' | 'EXECUTING' | 'COMPLETED' | 'FAILED';
export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface DiseaseSpikeAlert {
  id: string;
  diseaseType: string;
  predictedIncrease: number; // percentage
  confidenceScore: number; // 0-100
  affectedAreas: string[];
  contributingFactors: EnvironmentalFactor[];
  historicalComparison: HistoricalPattern;
  severity: Severity;
  timeframe: string; // e.g., "next 7 days"
  createdAt: Date;
  expiresAt: Date;
}

export interface Alert {
  id: string;
  type: AlertType;
  severity: Severity;
  title: string;
  description: string;
  affectedEntities: string[]; // hospital IDs or patient IDs
  createdAt: Date;
  expiresAt: Date;
  acknowledged: boolean;
  acknowledgedAt?: Date;
  acknowledgedBy?: string;
  actions: AlertAction[];
}

export interface AlertAction {
  id: string;
  label: string;
  type: ActionType;
  status: ActionStatus;
  executedAt?: Date;
  executedBy?: string;
  result?: any;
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