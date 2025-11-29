/**
 * SMS Notification Service
 * Task 19.1: Implement SMS notification service
 * Validates: Requirements 6.4, 7.1
 */

import twilio from 'twilio';

export interface SMSMessage {
  to: string;
  message: string;
  templateId?: string;
  variables?: Record<string, string>;
}

export interface DeliveryStatus {
  messageId: string;
  status: 'queued' | 'sent' | 'delivered' | 'failed' | 'undelivered';
  to: string;
  sentAt: Date;
  deliveredAt?: Date;
  error?: string;
}

/**
 * SMS Service using Twilio
 */
export class SMSService {
  private client: any;
  private fromNumber: string;
  private deliveryTracking: Map<string, DeliveryStatus> = new Map();

  constructor() {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    this.fromNumber = process.env.TWILIO_PHONE_NUMBER || '';

    if (accountSid && authToken) {
      this.client = twilio(accountSid, authToken);
    } else {
      console.log('[SMS] Running in mock mode - Twilio credentials not configured');
    }
  }

  /**
   * Task 19.1: Send SMS with template support
   */
  async sendSMS(message: SMSMessage): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      const messageText = message.templateId 
        ? this.applyTemplate(message.templateId, message.variables || {})
        : message.message;

      // Mock implementation for MVP
      if (!this.client) {
        console.log('[SMS Mock] Sending to:', message.to);
        console.log('[SMS Mock] Message:', messageText);
        
        const messageId = `SMS-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        // Track delivery
        this.deliveryTracking.set(messageId, {
          messageId,
          status: 'sent',
          to: message.to,
          sentAt: new Date()
        });

        // Simulate delivery after 2 seconds
        setTimeout(() => {
          const status = this.deliveryTracking.get(messageId);
          if (status) {
            status.status = 'delivered';
            status.deliveredAt = new Date();
            this.deliveryTracking.set(messageId, status);
          }
        }, 2000);

        return { success: true, messageId };
      }

      // Real Twilio implementation
      const result = await this.client.messages.create({
        body: messageText,
        from: this.fromNumber,
        to: message.to
      });

      // Track delivery
      this.deliveryTracking.set(result.sid, {
        messageId: result.sid,
        status: result.status as any,
        to: message.to,
        sentAt: new Date()
      });

      return { success: true, messageId: result.sid };
    } catch (error) {
      console.error('[SMS] Error sending message:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Task 19.1: Send bulk SMS
   */
  async sendBulkSMS(messages: SMSMessage[]): Promise<{
    successful: number;
    failed: number;
    results: Array<{ to: string; success: boolean; messageId?: string; error?: string }>;
  }> {
    const results = await Promise.all(
      messages.map(async (msg) => {
        const result = await this.sendSMS(msg);
        return {
          to: msg.to,
          ...result
        };
      })
    );

    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    return { successful, failed, results };
  }

  /**
   * Task 19.1: Get delivery status
   */
  async getDeliveryStatus(messageId: string): Promise<DeliveryStatus | null> {
    try {
      // Check local tracking first
      const localStatus = this.deliveryTracking.get(messageId);
      if (localStatus) {
        return localStatus;
      }

      // Mock implementation
      if (!this.client) {
        return null;
      }

      // Real Twilio implementation
      const message = await this.client.messages(messageId).fetch();
      
      const status: DeliveryStatus = {
        messageId,
        status: message.status,
        to: message.to,
        sentAt: new Date(message.dateCreated),
        deliveredAt: message.dateUpdated ? new Date(message.dateUpdated) : undefined,
        error: message.errorMessage
      };

      this.deliveryTracking.set(messageId, status);
      return status;
    } catch (error) {
      console.error('[SMS] Error getting delivery status:', error);
      return null;
    }
  }

  /**
   * Task 19.1: Apply message template
   */
  private applyTemplate(templateId: string, variables: Record<string, string>): string {
    const templates: Record<string, string> = {
      'disease_alert': 'Health Alert: {disease} cases increasing in your area. {action}. Stay safe!',
      'prediction_warning': 'Hospital Alert: Predicted {type} surge of {value} on {date}. Prepare accordingly.',
      'advisory': '{title}: {message}. For more info, visit our portal.',
      'appointment_reminder': 'Reminder: Your appointment is on {date} at {time}. Reply CONFIRM to confirm.'
    };

    let message = templates[templateId] || variables['message'] || '';

    // Replace variables
    Object.keys(variables).forEach(key => {
      message = message.replace(new RegExp(`\\{${key}\\}`, 'g'), variables[key]);
    });

    return message;
  }

  /**
   * Get all delivery statuses
   */
  getAllDeliveryStatuses(): DeliveryStatus[] {
    return Array.from(this.deliveryTracking.values());
  }
}

// Singleton instance
let smsServiceInstance: SMSService | null = null;

export function getSMSService(): SMSService {
  if (!smsServiceInstance) {
    smsServiceInstance = new SMSService();
  }
  return smsServiceInstance;
}
