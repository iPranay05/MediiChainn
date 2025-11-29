'use client';

import React from 'react';
import RiskMap from '@/components/patient/RiskMap';

export default function RiskMapPage() {
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Disease Risk Map</h1>
          <p className="text-gray-600 mt-2">
            View real-time disease risk levels across different regions
          </p>
        </div>

        <RiskMap 
          patientLocation="Downtown"
          autoUpdate={true}
          updateInterval={5}
        />
      </div>
    </div>
  );
}
