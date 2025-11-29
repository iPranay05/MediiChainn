import { NextRequest, NextResponse } from 'next/server';
import { AdvisoryGenerator } from '@/lib/services/advisoryGenerator';
import { DiseaseSpikeAlert } from '@/types/alerts';
import { PublicAdvisoryRequest } from '@/types/advisories';

export async function POST(request: NextRequest) {
  try {
    const body: PublicAdvisoryRequest = await request.json();
    
    const { alertId, riskFactors, affectedAreas, severity, targetChannels } = body;

    // Validate required fields
    if (!alertId || !riskFactors || !affectedAreas || !severity) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Create primary alert from request
    const primaryAlert: DiseaseSpikeAlert = {
      id: alertId,
      diseaseType: riskFactors[0],
      predictedIncrease: 25, // Default value, should come from actual alert
      confidenceScore: 80,
      affectedAreas,
      contributingFactors: [],
      historicalComparison: {
        period: 'last 30 days',
        averageValue: 15,
        trend: 'increasing',
        confidence: 0.8
      },
      severity: severity as any,
      timeframe: 'next 7 days',
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    };

    // If consolidateWith is provided, fetch related alerts
    const consolidateWith = (body as any).consolidateWith;
    let relatedAlerts: DiseaseSpikeAlert[] = [];
    
    if (consolidateWith && Array.isArray(consolidateWith)) {
      // In production, fetch actual alerts from database
      relatedAlerts = consolidateWith.map((id: string, index: number) => ({
        id,
        diseaseType: riskFactors[index + 1] || riskFactors[0],
        predictedIncrease: 20,
        confidenceScore: 75,
        affectedAreas,
        contributingFactors: [],
        historicalComparison: {
          period: 'last 30 days',
          averageValue: 12,
          trend: 'stable' as const,
          confidence: 0.75
        },
        severity: 'MEDIUM' as any,
        timeframe: 'next 7 days',
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      }));
    }

    // Generate advisory
    const advisoryGenerator = new AdvisoryGenerator();
    const advisory = await advisoryGenerator.generatePublicAdvisory(
      primaryAlert,
      relatedAlerts.length > 0 ? relatedAlerts : undefined
    );

    // Override channels if specified
    if (targetChannels && targetChannels.length > 0) {
      advisory.channels = targetChannels;
    }

    return NextResponse.json({
      success: true,
      advisory
    });
  } catch (error) {
    console.error('Error generating advisory:', error);
    return NextResponse.json(
      { 
        error: 'Failed to generate advisory',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
