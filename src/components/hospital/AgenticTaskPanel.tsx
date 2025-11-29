// Hospital Portal - Agentic Task Panel Component
'use client';

import React, { useState } from 'react';
import {
  BoltIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  PlayIcon,
  DocumentTextIcon,
  ChevronDownIcon,
  ChevronUpIcon
} from '@heroicons/react/24/outline';
import { AgenticTask, ExecutionLog } from '@/types/ai-agent';

interface AgenticTaskPanelProps {
  tasks: AgenticTask[];
  onExecute?: (taskId: string) => Promise<void>;
  className?: string;
}

export default function AgenticTaskPanel({
  tasks,
  onExecute,
  className = ''
}: AgenticTaskPanelProps) {
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());
  const [executingTasks, setExecutingTasks] = useState<Set<string>>(new Set());
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<AgenticTask | null>(null);

  // Toggle task expansion
  const toggleTaskExpansion = (taskId: string) => {
    const newExpanded = new Set(expandedTasks);
    if (newExpanded.has(taskId)) {
      newExpanded.delete(taskId);
    } else {
      newExpanded.add(taskId);
    }
    setExpandedTasks(newExpanded);
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'executing':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'failed':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Get status icon
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircleIcon className="h-5 w-5" />;
      case 'executing':
        return <ClockIcon className="h-5 w-5 animate-spin" />;
      case 'failed':
        return <XCircleIcon className="h-5 w-5" />;
      case 'pending':
        return <ClockIcon className="h-5 w-5" />;
      default:
        return <DocumentTextIcon className="h-5 w-5" />;
    }
  };

  // Get task type icon
  const getTaskTypeIcon = (type: string) => {
    switch (type) {
      case 'notify':
        return '📧';
      case 'order':
        return '📦';
      case 'allocate':
        return '🏥';
      case 'advisory':
        return '📢';
      default:
        return '⚡';
    }
  };

  // Handle execute click
  const handleExecuteClick = (task: AgenticTask) => {
    setSelectedTask(task);
    setShowConfirmModal(true);
  };

  // Confirm execution
  const confirmExecution = async () => {
    if (!selectedTask || !onExecute) return;

    setShowConfirmModal(false);
    setExecutingTasks(prev => new Set(prev).add(selectedTask.id));

    try {
      await onExecute(selectedTask.id);
    } catch (error) {
      console.error('Task execution failed:', error);
    } finally {
      setExecutingTasks(prev => {
        const newSet = new Set(prev);
        newSet.delete(selectedTask.id);
        return newSet;
      });
      setSelectedTask(null);
    }
  };

  // Format timestamp
  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  // Sort tasks by status priority
  const sortedTasks = [...tasks].sort((a, b) => {
    const statusOrder = { pending: 1, executing: 2, failed: 3, completed: 4 };
    return statusOrder[a.status] - statusOrder[b.status];
  });

  return (
    <>
      <div className={`bg-white rounded-lg shadow-sm border border-gray-200 ${className}`}>
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg">
                <BoltIcon className="h-6 w-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Agentic Tasks</h2>
                <p className="text-sm text-gray-600">
                  One-click execution of AI-recommended actions
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-purple-100 text-purple-800">
                {tasks.filter(t => t.status === 'pending').length} Pending
              </span>
            </div>
          </div>
        </div>

        {/* Task List */}
        <div className="divide-y divide-gray-200">
          {sortedTasks.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <CheckCircleIcon className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Tasks</h3>
              <p className="text-gray-600">No agentic tasks available at this time.</p>
            </div>
          ) : (
            sortedTasks.map((task) => {
              const isExpanded = expandedTasks.has(task.id);
              const isExecuting = executingTasks.has(task.id);

              return (
                <div key={task.id} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between">
                    {/* Task Content */}
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        {/* Task Type Icon */}
                        <span className="text-2xl">{getTaskTypeIcon(task.type)}</span>

                        {/* Status Badge */}
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(
                            isExecuting ? 'executing' : task.status
                          )}`}
                        >
                          {getStatusIcon(isExecuting ? 'executing' : task.status)}
                          <span className="ml-1 capitalize">
                            {isExecuting ? 'Executing' : task.status}
                          </span>
                        </span>

                        {/* Task Type */}
                        <span className="text-xs font-medium text-gray-500 uppercase">
                          {task.type}
                        </span>
                      </div>

                      {/* Description */}
                      <p className="text-sm text-gray-900 font-medium mb-2">{task.description}</p>

                      {/* Recommendation Summary */}
                      {task.recommendation && (
                        <div className="bg-gray-50 rounded-md p-3 mb-3 border border-gray-200">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-medium text-gray-700">
                              Related Recommendation
                            </span>
                            <span className="text-xs text-gray-500 capitalize">
                              {task.recommendation.category} - {task.recommendation.priority} Priority
                            </span>
                          </div>
                          <p className="text-xs text-gray-600">{task.recommendation.justification}</p>
                        </div>
                      )}

                      {/* Timestamps */}
                      <div className="flex items-center space-x-4 text-xs text-gray-500 mb-2">
                        <span>Created: {formatTime(task.createdAt)}</span>
                        {task.executedAt && <span>Executed: {formatTime(task.executedAt)}</span>}
                      </div>

                      {/* Execution Logs Toggle */}
                      {task.executionLog.length > 0 && (
                        <button
                          onClick={() => toggleTaskExpansion(task.id)}
                          className="inline-flex items-center text-sm text-blue-600 hover:text-blue-700 font-medium"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUpIcon className="h-4 w-4 mr-1" />
                              Hide Execution Logs
                            </>
                          ) : (
                            <>
                              <ChevronDownIcon className="h-4 w-4 mr-1" />
                              Show Execution Logs ({task.executionLog.length})
                            </>
                          )}
                        </button>
                      )}

                      {/* Execution Logs */}
                      {isExpanded && task.executionLog.length > 0 && (
                        <div className="mt-3 bg-gray-900 rounded-lg p-4 text-xs font-mono">
                          <div className="text-green-400 mb-2">Execution Log:</div>
                          <div className="space-y-1">
                            {task.executionLog.map((log, index) => (
                              <div
                                key={index}
                                className={`${
                                  log.result === 'success' ? 'text-green-300' : 'text-red-300'
                                }`}
                              >
                                <span className="text-gray-400">[{formatTime(log.timestamp)}]</span>{' '}
                                {log.action}: {log.details}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Action Button */}
                    {task.status === 'pending' && onExecute && (
                      <div className="ml-4">
                        <button
                          onClick={() => handleExecuteClick(task)}
                          disabled={isExecuting}
                          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          <PlayIcon className="h-4 w-4 mr-2" />
                          {isExecuting ? 'Executing...' : 'Execute'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && selectedTask && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full mx-4">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Confirm Task Execution</h3>
            </div>
            <div className="px-6 py-4">
              <p className="text-sm text-gray-700 mb-4">
                Are you sure you want to execute this task? This action will be logged and may trigger
                external systems.
              </p>
              <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                <div className="flex items-center space-x-2 mb-2">
                  <span className="text-xl">{getTaskTypeIcon(selectedTask.type)}</span>
                  <span className="text-sm font-medium text-gray-900 capitalize">
                    {selectedTask.type} Task
                  </span>
                </div>
                <p className="text-sm text-gray-700 mb-2">{selectedTask.description}</p>
                {selectedTask.recommendation && (
                  <p className="text-xs text-gray-600">
                    Related to: {selectedTask.recommendation.justification}
                  </p>
                )}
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
                onClick={confirmExecution}
                className="px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500"
              >
                Execute Task
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
