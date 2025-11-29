'use client';

import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert } from '@/components/ui/alert';
import { Advisory, NotificationChannel } from '@/types/advisories';
import { DiseaseSpikeAlert } from '@/types/alerts';

interface PublicAdvisoryGeneratorProps {
  alerts: DiseaseSpikeAlert[];
  onApprove?: (advisory: Advisory) => void;
  onDismiss?: () => void;
}

export const PublicAdvisoryGenerator: React.FC<PublicAdvisoryGeneratorProps> = ({
  alerts,
  onApprove,
  onDismiss
}) => {
  const [advisory, setAdvisory] = useState<Advisory | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState('');
  const [editedTitle, setEditedTitle] = useState('');
  const [selectedChannels, setSelectedChannels] = useState<NotificationChannel[]>(['sms', 'email']);
  const [scheduledDate, setScheduledDate] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (alerts.length > 0) {
      generateAdvisory();
    }
  }, [alerts]);

  const generateAdvisory = async () => {
    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/hospital/generate-advisory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alertId: alerts[0].id,
          riskFactors: alerts.map(a => a.diseaseType),
          affectedAreas: [...new Set(alerts.flatMap(a => a.affectedAreas))],
          severity: alerts[0].severity,
          consolidateWith: alerts.length > 1 ? alerts.slice(1).map(a => a.id) : undefined
        })
      });

      if (!response.ok) {
        throw new Error('Failed to generate advisory');
      }

      const data = await response.json();
      setAdvisory(data.advisory);
      setEditedTitle(data.advisory.title);
      setEditedContent(data.advisory.content);
      setSelectedChannels(data.advisory.channels);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate advisory');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApprove = () => {
    if (!advisory) return;

    const updatedAdvisory: Advisory = {
      ...advisory,
      title: editedTitle,
      content: editedContent,
      channels: selectedChannels,
      scheduledFor: scheduledDate ? new Date(scheduledDate) : undefined,
      status: 'approved'
    };

    onApprove?.(updatedAdvisory);
  };

  const toggleChannel = (channel: NotificationChannel) => {
    setSelectedChannels(prev =>
      prev.includes(channel)
        ? prev.filter(c => c !== channel)
        : [...prev, channel]
    );
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Critical': return 'bg-red-500';
      case 'Alert': return 'bg-orange-500';
      case 'Warning': return 'bg-yellow-500';
      case 'Info': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  if (isGenerating) {
    return (
      <Card className="p-6">
        <div className="flex items-center justify-center space-x-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="text-gray-600">Generating advisory...</p>
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <p>{error}</p>
        <Button onClick={generateAdvisory} className="mt-2">
          Retry
        </Button>
      </Alert>
    );
  }

  if (!advisory) {
    return (
      <Card className="p-6">
        <p className="text-gray-500">No advisory to display</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Advisory Preview */}
      <Card className="p-6">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-2">
                <Badge className={getSeverityColor(advisory.severity)}>
                  {advisory.severity}
                </Badge>
                <Badge variant="outline">{advisory.type}</Badge>
              </div>
              
              {isEditing ? (
                <input
                  type="text"
                  value={editedTitle}
                  onChange={(e) => setEditedTitle(e.target.value)}
                  className="w-full text-xl font-bold border-b-2 border-blue-500 focus:outline-none"
                />
              ) : (
                <h2 className="text-xl font-bold text-gray-900">{editedTitle}</h2>
              )}
            </div>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(!isEditing)}
            >
              {isEditing ? 'Preview' : 'Edit'}
            </Button>
          </div>

          {/* Content */}
          <div className="border-t pt-4">
            {isEditing ? (
              <textarea
                value={editedContent}
                onChange={(e) => setEditedContent(e.target.value)}
                rows={6}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            ) : (
              <p className="text-gray-700 whitespace-pre-wrap">{editedContent}</p>
            )}
          </div>

          {/* Preventive Actions */}
          {advisory.preventiveActions && advisory.preventiveActions.length > 0 && (
            <div className="border-t pt-4">
              <h3 className="font-semibold text-gray-900 mb-2">Preventive Actions:</h3>
              <ul className="list-disc list-inside space-y-1">
                {advisory.preventiveActions.map((action, index) => (
                  <li key={index} className="text-gray-700">{action}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Target Audience */}
          <div className="border-t pt-4">
            <h3 className="font-semibold text-gray-900 mb-2">Target Audience:</h3>
            <div className="flex flex-wrap gap-2">
              {advisory.targetAudience.map((audience, index) => (
                <Badge key={index} variant="secondary">{audience}</Badge>
              ))}
            </div>
          </div>

          {/* Valid Until */}
          {advisory.validUntil && (
            <div className="text-sm text-gray-500">
              Valid until: {new Date(advisory.validUntil).toLocaleDateString()}
            </div>
          )}
        </div>
      </Card>

      {/* Distribution Settings */}
      <Card className="p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Distribution Settings</h3>
        
        {/* Channels */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Distribution Channels:
          </label>
          <div className="flex flex-wrap gap-2">
            {(['sms', 'email', 'whatsapp', 'push'] as NotificationChannel[]).map(channel => (
              <Button
                key={channel}
                variant={selectedChannels.includes(channel) ? 'default' : 'outline'}
                size="sm"
                onClick={() => toggleChannel(channel)}
              >
                {channel.toUpperCase()}
              </Button>
            ))}
          </div>
        </div>

        {/* Scheduling */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Schedule for later (optional):
          </label>
          <input
            type="datetime-local"
            value={scheduledDate}
            onChange={(e) => setScheduledDate(e.target.value)}
            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </div>
      </Card>

      {/* Action Buttons */}
      <div className="flex justify-end space-x-3">
        <Button variant="outline" onClick={onDismiss}>
          Cancel
        </Button>
        <Button variant="outline" onClick={generateAdvisory}>
          Regenerate
        </Button>
        <Button 
          onClick={handleApprove}
          disabled={selectedChannels.length === 0}
          className="bg-green-600 hover:bg-green-700"
        >
          Approve & Send
        </Button>
      </div>
    </div>
  );
};
