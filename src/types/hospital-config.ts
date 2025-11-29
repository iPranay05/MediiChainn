// Hospital Configuration Types

export interface HospitalConfig {
  hospitalId: string;
  name: string;
  location: {
    latitude: number;
    longitude: number;
    address: string;
    city: string;
    state: string;
    zipCode: string;
  };
  capacity: HospitalCapacity;
  staffing: HospitalStaffing;
  alertThresholds: AlertThresholds;
  notificationPreferences: NotificationPreferences;
  updatedAt: Date;
  updatedBy: string;
}

export interface HospitalCapacity {
  totalBeds: number;
  departments: DepartmentCapacity[];
}

export interface DepartmentCapacity {
  id: string;
  name: string;
  beds: number;
  equipment: string[];
  specializations: string[];
}

export interface HospitalStaffing {
  departments: DepartmentStaffing[];
}

export interface DepartmentStaffing {
  departmentId: string;
  department: string;
  doctors: number;
  nurses: number;
  support: number;
  shifts: number;
  shiftHours: number;
}

export interface AlertThresholds {
  patientLoadWarning: number; // percentage (e.g., 70)
  patientLoadCritical: number; // percentage (e.g., 85)
  diseaseSpikeThreshold: number; // percentage increase (e.g., 20)
  capacityWarning: number; // percentage (e.g., 80)
  capacityCritical: number; // percentage (e.g., 95)
  accuracyThreshold: number; // percentage (e.g., 70)
}

export interface NotificationPreferences {
  channels: ('email' | 'sms' | 'push')[];
  departments: DepartmentNotificationPreference[];
  alertTypes: AlertTypePreference[];
}

export interface DepartmentNotificationPreference {
  departmentId: string;
  department: string;
  enabled: boolean;
  channels: ('email' | 'sms' | 'push')[];
  recipients: string[];
}

export interface AlertTypePreference {
  type: 'disease_spike' | 'capacity_warning' | 'resource_shortage' | 'accuracy_drop';
  enabled: boolean;
  channels: ('email' | 'sms' | 'push')[];
  priority: 'low' | 'medium' | 'high' | 'critical';
}

export interface ConfigValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface ConfigUpdateRequest {
  hospitalId: string;
  updates: Partial<HospitalConfig>;
  recalculateRiskScores?: boolean;
}

export interface ConfigUpdateResponse {
  success: boolean;
  config: HospitalConfig;
  validationErrors?: ConfigValidationError[];
  riskScoresRecalculated?: boolean;
  affectedPredictions?: number;
}
