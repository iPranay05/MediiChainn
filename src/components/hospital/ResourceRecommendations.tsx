// Hospital Portal - Resource Recommendations Component
'use client';

import React, { useState } from 'react';
import {
  UserGroupIcon,
  CubeIcon,
  HomeIcon,
  ExclamationTriangleIcon,
  CheckIcon,
  XMarkIcon,
  ClockIcon,
  CurrencyDollarIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';
import { ResourceRecommendation, Priority } from '@/types/recommendations';

interface ResourceRecommendationsProps {
  recommendations: ResourceRecommendation[];
  onApprove?: (recommendationId: string) => void;
  onDismiss?: (recommendationId: string) => void;
  className?: string;
}

export default function ResourceRecommendations({
  recommendations,
  onApprove,
  onDismiss,
  className = ''
}: ResourceRecommendationsProps) {
  const [selectedRecommendation, setSelectedRecommendation] = useState<ResourceRecommendation | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'approve' | 'dismiss'>('approve');

  // Get category icon
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'staff':
        return <UserGroupIcon className="h-6 w-6" />;
      case 'supplies':
        return <CubeIcon className="h-6 w-6" />;
      case 'beds':
        return <HomeIcon className="h-6 w-6" />;
      case 'emergency':
        return <ExclamationTriangleIcon className="h-6 w-6" />;
      default:
        return <InformationCircleIcon className="h-6 w-6" />;
    }
  };

  // Get priority color
  const getPriorityColor = (priority: Priority) => {
    switch (priority) {
      case 'Urgent':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'High':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'Medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'Low':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Get category color
  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'staff':
        return 'bg-purple-50 border-purple-200 text-purple-700';
      case 'supplies':
        return 'bg-green-50 border-green-200 text-green-700';
      case 'beds':
        return 'bg-blue-50 border-blue-200 text-blue-700';
      case 'emergency':
        return 'bg-red-50 border-red-200 text-red-700';
      default:
        return 'bg-gray-50 border-gray-200 text-gray-700';
    }
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Format date
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  // Handle action confirmation
  const handleActionClick = (recommendation: ResourceRecommendation, action: 'approve' | 'dismiss') => {
    setSelectedRecommendation(recommendation);
    setConfirmAction(action);
    setShowConfirmModal(true);
  };

  // Confirm action
  const confirmActionHandler = () => {
    if (selectedRecommendation) {
      if (confirmAction === 'approve' && onApprove) {
        onApprove(selectedRecommendation.id);
      } else if (confirmAction === 'dismiss' && onDismiss) {
        onDismiss(selectedRecommendation.id);
      }
    }
    setShowConfirmModal(false);
    setSelectedRecommendation(null);
  };

  // Sort by priority
  const sortedRecommendations = [...recommendations].sort((a, b) => {
    const priorityOrder = { Urgent: 4, High: 3, Medium: 2, Low: 1 };
    return priorityOrder[b.priority] - priorityOrder[a.priority];
  });

  return (
    <>
      <div className={`bg-white rounded-lg shadow-sm border border-gray-200 ${className}`}>
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Resource Recommendations</h2>
              <p className="text-sm text-gray-600 mt-1">
                AI-generated suggestions for optimal resource allocation
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                {recommendations.length} Recommendation{recommendations.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
        </div>

        {/* Recommendations List */}
        <div className="divide-y divide-gray-200">
          {sortedRecommendations.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <CheckIcon className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Recommendations</h3>
              <p className="text-gray-600">All resources are optimally allocated at this time.</p>
            </div>
          ) : (
            sortedRecommendations.map((recommendation) => (
              <div key={recommendation.id} className="px-6 py-5 hover:bg-gray-50 transition-colors">
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start space-x-3 flex-1">
                    {/* Category Icon */}
                    <div className={`p-3 rounded-lg border ${getCategoryColor(recommendation.category)}`}>
                      {getCategoryIcon(recommendation.category)}
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 capitalize">
                          {recommendation.category} Recommendations
                        </h3>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getPriorityColor(
                            recommendation.priority
                          )}`}
                        >
                          {recommendation.priority} Priority
                        </span>
                      </div>

                      {/* Justification */}
                      <p className="text-sm text-gray-700 mb-3 bg-gray-50 rounded-md p-3 border border-gray-200">
                        <span className="font-medium">Justification:</span> {recommendation.justification}
                      </p>

                      {/* Recommendations */}
                      <div className="space-y-2">
                        {recommendation.recommendations.map((rec, index) => (
                          <div
                            key={index}
                            className="bg-white border border-gray-200 rounded-lg p-3 hover:border-blue-300 transition-colors"
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center space-x-2 mb-1">
                                  <span className="font-medium text-gray-900">{rec.action}</span>
                                  {rec.quantity > 0 && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-blue-100 text-blue-800">
                                      Qty: {rec.quantity}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center space-x-4 text-sm text-gray-600">
                                  <span className="flex items-center">
                                    <HomeIcon className="h-4 w-4 mr-1" />
                                    {rec.department}
                                  </span>
                                  <span className="flex items-center">
                                    <ClockIcon className="h-4 w-4 mr-1" />
                                    {rec.timeframe}
                                  </span>
                                </div>
                                <p className="text-xs text-gray-600 mt-1">{rec.reasoning}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Footer Info */}
                      <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-200">
                        <div className="flex items-center space-x-4 text-sm text-gray-600">
                          <span className="flex items-center font-medium text-gray-900">
                            <CurrencyDollarIcon className="h-4 w-4 mr-1" />
                            Estimated Cost: {formatCurrency(recommendation.estimatedCost)}
                          </span>
                          <span>Valid until: {formatDate(recommendation.validUntil)}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="ml-4 flex flex-col space-y-2">
                    {onApprove && (
                      <button
                        onClick={() => handleActionClick(recommendation, 'approve')}
                        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                      >
                        <CheckIcon className="h-4 w-4 mr-2" />
                        Approve
                      </button>
                    )}
                    {onDismiss && (
                      <button
                        onClick={() => handleActionClick(recommendation, 'dismiss')}
                        className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                      >
                        <XMarkIcon className="h-4 w-4 mr-2" />
                        Dismiss
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && selectedRecommendation && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full mx-4">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                {confirmAction === 'approve' ? 'Approve Recommendation' : 'Dismiss Recommendation'}
              </h3>
            </div>
            <div className="px-6 py-4">
              <p className="text-sm text-gray-700 mb-4">
                {confirmAction === 'approve'
                  ? 'Are you sure you want to approve this recommendation? This will initiate the suggested actions.'
                  : 'Are you sure you want to dismiss this recommendation? You can review it again later.'}
              </p>
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <p className="text-sm font-medium text-gray-900 mb-2 capitalize">
                  {selectedRecommendation.category} - {selectedRecommendation.priority} Priority
                </p>
                <p className="text-sm text-gray-700 mb-2">{selectedRecommendation.justification}</p>
                <p className="text-sm font-medium text-gray-900">
                  Estimated Cost: {formatCurrency(selectedRecommendation.estimatedCost)}
                </p>
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 flex items-center justify-end space-x-3 rounded-b-lg">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
              >
                Cancel
              </button>
              <button
                onClick={confirmActionHandler}
                className={`px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                  confirmAction === 'approve'
                    ? 'bg-green-600 hover:bg-green-700 focus:ring-green-500'
                    : 'bg-red-600 hover:bg-red-700 focus:ring-red-500'
                }`}
              >
                {confirmAction === 'approve' ? 'Approve' : 'Dismiss'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
