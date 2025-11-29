'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useWeb3 } from '@/context/Web3Context';
import { analyzeTrend, checkForAlerts, recognizePatterns, generateRecommendations } from '@/utils/healthAnalytics';
import type { HealthMetric as AnalyticsHealthMetric, HealthAlert, HealthPattern, HealthRecommendation } from '@/utils/healthAnalytics';

interface HealthMetric {
  name: string;
  value: number;
  unit: string;
  timestamp: Date;
  trend: 'up' | 'down' | 'stable';
  status: 'normal' | 'warning' | 'critical';
}

interface Prescription {
  id: string;
  patientAadhar: string;
  diagnosis: string;
  medicines: string;
  notes: string;
  timestamp: number;
  hospital: string;
  hospitalName: string;
}

interface Prediction {
  condition: string;
  probability: number;
  timeframe: string;
  preventionSteps: string[];
  confidence: number;
}

interface Recommendation {
  category: 'lifestyle' | 'nutrition' | 'medication' | 'activity';
  title: string;
  description: string;
  impact: number;
  evidence: string;
  difficulty: 'easy' | 'moderate' | 'challenging';
}

export default function DigitalTwinPage() {
  const router = useRouter();
  const { contract, account } = useWeb3();
  const [loading, setLoading] = useState(true);
  const [aadharNumber, setAadharNumber] = useState('');
  const [healthMetrics, setHealthMetrics] = useState<HealthMetric[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [selectedTimeframe, setSelectedTimeframe] = useState<'short' | 'medium' | 'long'>('medium');
  const [twinScore, setTwinScore] = useState(0);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [runningAnalysis, setRunningAnalysis] = useState(false);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [realHealthAlerts, setRealHealthAlerts] = useState<HealthAlert[]>([]);
  const [realHealthPatterns, setRealHealthPatterns] = useState<HealthPattern[]>([]);

  useEffect(() => {
    const storedAadhar = localStorage.getItem('aadharNumber');
    if (storedAadhar) {
      setAadharNumber(storedAadhar);
      loadRealData(storedAadhar);
    } else {
      router.push('/patient/login');
    }
  }, [router, contract]);

  // Load real data from blockchain
  const loadRealData = async (patientAadhar: string) => {
    if (!contract) {
      console.error('Contract not available');
      setLoading(false);
      return;
    }

    setLoading(true);
    
    try {
      const prescriptionsData = await contract.getPrescriptions(patientAadhar);
      console.log('Fetched prescriptions:', prescriptionsData);
      
      const formattedPrescriptions: Prescription[] = prescriptionsData.map((p: any) => ({
        id: p.id.toString(),
        patientAadhar: p.patientAadhar,
        diagnosis: p.diagnosis,
        medicines: p.medicines,
        notes: p.notes,
        timestamp: Number(p.timestamp),
        hospital: p.hospital,
        hospitalName: p.hospitalName || 'Unknown Hospital'
      }));
      
      setPrescriptions(formattedPrescriptions);
      
      // Convert prescriptions to health metrics for analysis
      const analyticsMetrics: AnalyticsHealthMetric[] = formattedPrescriptions.map(prescription => ({
        type: 'prescription',
        value: 1,
        timestamp: prescription.timestamp,
        notes: `Diagnosis: ${prescription.diagnosis}, Medicines: ${prescription.medicines}, Notes: ${prescription.notes}`,
        hospital: prescription.hospitalName
      }));
      
      // Generate real health insights
      const alerts = checkForAlerts(analyticsMetrics);
      const patterns = recognizePatterns(analyticsMetrics);
      
      setRealHealthAlerts(alerts);
      setRealHealthPatterns(patterns);
      
      // Generate health metrics from prescription data
      const healthMetrics = generateHealthMetricsFromPrescriptions(formattedPrescriptions);
      setHealthMetrics(healthMetrics);
      
      // Calculate health score based on real data
      const score = calculateHealthScore(formattedPrescriptions, alerts, patterns);
      setTwinScore(score);
      
    } catch (error) {
      console.error('Error loading real data:', error);
      setHealthMetrics([]);
      setTwinScore(50);
    }
    
    setLoading(false);
  };

  // Helper function to generate health metrics from prescription data
  const generateHealthMetricsFromPrescriptions = (prescriptions: Prescription[]): HealthMetric[] => {
    if (prescriptions.length === 0) {
      return [
        { name: 'Prescription Count', value: 0, unit: 'total', timestamp: new Date(), trend: 'stable', status: 'normal' },
        { name: 'Health Score', value: 100, unit: 'points', timestamp: new Date(), trend: 'stable', status: 'normal' }
      ];
    }
    
    const prescriptionCount = prescriptions.length;
    const recentPrescriptions = prescriptions.filter(p => {
      const prescriptionDate = new Date(p.timestamp * 1000);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - prescriptionDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 30;
    });
    
    return [
      {
        name: 'Total Prescriptions',
        value: prescriptionCount,
        unit: 'count',
        timestamp: new Date(),
        trend: prescriptionCount > 5 ? 'up' : 'stable',
        status: prescriptionCount > 10 ? 'warning' : 'normal'
      },
      {
        name: 'Recent Activity',
        value: recentPrescriptions.length,
        unit: 'last 30 days',
        timestamp: new Date(),
        trend: recentPrescriptions.length > 2 ? 'up' : 'stable',
        status: recentPrescriptions.length > 3 ? 'warning' : 'normal'
      }
    ];
  };
  
  // Calculate health score based on real data
  const calculateHealthScore = (prescriptions: Prescription[], alerts: HealthAlert[], patterns: HealthPattern[]): number => {
    let score = 100;
    
    if (prescriptions.length > 10) score -= 15;
    else if (prescriptions.length > 5) score -= 10;
    
    score -= alerts.length * 10;
    
    const highSignificancePatterns = patterns.filter(p => p.significance === 'HIGH');
    score -= highSignificancePatterns.length * 5;
    
    return Math.max(0, Math.min(100, score));
  };

  const runDigitalTwinAnalysis = () => {
    setRunningAnalysis(true);
    
    setTimeout(() => {
      const realPredictions = generatePredictionsFromRealData(prescriptions);
      const realRecommendations = generateRecommendationsFromRealData(prescriptions, realHealthAlerts);
      
      setPredictions(realPredictions);
      setRecommendations(realRecommendations);
      setAnalysisComplete(true);
      setRunningAnalysis(false);
    }, 3000);
  };
  
  // Generate predictions based on real prescription data
  const generatePredictionsFromRealData = (prescriptions: Prescription[]): Prediction[] => {
    if (prescriptions.length === 0) {
      return [{
        condition: 'General Health Maintenance',
        probability: 0.1,
        timeframe: 'ongoing',
        preventionSteps: ['Regular health check-ups', 'Maintain healthy lifestyle'],
        confidence: 0.9
      }];
    }
    
    const predictions: Prediction[] = [];
    
    if (prescriptions.length > 10) {
      predictions.push({
        condition: 'Medication-Related Complications',
        probability: 0.25,
        timeframe: '1-5 years',
        preventionSteps: ['Regular medication review', 'Monitor for drug interactions'],
        confidence: 0.75
      });
    }
    
    return predictions.length > 0 ? predictions : [{
      condition: 'General Health Decline',
      probability: 0.15,
      timeframe: '10-15 years',
      preventionSteps: ['Regular health screenings', 'Maintain active lifestyle'],
      confidence: 0.70
    }];
  };
  
  // Generate recommendations based on real data
  const generateRecommendationsFromRealData = (prescriptions: Prescription[], alerts: HealthAlert[]): Recommendation[] => {
    const recommendations: Recommendation[] = [];
    
    if (prescriptions.length > 5) {
      recommendations.push({
        category: 'medication',
        title: 'Medication Review',
        description: `Schedule a comprehensive medication review for your ${prescriptions.length} prescriptions.`,
        impact: 85,
        evidence: 'Based on your prescription history.',
        difficulty: 'easy'
      });
    }
    
    recommendations.push({
      category: 'activity',
      title: 'Regular Exercise',
      description: 'Incorporate 150 minutes of moderate exercise weekly.',
      impact: 70,
      evidence: 'Evidence-based recommendation.',
      difficulty: 'moderate'
    });
    
    return recommendations;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'normal': return 'text-green-600';
      case 'warning': return 'text-amber-600';
      case 'critical': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return '↑';
      case 'down': return '↓';
      case 'stable': return '→';
      default: return '-';
    }
  };

  const getTrendColor = (trend: string, status: string) => {
    if (status === 'normal') {
      return trend === 'up' ? 'text-green-600' : trend === 'down' ? 'text-red-600' : 'text-blue-600';
    }
    return getStatusColor(status);
  };

  const getImpactColor = (impact: number) => {
    if (impact >= 80) return 'text-green-600';
    if (impact >= 60) return 'text-blue-600';
    return 'text-gray-600';
  };

  const getProbabilityColor = (probability: number) => {
    if (probability < 0.2) return 'text-green-600';
    if (probability < 0.4) return 'text-amber-600';
    return 'text-red-600';
  };

  const filterPredictionsByTimeframe = () => {
    if (selectedTimeframe === 'short') {
      return predictions.filter(p => p.probability > 0.3);
    } else if (selectedTimeframe === 'long') {
      return predictions;
    } else {
      return predictions.filter(p => p.probability > 0.15);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="p-8 bg-white rounded-lg shadow-md">
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <h2 className="mt-4 text-xl font-semibold text-gray-700">Loading your Digital Health Twin...</h2>
            <p className="mt-2 text-gray-500">Fetching your health data from blockchain...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white py-8 px-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold">Your Digital Health Twin</h1>
          <p className="mt-2 text-blue-100">AI-powered health simulation using real blockchain data</p>
        </div>
      </div>

      {/* Main content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Health Twin Score */}
        <div className="bg-white rounded-xl shadow-md overflow-hidden mb-8">
          <div className="md:flex">
            <div className="p-8 md:w-1/3 bg-gradient-to-br from-blue-50 to-indigo-50 flex flex-col items-center justify-center">
              <div className="relative">
                <svg className="w-48 h-48" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="45" fill="none" stroke="#e5e7eb" strokeWidth="8" />
                  <circle
                    cx="50" cy="50" r="45" fill="none"
                    stroke={twinScore > 80 ? '#10B981' : twinScore > 60 ? '#3B82F6' : twinScore > 40 ? '#F59E0B' : '#EF4444'}
                    strokeWidth="8" strokeDasharray="283"
                    strokeDashoffset={283 - (283 * twinScore) / 100}
                    strokeLinecap="round" transform="rotate(-90 50 50)"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-5xl font-bold text-gray-800">{twinScore}</span>
                  <span className="text-gray-500">Health Score</span>
                </div>
              </div>
              <p className="mt-4 text-center text-gray-600 max-w-xs">
                Based on your real prescription history from the blockchain.
              </p>
            </div>
            <div className="p-8 md:w-2/3">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Digital Twin Analysis</h2>
              <p className="text-gray-600 mb-6">
                Your Digital Health Twin analyzes real data from blockchain health records to predict risks and provide personalized recommendations.
              </p>
              
              {!analysisComplete ? (
                <button
                  onClick={runDigitalTwinAnalysis}
                  disabled={runningAnalysis}
                  className={`px-6 py-3 rounded-lg shadow-md text-white font-medium ${runningAnalysis ? 'bg-blue-400' : 'bg-blue-600 hover:bg-blue-700'} transition-colors`}
                >
                  {runningAnalysis ? (
                    <>
                      <span className="inline-block mr-2 w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      Running AI Analysis...
                    </>
                  ) : (
                    'Run Comprehensive Analysis'
                  )}
                </button>
              ) : (
                <div className="flex flex-col sm:flex-row gap-4">
                  <button onClick={() => setSelectedTimeframe('short')} className={`px-4 py-2 rounded-lg ${selectedTimeframe === 'short' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-800'}`}>Short-term</button>
                  <button onClick={() => setSelectedTimeframe('medium')} className={`px-4 py-2 rounded-lg ${selectedTimeframe === 'medium' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-800'}`}>Medium-term</button>
                  <button onClick={() => setSelectedTimeframe('long')} className={`px-4 py-2 rounded-lg ${selectedTimeframe === 'long' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-800'}`}>Long-term</button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Health Metrics */}
          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-800">Health Metrics</h2>
              <p className="text-sm text-gray-600 mt-1">Based on blockchain prescription data</p>
            </div>
            <div className="p-6">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead>
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Metric</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Value</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {healthMetrics.map((metric, index) => (
                      <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-4 py-3 text-sm text-gray-900">{metric.name}</td>
                        <td className="px-4 py-3 text-sm text-right font-medium">{metric.value} {metric.unit}</td>
                        <td className="px-4 py-3 text-sm text-right">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${metric.status === 'normal' ? 'bg-green-100 text-green-800' : metric.status === 'warning' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'}`}>
                            {metric.status.charAt(0).toUpperCase() + metric.status.slice(1)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Health Predictions */}
          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-800">Health Risk Predictions</h2>
            </div>
            <div className="p-6">
              {!analysisComplete ? (
                <div className="text-center py-8">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Run Analysis to See Predictions</h3>
                  <p className="text-gray-500">Click the button above to generate AI-powered health predictions.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {filterPredictionsByTimeframe().map((prediction, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start">
                        <h3 className="text-lg font-medium text-gray-900">{prediction.condition}</h3>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getProbabilityColor(prediction.probability)}`}>
                          {(prediction.probability * 100).toFixed(1)}% Risk
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-gray-500">Timeframe: {prediction.timeframe}</p>
                      <div className="mt-3">
                        <h4 className="text-sm font-medium text-gray-700">Prevention Steps:</h4>
                        <ul className="mt-1 text-sm text-gray-600 list-disc list-inside space-y-1">
                          {prediction.preventionSteps.map((step, stepIndex) => (
                            <li key={stepIndex}>{step}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Prescription History */}
        {prescriptions.length > 0 && (
          <div className="mt-8 bg-white rounded-xl shadow-md overflow-hidden">
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-800">Prescription History</h2>
              <p className="text-sm text-gray-600 mt-1">Recent medical prescriptions from blockchain</p>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {prescriptions.slice(0, 5).map((prescription, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-medium text-gray-900">{prescription.diagnosis}</h3>
                      <span className="text-xs text-gray-500">
                        {new Date(prescription.timestamp * 1000).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">
                      <strong>Medicines:</strong> {prescription.medicines}
                    </p>
                    <p className="text-sm text-gray-600 mb-2">
                      <strong>Notes:</strong> {prescription.notes}
                    </p>
                    <p className="text-xs text-gray-500">
                      <strong>Hospital:</strong> {prescription.hospitalName}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Recommendations */}
        {analysisComplete && (
          <div className="mt-8 bg-white rounded-xl shadow-md overflow-hidden">
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-800">Personalized Recommendations</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {recommendations.map((recommendation, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-5">
                    <h3 className="text-md font-medium text-gray-900 mb-2">{recommendation.title}</h3>
                    <p className="text-sm text-gray-600 mb-3">{recommendation.description}</p>
                    <div className="flex justify-between items-center">
                      <span className={`text-sm font-medium ${getImpactColor(recommendation.impact)}`}>
                        Impact: {recommendation.impact}%
                      </span>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${recommendation.difficulty === 'easy' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}`}>
                        {recommendation.difficulty}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Disclaimer */}
        <div className="mt-8 bg-blue-50 rounded-lg p-4 text-sm text-blue-800">
          <p><strong>Disclaimer:</strong> The Digital Health Twin provides predictions based on available data and AI analysis. It is not a substitute for professional medical advice. Always consult healthcare providers for medical concerns.</p>
        </div>
      </div>
    </div>
  );
}