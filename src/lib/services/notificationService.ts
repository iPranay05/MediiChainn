// Notification Service - Multi-channel distribution
import { Advisory, NotificationChannel, NotificationDelivery } from '@/types/advisories';

export class NotificationService {
  private deliveryQueue: Map<string, NotificationDelivery[]> = new Map();
  private maxRetries: number = 3;

  /**
   * Send advisory through multiple channels
   */
  async sendAdvisory(advisory: Advisory): Promise<NotificationDelivery[]> {
    const deliveries: NotificationDelivery[] = [];

    for (const channel of advisory.channels) {
      for (const recipient of advisory.targetAudience) {
        const delivery = await this.sendToChannel(
          advisory,
          recipient,
          channel
        );
        deliveries.push(delivery);
      }
    }

    // Update advisory metrics
    advisory.metrics.sent = deliveries.length;
    advisory.sentAt = new Date();

    return deliveries;
  }

  /**
   * Send notification to specific channel
   */
  private async sendToChannel(
    advisory: Advisory,
    recipient: string,
    channel: NotificationChannel
  ): Promise<NotificationDelivery> {
    const delivery: NotificationDelivery = {
      id: `delivery_${Date.now()}_${Math.random()}`,
      advisoryId: advisory.id,
      recipient,
      channel,
      status: 'pending',
      retryCount: 0
    };

    try {
      switch (channel) {
        case 'sms':
          await this.sendSMS(advisory, recipient);
          break;
        case 'email':
          await this.sendEmail(advisory, recipient);
          break;
        case 'whatsapp':
          await this.sendWhatsApp(advisory, recipient);
          break;
        case 'push':
          await this.sendPush(advisory, recipient);
          break;
      }

      delivery.status = 'sent';
      delivery.sentAt = new Date();
    } catch (error) {
      delivery.status = 'failed';
      delivery.errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      // Add to retry queue
      this.addToRetryQueue(delivery);
    }

    return delivery;
  }

  /**
   * Send SMS via Twilio
   */
  private async sendSMS(advisory: Advisory, recipient: string): Promise<void> {
    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
      throw new Error('Twilio credentials not configured');
    }

    const message = this.formatSMSMessage(advisory);

    // In production, use actual Twilio SDK
    // const client = require('twilio')(
    //   process.env.TWILIO_ACCOUNT_SID,
    //   process.env.TWILIO_AUTH_TOKEN
    // );
    // await client.messages.create({
    //   body: message,
    //   from: process.env.TWILIO_PHONE_NUMBER,
    //   to: recipient
    // });

    console.log(`SMS sent to ${recipient}: ${message}`);
  }

  /**
   * Send Email
   */
  private async sendEmail(advisory: Advisory, recipient: string): Promise<void> {
    const subject = advisory.title;
    const body = this.formatEmailBody(advisory);

    // In production, use email service like SendGrid, AWS SES, etc.
    // const sgMail = require('@sendgrid/mail');
    // sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    // await sgMail.send({
    //   to: recipient,
    //   from: process.env.FROM_EMAIL,
    //   subject,
    //   html: body
    // });

    console.log(`Email sent to ${recipient}: ${subject}`);
  }

  /**
   * Send WhatsApp via Twilio
   */
  private async sendWhatsApp(advisory: Advisory, recipient: string): Promise<void> {
    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
      throw new Error('Twilio credentials not configured');
    }

    const message = this.formatWhatsAppMessage(advisory);

    // In production, use Twilio WhatsApp API
    // const client = require('twilio')(
    //   process.env.TWILIO_ACCOUNT_SID,
    //   process.env.TWILIO_AUTH_TOKEN
    // );
    // await client.messages.create({
    //   body: message,
    //   from: `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER}`,
    //   to: `whatsapp:${recipient}`
    // });

    console.log(`WhatsApp sent to ${recipient}: ${message}`);
  }

  /**
   * Send Push Notification
   */
  private async sendPush(advisory: Advisory, recipient: string): Promise<void> {
    const notification = {
      title: advisory.title,
      body: advisory.content.substring(0, 200),
      data: {
        advisoryId: advisory.id,
        severity: advisory.severity
      }
    };

    // In production, use Firebase Cloud Messaging or similar
    // const admin = require('firebase-admin');
    // await admin.messaging().send({
    //   token: recipient, // Device token
    //   notification
    // });

    console.log(`Push notification sent to ${recipient}: ${notification.title}`);
  }

  /**
   * Format SMS message (160 character limit)
   */
  private formatSMSMessage(advisory: Advisory): string {
    const severityEmoji = this.getSeverityEmoji(advisory.severity);
    let message = `${severityEmoji} ${advisory.title}\n\n${advisory.content}`;
    
    // Truncate if too long
    if (message.length > 160) {
      message = message.substring(0, 157) + '...';
    }
    
    return message;
  }

  /**
   * Format email body with HTML
   */
  private formatEmailBody(advisory: Advisory): string {
    const severityColor = this.getSeverityColor(advisory.severity);
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .header { background-color: ${severityColor}; color: white; padding: 20px; }
          .content { padding: 20px; }
          .actions { background-color: #f5f5f5; padding: 15px; margin-top: 20px; }
          .action-item { margin: 5px 0; }
          .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${advisory.title}</h1>
          <p>Severity: ${advisory.severity}</p>
        </div>
        <div class="content">
          <p>${advisory.content}</p>
          
          ${advisory.preventiveActions && advisory.preventiveActions.length > 0 ? `
            <div class="actions">
              <h3>Preventive Actions:</h3>
              ${advisory.preventiveActions.map(action => 
                `<div class="action-item">• ${action}</div>`
              ).join('')}
            </div>
          ` : ''}
          
          ${advisory.validUntil ? `
            <p style="margin-top: 20px; color: #666;">
              <em>This advisory is valid until ${new Date(advisory.validUntil).toLocaleDateString()}</em>
            </p>
          ` : ''}
        </div>
        <div class="footer">
          <p>This is an automated health advisory. For medical emergencies, please contact your healthcare provider immediately.</p>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Format WhatsApp message
   */
  private formatWhatsAppMessage(advisory: Advisory): string {
    const severityEmoji = this.getSeverityEmoji(advisory.severity);
    let message = `${severityEmoji} *${advisory.title}*\n\n${advisory.content}`;
    
    if (advisory.preventiveActions && advisory.preventiveActions.length > 0) {
      message += '\n\n*Preventive Actions:*\n';
      advisory.preventiveActions.forEach((action, index) => {
        message += `${index + 1}. ${action}\n`;
      });
    }
    
    if (advisory.validUntil) {
      message += `\n_Valid until ${new Date(advisory.validUntil).toLocaleDateString()}_`;
    }
    
    return message;
  }

  /**
   * Get severity emoji
   */
  private getSeverityEmoji(severity: string): string {
    switch (severity) {
      case 'Critical': return '🚨';
      case 'Alert': return '⚠️';
      case 'Warning': return '⚡';
      case 'Info': return 'ℹ️';
      default: return '📢';
    }
  }

  /**
   * Get severity color for email
   */
  private getSeverityColor(severity: string): string {
    switch (severity) {
      case 'Critical': return '#dc2626';
      case 'Alert': return '#ea580c';
      case 'Warning': return '#ca8a04';
      case 'Info': return '#2563eb';
      default: return '#6b7280';
    }
  }

  /**
   * Add failed delivery to retry queue
   */
  private addToRetryQueue(delivery: NotificationDelivery): void {
    if (delivery.retryCount >= this.maxRetries) {
      console.error(`Max retries reached for delivery ${delivery.id}`);
      return;
    }

    const queueKey = delivery.advisoryId;
    const queue = this.deliveryQueue.get(queueKey) || [];
    queue.push(delivery);
    this.deliveryQueue.set(queueKey, queue);
  }

  /**
   * Retry failed deliveries
   */
  async retryFailedDeliveries(advisoryId: string): Promise<NotificationDelivery[]> {
    const queue = this.deliveryQueue.get(advisoryId);
    if (!queue || queue.length === 0) {
      return [];
    }

    const results: NotificationDelivery[] = [];

    for (const delivery of queue) {
      delivery.retryCount++;
      
      // Try alternative channel if available
      const alternativeChannel = this.getAlternativeChannel(delivery.channel);
      if (alternativeChannel) {
        delivery.channel = alternativeChannel;
      }

      // Retry sending
      try {
        const advisory: Advisory = {
          id: delivery.advisoryId,
          type: 'public',
          title: 'Health Advisory',
          content: 'Please check your health portal for important updates',
          severity: 'Warning',
          targetAudience: [delivery.recipient],
          channels: [delivery.channel],
          createdAt: new Date(),
          status: 'approved',
          metrics: { sent: 0, delivered: 0, read: 0 }
        };

        await this.sendToChannel(advisory, delivery.recipient, delivery.channel);
        delivery.status = 'sent';
        delivery.sentAt = new Date();
      } catch (error) {
        delivery.status = 'failed';
        delivery.errorMessage = error instanceof Error ? error.message : 'Retry failed';
      }

      results.push(delivery);
    }

    // Clear queue
    this.deliveryQueue.delete(advisoryId);

    return results;
  }

  /**
   * Get alternative channel for retry
   */
  private getAlternativeChannel(failedChannel: NotificationChannel): NotificationChannel | null {
    const alternatives: Record<NotificationChannel, NotificationChannel | null> = {
      'sms': 'email',
      'email': 'push',
      'whatsapp': 'sms',
      'push': 'email'
    };

    return alternatives[failedChannel];
  }

  /**
   * Track delivery status
   */
  async trackDeliveryStatus(deliveryId: string): Promise<NotificationDelivery | null> {
    // In production, query database for delivery status
    // This is a placeholder implementation
    return null;
  }

  /**
   * Get delivery statistics for advisory
   */
  async getDeliveryStats(advisoryId: string): Promise<{
    total: number;
    sent: number;
    delivered: number;
    failed: number;
    pending: number;
  }> {
    // In production, query database for actual stats
    return {
      total: 0,
      sent: 0,
      delivered: 0,
      failed: 0,
      pending: 0
    };
  }
}
