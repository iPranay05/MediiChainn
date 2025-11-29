import { NextRequest, NextResponse } from 'next/server';
import { getIntegrationManager } from '@/lib/integrations/integrationManager';

/**
 * API endpoint for external system integrations
 * Handles inventory, scheduling, and bed management integrations
 */

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, system, data } = body;

    const manager = getIntegrationManager();

    switch (action) {
      case 'create_supply_order':
        const orderResult = await manager.createSupplyOrder(data);
        return NextResponse.json(orderResult);

      case 'update_schedule':
        const scheduleResult = await manager.updateSchedule(data);
        return NextResponse.json(scheduleResult);

      case 'update_bed_allocation':
        const bedResult = await manager.updateBedAllocation(data);
        return NextResponse.json(bedResult);

      case 'create_manual_override':
        const override = await manager.createManualOverride(data);
        return NextResponse.json(override);

      case 'verify_synchronization':
        const verification = await manager.verifyAllSynchronizations(data);
        return NextResponse.json(verification);

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Integration API error:', error);
    return NextResponse.json(
      { error: 'Integration failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    const manager = getIntegrationManager();

    switch (action) {
      case 'status':
        const system = searchParams.get('system') as any;
        const status = manager.getSystemStatus(system);
        return NextResponse.json(status);

      case 'logs':
        const filters = {
          system: searchParams.get('system') || undefined,
          status: searchParams.get('status') || undefined
        };
        const logs = await manager.getIntegrationLogs(filters);
        return NextResponse.json(logs);

      case 'manual_overrides':
        const overrideFilters = {
          system: searchParams.get('system') || undefined,
          status: searchParams.get('status') || undefined
        };
        const overrides = await manager.getManualOverrides(overrideFilters);
        return NextResponse.json(overrides);

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Integration API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch integration data' },
      { status: 500 }
    );
  }
}
