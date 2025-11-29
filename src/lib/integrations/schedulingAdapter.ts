/**
 * Staff Scheduling System Integration Adapter
 * Task 17.2: Implement scheduling system integration
 * Validates: Requirements 10.2
 */

import { IntegrationResult, IntegrationLog } from './inventoryAdapter';

export interface StaffScheduleUpdate {
  hospitalId: string;
  department: string;
  shift: 'morning' | 'afternoon' | 'night';
  date: Date;
  staffAdjustments: StaffAdjustment[];
  reason: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
}

export interface StaffAdjustment {
  role: 'doctor' | 'nurse' | 'support';
  currentCount: number;
  recommendedCount: number;
  adjustment: number;
}

export interface ScheduleConfirmation {
  updateId: string;
  status: 'pending' | 'approved' | 'rejected' | 'implemented';
  confirmedAt?: Date;
  confirmedBy?: string;
  notes?: string;
}

/**
 * Scheduling System Adapter
 * Integrates with hospital staff scheduling APIs
 */
export class SchedulingAdapter {
  private baseUrl: string;
  private apiKey: string;
  private maxRetries: number = 3;
  private retryDelay: number = 1000;

  constructor(baseUrl?: string, apiKey?: string) {
    this.baseUrl = baseUrl || process.env.SCHEDULING_API_URL || 'https://api.hospital-scheduling.example.com';
    this.apiKey = apiKey || process.env.SCHEDULING_API_KEY || '';
  }

  /**
   * Task 17.2: Update staff schedule with confirmation handling
   */
  async updateSchedule(update: StaffScheduleUpdate): Promise<IntegrationResult> {
    const log: IntegrationLog = {
      id: this.generateId(),
      system: 'scheduling',
      action: 'update_schedule',
      status: 'success',
      timestamp: new Date(),
      details: { update }
    };

    try {
      const result = await this.executeWithRetry(async () => {
        return await this.sendScheduleUpdateRequest(update);
      });

      log.status = 'success';
      await this.logIntegration(log);

      return {
        success: true,
        orderId: result.updateId,
        message: 'Schedule update submitted successfully',
        timestamp: new Date(),
        retryCount: result.retryCount
      };
    } catch (error) {
      log.status = 'failure';
      log.error = error instanceof Error ? error.message : 'Unknown error';
      await this.logIntegration(log);

      return {
        success: false,
        message: 'Failed to update schedule',
        timestamp: new Date(),
        retryCount: this.maxRetries,
        error: log.error
      };
    }
  }

  /**
   * Task 17.2: Get confirmation status for schedule update
   */
  async getConfirmation(updateId: string): Promise<ScheduleConfirmation> {
    try {
      // Mock implementation - in production, query actual scheduling system
      await this.sleep(50);

      return {
        updateId,
        status: 'approved',
        confirmedAt: new Date(),
        confirmedBy: 'scheduling-system',
        notes: 'Schedule update approved and implemented'
      };
    } catch (error) {
      console.error('Failed to get schedule confirmation:', error);
      throw error;
    }
  }

  /**
   * Get current staff schedule
   */
  async getCurrentSchedule(hospitalId: string, department: string, date: Date): Promise<any> {
    try {
      // Mock implementation
      return {
        hospitalId,
        department,
        date,
        shifts: [
          {
            shift: 'morning',
            staff: {
              doctors: 8,
              nurses: 20,
              support: 10
            }
          },
          {
            shift: 'afternoon',
            staff: {
              doctors: 6,
              nurses: 15,
              support: 8
            }
          },
          {
            shift: 'night',
            staff: {
              doctors: 4,
              nurses: 12,
              support: 6
            }
          }
        ]
      };
    } catch (error) {
      console.error('Failed to fetch current schedule:', error);
      throw error;
    }
  }

  /**
   * Execute with exponential backoff retry logic
   */
  private async executeWithRetry<T>(
    operation: () => Promise<T>,
    retryCount: number = 0
  ): Promise<T & { retryCount: number }> {
    try {
      const result = await operation();
      return { ...result as any, retryCount };
    } catch (error) {
      if (retryCount >= this.maxRetries) {
        throw error;
      }

      const delay = this.retryDelay * Math.pow(2, retryCount);
      console.log(`Retry attempt ${retryCount + 1}/${this.maxRetries} after ${delay}ms`);
      
      await this.sleep(delay);
      return this.executeWithRetry(operation, retryCount + 1);
    }
  }

  /**
   * Send schedule update request to external API
   */
  private async sendScheduleUpdateRequest(update: StaffScheduleUpdate): Promise<{ updateId: string }> {
    // Simulate API call
    if (Math.random() < 0.1) {
      throw new Error('Scheduling API temporarily unavailable');
    }

    await this.sleep(100);

    return {
      updateId: `SCH-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    };
  }

  /**
   * Log integration attempts
   */
  private async logIntegration(log: IntegrationLog): Promise<void> {
    console.log('[Integration Log]', JSON.stringify(log, null, 2));
    
    if (typeof window === 'undefined') {
      global.integrationLogs = global.integrationLogs || [];
      (global.integrationLogs as IntegrationLog[]).push(log);
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Singleton instance
let schedulingAdapterInstance: SchedulingAdapter | null = null;

export function getSchedulingAdapter(): SchedulingAdapter {
  if (!schedulingAdapterInstance) {
    schedulingAdapterInstance = new SchedulingAdapter();
  }
  return schedulingAdapterInstance;
}
