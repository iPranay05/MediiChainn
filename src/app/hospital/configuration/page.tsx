'use client';

import React from 'react';
import { HospitalConfigPanel } from '@/components/hospital/HospitalConfigPanel';
import { AccuracyMetrics } from '@/components/hospital/AccuracyMetrics';

export default function HospitalConfigurationPage() {
  const hospitalId = 'hospital_1';

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Hospital Configuration & Metrics</h1>
          <p className="text-gray-600 mt-2">
            Configure hospital settings and monitor prediction accuracy
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Configuration Panel - Takes 2 columns */}
          <div className="lg:col-span-2">
            <HospitalConfigPanel hospitalId={hospitalId} />
          </div>

          {/* Accuracy Metrics - Takes 1 column */}
          <div className="lg:col-span-1">
            <div className="sticky top-6">
              <AccuracyMetrics hospitalId={hospitalId} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
