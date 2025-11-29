'use client';

import React, { useState, useEffect } from 'react';
import { HealthAdvisoryCard } from './HealthAdvisoryCard';
import { HealthAdvisory } from '@/types/advisories';
import { Alert } from '@/components/ui/alert';

interface HealthAdvisoryListProps {
  patientId: string;
  location?: string;
  medicalHistory?: string[];
}

interface PersonalizedAdvisory extends HealthAdvisory {
  urgencyScore: number;
  matchesMedicalHistory: boolean;
}

export const HealthAdvisoryList: React.FC<HealthAdvisoryListProps> = ({
  patientId,
  location,
  medicalHistory = []
}) => {
  const [advisories, setAdvisories] = useState<PersonalizedAdvisory[]>([]);
  const [readAdvisories, setReadAdvisories] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'unread' | 'urgent'>('all');

  useEffect(() => {
    loadAdvisories();
    loadReadStatus();
  }, [patientId, location]);

  const loadAdvisories = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        patientId,
        ...(location && { location }),
        ...(medicalHistory.length > 0 && { medicalHistory: medicalHistory.join(',') })
      });

      const response = await fetch(`/api/patient/advisories?${params}`);

      if (response.ok) {
        const data = await response.json();
        setAdvisories(data.advisories);
      } else {
        setError('Failed to load health advisories');
      }
    } catch (err) {
      setError('Error loading health advisories');
    } finally {
      setIsLoading(false);
    }
  };

  const loadReadStatus = () => {
    // Load from localStorage
    const stored = localStorage.getItem(`advisories_read_${patientId}`);
    if (stored) {
      setReadAdvisories(new Set(JSON.parse(stored)));
    }
  };

  const handleMarkAsRead = (advisoryId: string) => {
    const newReadSet = new Set(readAdvisories);
    newReadSet.add(advisoryId);
    setReadAdvisories(newReadSet);
    
    // Save to localStorage
    localStorage.setItem(
      `advisories_read_${patientId}`,
      JSON.stringify(Array.from(newReadSet))
    );
  };

  const getFilteredAdvisories = (): PersonalizedAdvisory[] => {
    let filtered = advisories;

    switch (filter) {
      case 'unread':
        filtered = advisories.filter(a => !readAdvisories.has(a.id));
        break;
      case 'urgent':
        filtered = advisories.filter(a => 
          a.severity === 'Critical' || a.severity === 'Alert' || a.urgencyScore > 80
        );
        break;
      default:
        // 'all' - no filtering
        break;
    }

    return filtered;
  };

  const filteredAdvisories = getFilteredAdvisories();
  const unreadCount = advisories.filter(a => !readAdvisories.has(a.id)).length;
  const urgentCount = advisories.filter(a => 
    a.severity === 'Critical' || a.severity === 'Alert'
  ).length;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <p className="ml-3 text-gray-600">Loading health advisories...</p>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <p>{error}</p>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with Stats */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Health Advisories</h2>
          <p className="text-sm text-gray-600 mt-1">
            {unreadCount} unread • {urgentCount} urgent
          </p>
        </div>

        {/* Filter Buttons */}
        <div className="flex space-x-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              filter === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All ({advisories.length})
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              filter === 'unread'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Unread ({unreadCount})
          </button>
          <button
            onClick={() => setFilter('urgent')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              filter === 'urgent'
                ? 'bg-red-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Urgent ({urgentCount})
          </button>
        </div>
      </div>

      {/* Advisories List */}
      {filteredAdvisories.length === 0 ? (
        <Alert className="bg-green-50 border-green-200">
          <div className="flex items-center">
            <span className="text-2xl mr-3">✓</span>
            <div>
              <p className="font-semibold text-green-900">No advisories to display</p>
              <p className="text-sm text-green-700 mt-1">
                {filter === 'all'
                  ? 'There are no active health advisories for your area.'
                  : filter === 'unread'
                  ? 'You have read all advisories.'
                  : 'There are no urgent advisories at this time.'}
              </p>
            </div>
          </div>
        </Alert>
      ) : (
        <div className="space-y-3">
          {filteredAdvisories.map((advisory) => (
            <div key={advisory.id} className="relative">
              {advisory.matchesMedicalHistory && (
                <div className="absolute -left-2 top-4 w-1 h-16 bg-purple-500 rounded-full" />
              )}
              <HealthAdvisoryCard
                advisory={advisory}
                onMarkAsRead={handleMarkAsRead}
                isRead={readAdvisories.has(advisory.id)}
              />
            </div>
          ))}
        </div>
      )}

      {/* Personalization Info */}
      {medicalHistory.length > 0 && (
        <div className="mt-6 p-4 bg-purple-50 border border-purple-200 rounded-lg">
          <div className="flex items-start">
            <span className="text-purple-600 mr-2">💜</span>
            <div>
              <p className="text-sm font-medium text-purple-900">
                Personalized for You
              </p>
              <p className="text-xs text-purple-700 mt-1">
                Advisories with a purple bar are highlighted based on your medical history.
                These may be more relevant to your health conditions.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
