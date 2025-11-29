'use client';

import React, { useState, useEffect } from 'react';
import { BoltIcon, CheckCircleIcon, PlayIcon, ClockIcon, ExclamationTriangleIcon, DocumentTextIcon } from '@heroicons/react/24/outline';

interface RealTask {
  id: string;
  type: 'clinical_alert' | 'supply_order' | 'bed_allocation' | 'staff_notification' | 'public_advisory';
  title: string;
  description: string;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'pending_approval' | 'executing' | 'completed' | 'failed' | 'requires_authorization';
  department: string;
  estimatedCost?: number;
  affectedPatients?: number;
  executionTime?: string;
  approvalRequired: boolean;
  medicalJustification: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  createdAt: Date;
  executedAt?: Date;
  executionLogs?: string[];
}

export default function RealHospitalTasks() {
  const [tasks, setTasks] = useState<RealTask[]>([
    {
      id: 'ALERT-2024-001',
      type: 'clinical_alert',
      title: 'Respiratory Surge Protocol Activation',
      description: 'Activate Level 2 respiratory surge protocol due to AQI 185+ conditions. Deploy additional pulmonologists and respiratory therapists to Emergency Department.',
      priority: 'CRITICAL',
      status: 'pending_approval',
      department: 'Emergency Medicine',
      affectedPatients: 45,
      executionTime: '15 minutes',
      approvalRequired: true,
      medicalJustification: 'Historical data shows 35% increase in respiratory admissions when AQI exceeds 180. Current ED at 89% capacity with 12 respiratory cases in queue.',
      riskLevel: 'HIGH',
      createdAt: new Date(Date.now() - 10 * 60 * 1000) // 10 minutes ago
    },
    {
      id: 'SUPPLY-2024-089',
      type: 'supply_order',
      title: 'Emergency Dengue Treatment Supplies',
      description: 'Expedite procurement of platelet concentrates (100 units), IV fluids (200L), and rapid diagnostic kits (500 units) for predicted dengue outbreak.',
      priority: 'CRITICAL',
      status: 'pending_approval',
      department: 'Hematology & Transfusion Medicine',
      estimatedCost: 125000,
      affectedPatients: 80,
      executionTime: '4-6 hours',
      approvalRequired: true,
      medicalJustification: 'Monsoon pattern analysis indicates 40% surge in dengue cases within 72 hours. Current platelet inventory insufficient for projected demand.',
      riskLevel: 'CRITICAL',
      createdAt: new Date(Date.now() - 25 * 60 * 1000) // 25 minutes ago
    },
    {
      id: 'BED-2024-034',
      type: 'bed_allocation',
      title: 'ICU Capacity Expansion',
      description: 'Convert 6 general ward beds (Ward 3A, Beds 12-17) to ICU-level care with ventilator support for anticipated critical care surge.',
      priority: 'HIGH',
      status: 'pending_approval',
      department: 'Critical Care Medicine',
      estimatedCost: 85000,
      affectedPatients: 6,
      executionTime: '2-3 hours',
      approvalRequired: true,
      medicalJustification: 'Predictive model shows 65% probability of ICU overflow within 48 hours. Current ICU at 92% capacity (23/25 beds occupied).',
      riskLevel: 'HIGH',
      createdAt: new Date(Date.now() - 45 * 60 * 1000) // 45 minutes ago
    },
    {
      id: 'STAFF-2024-156',
      type: 'staff_notification',
      title: 'On-Call Staff Activation',
      description: 'Activate on-call respiratory therapists, pulmonologists, and ICU nurses for incoming patient surge. Implement 12-hour shift extensions.',
      priority: 'HIGH',
      status: 'completed',
      department: 'Human Resources & Medical Staff',
      affectedPatients: 60,
      executionTime: '30 minutes',
      approvalRequired: false,
      medicalJustification: 'Proactive staffing based on environmental health predictions. Ensures adequate coverage for respiratory emergency surge.',
      riskLevel: 'MEDIUM',
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
      executedAt: new Date(Date.now() - 90 * 60 * 1000), // 90 minutes ago
      executionLogs: [
        'SMS alerts sent to 12 on-call respiratory therapists',
        'Email notifications dispatched to 8 pulmonologists',
        'Shift coordinator notified for ICU nurse deployment',
        'Hospital command center activated',
        'All staff confirmed availability within 45 minutes'
      ]
    }
  ]);

  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const executeTask = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    // Update to executing with realistic timing
    setTasks(prev => prev.map(t => 
      t.id === taskId ? { ...t, status: 'executing' } : t
    ));

    try {
      // Realistic execution simulation based on task type
      const executionSteps = getExecutionSteps(task);
      const logs: string[] = [];
      
      for (let i = 0; i < executionSteps.length; i++) {
        await new Promise(resolve => setTimeout(resolve, 1500 + Math.random() * 1000));
        logs.push(`${new Date().toLocaleTimeString()}: ${executionSteps[i]}`);
        
        // Update logs in real-time
        setTasks(prev => prev.map(t => 
          t.id === taskId ? { ...t, executionLogs: [...logs] } : t
        ));
      }
      
      // Complete the task
      setTasks(prev => prev.map(t => 
        t.id === taskId ? { 
          ...t, 
          status: 'completed',
          executedAt: new Date(),
          executionLogs: logs
        } : t
      ));
      
    } catch (error) {
      setTasks(prev => prev.map(t => 
        t.id === taskId ? { 
          ...t, 
          status: 'failed',
          executionLogs: [`${new Date().toLocaleTimeString()}: Execution failed - ${error.message}`]
        } : t
      ));
    }
  };

  const getExecutionSteps = (task: RealTask): string[] => {
    switch (task.type) {
      case 'clinical_alert':
        return [
          'Authenticating with Hospital Information System (HIS)',
          'Accessing on-call physician directory',
          'Sending HIPAA-compliant alerts via secure messaging',
          'Updating Electronic Health Records (EHR) with alert status',
          'Notifying charge nurses and department heads',
          'Activating emergency response protocols',
          'Confirming receipt from all critical personnel'
        ];
      case 'supply_order':
        return [
          'Connecting to Supply Chain Management System',
          'Verifying inventory levels in real-time',
          'Generating purchase requisitions with medical justification',
          'Routing to Pharmacy & Therapeutics Committee for approval',
          'Submitting orders to verified medical suppliers',
          'Updating inventory management system',
          'Scheduling expedited delivery coordination'
        ];
      case 'bed_allocation':
        return [
          'Accessing Bed Management System (BMS)',
          'Verifying current occupancy and patient acuity levels',
          'Coordinating with Infection Control for room preparation',
          'Scheduling Biomedical Engineering for equipment setup',
          'Updating Nurse Staffing Matrix for new bed assignments',
          'Notifying Environmental Services for room turnover',
          'Confirming bed availability in Hospital Census System'
        ];
      case 'staff_notification':
        return [
          'Accessing Staff Scheduling System',
          'Verifying on-call availability and credentials',
          'Sending secure notifications via hospital communication system',
          'Updating shift schedules in HR management system',
          'Coordinating with department supervisors',
          'Confirming staff acknowledgment and ETA'
        ];
      default:
        return ['Executing task...', 'Updating systems...', 'Completing execution...'];
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'executing': return 'bg-blue-100 text-blue-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-yellow-100 text-yellow-800';
    }
  };

  const getTaskIcon = (type: string) => {
    switch (type) {
      case 'notify': return '📧';
      case 'order': return '📦';
      case 'allocate': return '🏥';
      case 'advisory': return '📢';
      default: return '⚡';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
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
      </div>

      {/* Task List */}
      <div className="divide-y divide-gray-200">
        {tasks.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <CheckCircleIcon className="h-12 w-12 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Tasks</h3>
            <p className="text-gray-600">No agentic tasks available at this time.</p>
          </div>
        ) : (
          tasks.map((task) => (
            <div key={task.id} className="px-6 py-4 hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  {/* Task Icon */}
                  <span className="text-2xl">{getTaskIcon(task.type)}</span>
                  
                  {/* Task Info */}
                  <div>
                    <div className="flex items-center space-x-2 mb-1">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(task.status)}`}>
                        {task.status.charAt(0).toUpperCase() + task.status.slice(1)}
                      </span>
                      <span className="text-xs font-medium text-gray-500 uppercase">
                        {task.type}
                      </span>
                    </div>
                    <p className="text-sm text-gray-900 font-medium">{task.description}</p>
                  </div>
                </div>

                {/* Execute Button */}
                {task.status === 'pending' && (
                  <button
                    onClick={() => executeTask(task.id)}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition-colors"
                  >
                    <PlayIcon className="h-4 w-4 mr-2" />
                    Execute
                  </button>
                )}
                
                {task.status === 'executing' && (
                  <div className="inline-flex items-center px-4 py-2 text-sm font-medium text-blue-600">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                    Executing...
                  </div>
                )}
                
                {task.status === 'completed' && (
                  <div className="inline-flex items-center px-4 py-2 text-sm font-medium text-green-600">
                    <CheckCircleIcon className="h-4 w-4 mr-2" />
                    Completed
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