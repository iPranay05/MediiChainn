'use client';

import React, { useState, useEffect } from 'react';
import { TruckIcon, ClockIcon, MapPinIcon } from '@heroicons/react/24/outline';

interface Hospital {
  id: string;
  name: string;
  distance: number;
  eta: number;
  capacity: number;
  specialties: string[];
  emergencyLevel: 'Available' | 'Busy' | 'Critical' | 'Full';
}

interface AmbulanceRoute {
  id: string;
  patientCondition: string;
  currentLocation: string;
  recommendedHospital: Hospital;
  alternativeHospitals: Hospital[];
  trafficConditions: 'Light' | 'Moderate' | 'Heavy';
  estimatedArrival: string;
}

export default function SmartAmbulanceRouting() {
  const [activeRoutes, setActiveRoutes] = useState<AmbulanceRoute[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<AmbulanceRoute | null>(null);

  // Mock data for demonstration
  useEffect(() => {
    const mockRoutes: AmbulanceRoute[] = [
      {
        id: 'AMB-001',
        patientCondition: 'Cardiac Emergency',
        currentLocation: 'Bandra West, Mumbai',
        recommendedHospital: {
          id: 'H001',
          name: 'Lilavati Hospital',
          distance: 3.2,
          eta: 12,
          capacity: 85,
          specialties: ['Cardiology', 'Emergency'],
          emergencyLevel: 'Available'
        },
        alternativeHospitals: [
          {
            id: 'H002',
            name: 'Hinduja Hospital',
            distance: 5.1,
            eta: 18,
            capacity: 92,
            specialties: ['Cardiology', 'ICU'],
            emergencyLevel: 'Busy'
          }
        ],
        trafficConditions: 'Moderate',
        estimatedArrival: '14:25'
      },
      {
        id: 'AMB-002',
        patientCondition: 'Dengue Fever - Critical',
        currentLocation: 'Andheri East, Mumbai',
        recommendedHospital: {
          id: 'H003',
          name: 'Kokilaben Hospital',
          distance: 2.8,
          eta: 8,
          capacity: 78,
          specialties: ['Infectious Disease', 'ICU'],
          emergencyLevel: 'Available'
        },
        alternativeHospitals: [],
        trafficConditions: 'Light',
        estimatedArrival: '14:18'
      }
    ];
    setActiveRoutes(mockRoutes);
  }, []);

  const getEmergencyLevelColor = (level: string) => {
    switch (level) {
      case 'Available': return 'text-green-600 bg-green-100';
      case 'Busy': return 'text-yellow-600 bg-yellow-100';
      case 'Critical': return 'text-orange-600 bg-orange-100';
      case 'Full': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getTrafficColor = (traffic: string) => {
    switch (traffic) {
      case 'Light': return 'text-green-600';
      case 'Moderate': return 'text-yellow-600';
      case 'Heavy': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900 flex items-center">
          <TruckIcon className="h-6 w-6 mr-2 text-red-500" />
          🚑 Smart Ambulance Routing
        </h2>
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-sm text-gray-600">Live Tracking</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Routes */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800">Active Routes</h3>
          {activeRoutes.map((route) => (
            <div
              key={route.id}
              className={`p-4 rounded-lg border-2 cursor-pointer transition-all duration-200 ${
                selectedRoute?.id === route.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setSelectedRoute(route)}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-gray-900">{route.id}</span>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  route.patientCondition.includes('Critical') 
                    ? 'bg-red-100 text-red-800' 
                    : 'bg-blue-100 text-blue-800'
                }`}>
                  {route.patientCondition}
                </span>
              </div>
              
              <div className="space-y-1 text-sm text-gray-600">
                <div className="flex items-center">
                  <MapPinIcon className="h-4 w-4 mr-1" />
                  {route.currentLocation}
                </div>
                <div className="flex items-center">
                  <ClockIcon className="h-4 w-4 mr-1" />
                  ETA: {route.estimatedArrival} ({route.recommendedHospital.eta} min)
                </div>
                <div className="flex items-center justify-between">
                  <span>Traffic: <span className={getTrafficColor(route.trafficConditions)}>{route.trafficConditions}</span></span>
                  <span className={`px-2 py-1 rounded-full text-xs ${getEmergencyLevelColor(route.recommendedHospital.emergencyLevel)}`}>
                    {route.recommendedHospital.emergencyLevel}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Route Details */}
        <div>
          {selectedRoute ? (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800">Route Details</h3>
              
              {/* Recommended Hospital */}
              <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <h4 className="font-medium text-green-800 mb-2">🏥 Recommended Hospital</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="font-medium">{selectedRoute.recommendedHospital.name}</span>
                    <span className={`px-2 py-1 rounded-full text-xs ${getEmergencyLevelColor(selectedRoute.recommendedHospital.emergencyLevel)}`}>
                      {selectedRoute.recommendedHospital.emergencyLevel}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Distance:</span>
                      <span className="ml-1 font-medium">{selectedRoute.recommendedHospital.distance} km</span>
                    </div>
                    <div>
                      <span className="text-gray-600">ETA:</span>
                      <span className="ml-1 font-medium">{selectedRoute.recommendedHospital.eta} min</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Capacity:</span>
                      <span className="ml-1 font-medium">{selectedRoute.recommendedHospital.capacity}%</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Specialties:</span>
                      <span className="ml-1 font-medium">{selectedRoute.recommendedHospital.specialties.join(', ')}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Alternative Hospitals */}
              {selectedRoute.alternativeHospitals.length > 0 && (
                <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                  <h4 className="font-medium text-yellow-800 mb-2">🔄 Alternative Options</h4>
                  {selectedRoute.alternativeHospitals.map((hospital) => (
                    <div key={hospital.id} className="flex justify-between items-center py-2">
                      <div>
                        <span className="font-medium">{hospital.name}</span>
                        <span className="text-sm text-gray-600 ml-2">
                          {hospital.distance} km • {hospital.eta} min
                        </span>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs ${getEmergencyLevelColor(hospital.emergencyLevel)}`}>
                        {hospital.emergencyLevel}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Real-time Updates */}
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-medium text-blue-800 mb-2">📡 Real-time Updates</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                    <span>GPS tracking active</span>
                  </div>
                  <div className="flex items-center">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                    <span>Hospital notified of incoming patient</span>
                  </div>
                  <div className="flex items-center">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></div>
                    <span>Traffic conditions monitored</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500">
              <div className="text-center">
                <TruckIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>Select a route to view details</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}