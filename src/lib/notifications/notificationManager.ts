/**
 * Notification Manager
 * Task 19.3: Implement WhatsApp notification service
 * Task 19.4: Implement notification retry queue
 * Validates: Requirements 6.4
 */

import { getSMSService, SMSMessage } from './smsService';
import { getEmailService, EmailMessage } from './emailService';
import twilio from 'twilio';

export interface WhatsAppMessage {
  to: string;
  message: string;
  templateId?: string;
  variables?: Record<string, string>;
}

export interface NotificationRequest {
  id: string;
  type: 'sms' | 'email' | 'whatsapp';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  data: SMSMessage | EmailMessage | WhatsAppMessage;
  retryCount: number;
  maxRetries: number;
  status: 'pending' | 'sent' | 'failed' | 'retrying';
  createdAt: Date;
  lastAttempt?: Date;
  error?: string;
}

/**
 * Notification Manager with retry queue and multi-channel support
 */
export class NotificationManager {
  private smsService = getSMSService();
  private emailService = getEmailService();
  private whatsappClient: any;
  private retryQueue: NotificationRequest[] = [];
  private maxRetries: number = 3;
  private retryDelay: number = 5000; // 5 seconds
  private whatsappNumber: string;

  constructor() {
    this.whatsappNumber = process.env.TWILIO_WHATSAPP_NUMBER || '';
    
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;

    if (accountSid && authToken) {
      this.whatsappClient = twilio(accountSid, authToken);
    } else {
      console.log('[WhatsApp] Running in mock mode - Twilio credentials not configured');
    }

    // Start retry queue processor
    this.startRetryQueueProcessor();
  }

  /**
   * Task 19.3: Send WhatsApp message
   */
  async sendWhatsApp(message: WhatsAppMessage): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      const messageText = message.templateId
        ? this.applyWhatsAppTemplate(message.templateId, message.variables || {})
        : message.message;

      // Mock implementation for MVP
      if (!this.whatsappClient) {
        console.log('[WhatsApp Mock] Sending to:', message.to);
        console.log('[WhatsApp Mock] Message:', messageText);

        const messageId = `WA-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        return { success: true, messageId };
      }

      // Real Twilio WhatsApp implementation
      const result = await this.whatsappClient.messages.create({
        body: messageText,
        from: `whatsapp:${this.whatsappNumber}`,
        to: `whatsapp:${message.to}`
      });

      return { success: true, messageId: result.sid };
    } catch (error) {
      console.error('[WhatsApp] Error sending message:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Task 19.4: Send notification with automatic retry
   */
  async sendNotification(
    type: 'sms' | 'email' | 'whatsapp',
    data: any,
    options?: { priority?: 'low' | 'medium' | 'high' | 'urgent'; maxRetries?: number }
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const request: NotificationRequest = {
      id: `NOTIF-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      priority: options?.priority || 'medium',
      data,
      retryCount: 0,
      maxRetries: options?.maxRetries || this.maxRetries,
      status: 'pending',
      createdAt: new Date()
    };

    const result = await this.attemptSend(request);

    if (!result.success && request.retryCount < request.maxRetries) {
      // Add to retry queue
      request.status = 'retrying';
      request.error = result.error;
      this.retryQueue.push(request);
      console.log(`[Notification] Added to retry queue: ${request.id}`);
    }

    return result;
  }

  /**
   * Task 19.4: Attempt to send notification
   */
  private async attemptSend(request: NotificationRequest): Promise<{ success: boolean; messageId?: string; error?: string }> {
    request.lastAttempt = new Date();
    request.retryCount++;

    try {
      let result;

      switch (request.type) {
        case 'sms':
          result = await this.smsService.sendSMS(request.data as SMSMessage);
          break;
        case 'email':
          result = await this.emailService.sendEmail(request.data as EmailMessage);
          break;
        case 'whatsapp':
          result = await this.sendWhatsApp(request.data as WhatsAppMessage);
          break;
        default:
          return { success: false, error: 'Invalid notification type' };
      }

      if (result.success) {
        request.status = 'sent';
      } else {
        request.status = 'failed';
        request.error = result.error;
      }

      return result;
    } catch (error) {
      request.status = 'failed';
      request.error = error instanceof Error ? error.message : 'Unknown error';
      return {
        success: false,
        error: request.error
      };
    }
  }

  /**
   * Task 19.4: Process retry queue
   */
  private startRetryQueueProcessor(): void {
    setInterval(async () => {
      if (this.retryQueue.length === 0) return;

      console.log(`[Notification] Processing retry queue: ${this.retryQueue.length} items`);

      const itemsToRetry = [...this.retryQueue];
      this.retryQueue = [];

      for (const request of itemsToRetry) {
        // Exponential backoff
        const timeSinceLastAttempt = Date.now() - (request.lastAttempt?.getTime() || 0);
        const requiredDelay = this.retryDelay * Math.pow(2, request.retryCount - 1);

        if (timeSinceLastAttempt < requiredDelay) {
          // Not ready to retry yet
          this.retryQueue.push(request);
          continue;
        }

        if (request.retryCount >= request.maxRetries) {
          console.log(`[Notification] Max retries reached for ${request.id}`);
          request.status = 'failed';
          continue;
        }

        console.log(`[Notification] Retrying ${request.id} (attempt ${request.retryCount + 1}/${request.maxRetries})`);
        
        const result = await this.attemptSend(request);

        if (!result.success && request.retryCount < request.maxRetries) {
          // Try alternative channel
          const alternativeResult = await this.tryAlternativeChannel(request);
          if (!alternativeResult.success) {
            this.retryQueue.push(request);
          }
        }
      }
    }, this.retryDelay);
  }

  /**
   * Task 19.4: Try alternative channel on failure
   */
  private async tryAlternativeChannel(request: NotificationRequest): Promise<{ success: boolean; messageId?: string; error?: string }> {
    console.log(`[Notification] Trying alternative channel for ${request.id}`);

    // Try alternative channels based on original type
    if (request.type === 'sms') {
      // Try WhatsApp as alternative
      const whatsappData: WhatsAppMessage = {
        to: (request.data as SMSMessage).to,
        message: (request.data as SMSMessage).message
      };
      return await this.sendWhatsApp(whatsappData);
    } else if (request.type === 'whatsapp') {
      // Try SMS as alternative
      const smsData: SMSMessage = {
        to: (request.data as WhatsAppMessage).to,
        message: (request.data as WhatsAppMessage).message
      };
      return await this.smsService.sendSMS(smsData);
    }

    return { success: false, error: 'No alternative channel available' };
  }

  /**
   * Send multi-channel notification (try all channels)
   */
  async sendMultiChannel(
    channels: Array<'sms' | 'email' | 'whatsapp'>,
    data: { to: string; subject?: string; message: string },
    options?: { priority?: 'low' | 'medium' | 'high' | 'urgent' }
  ): Promise<{
    successful: number;
    failed: number;
    results: Array<{ channel: string; success: boolean; messageId?: string; error?: string }>;
  }> {
    const results = await Promise.all(
      channels.map(async (channel) => {
        let channelData: any;

        switch (channel) {
          case 'sms':
            channelData = { to: data.to, message: data.message };
            break;
          case 'email':
            channelData = { to: data.to, subject: data.subject || 'Notification', body: data.message };
            break;
          case 'whatsapp':
            channelData = { to: data.to, message: data.message };
            break;
        }

        const result = await this.sendNotification(channel, channelData, options);
        return {
          channel,
          ...result
        };
      })
    );

    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    return { successful, failed, results };
  }

  /**
   * Apply WhatsApp template
   */
  private applyWhatsAppTemplate(templateId: string, variables: Record<string, string>): string {
    const templates: Record<string, string> = {
      'disease_alert': '🏥 *Health Alert*\n\n{disease} cases are increasing in your area.\n\n{action}\n\nStay safe! 🛡️',
      'advisory': '📢 *{title}*\n\n{message}\n\nFor more information, visit our portal.',
      'appointment': '📅 *Appointment Reminder*\n\nYour appointment is scheduled for {date} at {time}.\n\nReply CONFIRM to confirm.'
    };

    let message = templates[templateId] || variables['message'] || '';

    Object.keys(variables).forEach(key => {
      message = message.replace(new RegExp(`\\{${key}\\}`, 'g'), variables[key]);
    });

    return message;
  }

  /**
   * Get retry queue status
   */
  getRetryQueueStatus(): {
    queueLength: number;
    items: NotificationRequest[];
  } {
    return {
      queueLength: this.retryQueue.length,
      items: this.retryQueue
    };
  }
}

// Singleton instance
let notificationManagerInstance: NotificationManager | null = null;

export function getNotificationManager(): NotificationManager {
  if (!notificationManagerInstance) {
    notificationManagerInstance = new NotificationManager();
  }
  return notificationManagerInstance;
}
