'use client';

import React from 'react';
import { HealthAdvisoryList } from '@/components/patient/HealthAdvisoryList';

export default function HealthAdvisoriesPage() {
  // Mock patient data - in production, this would come from auth/session
  const patientId = 'patient_123';
  const location = 'Downtown';
  const medicalHistory = ['asthma', 'respiratory condition'];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Your Health Advisories</h1>
          <p className="text-gray-600 mt-2">
            Stay informed about health risks in your area and get personalized recommendations
          </p>
        </div>

        <HealthAdvisoryList
          patientId={patientId}
          location={location}
          medicalHistory={medicalHistory}
        />
      </div>
    </div>
  );
}
