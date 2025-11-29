'use client';

import React, { useState, useEffect } from 'react';
import { CalendarIcon, ClockIcon, UserGroupIcon, BeakerIcon } from '@heroicons/react/24/outline';

interface Surgery {
  id: string;
  patientName: string;
  procedure: string;
  surgeon: string;
  estimatedDuration: number;
  priority: 'Emergency' | 'Urgent' | 'Elective';
  requiredEquipment: string[];
  scheduledTime: string;
  operatingRoom: string;
  predictedComplications: string[];
  successProbability: number;
}

interface OperatingRoom {
  id: string;
  name: string;
  status: 'Available' | 'In Use' | 'Cleaning' | 'Maintenance';
  equipment: string[];
  nextAvailable: string;
  utilizationRate: number;
}

export default function SurgeryScheduler() {
  const [surgeries, setSurgeries] = useState<Surgery[]>([]);
  const [operatingRooms, setOperatingRooms] = useState<OperatingRoom[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    // Mock data for demonstration
    const mockSurgeries: Surgery[] = [
      {
        id: 'S001',
        patientName: 'Priya Sharma',
        procedure: 'Laparoscopic Cholecystectomy',
        surgeon: 'Dr. Anil Mehta',
        estimatedDuration: 90,
        priority: 'Elective',
        requiredEquipment: ['Laparoscope', 'CO2 Insufflator', 'Electrocautery'],
        scheduledTime: '09:00',
        operatingRoom: 'OR-1',
        predictedComplications: ['Minimal bleeding risk'],
        successProbability: 95
      },
      {
        id: 'S002',
        patientName: 'Rajesh Patel',
        procedure: 'Emergency Appendectomy',
        surgeon: 'Dr. Sarah Khan',
        estimatedDuration: 60,
        priority: 'Emergency',
        requiredEquipment: ['General Surgery Set', 'Electrocautery'],
        scheduledTime: '14:30',
        operatingRoom: 'OR-2',
        predictedComplications: ['Perforation risk - 15%'],
        successProbability: 88
      },
      {
        id: 'S003',
        patientName: 'Meera Gupta',
        procedure: 'Cardiac Bypass Surgery',
        surgeon: 'Dr. Vikram Singh',
        estimatedDuration: 240,
        priority: 'Urgent',
        requiredEquipment: ['Heart-Lung Machine', 'Cardiac Monitors', 'Defibrillator'],
        scheduledTime: '07:00',
        operatingRoom: 'OR-3',
        predictedComplications: ['Arrhythmia risk - 20%', 'Bleeding risk - 10%'],
        successProbability: 92
      }
    ];

    const mockORs: OperatingRoom[] = [
      {
        id: 'OR-1',
        name: 'Operating Room 1',
        status: 'In Use',
        equipment: ['Laparoscope', 'CO2 Insufflator', 'Electrocautery', 'Anesthesia Machine'],
        nextAvailable: '11:30',
        utilizationRate: 85
      },
      {
        id: 'OR-2',
        name: 'Operating Room 2',
        status: 'Available',
        equipment: ['General Surgery Set', 'Electrocautery', 'X-ray Machine'],
        nextAvailable: 'Now',
        utilizationRate: 72
      },
      {
        id: 'OR-3',
        name: 'Cardiac OR',
        status: 'In Use',
        equipment: ['Heart-Lung Machine', 'Cardiac Monitors', 'Defibrillator', 'ECMO'],
        nextAvailable: '15:00',
        utilizationRate: 90
      }
    ];

    setSurgeries(mockSurgeries);
    setOperatingRooms(mockORs);
  }, []);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'Emergency': return 'text-red-600 bg-red-100 border-red-200';
      case 'Urgent': return 'text-orange-600 bg-orange-100 border-orange-200';
      case 'Elective': return 'text-blue-600 bg-blue-100 border-blue-200';
      default: return 'text-gray-600 bg-gray-100 border-gray-200';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Available': return 'text-green-600 bg-green-100';
      case 'In Use': return 'text-red-600 bg-red-100';
      case 'Cleaning': return 'text-yellow-600 bg-yellow-100';
      case 'Maintenance': return 'text-gray-600 bg-gray-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getSuccessProbabilityColor = (probability: number) => {
    if (probability >= 90) return 'text-green-600';
    if (probability >= 80) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900 flex items-center">
          🏥 AI Surgery Scheduler & OR Optimization
        </h2>
        <div className="flex items-center space-x-4">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-sm text-gray-600">Live Optimization</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Operating Rooms Status */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800">🏠 Operating Rooms</h3>
          {operatingRooms.map((room) => (
            <div key={room.id} className="p-4 border border-gray-200 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-gray-900">{room.name}</span>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(room.status)}`}>
                  {room.status}
                </span>
              </div>
              
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex items-center">
                  <ClockIcon className="h-4 w-4 mr-1" />
                  Next Available: {room.nextAvailable}
                </div>
                <div className="flex items-center">
                  <BeakerIcon className="h-4 w-4 mr-1" />
                  Utilization: {room.utilizationRate}%
                </div>
                <div className="mt-2">
                  <span className="text-xs font-medium text-gray-700">Equipment:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {room.equipment.slice(0, 3).map((eq, idx) => (
                      <span key={idx} className="px-2 py-1 bg-gray-100 text-xs rounded">
                        {eq}
                      </span>
                    ))}
                    {room.equipment.length > 3 && (
                      <span className="px-2 py-1 bg-gray-100 text-xs rounded">
                        +{room.equipment.length - 3} more
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Scheduled Surgeries */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-lg font-semibold text-gray-800">📅 Scheduled Surgeries</h3>
          {surgeries.map((surgery) => (
            <div key={surgery.id} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <span className="font-medium text-gray-900">{surgery.patientName}</span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(surgery.priority)}`}>
                    {surgery.priority}
                  </span>
                </div>
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <CalendarIcon className="h-4 w-4" />
                  {surgery.scheduledTime}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div>
                    <span className="text-sm font-medium text-gray-700">Procedure:</span>
                    <p className="text-sm text-gray-600">{surgery.procedure}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-700">Surgeon:</span>
                    <p className="text-sm text-gray-600">{surgery.surgeon}</p>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div>
                      <span className="text-sm font-medium text-gray-700">Duration:</span>
                      <span className="text-sm text-gray-600 ml-1">{surgery.estimatedDuration} min</span>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-700">Room:</span>
                      <span className="text-sm text-gray-600 ml-1">{surgery.operatingRoom}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div>
                    <span className="text-sm font-medium text-gray-700">Success Probability:</span>
                    <span className={`text-sm font-medium ml-1 ${getSuccessProbabilityColor(surgery.successProbability)}`}>
                      {surgery.successProbability}%
                    </span>
                  </div>
                  
                  {surgery.predictedComplications.length > 0 && (
                    <div>
                      <span className="text-sm font-medium text-gray-700">Predicted Risks:</span>
                      <div className="mt-1">
                        {surgery.predictedComplications.map((complication, idx) => (
                          <span key={idx} className="inline-block px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded mr-1 mb-1">
                            {complication}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <span className="text-sm font-medium text-gray-700">Required Equipment:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {surgery.requiredEquipment.map((eq, idx) => (
                        <span key={idx} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                          {eq}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* AI Recommendations */}
              <div className="mt-3 p-3 bg-green-50 rounded-lg border border-green-200">
                <h4 className="text-sm font-medium text-green-800 mb-1">🤖 AI Recommendations</h4>
                <div className="text-xs text-green-700 space-y-1">
                  <div>• Optimal scheduling based on surgeon availability and OR utilization</div>
                  <div>• Equipment pre-positioning completed 30 minutes before surgery</div>
                  <div>• Anesthesia team notified of patient allergies and medical history</div>
                  {surgery.priority === 'Emergency' && (
                    <div className="text-red-700">• Emergency protocol activated - all teams on standby</div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Optimization Metrics */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-center">
            <UserGroupIcon className="h-8 w-8 text-blue-500 mr-3" />
            <div>
              <p className="text-sm font-medium text-blue-800">OR Utilization</p>
              <p className="text-2xl font-bold text-blue-900">82%</p>
            </div>
          </div>
        </div>
        
        <div className="p-4 bg-green-50 rounded-lg border border-green-200">
          <div className="flex items-center">
            <ClockIcon className="h-8 w-8 text-green-500 mr-3" />
            <div>
              <p className="text-sm font-medium text-green-800">Avg Turnaround</p>
              <p className="text-2xl font-bold text-green-900">28 min</p>
            </div>
          </div>
        </div>
        
        <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
          <div className="flex items-center">
            <CalendarIcon className="h-8 w-8 text-yellow-500 mr-3" />
            <div>
              <p className="text-sm font-medium text-yellow-800">Surgeries Today</p>
              <p className="text-2xl font-bold text-yellow-900">12</p>
            </div>
          </div>
        </div>
        
        <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
          <div className="flex items-center">
            <BeakerIcon className="h-8 w-8 text-purple-500 mr-3" />
            <div>
              <p className="text-sm font-medium text-purple-800">Success Rate</p>
              <p className="text-2xl font-bold text-purple-900">94%</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}