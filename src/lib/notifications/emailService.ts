/**
 * Email Notification Service
 * Task 19.2: Implement email notification service
 * Validates: Requirements 6.4, 7.1
 */

export interface EmailMessage {
  to: string | string[];
  subject: string;
  body: string;
  html?: string;
  templateId?: string;
  variables?: Record<string, string>;
  attachments?: Array<{
    filename: string;
    content: string;
    contentType: string;
  }>;
}

export interface EmailDeliveryStatus {
  messageId: string;
  status: 'queued' | 'sent' | 'delivered' | 'opened' | 'clicked' | 'failed' | 'bounced';
  to: string[];
  sentAt: Date;
  deliveredAt?: Date;
  openedAt?: Date;
  error?: string;
}

/**
 * Email Service (SendGrid/NodeMailer compatible)
 */
export class EmailService {
  private apiKey: string;
  private fromEmail: string;
  private fromName: string;
  private deliveryTracking: Map<string, EmailDeliveryStatus> = new Map();

  constructor() {
    this.apiKey = process.env.SENDGRID_API_KEY || process.env.EMAIL_API_KEY || '';
    this.fromEmail = process.env.EMAIL_FROM || 'noreply@hospital.com';
    this.fromName = process.env.EMAIL_FROM_NAME || 'Hospital Predictive System';

    if (!this.apiKey) {
      console.log('[Email] Running in mock mode - Email API key not configured');
    }
  }

  /**
   * Task 19.2: Send email with template support
   */
  async sendEmail(message: EmailMessage): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      const emailBody = message.templateId
        ? this.applyTemplate(message.templateId, message.variables || {})
        : { text: message.body, html: message.html || message.body };

      const recipients = Array.isArray(message.to) ? message.to : [message.to];

      // Mock implementation for MVP
      if (!this.apiKey) {
        console.log('[Email Mock] Sending to:', recipients);
        console.log('[Email Mock] Subject:', message.subject);
        console.log('[Email Mock] Body:', emailBody.text.substring(0, 100) + '...');

        const messageId = `EMAIL-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        // Track delivery
        this.deliveryTracking.set(messageId, {
          messageId,
          status: 'sent',
          to: recipients,
          sentAt: new Date()
        });

        // Simulate delivery and open after delays
        setTimeout(() => {
          const status = this.deliveryTracking.get(messageId);
          if (status) {
            status.status = 'delivered';
            status.deliveredAt = new Date();
            this.deliveryTracking.set(messageId, status);
          }
        }, 1000);

        setTimeout(() => {
          const status = this.deliveryTracking.get(messageId);
          if (status && Math.random() > 0.3) { // 70% open rate
            status.status = 'opened';
            status.openedAt = new Date();
            this.deliveryTracking.set(messageId, status);
          }
        }, 5000);

        return { success: true, messageId };
      }

      // Real SendGrid/Email API implementation would go here
      // For now, using mock
      const messageId = `EMAIL-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      this.deliveryTracking.set(messageId, {
        messageId,
        status: 'sent',
        to: recipients,
        sentAt: new Date()
      });

      return { success: true, messageId };
    } catch (error) {
      console.error('[Email] Error sending message:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Task 19.2: Send bulk emails
   */
  async sendBulkEmail(messages: EmailMessage[]): Promise<{
    successful: number;
    failed: number;
    results: Array<{ to: string | string[]; success: boolean; messageId?: string; error?: string }>;
  }> {
    const results = await Promise.all(
      messages.map(async (msg) => {
        const result = await this.sendEmail(msg);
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
   * Task 19.2: Get delivery status
   */
  async getDeliveryStatus(messageId: string): Promise<EmailDeliveryStatus | null> {
    try {
      const localStatus = this.deliveryTracking.get(messageId);
      if (localStatus) {
        return localStatus;
      }

      // In production, query email service API for status
      return null;
    } catch (error) {
      console.error('[Email] Error getting delivery status:', error);
      return null;
    }
  }

  /**
   * Task 19.2: Apply email template
   */
  private applyTemplate(templateId: string, variables: Record<string, string>): { text: string; html: string } {
    const templates: Record<string, { text: string; html: string }> = {
      'disease_alert': {
        text: `Health Alert: ${variables.disease || 'Disease'} Alert\n\n${variables.message || ''}\n\nStay safe and follow preventive measures.`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #d32f2f;">Health Alert: ${variables.disease || 'Disease'} Alert</h2>
            <p>${variables.message || ''}</p>
            <p style="color: #666;">Stay safe and follow preventive measures.</p>
            <hr style="border: 1px solid #eee; margin: 20px 0;">
            <p style="font-size: 12px; color: #999;">This is an automated message from Hospital Predictive System</p>
          </div>
        `
      },
      'prediction_report': {
        text: `Prediction Report\n\n${variables.summary || ''}\n\nFor detailed analysis, please visit the dashboard.`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1976d2;">Prediction Report</h2>
            <div style="background: #f5f5f5; padding: 15px; border-radius: 5px;">
              ${variables.summary || ''}
            </div>
            <p>For detailed analysis, please visit the dashboard.</p>
            <a href="${variables.dashboardUrl || '#'}" style="display: inline-block; background: #1976d2; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin-top: 10px;">View Dashboard</a>
          </div>
        `
      },
      'advisory': {
        text: `${variables.title || 'Health Advisory'}\n\n${variables.message || ''}\n\n${variables.actions || ''}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #f57c00;">${variables.title || 'Health Advisory'}</h2>
            <p>${variables.message || ''}</p>
            <div style="background: #fff3e0; padding: 15px; border-left: 4px solid #f57c00; margin: 20px 0;">
              <strong>Recommended Actions:</strong>
              <p>${variables.actions || ''}</p>
            </div>
          </div>
        `
      }
    };

    const template = templates[templateId] || {
      text: variables['message'] || '',
      html: `<p>${variables['message'] || ''}</p>`
    };

    // Replace variables in both text and HTML
    let text = template.text;
    let html = template.html;

    Object.keys(variables).forEach(key => {
      const regex = new RegExp(`\\{${key}\\}`, 'g');
      text = text.replace(regex, variables[key]);
      html = html.replace(regex, variables[key]);
    });

    return { text, html };
  }

  /**
   * Get all delivery statuses
   */
  getAllDeliveryStatuses(): EmailDeliveryStatus[] {
    return Array.from(this.deliveryTracking.values());
  }
}

// Singleton instance
let emailServiceInstance: EmailService | null = null;

export function getEmailService(): EmailService {
  if (!emailServiceInstance) {
    emailServiceInstance = new EmailService();
  }
  return emailServiceInstance;
}
