// Main Types Export File

// Prediction Types
export * from './predictions';
export * from './alerts';
export * from './recommendations';

// AI Agent Types
export * from './ai-agent';

// Advisory Types
export * from './advisories';

// External API Types
export * from './external-apis';

// Patient Portal Types
export * from './patient';

// Common Utility Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface CacheEntry<T> {
  key: string;
  value: T;
  expiresAt: Date;
  createdAt: Date;
}

export interface ServiceConfig {
  apiKey: string;
  baseUrl: string;
  timeout: number;
  retries: number;
}

export interface ErrorLog {
  id: string;
  service: string;
  operation: string;
  error: string;
  timestamp: Date;
  context?: any;
}

// Utility Types
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;

export type OptionalFields<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;