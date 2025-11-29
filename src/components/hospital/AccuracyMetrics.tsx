'use client';

import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { PredictionAccuracy } from '@/types/predictions';

interface AccuracyMetricsProps {
  hospitalId: string;
  timeframe?: number; // days, default 30
}

interface AccuracyData {
  overall: number;
  byType: PredictionAccuracy[];
  trend: {
    date: string;
    accuracy: number;
  }[];
  confidenceIntervals: {
    lower: number;
    upper: number;
  };
  alerts: {
    type: string;
    message: string;
    severity: 'info' | 'warning' | 'error';
  }[];
}

export const AccuracyMetrics: React.FC<AccuracyMetricsProps> = ({
  hospitalId,
  timeframe = 30
}) => {
  const [data, setData] = useState<AccuracyData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAccuracyData();
  }, [hospitalId, timeframe]);

  const loadAccuracyData = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/hospital/accuracy-metrics?hospitalId=${hospitalId}&timeframe=${timeframe}`
      );

      if (response.ok) {
        const result = await response.json();
        setData(result.data);
      } else {
        setError('Failed to load accuracy metrics');
      }
    } catch (err) {
      setError('Error loading accuracy metrics');
    } finally {
      setIsLoading(false);
    }
  };

  const getAccuracyColor = (accuracy: number): string => {
    if (accuracy >= 85) return 'text-green-600';
    if (accuracy >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getAccuracyBgColor = (accuracy: number): string => {
    if (accuracy >= 85) return 'bg-green-100';
    if (accuracy >= 70) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="ml-3 text-gray-600">Loading accuracy metrics...</p>
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <p>{error}</p>
      </Alert>
    );
  }

  if (!data) {
    return (
      <Alert>
        <p>No accuracy data available</p>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      {/* Alerts */}
      {data.alerts.length > 0 && (
        <div className="space-y-2">
          {data.alerts.map((alert, index) => (
            <Alert
              key={index}
              variant={alert.severity === 'error' ? 'destructive' : 'default'}
              className={
                alert.severity === 'warning'
                  ? 'bg-yellow-50 border-yellow-200'
                  : alert.severity === 'info'
                  ? 'bg-blue-50 border-blue-200'
                  : ''
              }
            >
              <div className="flex items-start">
                <span className="font-semibold mr-2">{alert.type}:</span>
                <span>{alert.message}</span>
              </div>
            </Alert>
          ))}
        </div>
      )}

      {/* Overall Accuracy */}
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Overall Prediction Accuracy
            </h3>
            <p className="text-sm text-gray-500">Last {timeframe} days</p>
          </div>
          <div className="text-right">
            <div className={`text-4xl font-bold ${getAccuracyColor(data.overall)}`}>
              {data.overall.toFixed(1)}%
            </div>
            <div className="text-sm text-gray-500 mt-1">
              CI: {data.confidenceIntervals.lower.toFixed(1)}% - {data.confidenceIntervals.upper.toFixed(1)}%
            </div>
          </div>
        </div>

        {/* Accuracy Bar */}
        <div className="mt-4">
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className={`h-3 rounded-full transition-all ${
                data.overall >= 85
                  ? 'bg-green-600'
                  : data.overall >= 70
                  ? 'bg-yellow-600'
                  : 'bg-red-600'
              }`}
              style={{ width: `${data.overall}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>0%</span>
            <span>70% (Threshold)</span>
            <span>85% (Target)</span>
            <span>100%</span>
          </div>
        </div>
      </Card>

      {/* Accuracy by Prediction Type */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Accuracy by Prediction Type
        </h3>
        <div className="space-y-4">
          {data.byType.map((type) => (
            <div key={type.predictionType} className="border-b pb-4 last:border-b-0">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h4 className="font-medium text-gray-900">
                    {type.predictionType.replace(/_/g, ' ')}
                  </h4>
                  <p className="text-sm text-gray-500">
                    {type.totalPredictions} predictions
                  </p>
                </div>
                <div className={`text-2xl font-bold ${getAccuracyColor(type.accuracy)}`}>
                  {type.accuracy.toFixed(1)}%
                </div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${
                    type.accuracy >= 85
                      ? 'bg-green-600'
                      : type.accuracy >= 70
                      ? 'bg-yellow-600'
                      : 'bg-red-600'
                  }`}
                  style={{ width: `${type.accuracy}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Accuracy Trend */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Accuracy Trend Over Time
        </h3>
        <div className="relative h-64">
          {/* Simple line chart visualization */}
          <div className="absolute inset-0 flex items-end justify-between space-x-1">
            {data.trend.map((point, index) => {
              const height = (point.accuracy / 100) * 100;
              return (
                <div key={index} className="flex-1 flex flex-col items-center">
                  <div
                    className={`w-full rounded-t transition-all ${getAccuracyBgColor(point.accuracy)}`}
                    style={{ height: `${height}%` }}
                    title={`${point.date}: ${point.accuracy.toFixed(1)}%`}
                  />
                  {index % Math.floor(data.trend.length / 7) === 0 && (
                    <span className="text-xs text-gray-500 mt-1 transform -rotate-45 origin-top-left">
                      {new Date(point.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Threshold line */}
          <div className="absolute left-0 right-0 border-t-2 border-dashed border-red-300" style={{ bottom: '70%' }}>
            <span className="absolute -top-5 right-0 text-xs text-red-600">70% Threshold</span>
          </div>
        </div>
      </Card>

      {/* Model Performance Summary */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Model Performance Summary
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="text-sm text-gray-600">Total Predictions</div>
            <div className="text-2xl font-bold text-gray-900 mt-1">
              {data.byType.reduce((sum, type) => sum + type.totalPredictions, 0)}
            </div>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="text-sm text-gray-600">Confidence Interval Width</div>
            <div className="text-2xl font-bold text-gray-900 mt-1">
              ±{((data.confidenceIntervals.upper - data.confidenceIntervals.lower) / 2).toFixed(1)}%
            </div>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="text-sm text-gray-600">Best Performing Type</div>
            <div className="text-lg font-bold text-gray-900 mt-1">
              {data.byType.reduce((best, type) => 
                type.accuracy > best.accuracy ? type : best
              ).predictionType.replace(/_/g, ' ')}
            </div>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="text-sm text-gray-600">Needs Improvement</div>
            <div className="text-lg font-bold text-gray-900 mt-1">
              {data.byType.filter(type => type.accuracy < 70).length > 0
                ? data.byType.filter(type => type.accuracy < 70)[0].predictionType.replace(/_/g, ' ')
                : 'None'}
            </div>
          </div>
        </div>
      </Card>

      {/* Recommendations */}
      {data.overall < 85 && (
        <Card className="p-6 bg-blue-50 border-blue-200">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">
            Recommendations
          </h3>
          <ul className="list-disc list-inside space-y-1 text-blue-800">
            {data.overall < 70 && (
              <li>Model accuracy is below threshold. Consider retraining with recent data.</li>
            )}
            {data.byType.some(type => type.accuracy < 70) && (
              <li>Some prediction types are underperforming. Review and adjust models.</li>
            )}
            {data.confidenceIntervals.upper - data.confidenceIntervals.lower > 20 && (
              <li>Wide confidence interval suggests high variability. Collect more data.</li>
            )}
            <li>Continue monitoring accuracy trends and adjust thresholds as needed.</li>
          </ul>
        </Card>
      )}
    </div>
  );
};
