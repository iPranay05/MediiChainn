// AI Agent and Chat Types

export type MessageRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
  attachments?: DataVisualization[];
}

export interface ConversationContext {
  conversationId: string;
  currentTopic: string;
  referencedPredictions: string[];
  referencedAlerts: string[];
  hospitalContext?: HospitalConfig;
}

export interface AIAgentChat {
  conversationId: string;
  messages: ChatMessage[];
  context: ConversationContext;
  suggestedQuestions: string[];
}

export interface ChatResponse {
  content: string;
  attachments: DataVisualization[];
  suggestedQuestions: string[];
  conversationId: string;
  timestamp: Date;
  tokensUsed: number;
}

export interface DataVisualization {
  type: 'chart' | 'table' | 'map' | 'metric';
  title: string;
  data: any;
  config?: any;
}

export interface AgenticTask {
  id: string;
  type: 'notify' | 'order' | 'allocate' | 'advisory';
  description: string;
  status: 'pending' | 'executing' | 'completed' | 'failed';
  recommendation: ResourceRecommendation;
  executionLog: ExecutionLog[];
  createdAt: Date;
  executedAt?: Date;
}

export interface ExecutionLog {
  timestamp: Date;
  action: string;
  result: 'success' | 'failure';
  details: string;
}

export interface ExecutionResult {
  taskId: string;
  status: 'completed' | 'failed';
  result: string;
  logs: string[];
  executedAt: Date;
  tokensUsed: number;
}

export interface HospitalConfig {
  hospitalId: string;
  name: string;
  id: string;
  currentPredictions?: string[];
  activeAlerts?: string[];
  resourceRecommendations?: string[];
  location: {
    latitude: number;
    longitude: number;
    address: string;
  };
  capacity: {
    totalBeds: number;
    departments: DepartmentCapacity[];
  };
  staffing: {
    departments: DepartmentStaffing[];
  };
  alertThresholds: {
    patientLoadWarning: number;
    diseaseSpikeThreshold: number;
    capacityWarning: number;
  };
  notificationPreferences: {
    channels: ('email' | 'sms' | 'push')[];
    departments: string[];
  };
}

export interface DepartmentCapacity {
  name: string;
  beds: number;
  equipment: string[];
}

export interface DepartmentStaffing {
  department: string;
  doctors: number;
  nurses: number;
  support: number;
  shifts: number;
}

// Import types from other files
import { ResourceRecommendation } from './recommendations';