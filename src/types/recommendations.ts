// Resource Recommendation Types

export type RecommendationCategory = 'staff' | 'supplies' | 'beds' | 'emergency' | 'staffing' | 'bed_allocation' | 'public_health' | 'equipment';
export type Priority = 'Low' | 'Medium' | 'High' | 'Urgent' | 'CRITICAL' | 'HIGH' | 'MEDIUM';

export interface ResourceRecommendation {
  id: string;
  category: RecommendationCategory;
  recommendations: Recommendation[];
  justification: string;
  priority: Priority;
  estimatedCost: number;
  createdAt: Date;
  validUntil: Date;
}

export interface Recommendation {
  action: string;
  quantity: number;
  department: string;
  timeframe: string;
  reasoning?: string;
  urgency?: Priority;
  priority?: string;
  estimatedCost?: number;
}

export interface StaffRecommendation {
  department: string;
  shift: string;
  currentStaff: number;
  recommendedStaff: number;
  additionalNeeded: number;
  roles: StaffRole[];
}

export interface StaffRole {
  role: 'doctor' | 'nurse' | 'support';
  current: number;
  recommended: number;
  additional: number;
}

export interface SupplyRecommendation {
  item: string;
  currentStock: number;
  recommendedStock: number;
  orderQuantity: number;
  urgency: Priority;
  supplier?: string;
  estimatedCost: number;
}

export interface BedAllocation {
  department: string;
  currentBeds: number;
  recommendedBeds: number;
  reallocationSource?: string;
  reasoning: string;
}