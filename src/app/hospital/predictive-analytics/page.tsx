'use client';

import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  FaChartLine, 
  FaExclamationTriangle, 
  FaBoxes, 
  FaComments, 
  FaBolt, 
  FaChartArea 
} from 'react-icons/fa';
import EnterpriseTaskManagement from './enterprise-tasks';

// Lazy load heavy components
import { 
  LazyPredictionDashboard,
  LazyDiseaseSpikeAlerts,
  LazyResourceRecommendations,
  LazyAIAgentChat,
  LazyAgenticTaskPanel
} from '@/lib/utils/lazyLoad';

export default function PredictiveAnalyticsPage() {
  const [activeTab, setActiveTab] = useState('predictions');
  
  // Sample hospital ID (in production, get from auth)
  const hospitalId = 'hospital_demo_001';



  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <FaChartArea className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">Predictive Analytics</h1>
          </div>
          <p className="text-gray-600">
            AI-powered predictions and recommendations for proactive healthcare management
          </p>
        </div>

        {/* Tabs Navigation */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 bg-white rounded-lg shadow p-1">
            <TabsTrigger 
              value="predictions" 
              className="flex items-center gap-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white"
            >
              <FaChartLine className="w-4 h-4" />
              <span className="hidden sm:inline">Predictions</span>
            </TabsTrigger>
            <TabsTrigger 
              value="alerts"
              className="flex items-center gap-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white"
            >
              <FaExclamationTriangle className="w-4 h-4" />
              <span className="hidden sm:inline">Alerts</span>
            </TabsTrigger>
            <TabsTrigger 
              value="recommendations"
              className="flex items-center gap-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white"
            >
              <FaBoxes className="w-4 h-4" />
              <span className="hidden sm:inline">Resources</span>
            </TabsTrigger>
            <TabsTrigger 
              value="ai-chat"
              className="flex items-center gap-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white"
            >
              <FaComments className="w-4 h-4" />
              <span className="hidden sm:inline">AI Chat</span>
            </TabsTrigger>
            <TabsTrigger 
              value="tasks"
              className="flex items-center gap-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white"
            >
              <FaBolt className="w-4 h-4" />
              <span className="hidden sm:inline">Tasks</span>
            </TabsTrigger>
          </TabsList>

          {/* Prediction Dashboard */}
          <TabsContent value="predictions" className="space-y-4">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">7-Day Patient Load Forecast</h2>
              <p className="text-gray-600 mb-4">
                View predicted patient loads, risk scores, and department breakdowns
              </p>
              <LazyPredictionDashboard hospitalId={hospitalId} />
            </div>
          </TabsContent>

          {/* Disease Spike Alerts */}
          <TabsContent value="alerts" className="space-y-4">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Disease Spike Alerts</h2>
              <p className="text-gray-600 mb-4">
                Monitor predicted disease outbreaks and contributing factors
              </p>
              <LazyDiseaseSpikeAlerts alerts={[
                {
                  id: 'aqi-alert-001',
                  diseaseType: 'Respiratory Conditions',
                  severity: 'HIGH',
                  predictedIncrease: 25,
                  timeframe: 'Next 48 hours',
                  affectedAreas: ['Mumbai Metropolitan', 'Thane', 'Navi Mumbai'],
                  confidenceScore: 85,
                  contributingFactors: [
                    { name: 'Industrial emissions', impact: 'High', description: 'Heavy industrial activity increasing PM2.5 levels' },
                    { name: 'Vehicle pollution', impact: 'High', description: 'Traffic congestion contributing to NOx emissions' },
                    { name: 'Construction dust', impact: 'Medium', description: 'Multiple construction sites adding particulate matter' },
                    { name: 'Weather conditions', impact: 'Medium', description: 'Low wind speed preventing pollutant dispersal' }
                  ],
                  historicalComparison: {
                    averageValue: 18,
                    period: 'Last 3 years during similar AQI levels',
                    trend: 'increasing',
                    seasonality: 'Winter pollution peak season',
                    confidence: 78
                  },
                  createdAt: new Date(),
                  expiresAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
                },
                {
                  id: 'dengue-alert-002',
                  diseaseType: 'Dengue Fever',
                  severity: 'CRITICAL',
                  predictedIncrease: 40,
                  timeframe: 'Next 5-7 days',
                  affectedAreas: ['Dharavi', 'Kurla', 'Sion', 'Chembur'],
                  confidenceScore: 92,
                  contributingFactors: [
                    { name: 'Heavy rainfall', impact: 'High', description: 'Monsoon creating breeding grounds for Aedes mosquitoes' },
                    { name: 'Poor drainage', impact: 'High', description: 'Stagnant water in low-lying areas' },
                    { name: 'High humidity', impact: 'Medium', description: 'Optimal conditions for mosquito reproduction' },
                    { name: 'Population density', impact: 'High', description: 'Dense population facilitating rapid transmission' }
                  ],
                  historicalComparison: {
                    averageValue: 28,
                    period: 'Monsoon seasons 2020-2023',
                    trend: 'increasing',
                    seasonality: 'Monsoon peak transmission period',
                    confidence: 88
                  },
                  createdAt: new Date(),
                  expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                },
                {
                  id: 'heatwave-alert-003',
                  diseaseType: 'Heat-related Illness',
                  severity: 'MEDIUM',
                  predictedIncrease: 30,
                  timeframe: 'Next 3-4 days',
                  affectedAreas: ['Central Mumbai', 'Western Suburbs', 'Eastern Suburbs'],
                  confidenceScore: 76,
                  contributingFactors: [
                    { name: 'High temperature', impact: 'High', description: 'Temperature expected to reach 42°C' },
                    { name: 'Urban heat island', impact: 'Medium', description: 'Concrete structures amplifying heat' },
                    { name: 'Low wind speed', impact: 'Medium', description: 'Reduced natural cooling effect' },
                    { name: 'High humidity', impact: 'Medium', description: 'Reduced evaporative cooling efficiency' }
                  ],
                  historicalComparison: {
                    averageValue: 22,
                    period: 'Summer months 2020-2023',
                    trend: 'stable',
                    seasonality: 'Pre-monsoon heat wave season',
                    confidence: 71
                  },
                  createdAt: new Date(),
                  expiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)
                }
              ]} />
            </div>
          </TabsContent>

          {/* Resource Recommendations */}
          <TabsContent value="recommendations" className="space-y-4">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Resource Recommendations</h2>
              <p className="text-gray-600 mb-4">
                AI-generated recommendations for staffing, supplies, and bed allocation
              </p>
              <LazyResourceRecommendations recommendations={[
                {
                  id: 'staff-rec-001',
                  category: 'staffing',
                  priority: 'HIGH',
                  justification: 'AQI levels at 185 historically correlate with 20-30% increase in respiratory admissions. Emergency department needs additional capacity to handle predicted surge.',
                  estimatedCost: 45000,
                  validUntil: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
                  recommendations: [
                    {
                      action: 'Contact on-call respiratory specialists',
                      quantity: 4,
                      priority: 'immediate',
                      estimatedCost: 15000,
                      timeframe: '2 hours'
                    },
                    {
                      action: 'Schedule additional nursing staff',
                      quantity: 8,
                      priority: 'immediate',
                      estimatedCost: 25000,
                      timeframe: '24 hours'
                    },
                    {
                      action: 'Prepare additional oxygen supply stations',
                      quantity: 6,
                      priority: 'high',
                      estimatedCost: 5000,
                      timeframe: '12 hours'
                    }
                  ]
                },
                {
                  id: 'supply-rec-002',
                  category: 'supplies',
                  priority: 'CRITICAL',
                  justification: 'Monsoon conditions and historical patterns indicate critical dengue surge incoming. Current stock insufficient for predicted 40% increase in cases.',
                  estimatedCost: 125000,
                  validUntil: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
                  recommendations: [
                    {
                      action: 'Order platelet concentrates',
                      quantity: 100,
                      priority: 'critical',
                      estimatedCost: 50000,
                      timeframe: '24 hours'
                    },
                    {
                      action: 'Stock IV fluids and electrolyte solutions',
                      quantity: 200,
                      priority: 'critical',
                      estimatedCost: 35000,
                      timeframe: '48 hours'
                    },
                    {
                      action: 'Rapid dengue testing kits',
                      quantity: 500,
                      priority: 'high',
                      estimatedCost: 40000,
                      timeframe: '72 hours'
                    }
                  ]
                },
                {
                  id: 'bed-rec-003',
                  category: 'bed_allocation',
                  priority: 'MEDIUM',
                  justification: 'Combined respiratory and dengue surge may overwhelm current ICU capacity. Proactive bed conversion ensures adequate critical care availability.',
                  estimatedCost: 85000,
                  validUntil: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
                  recommendations: [
                    {
                      action: 'Convert general ward beds to ICU-capable',
                      quantity: 4,
                      priority: 'high',
                      estimatedCost: 60000,
                      timeframe: '48 hours'
                    },
                    {
                      action: 'Install additional ventilators',
                      quantity: 2,
                      priority: 'high',
                      estimatedCost: 20000,
                      timeframe: '24 hours'
                    },
                    {
                      action: 'Schedule ICU-trained nurses',
                      quantity: 6,
                      priority: 'medium',
                      estimatedCost: 5000,
                      timeframe: '72 hours'
                    }
                  ]
                },
                {
                  id: 'equipment-rec-004',
                  category: 'equipment',
                  priority: 'HIGH',
                  justification: 'High AQI levels pose additional risk to hospitalized patients with respiratory conditions. Air purification systems will protect vulnerable patients.',
                  estimatedCost: 180000,
                  validUntil: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
                  recommendations: [
                    {
                      action: 'Install HEPA air purifiers in patient wards',
                      quantity: 12,
                      priority: 'immediate',
                      estimatedCost: 120000,
                      timeframe: '12 hours'
                    },
                    {
                      action: 'Set up air purifiers in waiting areas',
                      quantity: 8,
                      priority: 'high',
                      estimatedCost: 40000,
                      timeframe: '24 hours'
                    },
                    {
                      action: 'Implement air quality monitoring system',
                      quantity: 1,
                      priority: 'medium',
                      estimatedCost: 20000,
                      timeframe: '48 hours'
                    }
                  ]
                }
              ]} />
            </div>
          </TabsContent>

          {/* AI Chat Agent */}
          <TabsContent value="ai-chat" className="space-y-4">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">AI Healthcare Assistant</h2>
              <p className="text-gray-600 mb-4">
                Ask questions about predictions, trends, and get actionable insights
              </p>
              <LazyAIAgentChat hospitalId={hospitalId} />
            </div>
          </TabsContent>

          {/* Agentic Tasks */}
          <TabsContent value="tasks" className="space-y-4">
            <EnterpriseTaskManagement />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
