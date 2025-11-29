// Hospital Portal - Disease Spike Alerts Component
'use client';

import React, { useState } from 'react';
import {
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  MapPinIcon,
  ChartBarIcon,
  FunnelIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { DiseaseSpikeAlert, Severity } from '@/types/alerts';

interface DiseaseSpikeAlertsProps {
  alerts: DiseaseSpikeAlert[];
  onAcknowledge?: (alertId: string) => void;
  className?: string;
}

export default function DiseaseSpikeAlerts({
  alerts,
  onAcknowledge,
  className = ''
}: DiseaseSpikeAlertsProps) {
  const [selectedSeverity, setSelectedSeverity] = useState<Severity | 'ALL'>('ALL');
  const [selectedDisease, setSelectedDisease] = useState<string>('ALL');

  // Get severity color classes
  const getSeverityColor = (severity: Severity) => {
    switch (severity) {
      case 'LOW':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'MEDIUM':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'HIGH':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'CRITICAL':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Get severity icon
  const getSeverityIcon = (severity: Severity) => {
    switch (severity) {
      case 'CRITICAL':
      case 'HIGH':
        return <ExclamationTriangleIcon className="h-5 w-5" />;
      case 'MEDIUM':
        return <ClockIcon className="h-5 w-5" />;
      case 'LOW':
        return <CheckCircleIcon className="h-5 w-5" />;
      default:
        return <ChartBarIcon className="h-5 w-5" />;
    }
  };

  // Get confidence color
  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return 'text-green-600';
    if (confidence >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  // Sort alerts by severity (CRITICAL > HIGH > MEDIUM > LOW) then by confidence (descending)
  const sortedAlerts = [...alerts].sort((a, b) => {
    const severityOrder = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
    const severityDiff = severityOrder[b.severity] - severityOrder[a.severity];
    if (severityDiff !== 0) return severityDiff;
    return b.confidenceScore - a.confidenceScore;
  });

  // Filter alerts
  const filteredAlerts = sortedAlerts.filter(alert => {
    if (selectedSeverity !== 'ALL' && alert.severity !== selectedSeverity) return false;
    if (selectedDisease !== 'ALL' && alert.diseaseType !== selectedDisease) return false;
    return true;
  });

  // Get unique disease types for filter
  const diseaseTypes = Array.from(new Set(alerts.map(a => a.diseaseType)));

  // Format date
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 ${className}`}>
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Disease Spike Alerts</h2>
            <p className="text-sm text-gray-600 mt-1">
              Predicted disease outbreaks and health risks
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
              {filteredAlerts.length} Active Alert{filteredAlerts.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-4 flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <FunnelIcon className="h-4 w-4 text-gray-400" />
            <span className="text-sm text-gray-600">Filters:</span>
          </div>

          {/* Severity Filter */}
          <select
            value={selectedSeverity}
            onChange={(e) => setSelectedSeverity(e.target.value as Severity | 'ALL')}
            className="text-sm border border-gray-300 rounded-md px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          {/* Disease Filter */}
          <select
            value={selectedDisease}
            onChange={(e) => setSelectedDisease(e.target.value)}
            className="text-sm border border-gray-300 rounded-md px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Diseases</option>
            {diseaseTypes.map(disease => (
              <option key={disease} value={disease}>{disease}</option>
            ))}
          </select>

          {/* Clear Filters */}
          {(selectedSeverity !== 'ALL' || selectedDisease !== 'ALL') && (
            <button
              onClick={() => {
                setSelectedSeverity('ALL');
                setSelectedDisease('ALL');
              }}
              className="text-sm text-blue-600 hover:text-blue-700 flex items-center"
            >
              <XMarkIcon className="h-4 w-4 mr-1" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Alert List */}
      <div className="divide-y divide-gray-200">
        {filteredAlerts.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <CheckCircleIcon className="h-12 w-12 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Alerts</h3>
            <p className="text-gray-600">
              {alerts.length === 0
                ? 'No disease spike alerts at this time.'
                : 'No alerts match your current filters.'}
            </p>
          </div>
        ) : (
          filteredAlerts.map((alert) => (
            <div key={alert.id} className="px-6 py-4 hover:bg-gray-50 transition-colors">
              <div className="flex items-start justify-between">
                {/* Alert Content */}
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    {/* Severity Badge */}
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getSeverityColor(
                        alert.severity
                      )}`}
                    >
                      {getSeverityIcon(alert.severity)}
                      <span className="ml-1">{alert.severity}</span>
                    </span>

                    {/* Disease Type */}
                    <h3 className="text-lg font-semibold text-gray-900 capitalize">
                      {alert.diseaseType}
                    </h3>

                    {/* Predicted Increase */}
                    <span className="inline-flex items-center px-2 py-1 rounded-md text-sm font-medium bg-red-50 text-red-700">
                      +{alert.predictedIncrease}% increase
                    </span>
                  </div>

                  {/* Timeframe and Areas */}
                  <div className="flex items-center space-x-4 text-sm text-gray-600 mb-3">
                    <div className="flex items-center">
                      <ClockIcon className="h-4 w-4 mr-1" />
                      <span>{alert.timeframe}</span>
                    </div>
                    <div className="flex items-center">
                      <MapPinIcon className="h-4 w-4 mr-1" />
                      <span>{alert.affectedAreas.join(', ')}</span>
                    </div>
                  </div>

                  {/* Confidence Score */}
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-700">
                        Confidence Score
                      </span>
                      <span className={`text-sm font-bold ${getConfidenceColor(alert.confidenceScore)}`}>
                        {alert.confidenceScore}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          alert.confidenceScore >= 80
                            ? 'bg-green-500'
                            : alert.confidenceScore >= 60
                            ? 'bg-yellow-500'
                            : 'bg-red-500'
                        }`}
                        style={{ width: `${alert.confidenceScore}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Contributing Factors */}
                  <div className="mb-3">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">
                      Contributing Factors
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {alert.contributingFactors.map((factor, index) => (
                        <div
                          key={index}
                          className="flex items-start space-x-2 text-sm bg-gray-50 rounded-md p-2"
                        >
                          <div className="flex-shrink-0 mt-0.5">
                            <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <span className="font-medium text-gray-900 capitalize">
                                {factor.type}
                              </span>
                              <span className="text-xs text-gray-500">{factor.impact}% impact</span>
                            </div>
                            <p className="text-gray-600 text-xs mt-0.5">{factor.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Historical Pattern Comparison */}
                  {alert.historicalComparison && (
                    <div className="mt-3 bg-blue-50 rounded-lg p-3 border border-blue-200">
                      <h4 className="text-sm font-medium text-blue-900 mb-2 flex items-center">
                        <ChartBarIcon className="h-4 w-4 mr-1" />
                        Historical Pattern Comparison
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                        {/* Historical Average */}
                        <div>
                          <span className="text-xs text-blue-700 font-medium">Historical Average</span>
                          <p className="text-blue-900 font-semibold">
                            {alert.historicalComparison.averageValue}% increase
                          </p>
                          <p className="text-xs text-blue-600">
                            {alert.historicalComparison.period}
                          </p>
                        </div>

                        {/* Trend */}
                        <div>
                          <span className="text-xs text-blue-700 font-medium">Trend</span>
                          <p className="text-blue-900 font-semibold capitalize flex items-center">
                            {alert.historicalComparison.trend === 'increasing' && '↑'}
                            {alert.historicalComparison.trend === 'decreasing' && '↓'}
                            {alert.historicalComparison.trend === 'stable' && '→'}
                            <span className="ml-1">{alert.historicalComparison.trend}</span>
                          </p>
                          {alert.historicalComparison.seasonality && (
                            <p className="text-xs text-blue-600">
                              {alert.historicalComparison.seasonality}
                            </p>
                          )}
                        </div>

                        {/* Pattern Confidence */}
                        <div>
                          <span className="text-xs text-blue-700 font-medium">Pattern Match</span>
                          <p className="text-blue-900 font-semibold">
                            {alert.historicalComparison.confidence}%
                          </p>
                          <div className="w-full bg-blue-200 rounded-full h-1.5 mt-1">
                            <div
                              className="bg-blue-600 h-1.5 rounded-full"
                              style={{ width: `${alert.historicalComparison.confidence}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>

                      {/* Comparison Indicator */}
                      <div className="mt-2 pt-2 border-t border-blue-200">
                        <p className="text-xs text-blue-700">
                          {alert.predictedIncrease > alert.historicalComparison.averageValue ? (
                            <>
                              <span className="font-semibold">
                                {(
                                  ((alert.predictedIncrease - alert.historicalComparison.averageValue) /
                                    alert.historicalComparison.averageValue) *
                                  100
                                ).toFixed(1)}
                                % higher
                              </span>{' '}
                              than historical average for similar outbreaks
                            </>
                          ) : alert.predictedIncrease < alert.historicalComparison.averageValue ? (
                            <>
                              <span className="font-semibold">
                                {(
                                  ((alert.historicalComparison.averageValue - alert.predictedIncrease) /
                                    alert.historicalComparison.averageValue) *
                                  100
                                ).toFixed(1)}
                                % lower
                              </span>{' '}
                              than historical average for similar outbreaks
                            </>
                          ) : (
                            <>
                              <span className="font-semibold">Matches</span> historical average for similar
                              outbreaks
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Timestamps */}
                  <div className="flex items-center space-x-4 text-xs text-gray-500 mt-3">
                    <span>Created: {formatDate(alert.createdAt)}</span>
                    <span>Expires: {formatDate(alert.expiresAt)}</span>
                  </div>
                </div>

                {/* Acknowledge Button */}
                {onAcknowledge && (
                  <div className="ml-4">
                    <button
                      onClick={() => onAcknowledge(alert.id)}
                      className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                      <CheckCircleIcon className="h-4 w-4 mr-2" />
                      Acknowledge
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
