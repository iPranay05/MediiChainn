/**
 * Property-Based Tests for External System Integration
 * Feature: predictive-healthcare-agent, Property 24: External system integration
 * Validates: Requirements 10.1, 10.2, 10.3, 10.4
 */

import * as fc from 'fast-check';
import { IntegrationManager } from '../integrationManager';
import { InventoryAdapter } from '../inventoryAdapter';
import { SchedulingAdapter } from '../schedulingAdapter';
import { BedManagementAdapter } from '../bedManagementAdapter';

describe('External System Integration Property Tests', () => {
  let manager: IntegrationManager;

  beforeEach(() => {
    manager = new IntegrationManager();
    // Clear global logs before each test
    if (typeof global !== 'undefined') {
      (global as any).integrationLogs = [];
    }
  });

  /**
   * Property 24: External system integration
   * For any resource recommendation requiring external system updates, 
   * the system must attempt integration and log success or failure
   */
  test('Property 24: All integration attempts are logged', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate random supply order data
        fc.record({
          hospitalId: fc.string({ minLength: 5, maxLength: 10 }),
          items: fc.array(
            fc.record({
              itemId: fc.string({ minLength: 5, maxLength: 10 }),
              itemName: fc.constantFrom('Paracetamol', 'Antibiotics', 'N95 Masks', 'Surgical Gloves'),
              quantity: fc.integer({ min: 1, max: 10000 }),
              unit: fc.constantFrom('tablets', 'doses', 'pieces', 'pairs'),
              category: fc.constantFrom('medicine', 'equipment', 'ppe', 'supplies'),
              urgency: fc.constantFrom('routine', 'urgent', 'critical')
            }),
            { minLength: 1, maxLength: 5 }
          ),
          priority: fc.constantFrom('Low', 'Medium', 'High', 'Urgent'),
          requestedBy: fc.string({ minLength: 5, maxLength: 20 })
        }),
        async (orderData) => {
          // Attempt to create supply order
          const result = await manager.createSupplyOrder(orderData);

          // Verify result is defined
          expect(result).toBeDefined();
          expect(result.success).toBeDefined();
          expect(result.message).toBeDefined();
          expect(result.timestamp).toBeDefined();
          expect(result.retryCount).toBeDefined();

          // Verify logging occurred
          const logs = await manager.getIntegrationLogs({ system: 'inventory' });
          expect(logs.length).toBeGreaterThan(0);

          // Verify log contains required fields
          const latestLog = logs[logs.length - 1];
          expect(latestLog.id).toBeDefined();
          expect(latestLog.system).toBe('inventory');
          expect(latestLog.action).toBeDefined();
          expect(latestLog.status).toMatch(/^(success|failure|retry)$/);
          expect(latestLog.timestamp).toBeDefined();
          expect(latestLog.details).toBeDefined();
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 24 Extension: Scheduling integration attempts are logged', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          hospitalId: fc.string({ minLength: 5, maxLength: 10 }),
          department: fc.constantFrom('Emergency', 'ICU', 'General Ward', 'Pediatrics'),
          shift: fc.constantFrom('morning', 'afternoon', 'night'),
          date: fc.date({ min: new Date(), max: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }),
          staffAdjustments: fc.array(
            fc.record({
              role: fc.constantFrom('doctor', 'nurse', 'support'),
              currentCount: fc.integer({ min: 1, max: 50 }),
              recommendedCount: fc.integer({ min: 1, max: 50 }),
              adjustment: fc.integer({ min: -10, max: 10 })
            }),
            { minLength: 1, maxLength: 3 }
          ),
          reason: fc.string({ minLength: 10, maxLength: 100 }),
          priority: fc.constantFrom('Low', 'Medium', 'High', 'Urgent')
        }),
        async (scheduleData) => {
          const result = await manager.updateSchedule(scheduleData);

          expect(result).toBeDefined();
          expect(result.success).toBeDefined();
          expect(result.timestamp).toBeDefined();

          const logs = await manager.getIntegrationLogs({ system: 'scheduling' });
          expect(logs.length).toBeGreaterThan(0);

          const latestLog = logs[logs.length - 1];
          expect(latestLog.system).toBe('scheduling');
          expect(latestLog.action).toBe('update_schedule');
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 24 Extension: Bed management integration attempts are logged', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          hospitalId: fc.string({ minLength: 5, maxLength: 10 }),
          allocations: fc.array(
            fc.record({
              department: fc.constantFrom('Emergency', 'ICU', 'General Ward', 'Pediatrics'),
              currentBeds: fc.integer({ min: 10, max: 100 }),
              recommendedBeds: fc.integer({ min: 10, max: 100 }),
              adjustment: fc.integer({ min: -20, max: 20 }),
              justification: fc.string({ minLength: 10, maxLength: 100 })
            }),
            { minLength: 1, maxLength: 4 }
          ),
          reason: fc.string({ minLength: 10, maxLength: 100 }),
          priority: fc.constantFrom('Low', 'Medium', 'High', 'Urgent'),
          effectiveDate: fc.date({ min: new Date(), max: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) })
        }),
        async (bedData) => {
          const result = await manager.updateBedAllocation(bedData);

          expect(result).toBeDefined();
          expect(result.success).toBeDefined();

          const logs = await manager.getIntegrationLogs({ system: 'bed_management' });
          expect(logs.length).toBeGreaterThan(0);

          const latestLog = logs[logs.length - 1];
          expect(latestLog.system).toBe('bed_management');
          expect(latestLog.action).toBe('update_bed_allocation');
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 24 Extension: Failed integrations create manual override option', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          integrationId: fc.string({ minLength: 10, maxLength: 20 }),
          system: fc.constantFrom('inventory', 'scheduling', 'bed_management'),
          action: fc.string({ minLength: 5, maxLength: 50 }),
          reason: fc.string({ minLength: 10, maxLength: 100 }),
          overriddenBy: fc.string({ minLength: 5, maxLength: 20 }),
          originalRequest: fc.object(),
          manualAction: fc.string({ minLength: 10, maxLength: 100 })
        }),
        async (overrideData) => {
          const override = await manager.createManualOverride(overrideData);

          expect(override).toBeDefined();
          expect(override.integrationId).toBe(overrideData.integrationId);
          expect(override.system).toBe(overrideData.system);
          expect(override.status).toBe('pending');
          expect(override.overriddenAt).toBeDefined();
          expect(override.overriddenAt).toBeInstanceOf(Date);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 24 Extension: System status tracking updates correctly', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          hospitalId: fc.string({ minLength: 5, maxLength: 10 }),
          items: fc.array(
            fc.record({
              itemId: fc.string({ minLength: 5, maxLength: 10 }),
              itemName: fc.string({ minLength: 3, maxLength: 20 }),
              quantity: fc.integer({ min: 1, max: 1000 }),
              unit: fc.string({ minLength: 2, maxLength: 10 }),
              category: fc.constantFrom('medicine', 'equipment', 'ppe', 'supplies'),
              urgency: fc.constantFrom('routine', 'urgent', 'critical')
            }),
            { minLength: 1, maxLength: 3 }
          ),
          priority: fc.constantFrom('Low', 'Medium', 'High', 'Urgent'),
          requestedBy: fc.string({ minLength: 5, maxLength: 20 })
        }),
        async (orderData) => {
          await manager.createSupplyOrder(orderData);

          const status = manager.getSystemStatus('inventory');
          
          expect(status).toBeDefined();
          expect(typeof status).toBe('object');
          expect((status as any).system).toBe('inventory');
          expect((status as any).healthy).toBeDefined();
          expect(typeof (status as any).healthy).toBe('boolean');
          expect((status as any).consecutiveFailures).toBeDefined();
          expect(typeof (status as any).consecutiveFailures).toBe('number');
          expect((status as any).averageResponseTime).toBeDefined();
          expect(typeof (status as any).averageResponseTime).toBe('number');
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 24 Extension: Retry count is within bounds', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          hospitalId: fc.string({ minLength: 5, maxLength: 10 }),
          items: fc.array(
            fc.record({
              itemId: fc.string({ minLength: 5, maxLength: 10 }),
              itemName: fc.string({ minLength: 3, maxLength: 20 }),
              quantity: fc.integer({ min: 1, max: 1000 }),
              unit: fc.string({ minLength: 2, maxLength: 10 }),
              category: fc.constantFrom('medicine', 'equipment', 'ppe', 'supplies'),
              urgency: fc.constantFrom('routine', 'urgent', 'critical')
            }),
            { minLength: 1, maxLength: 3 }
          ),
          priority: fc.constantFrom('Low', 'Medium', 'High', 'Urgent'),
          requestedBy: fc.string({ minLength: 5, maxLength: 20 })
        }),
        async (orderData) => {
          const result = await manager.createSupplyOrder(orderData);

          // Retry count should be between 0 and max retries (3)
          expect(result.retryCount).toBeGreaterThanOrEqual(0);
          expect(result.retryCount).toBeLessThanOrEqual(3);
        }
      ),
      { numRuns: 100 }
    );
  });
});
