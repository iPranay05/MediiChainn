'use client';

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { HealthAdvisory } from '@/types/advisories';

interface HealthAdvisoryCardProps {
  advisory: HealthAdvisory;
  onMarkAsRead?: (advisoryId: string) => void;
  isRead?: boolean;
}

export const HealthAdvisoryCard: React.FC<HealthAdvisoryCardProps> = ({
  advisory,
  onMarkAsRead,
  isRead = false
}) => {
  const [expanded, setExpanded] = useState(false);

  const getSeverityStyles = (severity: string) => {
    switch (severity) {
      case 'Critical':
        return {
          bg: 'bg-red-50 border-red-200',
          badge: 'bg-red-500',
          icon: '🚨',
          text: 'text-red-900'
        };
      case 'Alert':
        return {
          bg: 'bg-orange-50 border-orange-200',
          badge: 'bg-orange-500',
          icon: '⚠️',
          text: 'text-orange-900'
        };
      case 'Warning':
        return {
          bg: 'bg-yellow-50 border-yellow-200',
          badge: 'bg-yellow-500',
          icon: '⚡',
          text: 'text-yellow-900'
        };
      case 'Info':
        return {
          bg: 'bg-blue-50 border-blue-200',
          badge: 'bg-blue-500',
          icon: 'ℹ️',
          text: 'text-blue-900'
        };
      default:
        return {
          bg: 'bg-gray-50 border-gray-200',
          badge: 'bg-gray-500',
          icon: '📢',
          text: 'text-gray-900'
        };
    }
  };

  const styles = getSeverityStyles(advisory.severity);

  const handleMarkAsRead = () => {
    onMarkAsRead?.(advisory.id);
  };

  return (
    <Card className={`${styles.bg} border-2 transition-all ${isRead ? 'opacity-60' : ''}`}>
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-start space-x-3 flex-1">
            <span className="text-2xl">{styles.icon}</span>
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <Badge className={`${styles.badge} text-white`}>
                  {advisory.severity}
                </Badge>
                {advisory.personalized && (
                  <Badge variant="outline" className="border-purple-300 text-purple-700">
                    Personalized
                  </Badge>
                )}
                {advisory.relevanceScore > 80 && (
                  <Badge variant="outline" className="border-green-300 text-green-700">
                    High Relevance
                  </Badge>
                )}
              </div>
              <h3 className={`text-lg font-bold ${styles.text}`}>
                {advisory.title}
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                {advisory.diseaseType} • {advisory.affectedArea}
              </p>
            </div>
          </div>
          
          {!isRead && (
            <button
              onClick={handleMarkAsRead}
              className="text-sm text-gray-500 hover:text-gray-700 underline"
            >
              Mark as Read
            </button>
          )}
        </div>

        {/* Description */}
        <div className="mb-3">
          <p className={`${styles.text} ${expanded ? '' : 'line-clamp-2'}`}>
            {advisory.description}
          </p>
          {advisory.description.length > 100 && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-sm text-blue-600 hover:text-blue-800 mt-1"
            >
              {expanded ? 'Show less' : 'Read more'}
            </button>
          )}
        </div>

        {/* Preventive Actions */}
        {expanded && advisory.preventiveActions.length > 0 && (
          <div className="mb-3 p-3 bg-white rounded-lg border">
            <h4 className="font-semibold text-gray-900 mb-2 flex items-center">
              <span className="mr-2">✓</span>
              Preventive Actions
            </h4>
            <ul className="space-y-2">
              {advisory.preventiveActions.map((action, index) => (
                <li key={index} className="flex items-start text-sm text-gray-700">
                  <span className="mr-2 text-green-600">•</span>
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t">
          <span>
            Valid until: {new Date(advisory.validUntil).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric'
            })}
          </span>
          {advisory.relevanceScore && (
            <span className="flex items-center">
              <span className="mr-1">Relevance:</span>
              <div className="w-16 bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${
                    advisory.relevanceScore > 80
                      ? 'bg-green-500'
                      : advisory.relevanceScore > 60
                      ? 'bg-yellow-500'
                      : 'bg-gray-400'
                  }`}
                  style={{ width: `${advisory.relevanceScore}%` }}
                />
              </div>
              <span className="ml-1">{advisory.relevanceScore}%</span>
            </span>
          )}
        </div>
      </div>
    </Card>
  );
};
