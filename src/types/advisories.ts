// Advisory and Notification Types

export type AdvisoryType = 'public' | 'targeted';
export type AdvisoryStatus = 'draft' | 'approved' | 'sent';
export type NotificationChannel = 'sms' | 'email' | 'whatsapp' | 'push';

export interface Advisory {
  id: string;
  type: AdvisoryType;
  title: string;
  content: string;
  severity: 'Info' | 'Warning' | 'Alert' | 'Critical';
  targetAudience: string[]; // patient IDs or 'public'
  channels: NotificationChannel[];
  createdAt: Date;
  scheduledFor?: Date;
  sentAt?: Date;
  status: AdvisoryStatus;
  metrics: {
    sent: number;
    delivered: number;
    read: number;
  };
  preventiveActions?: string[];
  validUntil?: Date;
}

export interface HealthAdvisory {
  id: string;
  title: string;
  description: string;
  severity: 'Info' | 'Warning' | 'Alert' | 'Critical';
  diseaseType: string;
  preventiveActions: string[];
  affectedArea: string;
  validUntil: Date;
  personalized: boolean;
  relevanceScore: number;
}

export interface PublicAdvisoryRequest {
  alertId: string;
  riskFactors: string[];
  affectedAreas: string[];
  severity: 'Info' | 'Warning' | 'Alert' | 'Critical';
  targetChannels: NotificationChannel[];
}

export interface NotificationDelivery {
  id: string;
  advisoryId: string;
  recipient: string;
  channel: NotificationChannel;
  status: 'pending' | 'sent' | 'delivered' | 'failed';
  sentAt?: Date;
  deliveredAt?: Date;
  errorMessage?: string;
  retryCount: number;
}