'use client';

import React, { useState } from 'react';
import { PublicAdvisoryGenerator } from '@/components/hospital/PublicAdvisoryGenerator';
import { DiseaseSpikeAlert } from '@/types/alerts';
import { Advisory } from '@/types/advisories';

export default function PublicAdvisoryPage() {
  const [showGenerator, setShowGenerator] = useState(false);

  // Sample alerts for demonstration
  const sampleAlerts: DiseaseSpikeAlert[] = [
    {
      id: 'alert_1',
      diseaseType: 'Dengue',
      predictedIncrease: 45,
      confidenceScore: 85,
      affectedAreas: ['Downtown', 'Riverside', 'North District'],
      contributingFactors: [
        {
          type: 'weather',
          description: 'Heavy rainfall in past 2 weeks',
          impact: 60,
          value: { rainfall: 150, unit: 'mm' },
          source: 'Weather API'
        },
        {
          type: 'seasonal',
          description: 'Peak mosquito breeding season',
          impact: 40,
          value: { season: 'monsoon' },
          source: 'Historical Data'
        }
      ],
      historicalComparison: {
        period: 'last 2 years',
        averageValue: 45,
        trend: 'increasing' as const,
        seasonality: 'monsoon season',
        confidence: 0.85
      },
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      severity: 'HIGH',
      timeframe: 'next 7 days'
    },
    {
      id: 'alert_2',
      diseaseType: 'Malaria',
      predictedIncrease: 28,
      confidenceScore: 72,
      affectedAreas: ['Riverside', 'East Valley'],
      contributingFactors: [
        {
          type: 'weather',
          description: 'Increased humidity levels',
          impact: 50,
          value: { humidity: 85, unit: '%' },
          source: 'Weather API'
        }
      ],
      historicalComparison: {
        period: 'last year',
        averageValue: 25,
        trend: 'stable' as const,
        confidence: 0.72
      },
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      severity: 'MEDIUM',
      timeframe: 'next 7 days'
    }
  ];

  const handleApprove = (advisory: Advisory) => {
    console.log('Advisory approved:', advisory);
    alert(`Advisory "${advisory.title}" has been approved and will be sent via ${advisory.channels.join(', ')}`);
    setShowGenerator(false);
  };

  const handleDismiss = () => {
    setShowGenerator(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Public Health Advisory System</h1>
          <p className="text-gray-600 mt-2">
            Generate and distribute public health advisories based on disease spike alerts
          </p>
        </div>

        {!showGenerator ? (
          <div className="space-y-4">
            {/* Sample Alerts Display */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Active Disease Spike Alerts</h2>
              <div className="space-y-3">
                {sampleAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="border rounded-lg p-4 hover:bg-gray-50 transition"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-lg">{alert.diseaseType}</h3>
                        <p className="text-sm text-gray-600">
                          Predicted increase: {alert.predictedIncrease}% | Confidence: {alert.confidenceScore}%
                        </p>
                        <p className="text-sm text-gray-500 mt-1">
                          Affected areas: {alert.affectedAreas.join(', ')}
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-medium ${
                          alert.severity === 'HIGH'
                            ? 'bg-red-100 text-red-800'
                            : alert.severity === 'MEDIUM'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {alert.severity}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Button */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Generate Advisory</h2>
              <p className="text-gray-600 mb-4">
                Create a public health advisory based on the active alerts. The system will
                consolidate multiple related risks into a single coherent message.
              </p>
              <button
                onClick={() => setShowGenerator(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-3 rounded-lg transition"
              >
                Generate Public Advisory
              </button>
            </div>
          </div>
        ) : (
          <PublicAdvisoryGenerator
            alerts={sampleAlerts}
            onApprove={handleApprove}
            onDismiss={handleDismiss}
          />
        )}
      </div>
    </div>
  );
}
