'use client';

import React, { useState } from 'react';
import VoiceAssistant from '@/components/hospital/VoiceAssistant';
import SmartAmbulanceRouting from '@/components/hospital/SmartAmbulanceRouting';
import DrugInteractionChecker from '@/components/hospital/DrugInteractionChecker';
import SurgeryScheduler from '@/components/hospital/SurgeryScheduler';

type FeatureTab = 'voice' | 'ambulance' | 'drugs' | 'surgery';

export default function AdvancedFeaturesPage() {
  const [activeTab, setActiveTab] = useState<FeatureTab>('voice');

  const features = [
    {
      id: 'voice' as FeatureTab,
      name: '🎤 AI Voice Assistant',
      description: 'Voice-controlled hospital operations',
      icon: '🎤',
      status: 'Live'
    },
    {
      id: 'ambulance' as FeatureTab,
      name: '🚑 Smart Routing',
      description: 'Real-time ambulance optimization',
      icon: '🚑',
      status: 'Live'
    },
    {
      id: 'drugs' as FeatureTab,
      name: '💊 Drug Checker',
      description: 'AI-powered interaction analysis',
      icon: '💊',
      status: 'Live'
    },
    {
      id: 'surgery' as FeatureTab,
      name: '🏥 Surgery Scheduler',
      description: 'Predictive OR optimization',
      icon: '🏥',
      status: 'Live'
    }
  ];

  const renderFeatureContent = () => {
    switch (activeTab) {
      case 'voice':
        return <VoiceAssistant />;
      case 'ambulance':
        return <SmartAmbulanceRouting />;
      case 'drugs':
        return <DrugInteractionChecker />;
      case 'surgery':
        return <SurgeryScheduler />;
      default:
        return <VoiceAssistant />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            🚀 MediChain Advanced Features
          </h1>
          <p className="text-gray-600">
            Next-generation AI-powered healthcare tools for enhanced patient care and operational efficiency
          </p>
        </div>

        {/* Feature Navigation */}
        <div className="mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              {features.map((feature) => (
                <button
                  key={feature.id}
                  onClick={() => setActiveTab(feature.id)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                    activeTab === feature.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <span className="text-lg">{feature.icon}</span>
                    <span>{feature.name}</span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      feature.status === 'Live' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {feature.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{feature.description}</p>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Feature Content */}
        <div className="mb-8">
          {renderFeatureContent()}
        </div>

        {/* Feature Benefits */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-blue-500">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">⚡ Efficiency Boost</h3>
            <p className="text-gray-600 text-sm">
              Reduce manual tasks by 60% with AI automation and voice commands
            </p>
            <div className="mt-3 text-2xl font-bold text-blue-600">+60%</div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-500">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">🎯 Accuracy</h3>
            <p className="text-gray-600 text-sm">
              AI-powered drug interaction checking with 99.5% accuracy rate
            </p>
            <div className="mt-3 text-2xl font-bold text-green-600">99.5%</div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-yellow-500">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">⏱️ Response Time</h3>
            <p className="text-gray-600 text-sm">
              Smart ambulance routing reduces emergency response time
            </p>
            <div className="mt-3 text-2xl font-bold text-yellow-600">-25%</div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-purple-500">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">🏥 OR Utilization</h3>
            <p className="text-gray-600 text-sm">
              Predictive scheduling optimizes operating room usage
            </p>
            <div className="mt-3 text-2xl font-bold text-purple-600">+35%</div>
          </div>
        </div>

        {/* Integration Status */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">🔗 System Integration Status</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { system: 'Epic EHR', status: 'Connected', color: 'green' },
              { system: 'Laboratory Systems', status: 'Connected', color: 'green' },
              { system: 'Pharmacy Management', status: 'Connected', color: 'green' },
              { system: 'Radiology PACS', status: 'Connected', color: 'green' },
              { system: 'Billing System', status: 'Syncing', color: 'yellow' },
              { system: 'Insurance Portal', status: 'Connected', color: 'green' }
            ].map((integration, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="font-medium text-gray-900">{integration.system}</span>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  integration.color === 'green' 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {integration.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}