'use client';

import { useState, useEffect } from 'react';

interface PublicHealthData {
  realTimeMetrics: {
    activeCases: number;
    newCasesToday: number;
    contactsTraced: number;
    testingCapacity: number;
    vaccinationProgress: number;
  };
  alertSystem: {
    currentAlertLevel: 'green' | 'yellow' | 'orange' | 'red';
    activeAlerts: any[];
    predictiveAlerts: any[];
  };
  crossBorderData: {
    originStateReporting: { [key: string]: any };
    dataSharing: { lastSync: string; dataIntegrity: number };
  };
}

export default function PublicHealthDashboard() {
  const [dashboardData, setDashboardData] = useState<PublicHealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'surveillance' | 'interventions'>('overview');

  useEffect(() => {
    // Mock data for demonstration
    setDashboardData({
      realTimeMetrics: {
        activeCases: 27,
        newCasesToday: 3,
        contactsTraced: 156,
        testingCapacity: 2500,
        vaccinationProgress: 78
      },
      alertSystem: {
        currentAlertLevel: 'yellow',
        activeAlerts: [
          {
            diseaseType: 'Dengue Fever',
            location: { name: 'Ernakulam Construction Sites' },
            caseCount: 12,
            severity: 'medium',
            estimatedRisk: 65,
            responsibleAuthority: 'Kerala Health Department'
          }
        ],
        predictiveAlerts: []
      },
      crossBorderData: {
        originStateReporting: {
          'Jharkhand': { activeCases: 8, returnMigrants: 23, healthStatus: 'good' },
          'Bihar': { activeCases: 5, returnMigrants: 18, healthStatus: 'good' },
          'Odisha': { activeCases: 12, returnMigrants: 31, healthStatus: 'concerning' }
        },
        dataSharing: {
          lastSync: new Date().toISOString(),
          dataIntegrity: 96
        }
      }
    });
    setLoading(false);
  }, []);

  const getAlertLevelStyle = (level: string) => {
    switch (level) {
      case 'red': return 'bg-red-500 text-white border-red-600';
      case 'orange': return 'bg-orange-500 text-white border-orange-600';
      case 'yellow': return 'bg-yellow-500 text-black border-yellow-600';
      default: return 'bg-green-500 text-white border-green-600';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading Public Health Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Kerala Public Health Command Center</h1>
              <p className="text-gray-600 mt-1">Migrant Health Surveillance & Response System</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className={`px-4 py-2 rounded-lg border-2 ${getAlertLevelStyle(dashboardData!.alertSystem.currentAlertLevel)}`}>
                <div className="text-sm font-medium">ALERT LEVEL</div>
                <div className="text-lg font-bold">{dashboardData!.alertSystem.currentAlertLevel.toUpperCase()}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'overview', name: 'Situation Overview', icon: '🌍' },
              { id: 'surveillance', name: 'Disease Surveillance', icon: '🔬' },
              { id: 'interventions', name: 'Active Interventions', icon: '🚑' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-3 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.name}
              </button>
            ))}
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Critical Metrics Dashboard */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-red-500">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                      <span className="text-red-600 text-xl">🏥</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Active Cases</p>
                    <p className="text-2xl font-bold text-gray-900">{dashboardData!.realTimeMetrics.activeCases}</p>
                    <p className="text-sm text-red-600">+{dashboardData!.realTimeMetrics.newCasesToday} today</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-blue-500">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 text-xl">🔗</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Contacts Traced</p>
                    <p className="text-2xl font-bold text-gray-900">{dashboardData!.realTimeMetrics.contactsTraced}</p>
                    <p className="text-sm text-blue-600">94% completion</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-green-500">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                      <span className="text-green-600 text-xl">💉</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Vaccination Rate</p>
                    <p className="text-2xl font-bold text-gray-900">{dashboardData!.realTimeMetrics.vaccinationProgress}%</p>
                    <p className="text-sm text-green-600">Target: 85%</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-purple-500">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                      <span className="text-purple-600 text-xl">🧪</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Testing Capacity</p>
                    <p className="text-2xl font-bold text-gray-900">{dashboardData!.realTimeMetrics.testingCapacity}</p>
                    <p className="text-sm text-purple-600">per day</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-yellow-500">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                      <span className="text-yellow-600 text-xl">⚡</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Response Time</p>
                    <p className="text-2xl font-bold text-gray-900">18min</p>
                    <p className="text-sm text-yellow-600">avg detection</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Active Alerts Section */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">🚨 Active Health Alerts</h2>
              {dashboardData!.alertSystem.activeAlerts.length > 0 ? (
                <div className="space-y-4">
                  {dashboardData!.alertSystem.activeAlerts.map((alert, index) => (
                    <div key={index} className="border border-red-200 rounded-lg p-4 bg-red-50">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <h3 className="font-semibold text-red-900">{alert.diseaseType}</h3>
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-orange-500 text-white">
                              {alert.severity.toUpperCase()}
                            </span>
                          </div>
                          <p className="text-sm text-red-700 mt-1">{alert.location.name}</p>
                        </div>
                        <div className="text-right ml-4">
                          <div className="text-lg font-bold text-red-900">{alert.caseCount}</div>
                          <div className="text-xs text-red-600">confirmed cases</div>
                          <div className="text-xs text-gray-500 mt-1">Risk: {alert.estimatedRisk}%</div>
                        </div>
                      </div>
                      <div className="mt-3 pt-3 border-t border-red-200">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-gray-600">Response Authority:</span>
                          <span className="text-sm text-gray-900">{alert.responsibleAuthority}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-green-500 text-4xl mb-2">✅</div>
                  <p className="text-gray-600">No active health alerts</p>
                </div>
              )}
            </div>

            {/* Cross-Border Health Status */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">🌐 Cross-Border Health Intelligence</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {Object.entries(dashboardData!.crossBorderData.originStateReporting).map(([state, data]) => (
                  <div key={state} className="border border-gray-200 rounded-lg p-4">
                    <h3 className="font-semibold text-gray-900">{state}</h3>
                    <div className="mt-2 space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Active Cases:</span>
                        <span className="font-medium">{data.activeCases}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Return Migrants:</span>
                        <span className="font-medium">{data.returnMigrants}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Health Status:</span>
                        <span className={`font-medium ${
                          data.healthStatus === 'concerning' ? 'text-yellow-600' : 'text-green-600'
                        }`}>
                          {data.healthStatus.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Disease Surveillance Tab */}
        {activeTab === 'surveillance' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">🔬 Advanced Disease Surveillance</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-blue-50 rounded-lg p-4">
                  <h3 className="font-semibold text-blue-900 mb-3">Early Warning Systems</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Symptom Pattern Detection:</span>
                      <span className="text-green-600 font-medium">Active</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Anomaly Detection:</span>
                      <span className="text-yellow-600 font-medium">1 Alert</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Environmental Monitoring:</span>
                      <span className="text-green-600 font-medium">Optimal</span>
                    </div>
                  </div>
                </div>

                <div className="bg-purple-50 rounded-lg p-4">
                  <h3 className="font-semibold text-purple-900 mb-3">AI Model Performance</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Prediction Accuracy:</span>
                      <span className="text-green-600 font-medium">94.2%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Response Time:</span>
                      <span className="text-green-600 font-medium">&lt; 15 min</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Model Status:</span>
                      <span className="text-green-600 font-medium">Optimal</span>
                    </div>
                  </div>
                </div>

                <div className="bg-green-50 rounded-lg p-4">
                  <h3 className="font-semibold text-green-900 mb-3">Surveillance Coverage</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Population Coverage:</span>
                      <span className="text-green-600 font-medium">98.7%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Data Timeliness:</span>
                      <span className="text-green-600 font-medium">Real-time</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Quality Score:</span>
                      <span className="text-green-600 font-medium">92/100</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Disease-Specific Surveillance</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Disease</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Active Cases</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trend</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Risk Level</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    <tr>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">Dengue Fever</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">12</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">↗ +3</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 text-xs font-medium bg-orange-100 text-orange-800 rounded-full">MEDIUM</span>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">Malaria</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">3</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">→ 0</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">LOW</span>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">Typhoid</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">1</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">↘ -2</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">LOW</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Interventions Tab */}
        {activeTab === 'interventions' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">🚑 Active Health Interventions</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-semibold text-gray-900">Vector Control Program</h3>
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">ACTIVE</span>
                  </div>
                  <div className="text-sm space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Type:</span>
                      <span className="font-medium">Sanitation</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Target:</span>
                      <span className="font-medium">High-risk areas</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Effectiveness:</span>
                      <span className="font-medium text-green-600">87%</span>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="h-2 rounded-full bg-green-500" style={{width: '87%'}}></div>
                    </div>
                  </div>
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-semibold text-gray-900">Health Education Campaign</h3>
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">ACTIVE</span>
                  </div>
                  <div className="text-sm space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Type:</span>
                      <span className="font-medium">Education</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Target:</span>
                      <span className="font-medium">Migrant workers</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Effectiveness:</span>
                      <span className="font-medium text-green-600">92%</span>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="h-2 rounded-full bg-green-500" style={{width: '92%'}}></div>
                    </div>
                  </div>
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-semibold text-gray-900">Mass Screening Drive</h3>
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">PLANNED</span>
                  </div>
                  <div className="text-sm space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Type:</span>
                      <span className="font-medium">Screening</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Target:</span>
                      <span className="font-medium">Construction sites</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Start Date:</span>
                      <span className="font-medium">Next week</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">SDG Progress Tracking</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center p-4 border border-blue-200 rounded-lg">
                  <div className="text-xl font-bold text-blue-600 mb-2">SDG 3</div>
                  <div className="text-sm text-gray-600 mb-2">Good Health & Well-being</div>
                  <div className="text-2xl font-bold text-green-600">78%</div>
                  <div className="text-xs text-gray-500">Progress Score</div>
                </div>
                <div className="text-center p-4 border border-purple-200 rounded-lg">
                  <div className="text-xl font-bold text-purple-600 mb-2">SDG 10</div>
                  <div className="text-sm text-gray-600 mb-2">Reduced Inequalities</div>
                  <div className="text-2xl font-bold text-green-600">84%</div>
                  <div className="text-xs text-gray-500">Progress Score</div>
                </div>
                <div className="text-center p-4 border border-green-200 rounded-lg">
                  <div className="text-xl font-bold text-green-600 mb-2">SDG 11</div>
                  <div className="text-sm text-gray-600 mb-2">Sustainable Cities</div>
                  <div className="text-2xl font-bold text-yellow-600">65%</div>
                  <div className="text-xs text-gray-500">Progress Score</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}