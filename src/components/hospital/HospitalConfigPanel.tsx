'use client';

import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { 
  HospitalConfig, 
  DepartmentCapacity, 
  DepartmentStaffing,
  ConfigValidationError 
} from '@/types/hospital-config';

interface HospitalConfigPanelProps {
  hospitalId: string;
  initialConfig?: HospitalConfig;
  onSave?: (config: HospitalConfig) => void;
}

export const HospitalConfigPanel: React.FC<HospitalConfigPanelProps> = ({
  hospitalId,
  initialConfig,
  onSave
}) => {
  const [config, setConfig] = useState<HospitalConfig | null>(initialConfig || null);
  const [isLoading, setIsLoading] = useState(!initialConfig);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<ConfigValidationError[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'capacity' | 'staffing' | 'thresholds' | 'notifications'>('capacity');

  useEffect(() => {
    if (!initialConfig) {
      loadConfig();
    }
  }, [hospitalId]);

  const loadConfig = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/hospital/config?hospitalId=${hospitalId}`);
      if (response.ok) {
        const data = await response.json();
        setConfig(data.config);
      }
    } catch (error) {
      console.error('Error loading config:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!config) return;

    setIsSaving(true);
    setErrors([]);
    setSuccessMessage(null);

    try {
      const response = await fetch('/api/hospital/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hospitalId,
          updates: config,
          recalculateRiskScores: true
        })
      });

      const data = await response.json();

      if (response.ok) {
        setConfig(data.config);
        setSuccessMessage(
          `Configuration saved successfully. ${
            data.riskScoresRecalculated 
              ? `${data.affectedPredictions} predictions recalculated.` 
              : ''
          }`
        );
        onSave?.(data.config);
      } else {
        setErrors(data.validationErrors || [{ field: 'general', message: data.error, severity: 'error' }]);
      }
    } catch (error) {
      setErrors([{ field: 'general', message: 'Failed to save configuration', severity: 'error' }]);
    } finally {
      setIsSaving(false);
    }
  };

  const updateCapacity = (field: keyof HospitalConfig['capacity'], value: any) => {
    if (!config) return;
    setConfig({
      ...config,
      capacity: {
        ...config.capacity,
        [field]: value
      }
    });
  };

  const updateDepartmentCapacity = (index: number, field: keyof DepartmentCapacity, value: any) => {
    if (!config) return;
    const departments = [...config.capacity.departments];
    departments[index] = { ...departments[index], [field]: value };
    updateCapacity('departments', departments);
  };

  const updateStaffing = (index: number, field: keyof DepartmentStaffing, value: any) => {
    if (!config) return;
    const departments = [...config.staffing.departments];
    departments[index] = { ...departments[index], [field]: value };
    setConfig({
      ...config,
      staffing: {
        ...config.staffing,
        departments
      }
    });
  };

  const updateThreshold = (field: keyof HospitalConfig['alertThresholds'], value: number) => {
    if (!config) return;
    setConfig({
      ...config,
      alertThresholds: {
        ...config.alertThresholds,
        [field]: value
      }
    });
  };

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="ml-3 text-gray-600">Loading configuration...</p>
        </div>
      </Card>
    );
  }

  if (!config) {
    return (
      <Alert variant="destructive">
        <p>Failed to load hospital configuration</p>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      {/* Success Message */}
      {successMessage && (
        <Alert className="bg-green-50 border-green-200">
          <p className="text-green-800">{successMessage}</p>
        </Alert>
      )}

      {/* Validation Errors */}
      {errors.length > 0 && (
        <Alert variant="destructive">
          <div>
            <p className="font-semibold mb-2">Validation Errors:</p>
            <ul className="list-disc list-inside space-y-1">
              {errors.map((error, index) => (
                <li key={index}>{error.field}: {error.message}</li>
              ))}
            </ul>
          </div>
        </Alert>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-4">
          {[
            { id: 'capacity', label: 'Bed Capacity' },
            { id: 'staffing', label: 'Staffing' },
            { id: 'thresholds', label: 'Alert Thresholds' },
            { id: 'notifications', label: 'Notifications' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-2 px-4 font-medium border-b-2 transition ${
                activeTab === tab.id
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <Card className="p-6">
        {activeTab === 'capacity' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-4">Hospital Capacity Configuration</h3>
              
              {/* Total Beds */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Total Beds
                </label>
                <input
                  type="number"
                  value={config.capacity.totalBeds}
                  onChange={(e) => updateCapacity('totalBeds', parseInt(e.target.value))}
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  min="0"
                />
              </div>

              {/* Department Capacities */}
              <div>
                <h4 className="font-medium mb-3">Department Capacities</h4>
                <div className="space-y-4">
                  {config.capacity.departments.map((dept, index) => (
                    <div key={dept.id} className="border rounded-lg p-4 bg-gray-50">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Department Name
                          </label>
                          <input
                            type="text"
                            value={dept.name}
                            onChange={(e) => updateDepartmentCapacity(index, 'name', e.target.value)}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Number of Beds
                          </label>
                          <input
                            type="number"
                            value={dept.beds}
                            onChange={(e) => updateDepartmentCapacity(index, 'beds', parseInt(e.target.value))}
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                            min="0"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'staffing' && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold mb-4">Staffing Configuration</h3>
            <div className="space-y-4">
              {config.staffing.departments.map((dept, index) => (
                <div key={dept.departmentId} className="border rounded-lg p-4 bg-gray-50">
                  <h4 className="font-medium mb-3">{dept.department}</h4>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Doctors
                      </label>
                      <input
                        type="number"
                        value={dept.doctors}
                        onChange={(e) => updateStaffing(index, 'doctors', parseInt(e.target.value))}
                        className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Nurses
                      </label>
                      <input
                        type="number"
                        value={dept.nurses}
                        onChange={(e) => updateStaffing(index, 'nurses', parseInt(e.target.value))}
                        className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Support Staff
                      </label>
                      <input
                        type="number"
                        value={dept.support}
                        onChange={(e) => updateStaffing(index, 'support', parseInt(e.target.value))}
                        className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        min="0"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 mt-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Number of Shifts
                      </label>
                      <input
                        type="number"
                        value={dept.shifts}
                        onChange={(e) => updateStaffing(index, 'shifts', parseInt(e.target.value))}
                        className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        min="1"
                        max="4"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Hours per Shift
                      </label>
                      <input
                        type="number"
                        value={dept.shiftHours}
                        onChange={(e) => updateStaffing(index, 'shiftHours', parseInt(e.target.value))}
                        className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        min="1"
                        max="24"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'thresholds' && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold mb-4">Alert Thresholds</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Patient Load Warning (%)
                  </label>
                  <input
                    type="number"
                    value={config.alertThresholds.patientLoadWarning}
                    onChange={(e) => updateThreshold('patientLoadWarning', parseInt(e.target.value))}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    min="0"
                    max="100"
                  />
                  <p className="text-xs text-gray-500 mt-1">Alert when predicted load exceeds this percentage</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Patient Load Critical (%)
                  </label>
                  <input
                    type="number"
                    value={config.alertThresholds.patientLoadCritical}
                    onChange={(e) => updateThreshold('patientLoadCritical', parseInt(e.target.value))}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    min="0"
                    max="100"
                  />
                  <p className="text-xs text-gray-500 mt-1">Critical alert threshold</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Disease Spike Threshold (%)
                  </label>
                  <input
                    type="number"
                    value={config.alertThresholds.diseaseSpikeThreshold}
                    onChange={(e) => updateThreshold('diseaseSpikeThreshold', parseInt(e.target.value))}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    min="0"
                    max="500"
                  />
                  <p className="text-xs text-gray-500 mt-1">Percentage increase to trigger disease spike alert</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Capacity Warning (%)
                  </label>
                  <input
                    type="number"
                    value={config.alertThresholds.capacityWarning}
                    onChange={(e) => updateThreshold('capacityWarning', parseInt(e.target.value))}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    min="0"
                    max="100"
                  />
                  <p className="text-xs text-gray-500 mt-1">Warn when capacity utilization exceeds this</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Capacity Critical (%)
                  </label>
                  <input
                    type="number"
                    value={config.alertThresholds.capacityCritical}
                    onChange={(e) => updateThreshold('capacityCritical', parseInt(e.target.value))}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    min="0"
                    max="100"
                  />
                  <p className="text-xs text-gray-500 mt-1">Critical capacity threshold</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Accuracy Threshold (%)
                  </label>
                  <input
                    type="number"
                    value={config.alertThresholds.accuracyThreshold}
                    onChange={(e) => updateThreshold('accuracyThreshold', parseInt(e.target.value))}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    min="0"
                    max="100"
                  />
                  <p className="text-xs text-gray-500 mt-1">Alert when model accuracy drops below this</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold mb-4">Notification Preferences</h3>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Default Notification Channels
              </label>
              <div className="flex space-x-4">
                {['email', 'sms', 'push'].map(channel => (
                  <label key={channel} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={config.notificationPreferences.channels.includes(channel as any)}
                      onChange={(e) => {
                        const channels = e.target.checked
                          ? [...config.notificationPreferences.channels, channel as any]
                          : config.notificationPreferences.channels.filter(c => c !== channel);
                        setConfig({
                          ...config,
                          notificationPreferences: {
                            ...config.notificationPreferences,
                            channels
                          }
                        });
                      }}
                      className="mr-2"
                    />
                    <span className="capitalize">{channel}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Save Button */}
      <div className="flex justify-end space-x-3">
        <Button variant="outline" onClick={loadConfig} disabled={isSaving}>
          Reset
        </Button>
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Save Configuration'}
        </Button>
      </div>
    </div>
  );
};
