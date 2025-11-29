/**
 * Inventory Management System Integration Adapter
 * Task 17.1: Implement inventory management integration
 * Validates: Requirements 10.1
 */

export interface SupplyOrder {
  id: string;
  hospitalId: string;
  items: SupplyItem[];
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  requestedBy: string;
  requestedAt: Date;
  status: 'pending' | 'approved' | 'ordered' | 'delivered' | 'failed';
  estimatedDelivery?: Date;
  notes?: string;
}

export interface SupplyItem {
  itemId: string;
  itemName: string;
  quantity: number;
  unit: string;
  category: 'medicine' | 'equipment' | 'ppe' | 'supplies';
  urgency: 'routine' | 'urgent' | 'critical';
}

export interface IntegrationResult {
  success: boolean;
  orderId?: string;
  message: string;
  timestamp: Date;
  retryCount: number;
  error?: string;
}

export interface IntegrationLog {
  id: string;
  system: 'inventory' | 'scheduling' | 'bed_management';
  action: string;
  status: 'success' | 'failure' | 'retry';
  timestamp: Date;
  details: any;
  error?: string;
}

/**
 * Inventory Management Adapter
 * Integrates with hospital inventory management APIs
 */
export class InventoryAdapter {
  private baseUrl: string;
  private apiKey: string;
  private maxRetries: number = 3;
  private retryDelay: number = 1000; // Initial delay in ms

  constructor(baseUrl?: string, apiKey?: string) {
    this.baseUrl = baseUrl || process.env.INVENTORY_API_URL || 'https://api.hospital-inventory.example.com';
    this.apiKey = apiKey || process.env.INVENTORY_API_KEY || '';
  }

  /**
   * Task 17.1: Create supply order with retry logic
   */
  async createSupplyOrder(order: Omit<SupplyOrder, 'id' | 'status' | 'requestedAt'>): Promise<IntegrationResult> {
    const log: IntegrationLog = {
      id: this.generateId(),
      system: 'inventory',
      action: 'create_supply_order',
      status: 'success',
      timestamp: new Date(),
      details: { order }
    };

    try {
      const result = await this.executeWithRetry(async () => {
        return await this.sendSupplyOrderRequest(order);
      });

      log.status = 'success';
      await this.logIntegration(log);

      return {
        success: true,
        orderId: result.orderId,
        message: 'Supply order created successfully',
        timestamp: new Date(),
        retryCount: result.retryCount
      };
    } catch (error) {
      log.status = 'failure';
      log.error = error instanceof Error ? error.message : 'Unknown error';
      await this.logIntegration(log);

      return {
        success: false,
        message: 'Failed to create supply order',
        timestamp: new Date(),
        retryCount: this.maxRetries,
        error: log.error
      };
    }
  }

  /**
   * Task 17.4: Execute with exponential backoff retry logic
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

      // Exponential backoff: delay = baseDelay * 2^retryCount
      const delay = this.retryDelay * Math.pow(2, retryCount);
      console.log(`Retry attempt ${retryCount + 1}/${this.maxRetries} after ${delay}ms`);
      
      await this.sleep(delay);
      return this.executeWithRetry(operation, retryCount + 1);
    }
  }

  /**
   * Send supply order request to external API
   */
  private async sendSupplyOrderRequest(order: Omit<SupplyOrder, 'id' | 'status' | 'requestedAt'>): Promise<{ orderId: string }> {
    // In production, this would make an actual API call
    // For MVP, we simulate the API call
    
    if (Math.random() < 0.1) {
      // Simulate 10% failure rate for testing retry logic
      throw new Error('Inventory API temporarily unavailable');
    }

    // Simulate API delay
    await this.sleep(100);

    // Mock successful response
    return {
      orderId: `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    };
  }

  /**
   * Get current inventory levels
   */
  async getInventoryLevels(hospitalId: string, itemIds?: string[]): Promise<any> {
    try {
      // Mock implementation
      return {
        hospitalId,
        items: [
          { itemId: 'MED-001', itemName: 'Paracetamol', currentStock: 5000, unit: 'tablets' },
          { itemId: 'MED-002', itemName: 'Antibiotics', currentStock: 2000, unit: 'doses' },
          { itemId: 'PPE-001', itemName: 'N95 Masks', currentStock: 1500, unit: 'pieces' },
          { itemId: 'PPE-002', itemName: 'Surgical Gloves', currentStock: 10000, unit: 'pairs' }
        ],
        lastUpdated: new Date()
      };
    } catch (error) {
      console.error('Failed to fetch inventory levels:', error);
      throw error;
    }
  }

  /**
   * Task 17.5: Log integration attempts and results
   */
  private async logIntegration(log: IntegrationLog): Promise<void> {
    // In production, this would write to a database or logging service
    console.log('[Integration Log]', JSON.stringify(log, null, 2));
    
    // Store in memory for testing (in production, use database)
    if (typeof window === 'undefined') {
      // Server-side only
      global.integrationLogs = global.integrationLogs || [];
      (global.integrationLogs as IntegrationLog[]).push(log);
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
    // In production, query from database
    const logs = (global.integrationLogs as IntegrationLog[]) || [];
    
    return logs.filter(log => {
      if (filters?.system && log.system !== filters.system) return false;
      if (filters?.status && log.status !== filters.status) return false;
      if (filters?.startDate && log.timestamp < filters.startDate) return false;
      if (filters?.endDate && log.timestamp > filters.endDate) return false;
      return true;
    });
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Singleton instance
let inventoryAdapterInstance: InventoryAdapter | null = null;

export function getInventoryAdapter(): InventoryAdapter {
  if (!inventoryAdapterInstance) {
    inventoryAdapterInstance = new InventoryAdapter();
  }
  return inventoryAdapterInstance;
}
