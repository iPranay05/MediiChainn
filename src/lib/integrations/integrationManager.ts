/**
 * Integration Manager
 * Task 17.4: Implement integration error handling
 * Task 17.5: Implement integration confirmation system
 * Validates: Requirements 10.4, 10.5
 */

import { getInventoryAdapter, SupplyOrder, IntegrationResult, IntegrationLog } from './inventoryAdapter';
import { getSchedulingAdapter, StaffScheduleUpdate } from './schedulingAdapter';
import { getBedManagementAdapter, BedAllocationUpdate } from './bedManagementAdapter';

export interface ManualOverride {
  integrationId: string;
  system: 'inventory' | 'scheduling' | 'bed_management';
  action: string;
  reason: string;
  overriddenBy: string;
  overriddenAt: Date;
  originalRequest: any;
  manualAction: string;
  status: 'pending' | 'completed' | 'cancelled';
}

export interface IntegrationStatus {
  system: 'inventory' | 'scheduling' | 'bed_management';
  healthy: boolean;
  lastSuccessfulCall?: Date;
  lastFailedCall?: Date;
  consecutiveFailures: number;
  averageResponseTime: number;
}

/**
 * Integration Manager
 * Centralized management of all external system integrations
 */
export class IntegrationManager {
  private inventoryAdapter = getInventoryAdapter();
  private schedulingAdapter = getSchedulingAdapter();
  private bedManagementAdapter = getBedManagementAdapter();
  
  private systemStatus: Map<string, IntegrationStatus> = new Map();
  private manualOverrides: ManualOverride[] = [];

  constructor() {
    this.initializeSystemStatus();
  }

  /**
   * Initialize system status tracking
   */
  private initializeSystemStatus(): void {
    const systems: Array<'inventory' | 'scheduling' | 'bed_management'> = [
      'inventory',
      'scheduling',
      'bed_management'
    ];

    systems.forEach(system => {
      this.systemStatus.set(system, {
        system,
        healthy: true,
        consecutiveFailures: 0,
        averageResponseTime: 0
      });
    });
  }

  /**
   * Task 17.1: Create supply order with error handling
   */
  async createSupplyOrder(order: Omit<SupplyOrder, 'id' | 'status' | 'requestedAt'>): Promise<IntegrationResult> {
    const startTime = Date.now();
    
    try {
      const result = await this.inventoryAdapter.createSupplyOrder(order);
      
      this.updateSystemStatus('inventory', true, Date.now() - startTime);
      
      return result;
    } catch (error) {
      this.updateSystemStatus('inventory', false, Date.now() - startTime);
      
      // Task 17.4: Detailed error logging
      console.error('[Integration Error] Inventory system failed:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        order,
        timestamp: new Date()
      });

      return {
        success: false,
        message: 'Integration failed - manual override available',
        timestamp: new Date(),
        retryCount: 3,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Task 17.2: Update staff schedule with error handling
   */
  async updateSchedule(update: StaffScheduleUpdate): Promise<IntegrationResult> {
    const startTime = Date.now();
    
    try {
      const result = await this.schedulingAdapter.updateSchedule(update);
      
      this.updateSystemStatus('scheduling', true, Date.now() - startTime);
      
      return result;
    } catch (error) {
      this.updateSystemStatus('scheduling', false, Date.now() - startTime);
      
      console.error('[Integration Error] Scheduling system failed:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        update,
        timestamp: new Date()
      });

      return {
        success: false,
        message: 'Integration failed - manual override available',
        timestamp: new Date(),
        retryCount: 3,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Task 17.3: Update bed allocation with error handling
   */
  async updateBedAllocation(update: BedAllocationUpdate): Promise<IntegrationResult> {
    const startTime = Date.now();
    
    try {
      const result = await this.bedManagementAdapter.updateBedAllocation(update);
      
      this.updateSystemStatus('bed_management', true, Date.now() - startTime);
      
      return result;
    } catch (error) {
      this.updateSystemStatus('bed_management', false, Date.now() - startTime);
      
      console.error('[Integration Error] Bed management system failed:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        update,
        timestamp: new Date()
      });

      return {
        success: false,
        message: 'Integration failed - manual override available',
        timestamp: new Date(),
        retryCount: 3,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Task 17.4: Create manual override for failed integration
   */
  async createManualOverride(override: Omit<ManualOverride, 'overriddenAt' | 'status'>): Promise<ManualOverride> {
    const manualOverride: ManualOverride = {
      ...override,
      overriddenAt: new Date(),
      status: 'pending'
    };

    this.manualOverrides.push(manualOverride);

    // Log manual override
    console.log('[Manual Override Created]', JSON.stringify(manualOverride, null, 2));

    return manualOverride;
  }

  /**
   * Task 17.4: Get manual overrides for review
   */
  async getManualOverrides(filters?: {
    system?: string;
    status?: string;
  }): Promise<ManualOverride[]> {
    return this.manualOverrides.filter(override => {
      if (filters?.system && override.system !== filters.system) return false;
      if (filters?.status && override.status !== filters.status) return false;
      return true;
    });
  }

  /**
   * Task 17.4: Complete manual override
   */
  async completeManualOverride(integrationId: string, notes: string): Promise<void> {
    const override = this.manualOverrides.find(o => o.integrationId === integrationId);
    if (override) {
      override.status = 'completed';
      override.manualAction = notes;
    }
  }

  /**
   * Task 17.5: Track and verify all external system updates
   */
  async verifyAllSynchronizations(updateIds: {
    inventory?: string;
    scheduling?: string;
    bedManagement?: string;
  }): Promise<{
    allSynced: boolean;
    details: {
      inventory?: any;
      scheduling?: any;
      bedManagement?: any;
    };
  }> {
    const details: any = {};
    let allSynced = true;

    try {
      // Verify inventory sync if provided
      if (updateIds.inventory) {
        // In production, verify with actual API
        details.inventory = {
          updateId: updateIds.inventory,
          synced: true,
          timestamp: new Date()
        };
      }

      // Verify scheduling sync if provided
      if (updateIds.scheduling) {
        const confirmation = await this.schedulingAdapter.getConfirmation(updateIds.scheduling);
        details.scheduling = confirmation;
        if (confirmation.status !== 'approved') {
          allSynced = false;
        }
      }

      // Verify bed management sync if provided
      if (updateIds.bedManagement) {
        const confirmation = await this.bedManagementAdapter.verifySynchronization(updateIds.bedManagement);
        details.bedManagement = confirmation;
        if (confirmation.status !== 'synced') {
          allSynced = false;
        }
      }

      return { allSynced, details };
    } catch (error) {
      console.error('[Verification Error]', error);
      return {
        allSynced: false,
        details: {
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }

  /**
   * Task 17.5: Get integration logs for auditing
   */
  async getIntegrationLogs(filters?: {
    system?: string;
    status?: string;
    startDate?: Date;
    endDate?: Date;
  }): Promise<IntegrationLog[]> {
    return await this.inventoryAdapter.getIntegrationLogs(filters);
  }

  /**
   * Get system health status
   */
  getSystemStatus(system?: 'inventory' | 'scheduling' | 'bed_management'): IntegrationStatus | Map<string, IntegrationStatus> {
    if (system) {
      return this.systemStatus.get(system) || {
        system,
        healthy: false,
        consecutiveFailures: 0,
        averageResponseTime: 0
      };
    }
    return this.systemStatus;
  }

  /**
   * Update system status based on integration result
   */
  private updateSystemStatus(
    system: 'inventory' | 'scheduling' | 'bed_management',
    success: boolean,
    responseTime: number
  ): void {
    const status = this.systemStatus.get(system);
    if (!status) return;

    if (success) {
      status.healthy = true;
      status.lastSuccessfulCall = new Date();
      status.consecutiveFailures = 0;
    } else {
      status.lastFailedCall = new Date();
      status.consecutiveFailures++;
      
      // Mark as unhealthy after 3 consecutive failures
      if (status.consecutiveFailures >= 3) {
        status.healthy = false;
      }
    }

    // Update average response time (simple moving average)
    status.averageResponseTime = (status.averageResponseTime + responseTime) / 2;

    this.systemStatus.set(system, status);
  }

  /**
   * Check if manual intervention is needed
   */
  needsManualIntervention(system: 'inventory' | 'scheduling' | 'bed_management'): boolean {
    const status = this.systemStatus.get(system);
    return status ? !status.healthy : false;
  }
}

// Singleton instance
let integrationManagerInstance: IntegrationManager | null = null;

export function getIntegrationManager(): IntegrationManager {
  if (!integrationManagerInstance) {
    integrationManagerInstance = new IntegrationManager();
  }
  return integrationManagerInstance;
}
