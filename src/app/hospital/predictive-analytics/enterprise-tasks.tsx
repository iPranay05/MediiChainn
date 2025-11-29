'use client';

import React, { useState, useEffect } from 'react';
import { 
  ShieldCheckIcon, 
  ExclamationTriangleIcon, 
  ClockIcon, 
  UserGroupIcon,
  DocumentTextIcon,
  CurrencyDollarIcon,
  ChartBarIcon,
  BellIcon,
  CheckCircleIcon,
  XCircleIcon,
  PlayIcon,
  PauseIcon,
  ArrowPathIcon,
  EyeIcon,
  ChevronDownIcon,
  ChevronRightIcon
} from '@heroicons/react/24/outline';

interface EnterpriseTask {
  id: string;
  workflowId: string;
  taskType: 'CLINICAL_PROTOCOL' | 'SUPPLY_CHAIN' | 'CAPACITY_MGMT' | 'STAFF_DEPLOYMENT' | 'QUALITY_ASSURANCE';
  title: string;
  description: string;
  clinicalJustification: string;
  priority: 'P1_CRITICAL' | 'P2_HIGH' | 'P3_MEDIUM' | 'P4_LOW';
  status: 'PENDING_REVIEW' | 'APPROVED' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'REQUIRES_ESCALATION';
  assignedDepartment: string;
  requestedBy: {
    name: string;
    role: string;
    department: string;
    timestamp: Date;
  };
  approvalChain: {
    role: string;
    name: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    timestamp?: Date;
    comments?: string;
  }[];
  metrics: {
    estimatedCost?: number;
    affectedPatients: number;
    estimatedDuration: string;
    riskScore: number;
    confidenceLevel: number;
  };
  compliance: {
    jcahoCompliant: boolean;
    hipaaReviewed: boolean;
    qualityAssured: boolean;
    budgetApproved: boolean;
  };
  executionPlan: {
    steps: string[];
    currentStep?: number;
    systemsInvolved: string[];
    rollbackPlan: string[];
  };
  realTimeData: {
    currentCapacity?: number;
    inventoryLevels?: Record<string, number>;
    staffAvailability?: Record<string, number>;
    patientFlow?: number;
  };
  auditTrail: {
    timestamp: Date;
    action: string;
    user: string;
    details: string;
  }[];
}

export default function EnterpriseTaskManagement() {
  const [selectedHospital, setSelectedHospital] = useState('medichain-mumbai');
  
  const hospitalConfigs = {
    'medichain-mumbai': {
      name: 'MediChain Hospital Mumbai',
      capacity: 450,
      icuBeds: 45,
      staff: { doctors: 120, nurses: 280 },
      budget: 125000
    },
    'apollo-chennai': {
      name: 'Apollo Hospitals Chennai',
      capacity: 500,
      icuBeds: 60,
      staff: { doctors: 150, nurses: 350 },
      budget: 200000
    },
    'aiims-delhi': {
      name: 'AIIMS New Delhi',
      capacity: 2000,
      icuBeds: 200,
      staff: { doctors: 800, nurses: 1200 },
      budget: 500000
    },
    'fortis-bangalore': {
      name: 'Fortis Hospital Bangalore',
      capacity: 300,
      icuBeds: 35,
      staff: { doctors: 90, nurses: 200 },
      budget: 100000
    }
  };

  const currentHospital = hospitalConfigs[selectedHospital];
  
  const [tasks, setTasks] = useState<EnterpriseTask[]>([
    {
      id: 'WF-2024-11-29-001',
      workflowId: 'RESP-SURGE-PROTOCOL-001',
      taskType: 'CLINICAL_PROTOCOL',
      title: 'Respiratory Surge Protocol - Level 2 Activation',
      description: 'Implement Level 2 respiratory surge protocol in response to AQI 185+ environmental conditions and predictive modeling indicating 35% increase in respiratory admissions within 6 hours.',
      clinicalJustification: 'Environmental Health Intelligence System (EHIS) indicates severe air quality deterioration. Historical correlation analysis shows 89% probability of respiratory case surge. Current ED respiratory cases: 23 (normal: 8). Predictive model confidence: 94.2%.',
      priority: 'P1_CRITICAL',
      status: 'PENDING_REVIEW',
      assignedDepartment: 'Emergency Medicine & Pulmonology',
      requestedBy: {
        name: 'Dr. Sarah Chen, MD',
        role: 'Chief Medical Officer',
        department: 'Executive Medical Staff',
        timestamp: new Date(Date.now() - 8 * 60 * 1000)
      },
      approvalChain: [
        {
          role: 'Department Head - Emergency Medicine',
          name: 'Dr. Michael Rodriguez, MD',
          status: 'APPROVED',
          timestamp: new Date(Date.now() - 5 * 60 * 1000),
          comments: 'Approved. Current ED census supports activation criteria.'
        },
        {
          role: 'Chief of Pulmonology',
          name: 'Dr. Jennifer Kim, MD',
          status: 'PENDING'
        },
        {
          role: 'Hospital Administrator',
          name: 'Robert Johnson, MBA',
          status: 'PENDING'
        }
      ],
      metrics: {
        affectedPatients: 45,
        estimatedDuration: '4-6 hours',
        riskScore: 8.7,
        confidenceLevel: 94.2,
        estimatedCost: 15000
      },
      compliance: {
        jcahoCompliant: true,
        hipaaReviewed: true,
        qualityAssured: false,
        budgetApproved: false
      },
      executionPlan: {
        steps: [
          'Activate on-call pulmonology team (4 physicians)',
          'Deploy additional respiratory therapists to ED',
          'Prepare negative pressure rooms (Rooms 12-16)',
          'Increase oxygen supply capacity by 40%',
          'Notify ICU for potential overflow patients',
          'Update EHR with surge protocol flags'
        ],
        systemsInvolved: ['Epic EHR', 'Philips Patient Monitoring', 'GE Healthcare HVAC', 'Cerner PowerChart'],
        rollbackPlan: [
          'Deactivate surge protocols if census drops below threshold',
          'Return staff to normal assignments',
          'Reset room configurations to standard'
        ]
      },
      realTimeData: {
        currentCapacity: 89,
        staffAvailability: {
          'Pulmonologists': 3,
          'Respiratory Therapists': 8,
          'ED Nurses': 12
        },
        patientFlow: 23
      },
      auditTrail: [
        {
          timestamp: new Date(Date.now() - 8 * 60 * 1000),
          action: 'TASK_CREATED',
          user: 'Dr. Sarah Chen',
          details: 'Task created based on EHIS alert EHIS-2024-1129-003'
        },
        {
          timestamp: new Date(Date.now() - 5 * 60 * 1000),
          action: 'APPROVAL_GRANTED',
          user: 'Dr. Michael Rodriguez',
          details: 'Emergency Medicine approval granted with conditions'
        }
      ]
    },
    {
      id: 'WF-2024-11-29-002',
      workflowId: 'SUPPLY-DENGUE-CRITICAL-001',
      taskType: 'SUPPLY_CHAIN',
      title: 'Critical Dengue Treatment Supply Procurement',
      description: 'Emergency procurement of dengue-specific medical supplies based on epidemiological forecasting model predicting 40% case increase within 72 hours.',
      clinicalJustification: 'Infectious Disease Surveillance System indicates dengue vector activity surge. Current platelet inventory: 45 units (critical threshold: 80 units). Monsoon weather pattern analysis supports outbreak probability of 87.3%.',
      priority: 'P1_CRITICAL',
      status: 'IN_PROGRESS',
      assignedDepartment: 'Supply Chain & Hematology',
      requestedBy: {
        name: 'Dr. Priya Sharma, MD',
        role: 'Chief of Infectious Diseases',
        department: 'Internal Medicine',
        timestamp: new Date(Date.now() - 45 * 60 * 1000)
      },
      approvalChain: [
        {
          role: 'Pharmacy Director',
          name: 'PharmD Lisa Wong',
          status: 'APPROVED',
          timestamp: new Date(Date.now() - 35 * 60 * 1000),
          comments: 'Approved for expedited procurement. Vendor contracts activated.'
        },
        {
          role: 'Chief Financial Officer',
          name: 'David Park, CPA',
          status: 'APPROVED',
          timestamp: new Date(Date.now() - 30 * 60 * 1000),
          comments: 'Emergency budget allocation approved - $125,000'
        }
      ],
      metrics: {
        estimatedCost: 125000,
        affectedPatients: 80,
        estimatedDuration: '4-6 hours',
        riskScore: 9.1,
        confidenceLevel: 87.3
      },
      compliance: {
        jcahoCompliant: true,
        hipaaReviewed: true,
        qualityAssured: true,
        budgetApproved: true
      },
      executionPlan: {
        steps: [
          'Contact primary vendor: MedSupply Solutions',
          'Verify platelet concentrate availability (100 units)',
          'Expedite IV fluid procurement (200L normal saline)',
          'Order rapid dengue diagnostic kits (500 units)',
          'Coordinate emergency delivery logistics',
          'Update inventory management system'
        ],
        currentStep: 3,
        systemsInvolved: ['SAP Supply Chain', 'Epic Inventory', 'Vendor Portal', 'Cold Chain Monitoring'],
        rollbackPlan: [
          'Cancel pending orders if outbreak probability drops below 60%',
          'Redistribute excess inventory to partner hospitals'
        ]
      },
      realTimeData: {
        inventoryLevels: {
          'Platelet Concentrates': 45,
          'IV Normal Saline': 180,
          'Dengue Rapid Tests': 120
        }
      },
      auditTrail: [
        {
          timestamp: new Date(Date.now() - 45 * 60 * 1000),
          action: 'TASK_CREATED',
          user: 'Dr. Priya Sharma',
          details: 'Emergency supply request based on epidemiological model EPI-2024-DEN-003'
        },
        {
          timestamp: new Date(Date.now() - 20 * 60 * 1000),
          action: 'EXECUTION_STARTED',
          user: 'System Automation',
          details: 'Vendor notification sent, delivery ETA: 4 hours'
        }
      ]
    }
  ]);

  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const executeTask = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    try {
      // Update status to in progress
      setTasks(prev => prev.map(t => 
        t.id === taskId ? { 
          ...t, 
          status: 'IN_PROGRESS',
          auditTrail: [
            ...t.auditTrail,
            {
              timestamp: new Date(),
              action: 'EXECUTION_INITIATED',
              user: 'System Administrator',
              details: 'Real hospital system integration initiated'
            }
          ]
        } : t
      ));

      // Call the REAL backend API
      const response = await fetch('/api/hospital/execute-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId: task.id,
          taskType: task.taskType,
          hospitalId: currentHospital.name,
          executionPlan: task.executionPlan
        })
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      const result = await response.json();

      // Update with real execution results
      setTasks(prev => prev.map(t => 
        t.id === taskId ? { 
          ...t, 
          status: result.success ? 'COMPLETED' : 'FAILED',
          auditTrail: [
            ...t.auditTrail,
            ...result.executionLogs.map((log: any) => ({
              timestamp: new Date(log.timestamp),
              action: log.action,
              user: log.user || 'System Integration',
              details: log.details
            })),
            {
              timestamp: new Date(),
              action: result.success ? 'TASK_COMPLETED' : 'TASK_FAILED',
              user: 'Hospital Integration System',
              details: result.message || 'Task execution completed'
            }
          ]
        } : t
      ));

      // Show real results to user
      if (result.success) {
        alert(`✅ Task Executed Successfully!\n\n${result.message}\n\nReal systems updated:\n${result.systemsUpdated?.join('\n') || 'Hospital database updated'}`);
      } else {
        alert(`❌ Task Execution Failed!\n\n${result.error}`);
      }

    } catch (error) {
      console.error('Task execution failed:', error);
      
      // Update status to failed
      setTasks(prev => prev.map(t => 
        t.id === taskId ? { 
          ...t, 
          status: 'FAILED',
          auditTrail: [
            ...t.auditTrail,
            {
              timestamp: new Date(),
              action: 'EXECUTION_FAILED',
              user: 'System Error Handler',
              details: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
          ]
        } : t
      ));

      alert(`❌ System Error!\n\n${error instanceof Error ? error.message : 'Unknown error'}\n\nPlease check system connectivity and try again.`);
    }
  };

  const toggleExpanded = (taskId: string) => {
    setExpandedTasks(prev => {
      const newSet = new Set(prev);
      if (newSet.has(taskId)) {
        newSet.delete(taskId);
      } else {
        newSet.add(taskId);
      }
      return newSet;
    });
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'P1_CRITICAL': return 'bg-red-100 text-red-800 border-red-300';
      case 'P2_HIGH': return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'P3_MEDIUM': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'P4_LOW': return 'bg-green-100 text-green-800 border-green-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING_REVIEW': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'APPROVED': return 'bg-green-100 text-green-800 border-green-300';
      case 'IN_PROGRESS': return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'COMPLETED': return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'FAILED': return 'bg-red-100 text-red-800 border-red-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getTaskTypeIcon = (type: string) => {
    switch (type) {
      case 'CLINICAL_PROTOCOL': return <ShieldCheckIcon className="h-5 w-5" />;
      case 'SUPPLY_CHAIN': return <DocumentTextIcon className="h-5 w-5" />;
      case 'CAPACITY_MGMT': return <ChartBarIcon className="h-5 w-5" />;
      case 'STAFF_DEPLOYMENT': return <UserGroupIcon className="h-5 w-5" />;
      default: return <BellIcon className="h-5 w-5" />;
    }
  };

  return (
    <div className="bg-white">
      {/* Header */}
      <div className="border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Clinical Decision Support System</h1>
            <p className="text-sm text-gray-600 mt-1">
              AI-Powered Workflow Automation • Real-time Clinical Intelligence • Enterprise Integration
            </p>
            <div className="mt-2">
              <select 
                value={selectedHospital}
                onChange={(e) => setSelectedHospital(e.target.value)}
                className="text-sm border border-gray-300 rounded-md px-3 py-1 bg-white"
              >
                <option value="medichain-mumbai">MediChain Hospital Mumbai</option>
                <option value="apollo-chennai">Apollo Hospitals Chennai</option>
                <option value="aiims-delhi">AIIMS New Delhi</option>
                <option value="fortis-bangalore">Fortis Hospital Bangalore</option>
              </select>
              <span className="ml-3 text-xs text-gray-500">
                {currentHospital.capacity} beds • {currentHospital.icuBeds} ICU • {currentHospital.staff.doctors} doctors
              </span>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <div className="text-sm font-medium text-gray-900">{currentTime.toLocaleTimeString()}</div>
              <div className="text-xs text-gray-500">{currentTime.toLocaleDateString()}</div>
            </div>
            <div className="h-8 w-8 bg-green-500 rounded-full flex items-center justify-center">
              <div className="h-2 w-2 bg-white rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Task List */}
      <div className="divide-y divide-gray-200">
        {tasks.map((task) => {
          const isExpanded = expandedTasks.has(task.id);
          const canExecute = task.status === 'APPROVED' || task.status === 'PENDING_REVIEW';
          
          return (
            <div key={task.id} className="hover:bg-gray-50 transition-colors">
              {/* Main Task Row */}
              <div className="px-6 py-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    {/* Task Header */}
                    <div className="flex items-center space-x-3 mb-3">
                      <button
                        onClick={() => toggleExpanded(task.id)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        {isExpanded ? (
                          <ChevronDownIcon className="h-5 w-5" />
                        ) : (
                          <ChevronRightIcon className="h-5 w-5" />
                        )}
                      </button>
                      
                      <div className={`p-2 rounded-lg ${task.taskType === 'CLINICAL_PROTOCOL' ? 'bg-red-100' : task.taskType === 'SUPPLY_CHAIN' ? 'bg-blue-100' : 'bg-green-100'}`}>
                        {getTaskTypeIcon(task.taskType)}
                      </div>
                      
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs font-mono text-gray-500">{task.id}</span>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getPriorityColor(task.priority)}`}>
                            {task.priority.replace('_', ' ')}
                          </span>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(task.status)}`}>
                            {task.status.replace('_', ' ')}
                          </span>
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mt-1">{task.title}</h3>
                      </div>
                    </div>

                    {/* Task Description */}
                    <p className="text-sm text-gray-700 mb-3 ml-8">{task.description}</p>

                    {/* Key Metrics */}
                    <div className="flex items-center space-x-6 ml-8 text-sm text-gray-600">
                      <div className="flex items-center space-x-1">
                        <UserGroupIcon className="h-4 w-4" />
                        <span>{task.metrics.affectedPatients} patients</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <ClockIcon className="h-4 w-4" />
                        <span>{task.metrics.estimatedDuration}</span>
                      </div>
                      {task.metrics.estimatedCost && (
                        <div className="flex items-center space-x-1">
                          <CurrencyDollarIcon className="h-4 w-4" />
                          <span>${task.metrics.estimatedCost.toLocaleString()}</span>
                        </div>
                      )}
                      <div className="flex items-center space-x-1">
                        <ChartBarIcon className="h-4 w-4" />
                        <span>{task.metrics.confidenceLevel}% confidence</span>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center space-x-2 ml-4">
                    {canExecute && (
                      <button
                        onClick={() => executeTask(task.id)}
                        disabled={task.status === 'IN_PROGRESS'}
                        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {task.status === 'IN_PROGRESS' ? (
                          <>
                            <ArrowPathIcon className="h-4 w-4 mr-2 animate-spin" />
                            Executing...
                          </>
                        ) : (
                          <>
                            <PlayIcon className="h-4 w-4 mr-2" />
                            Execute
                          </>
                        )}
                      </button>
                    )}
                    
                    <button className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">
                      <EyeIcon className="h-4 w-4 mr-1" />
                      Details
                    </button>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="mt-4 ml-8 space-y-4">
                    {/* Clinical Justification */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <h4 className="text-sm font-semibold text-blue-900 mb-2">Clinical Justification</h4>
                      <p className="text-sm text-blue-800">{task.clinicalJustification}</p>
                    </div>

                    {/* Approval Chain */}
                    <div>
                      <h4 className="text-sm font-semibold text-gray-900 mb-2">Approval Chain</h4>
                      <div className="space-y-2">
                        {task.approvalChain.map((approval, index) => (
                          <div key={index} className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
                            <div>
                              <div className="text-sm font-medium text-gray-900">{approval.name}</div>
                              <div className="text-xs text-gray-500">{approval.role}</div>
                            </div>
                            <div className="flex items-center space-x-2">
                              {approval.status === 'APPROVED' && <CheckCircleIcon className="h-5 w-5 text-green-500" />}
                              {approval.status === 'REJECTED' && <XCircleIcon className="h-5 w-5 text-red-500" />}
                              {approval.status === 'PENDING' && <ClockIcon className="h-5 w-5 text-yellow-500" />}
                              <span className={`text-xs font-medium ${
                                approval.status === 'APPROVED' ? 'text-green-700' :
                                approval.status === 'REJECTED' ? 'text-red-700' : 'text-yellow-700'
                              }`}>
                                {approval.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Execution Progress */}
                    {task.status === 'IN_PROGRESS' && task.executionPlan.currentStep && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 mb-2">Execution Progress</h4>
                        <div className="space-y-2">
                          {task.executionPlan.steps.map((step, index) => (
                            <div key={index} className={`flex items-center space-x-2 p-2 rounded ${
                              index < task.executionPlan.currentStep! ? 'bg-green-50 text-green-800' :
                              index === task.executionPlan.currentStep! - 1 ? 'bg-blue-50 text-blue-800' :
                              'bg-gray-50 text-gray-600'
                            }`}>
                              {index < task.executionPlan.currentStep! ? (
                                <CheckCircleIcon className="h-4 w-4 text-green-500" />
                              ) : index === task.executionPlan.currentStep! - 1 ? (
                                <ArrowPathIcon className="h-4 w-4 text-blue-500 animate-spin" />
                              ) : (
                                <ClockIcon className="h-4 w-4 text-gray-400" />
                              )}
                              <span className="text-sm">{step}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Real-time Data */}
                    {task.realTimeData && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 mb-2">Real-time System Data</h4>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          {task.realTimeData.currentCapacity && (
                            <div className="bg-white border border-gray-200 rounded-lg p-3">
                              <div className="text-xs text-gray-500">Current Capacity</div>
                              <div className="text-lg font-semibold text-gray-900">{task.realTimeData.currentCapacity}%</div>
                            </div>
                          )}
                          {task.realTimeData.patientFlow && (
                            <div className="bg-white border border-gray-200 rounded-lg p-3">
                              <div className="text-xs text-gray-500">Active Cases</div>
                              <div className="text-lg font-semibold text-gray-900">{task.realTimeData.patientFlow}</div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}