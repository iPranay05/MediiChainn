// Hospital Portal - Prediction Dashboard Component
'use client';

import React from 'react';
import { 
  ChartBarIcon, 
  ExclamationTriangleIcon, 
  ClockIcon,
  ArrowTrendingUpIcon as TrendingUpIcon,
  ArrowTrendingDownIcon as TrendingDownIcon,
  ArrowPathIcon,
  WifiIcon
} from '@heroicons/react/24/outline';
import { DailyPrediction, DepartmentPrediction } from '@/types/predictions';
import { usePredictionUpdates } from '@/hooks/usePredictionUpdates';

interface PredictionDashboardProps {
  hospitalId: string;
  className?: string;
  updateInterval?: number; // in milliseconds
}

export default function PredictionDashboard({ 
  hospitalId, 
  className = '',
  updateInterval = 2 * 60 * 60 * 1000 // 2 hours default
}: PredictionDashboardProps) {
  // Use real-time updates hook
  const { data, loading, error, lastUpdated, refresh, isStale } = usePredictionUpdates({
    hospitalId,
    updateInterval,
    enabled: true
  });

  // Get risk level color
  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'Low': return 'text-green-600 bg-green-50 border-green-200';
      case 'Medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'High': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'Critical': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  // Get risk level icon
  const getRiskIcon = (riskLevel: string) => {
    switch (riskLevel) {
      case 'Low': return <TrendingDownIcon className="h-5 w-5" />;
      case 'Medium': return <ChartBarIcon className="h-5 w-5" />;
      case 'High': return <TrendingUpIcon className="h-5 w-5" />;
      case 'Critical': return <ExclamationTriangleIcon className="h-5 w-5" />;
      default: return <ChartBarIcon className="h-5 w-5" />;
    }
  };

  // Calculate utilization percentage
  const getUtilizationPercentage = (predicted: number, capacity: number) => {
    return Math.round((predicted / capacity) * 100);
  };

  // Format date for display
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    }).format(date);
  };

  // Format time for last updated
  const formatLastUpdated = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).format(date);
  };

  if (loading) {
    return (
      <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-6 ${className}`}>
        <div className="animate-pulse">
          <div className="flex items-center justify-between mb-6">
            <div className="h-6 bg-gray-200 rounded w-48"></div>
            <div className="h-4 bg-gray-200 rounded w-32"></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
          <div className="h-64 bg-gray-200 rounded mb-6"></div>
          <div className="h-48 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-6 ${className}`}>
        <div className="text-center py-8">
          <ExclamationTriangleIcon className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Predictions</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={refresh}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <ArrowPathIcon className="h-4 w-4 mr-2" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-6 ${className}`}>
        <div className="text-center py-8">
          <ChartBarIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Prediction Data</h3>
          <p className="text-gray-600">No prediction data available for this hospital.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 ${className}`}>
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">7-Day Patient Load Forecast</h2>
            <p className="text-sm text-gray-600 mt-1">
              Predictive analytics for hospital capacity planning
            </p>
          </div>
          <div className="flex items-center space-x-4">
            {/* Real-time status indicator */}
            <div className="flex items-center text-sm">
              <div className={`h-2 w-2 rounded-full mr-2 ${isStale ? 'bg-yellow-400' : 'bg-green-400'}`}></div>
              <WifiIcon className="h-4 w-4 mr-1 text-gray-400" />
              <span className="text-gray-500">
                {isStale ? 'Updating...' : 'Live'}
              </span>
            </div>
            
            <div className="flex items-center text-sm text-gray-500">
              <ClockIcon className="h-4 w-4 mr-1" />
              Last updated: {lastUpdated ? formatLastUpdated(lastUpdated) : formatLastUpdated(data.lastUpdated)}
            </div>
            
            {/* Manual refresh button */}
            <button
              onClick={refresh}
              disabled={loading}
              className="inline-flex items-center px-2 py-1 border border-gray-300 text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
            >
              <ArrowPathIcon className={`h-3 w-3 mr-1 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="p-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {/* Today's Prediction */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">Today's Forecast</p>
                <p className="text-2xl font-bold text-blue-900">
                  {data.predictions[0]?.predictedPatients || 0}
                </p>
                <p className="text-xs text-blue-600">
                  {getUtilizationPercentage(
                    data.predictions[0]?.predictedPatients || 0,
                    data.predictions[0]?.capacity || 1
                  )}% capacity
                </p>
              </div>
              <ChartBarIcon className="h-8 w-8 text-blue-600" />
            </div>
          </div>

          {/* Peak Day */}
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-orange-600">Peak Day</p>
                <p className="text-2xl font-bold text-orange-900">
                  {Math.max(...data.predictions.map(p => p.predictedPatients))}
                </p>
                <p className="text-xs text-orange-600">
                  {formatDate(
                    data.predictions.find(p => 
                      p.predictedPatients === Math.max(...data.predictions.map(pred => pred.predictedPatients))
                    )?.date || new Date()
                  )}
                </p>
              </div>
              <TrendingUpIcon className="h-8 w-8 text-orange-600" />
            </div>
          </div>

          {/* Average Daily Load */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-600">7-Day Average</p>
                <p className="text-2xl font-bold text-green-900">
                  {Math.round(
                    data.predictions.reduce((sum, p) => sum + p.predictedPatients, 0) / 
                    data.predictions.length
                  )}
                </p>
                <p className="text-xs text-green-600">patients/day</p>
              </div>
              <ChartBarIcon className="h-8 w-8 text-green-600" />
            </div>
          </div>

          {/* Prediction Accuracy */}
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-purple-600">Model Accuracy</p>
                <p className="text-2xl font-bold text-purple-900">{data.accuracy}%</p>
                <p className="text-xs text-purple-600">last 30 days</p>
              </div>
              <div className="h-8 w-8 rounded-full bg-purple-600 flex items-center justify-center">
                <span className="text-white text-xs font-bold">AI</span>
              </div>
            </div>
          </div>
        </div>

        {/* 7-Day Forecast Chart */}
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">7-Day Patient Load Forecast</h3>
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="grid grid-cols-7 gap-2">
              {data.predictions.map((prediction, index) => {
                const utilizationRate = getUtilizationPercentage(
                  prediction.predictedPatients,
                  prediction.capacity
                );
                const height = Math.max(20, (utilizationRate / 100) * 200);
                
                return (
                  <div key={index} className="text-center group relative">
                    <div className="mb-2">
                      <div 
                        className={`mx-auto rounded-t ${getRiskColor(prediction.riskLevel)} border-2 cursor-pointer hover:opacity-80 transition-opacity`}
                        style={{ height: `${height}px`, width: '40px' }}
                        title={prediction.reason || 'Click for details'}
                      ></div>
                      <div className="text-xs font-medium text-gray-700 mt-1">
                        {prediction.predictedPatients}
                      </div>
                    </div>
                    <div className="text-xs text-gray-600">
                      {formatDate(prediction.date)}
                    </div>
                    <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium mt-1 ${getRiskColor(prediction.riskLevel)}`}>
                      {getRiskIcon(prediction.riskLevel)}
                      <span className="ml-1">{prediction.riskLevel}</span>
                    </div>
                    
                    {/* Tooltip with reason */}
                    {prediction.reason && (
                      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 hidden group-hover:block z-10 w-48">
                        <div className="bg-gray-900 text-white text-xs rounded-lg p-3 shadow-lg">
                          <div className="font-semibold mb-1">Why this prediction?</div>
                          <div className="text-gray-300">{prediction.reason}</div>
                          {prediction.factors && prediction.factors.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-gray-700">
                              <div className="font-semibold mb-1">Key Factors:</div>
                              {prediction.factors.slice(0, 3).map((factor, idx) => (
                                <div key={idx} className="text-gray-300 text-xs">
                                  • {factor.name} ({Math.round(factor.weight * 100)}%)
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-1">
                            <div className="border-8 border-transparent border-t-gray-900"></div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-4 text-xs text-gray-500 text-center">
              Bar height represents capacity utilization percentage • Hover over bars for prediction details
            </div>
          </div>
        </div>

        {/* Prediction Insights - Why these numbers? */}
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Prediction Insights</h3>
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="divide-y divide-gray-200">
              {data.predictions.slice(0, 3).map((prediction, index) => (
                <details key={index} className="group">
                  <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 transition-colors">
                    <div className="flex items-center space-x-4">
                      <div className={`w-12 h-12 rounded-lg ${getRiskColor(prediction.riskLevel)} flex items-center justify-center font-bold text-lg`}>
                        {prediction.predictedPatients}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">{formatDate(prediction.date)}</div>
                        <div className="text-sm text-gray-600">
                          {prediction.reason || 'Predicted patient load based on multiple factors'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRiskColor(prediction.riskLevel)}`}>
                        {prediction.riskLevel}
                      </span>
                      <svg className="w-5 h-5 text-gray-400 group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </summary>
                  
                  <div className="px-4 pb-4 bg-gray-50">
                    {prediction.factors && prediction.factors.length > 0 ? (
                      <div className="space-y-3">
                        <div className="text-sm font-medium text-gray-700 mb-2">Contributing Factors:</div>
                        {prediction.factors.map((factor, idx) => (
                          <div key={idx} className="bg-white rounded-lg p-3 border border-gray-200">
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex-1">
                                <div className="font-medium text-gray-900 text-sm">{factor.name}</div>
                                {factor.description && (
                                  <div className="text-xs text-gray-600 mt-1">{factor.description}</div>
                                )}
                              </div>
                              <div className="ml-4 text-right">
                                <div className="text-sm font-semibold text-blue-600">
                                  {Math.round(factor.weight * 100)}%
                                </div>
                                <div className="text-xs text-gray-500">impact</div>
                              </div>
                            </div>
                            <div className="flex items-center">
                              <div className="flex-1 bg-gray-200 rounded-full h-2">
                                <div
                                  className="bg-blue-500 h-2 rounded-full transition-all"
                                  style={{ width: `${factor.weight * 100}%` }}
                                ></div>
                              </div>
                            </div>
                            {factor.source && (
                              <div className="text-xs text-gray-500 mt-2">
                                Source: {factor.source}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-sm text-gray-600 py-2">
                        Prediction based on historical patterns and current trends.
                      </div>
                    )}
                    
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <div className="flex items-center justify-between text-xs text-gray-600">
                        <span>Confidence Level: {prediction.confidence}%</span>
                        <span>Capacity: {prediction.capacity} patients</span>
                      </div>
                    </div>
                  </div>
                </details>
              ))}
            </div>
          </div>
          <div className="mt-2 text-xs text-gray-500 text-center">
            Showing detailed insights for the next 3 days
          </div>
        </div>

        {/* Historical Comparison */}
        {data.historicalComparison && (
          <div className="mb-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Historical Comparison</h3>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Current vs Last Year */}
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-3">Year-over-Year Comparison</h4>
                  <div className="space-y-3">
                    {data.predictions.slice(0, 7).map((prediction, index) => {
                      const historicalValue = data.historicalComparison?.yearOverYear?.[index] || 0;
                      const currentValue = prediction.predictedPatients;
                      const difference = currentValue - historicalValue;
                      const percentChange = historicalValue > 0 
                        ? ((difference / historicalValue) * 100).toFixed(1)
                        : '0.0';
                      const isIncrease = difference > 0;
                      
                      return (
                        <div key={index} className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="text-xs text-gray-600 mb-1">
                              {formatDate(prediction.date)}
                            </div>
                            <div className="flex items-center space-x-2">
                              <div className="flex-1 bg-gray-200 rounded-full h-2">
                                <div
                                  className="bg-blue-500 h-2 rounded-full"
                                  style={{ width: `${Math.min((currentValue / prediction.capacity) * 100, 100)}%` }}
                                ></div>
                              </div>
                              <span className="text-xs font-medium text-gray-900 w-12 text-right">
                                {currentValue}
                              </span>
                            </div>
                            <div className="flex items-center space-x-2 mt-1">
                              <div className="flex-1 bg-gray-200 rounded-full h-2 opacity-50">
                                <div
                                  className="bg-gray-400 h-2 rounded-full"
                                  style={{ width: `${Math.min((historicalValue / prediction.capacity) * 100, 100)}%` }}
                                ></div>
                              </div>
                              <span className="text-xs text-gray-500 w-12 text-right">
                                {historicalValue}
                              </span>
                            </div>
                          </div>
                          <div className="ml-4 text-right">
                            <div className={`inline-flex items-center text-xs font-medium ${
                              isIncrease ? 'text-red-600' : 'text-green-600'
                            }`}>
                              {isIncrease ? (
                                <TrendingUpIcon className="h-3 w-3 mr-1" />
                              ) : (
                                <TrendingDownIcon className="h-3 w-3 mr-1" />
                              )}
                              {Math.abs(Number(percentChange))}%
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-3 text-xs text-gray-500">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center">
                        <div className="w-3 h-2 bg-blue-500 rounded mr-1"></div>
                        <span>Current Year</span>
                      </div>
                      <div className="flex items-center">
                        <div className="w-3 h-2 bg-gray-400 rounded mr-1 opacity-50"></div>
                        <span>Last Year</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Trend Analysis */}
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-3">Trend Analysis</h4>
                  <div className="space-y-4">
                    {/* Overall Trend */}
                    <div className="bg-white rounded-lg p-3 border border-gray-200">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-gray-600">Overall Trend</span>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          data.historicalComparison.trend === 'increasing' 
                            ? 'bg-red-100 text-red-700'
                            : data.historicalComparison.trend === 'decreasing'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {data.historicalComparison.trend === 'increasing' && <TrendingUpIcon className="h-3 w-3 mr-1" />}
                          {data.historicalComparison.trend === 'decreasing' && <TrendingDownIcon className="h-3 w-3 mr-1" />}
                          {data.historicalComparison.trend === 'stable' && <span className="mr-1">→</span>}
                          {data.historicalComparison.trend}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600">
                        {data.historicalComparison.trendDescription || 
                          `Patient load is ${data.historicalComparison.trend} compared to historical patterns`}
                      </p>
                    </div>

                    {/* Seasonality */}
                    {data.historicalComparison.seasonality && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-medium text-gray-600">Seasonal Pattern</span>
                          <span className="text-xs font-medium text-blue-600">
                            {data.historicalComparison.seasonality}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600">
                          Historical data shows {data.historicalComparison.seasonality.toLowerCase()} seasonal patterns
                        </p>
                      </div>
                    )}

                    {/* Average Comparison */}
                    <div className="bg-white rounded-lg p-3 border border-gray-200">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-gray-600">vs Historical Average</span>
                        <span className="text-xs font-medium text-gray-900">
                          {data.historicalComparison.averageValue || 0} patients/day
                        </span>
                      </div>
                      <div className="flex items-center">
                        <div className="flex-1 bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-500 h-2 rounded-full"
                            style={{ 
                              width: `${Math.min(
                                (Math.round(
                                  data.predictions.reduce((sum, p) => sum + p.predictedPatients, 0) / 
                                  data.predictions.length
                                ) / (data.historicalComparison.averageValue || 1)) * 100, 
                                150
                              )}%` 
                            }}
                          ></div>
                        </div>
                        <span className="ml-2 text-xs font-medium text-gray-900">
                          {Math.round(
                            data.predictions.reduce((sum, p) => sum + p.predictedPatients, 0) / 
                            data.predictions.length
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Confidence Score */}
                    <div className="bg-white rounded-lg p-3 border border-gray-200">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-gray-600">Pattern Confidence</span>
                        <span className="text-xs font-medium text-purple-600">
                          {data.historicalComparison.confidence || 0}%
                        </span>
                      </div>
                      <div className="flex items-center">
                        <div className="flex-1 bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-purple-500 h-2 rounded-full"
                            style={{ width: `${data.historicalComparison.confidence || 0}%` }}
                          ></div>
                        </div>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">
                        Based on {data.historicalComparison.dataPoints || 0} historical data points
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Department Breakdown */}
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Department Breakdown</h3>
          <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 rounded-lg">
            <table className="min-w-full divide-y divide-gray-300">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Department
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Predicted Load
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Capacity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Utilization
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Risk Level
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Recommended Staff
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data.departmentPredictions.map((dept, index) => {
                  const utilization = getUtilizationPercentage(dept.predictedLoad, dept.currentCapacity);
                  
                  return (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {dept.department}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {dept.predictedLoad}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {dept.currentCapacity}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div className="flex items-center">
                          <div className="flex-1 bg-gray-200 rounded-full h-2 mr-2">
                            <div
                              className={`h-2 rounded-full ${
                                utilization >= 90 ? 'bg-red-500' :
                                utilization >= 80 ? 'bg-orange-500' :
                                utilization >= 70 ? 'bg-yellow-500' : 'bg-green-500'
                              }`}
                              style={{ width: `${Math.min(utilization, 100)}%` }}
                            ></div>
                          </div>
                          <span className="text-xs font-medium">{utilization}%</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRiskColor(dept.riskLevel)}`}>
                          {getRiskIcon(dept.riskLevel)}
                          <span className="ml-1">{dept.riskLevel}</span>
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {dept.recommendedStaff}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}