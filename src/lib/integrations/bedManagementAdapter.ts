/**
 * Bed Management System Integration Adapter
 * Task 17.3: Implement bed management integration
 * Validates: Requirements 10.3
 */

import { IntegrationResult, IntegrationLog } from './inventoryAdapter';

export interface BedAllocationUpdate {
  hospitalId: string;
  allocations: DepartmentAllocation[];
  reason: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  effectiveDate: Date;
}

export interface DepartmentAllocation {
  department: string;
  currentBeds: number;
  recommendedBeds: number;
  adjustment: number;
  justification: string;
}

export interface BedSyncConfirmation {
  updateId: string;
  status: 'pending' | 'synced' | 'failed';
  syncedAt?: Date;
  departments: {
    department: string;
    synced: boolean;
    error?: string;
  }[];
}

/**
 * Bed Management Adapter
 * Integrates with hospital bed management APIs
 */
export class BedManagementAdapter {
  private baseUrl: string;
  private apiKey: string;
  private maxRetries: number = 3;
  private retryDelay: number = 1000;

  constructor(baseUrl?: string, apiKey?: string) {
    this.baseUrl = baseUrl || process.env.BED_MANAGEMENT_API_URL || 'https://api.hospital-beds.example.com';
    this.apiKey = apiKey || process.env.BED_MANAGEMENT_API_KEY || '';
  }

  /**
   * Task 17.3: Update bed allocation with synchronization confirmation
   */
  async updateBedAllocation(update: BedAllocationUpdate): Promise<IntegrationResult> {
    const log: IntegrationLog = {
      id: this.generateId(),
      system: 'bed_management',
      action: 'update_bed_allocation',
      status: 'success',
      timestamp: new Date(),
      details: { update }
    };

    try {
      const result = await this.executeWithRetry(async () => {
        return await this.sendBedAllocationRequest(update);
      });

      log.status = 'success';
      await this.logIntegration(log);

      return {
        success: true,
        orderId: result.updateId,
        message: 'Bed allocation update submitted successfully',
        timestamp: new Date(),
        retryCount: result.retryCount
      };
    } catch (error) {
      log.status = 'failure';
      log.error = error instanceof Error ? error.message : 'Unknown error';
      await this.logIntegration(log);

      return {
        success: false,
        message: 'Failed to update bed allocation',
        timestamp: new Date(),
        retryCount: this.maxRetries,
        error: log.error
      };
    }
  }

  /**
   * Task 17.3 & 17.5: Verify synchronization confirmation
   */
  async verifySynchronization(updateId: string): Promise<BedSyncConfirmation> {
    try {
      // Mock implementation - in production, query actual bed management system
      await this.sleep(50);

      // Simulate successful sync for all departments
      const confirmation: BedSyncConfirmation = {
        updateId,
        status: 'synced',
        syncedAt: new Date(),
        departments: [
          { department: 'Emergency', synced: true },
          { department: 'ICU', synced: true },
          { department: 'General Ward', synced: true },
          { department: 'Pediatrics', synced: true }
        ]
      };

      // Log successful synchronization
      await this.logIntegration({
        id: this.generateId(),
        system: 'bed_management',
        action: 'verify_synchronization',
        status: 'success',
        timestamp: new Date(),
        details: { updateId, confirmation }
      });

      return confirmation;
    } catch (error) {
      console.error('Failed to verify bed allocation sync:', error);
      throw error;
    }
  }

  /**
   * Get current bed allocation
   */
  async getCurrentAllocation(hospitalId: string): Promise<any> {
    try {
      // Mock implementation
      return {
        hospitalId,
        totalBeds: 500,
        departments: [
          {
            department: 'Emergency',
            allocatedBeds: 50,
            occupiedBeds: 42,
            utilizationRate: 84
          },
          {
            department: 'ICU',
            allocatedBeds: 30,
            occupiedBeds: 28,
            utilizationRate: 93
          },
          {
            department: 'General Ward',
            allocatedBeds: 300,
            occupiedBeds: 245,
            utilizationRate: 82
          },
          {
            department: 'Pediatrics',
            allocatedBeds: 80,
            occupiedBeds: 65,
            utilizationRate: 81
          },
          {
            department: 'Maternity',
            allocatedBeds: 40,
            occupiedBeds: 32,
            utilizationRate: 80
          }
        ],
        lastUpdated: new Date()
      };
    } catch (error) {
      console.error('Failed to fetch current bed allocation:', error);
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
   * Send bed allocation request to external API
   */
  private async sendBedAllocationRequest(update: BedAllocationUpdate): Promise<{ updateId: string }> {
    // Simulate API call
    if (Math.random() < 0.1) {
      throw new Error('Bed Management API temporarily unavailable');
    }

    await this.sleep(100);

    return {
      updateId: `BED-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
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
let bedManagementAdapterInstance: BedManagementAdapter | null = null;

export function getBedManagementAdapter(): BedManagementAdapter {
  if (!bedManagementAdapterInstance) {
    bedManagementAdapterInstance = new BedManagementAdapter();
  }
  return bedManagementAdapterInstance;
}
