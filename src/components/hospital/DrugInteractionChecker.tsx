'use client';

import React, { useState, useEffect } from 'react';
import { ExclamationTriangleIcon, CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';

interface Drug {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  category: string;
}

interface Interaction {
  id: string;
  drug1: string;
  drug2: string;
  severity: 'Minor' | 'Moderate' | 'Major' | 'Contraindicated';
  description: string;
  recommendation: string;
  mechanism: string;
}

interface Patient {
  id: string;
  name: string;
  age: number;
  allergies: string[];
  currentMedications: Drug[];
  medicalConditions: string[];
}

export default function DrugInteractionChecker() {
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [newDrug, setNewDrug] = useState('');
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [isChecking, setIsChecking] = useState(false);

  // Mock patient data
  const mockPatient: Patient = {
    id: 'P001',
    name: 'Rajesh Kumar',
    age: 45,
    allergies: ['Penicillin', 'Sulfa drugs'],
    currentMedications: [
      {
        id: 'M001',
        name: 'Warfarin',
        dosage: '5mg',
        frequency: 'Once daily',
        category: 'Anticoagulant'
      },
      {
        id: 'M002',
        name: 'Metformin',
        dosage: '500mg',
        frequency: 'Twice daily',
        category: 'Antidiabetic'
      }
    ],
    medicalConditions: ['Type 2 Diabetes', 'Atrial Fibrillation']
  };

  useEffect(() => {
    setSelectedPatient(mockPatient);
  }, []);

  const checkDrugInteractions = async (drugName: string) => {
    setIsChecking(true);
    
    // Simulate API call to drug interaction database
    setTimeout(() => {
      const mockInteractions: Interaction[] = [];
      
      if (drugName.toLowerCase().includes('aspirin') && selectedPatient?.currentMedications.some(med => med.name === 'Warfarin')) {
        mockInteractions.push({
          id: 'I001',
          drug1: 'Warfarin',
          drug2: 'Aspirin',
          severity: 'Major',
          description: 'Increased risk of bleeding due to additive anticoagulant effects',
          recommendation: 'Monitor INR closely. Consider alternative pain management.',
          mechanism: 'Both drugs affect blood clotting mechanisms'
        });
      }
      
      if (drugName.toLowerCase().includes('ciprofloxacin') && selectedPatient?.currentMedications.some(med => med.name === 'Warfarin')) {
        mockInteractions.push({
          id: 'I002',
          drug1: 'Warfarin',
          drug2: 'Ciprofloxacin',
          severity: 'Moderate',
          description: 'Ciprofloxacin may increase warfarin effects',
          recommendation: 'Monitor INR more frequently during concurrent use',
          mechanism: 'CYP enzyme inhibition'
        });
      }

      setInteractions(mockInteractions);
      setIsChecking(false);
    }, 1500);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Minor': return 'text-yellow-600 bg-yellow-100 border-yellow-200';
      case 'Moderate': return 'text-orange-600 bg-orange-100 border-orange-200';
      case 'Major': return 'text-red-600 bg-red-100 border-red-200';
      case 'Contraindicated': return 'text-red-800 bg-red-200 border-red-300';
      default: return 'text-gray-600 bg-gray-100 border-gray-200';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'Minor': return <CheckCircleIcon className="h-5 w-5 text-yellow-500" />;
      case 'Moderate': return <ExclamationTriangleIcon className="h-5 w-5 text-orange-500" />;
      case 'Major': 
      case 'Contraindicated': return <XCircleIcon className="h-5 w-5 text-red-500" />;
      default: return <CheckCircleIcon className="h-5 w-5 text-gray-500" />;
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900 flex items-center">
          💊 AI Drug Interaction Checker
        </h2>
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
          <span className="text-sm text-gray-600">Real-time Analysis</span>
        </div>
      </div>

      {selectedPatient && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Patient Information */}
          <div className="space-y-4">
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h3 className="font-semibold text-blue-800 mb-2">👤 Patient Information</h3>
              <div className="space-y-2 text-sm">
                <div><span className="font-medium">Name:</span> {selectedPatient.name}</div>
                <div><span className="font-medium">Age:</span> {selectedPatient.age} years</div>
                <div><span className="font-medium">Allergies:</span> {selectedPatient.allergies.join(', ')}</div>
                <div><span className="font-medium">Conditions:</span> {selectedPatient.medicalConditions.join(', ')}</div>
              </div>
            </div>

            {/* Current Medications */}
            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
              <h3 className="font-semibold text-green-800 mb-2">💊 Current Medications</h3>
              <div className="space-y-2">
                {selectedPatient.currentMedications.map((med) => (
                  <div key={med.id} className="flex justify-between items-center p-2 bg-white rounded border">
                    <div>
                      <span className="font-medium">{med.name}</span>
                      <span className="text-sm text-gray-600 ml-2">{med.dosage}</span>
                    </div>
                    <span className="text-xs text-gray-500">{med.frequency}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* New Drug Input */}
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
              <h3 className="font-semibold text-gray-800 mb-2">🔍 Check New Drug</h3>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newDrug}
                  onChange={(e) => setNewDrug(e.target.value)}
                  placeholder="Enter drug name (e.g., Aspirin, Ciprofloxacin)"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={() => checkDrugInteractions(newDrug)}
                  disabled={!newDrug || isChecking}
                  className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isChecking ? 'Checking...' : 'Check'}
                </button>
              </div>
            </div>
          </div>

          {/* Interaction Results */}
          <div className="space-y-4">
            <h3 className="font-semibold text-gray-800">⚠️ Interaction Analysis</h3>
            
            {isChecking && (
              <div className="flex items-center justify-center p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                <span className="ml-2 text-gray-600">Analyzing interactions...</span>
              </div>
            )}

            {!isChecking && interactions.length === 0 && newDrug && (
              <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-center">
                  <CheckCircleIcon className="h-5 w-5 text-green-500 mr-2" />
                  <span className="text-green-800 font-medium">No significant interactions found</span>
                </div>
                <p className="text-sm text-green-600 mt-1">
                  {newDrug} appears safe to use with current medications.
                </p>
              </div>
            )}

            {interactions.map((interaction) => (
              <div key={interaction.id} className={`p-4 rounded-lg border-2 ${getSeverityColor(interaction.severity)}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center">
                    {getSeverityIcon(interaction.severity)}
                    <span className="ml-2 font-semibold">{interaction.severity} Interaction</span>
                  </div>
                  <span className="text-sm font-medium">
                    {interaction.drug1} + {interaction.drug2}
                  </span>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-medium">Description:</span>
                    <p className="mt-1">{interaction.description}</p>
                  </div>
                  
                  <div>
                    <span className="font-medium">Mechanism:</span>
                    <p className="mt-1">{interaction.mechanism}</p>
                  </div>
                  
                  <div>
                    <span className="font-medium">Recommendation:</span>
                    <p className="mt-1 font-medium">{interaction.recommendation}</p>
                  </div>
                </div>
              </div>
            ))}

            {!isChecking && !newDrug && (
              <div className="flex items-center justify-center p-8 text-gray-500">
                <div className="text-center">
                  <ExclamationTriangleIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>Enter a drug name to check for interactions</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}