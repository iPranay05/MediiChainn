// Advisory Generation Service - Public Health Advisory Creation
import { GeminiService } from './geminiService';
import { DiseaseSpikeAlert } from '@/types/alerts';
import { Advisory } from '@/types/advisories';
import { ConversationContext } from '@/types/ai-agent';

export class AdvisoryGenerator {
  private geminiService: GeminiService;
  private cache: Map<string, Advisory> = new Map();
  private cacheTTL: number;

  constructor() {
    this.geminiService = new GeminiService();
    this.cacheTTL = parseInt(process.env.CACHE_TTL_ADVISORIES_HOURS || '6') * 60 * 60 * 1000;
  }

  /**
   * Generate public health advisory from disease spike alert
   */
  async generatePublicAdvisory(
    alert: DiseaseSpikeAlert,
    consolidateWith?: DiseaseSpikeAlert[]
  ): Promise<Advisory> {
    try {
      const cacheKey = `public_advisory_${alert.id}_${consolidateWith?.length || 0}`;
      const cached = this.getFromCache(cacheKey);
      
      if (cached) return cached;

      let advisory: Advisory;

      if (consolidateWith && consolidateWith.length > 0) {
        // Generate consolidated advisory for multiple risks
        advisory = await this.generateConsolidatedAdvisory(alert, consolidateWith);
      } else {
        // Generate single advisory
        advisory = await this.geminiService.generateAdvisory(alert, 'public');
      }

      // Enhance advisory with additional metadata
      advisory = this.enhanceAdvisory(advisory, alert);

      this.setCache(cacheKey, advisory);
      return advisory;
    } catch (error) {
      console.error('Error generating public advisory:', error);
      return this.getFallbackPublicAdvisory(alert);
    }
  }

  /**
   * Generate targeted patient advisory
   */
  async generatePatientAdvisory(
    alert: DiseaseSpikeAlert,
    patientContext?: {
      medicalHistory?: string[];
      location?: string;
      age?: number;
      riskFactors?: string[];
    }
  ): Promise<Advisory> {
    try {
      const cacheKey = `patient_advisory_${alert.id}_${JSON.stringify(patientContext)}`;
      const cached = this.getFromCache(cacheKey);
      
      if (cached) return cached;

      // Generate personalized advisory
      const advisory = await this.generatePersonalizedAdvisory(alert, patientContext);

      this.setCache(cacheKey, advisory);
      return advisory;
    } catch (error) {
      console.error('Error generating patient advisory:', error);
      return this.getFallbackPatientAdvisory(alert);
    }
  }

  /**
   * Generate consolidated advisory for multiple related risks
   */
  async generateConsolidatedAdvisory(
    primaryAlert: DiseaseSpikeAlert,
    relatedAlerts: DiseaseSpikeAlert[]
  ): Promise<Advisory> {
    const consolidatedPrompt = this.buildConsolidatedPrompt(primaryAlert, relatedAlerts);
    
    const context: ConversationContext = {
      conversationId: `advisory_${Date.now()}`,
      currentTopic: 'advisory',
      referencedPredictions: [],
      referencedAlerts: [primaryAlert.id, ...relatedAlerts.map(a => a.id)]
    };

    const response = await this.geminiService.chat(consolidatedPrompt, context);

    return this.parseConsolidatedResponse(response.content, primaryAlert, relatedAlerts);
  }

  /**
   * Generate personalized advisory based on patient context
   */
  private async generatePersonalizedAdvisory(
    alert: DiseaseSpikeAlert,
    patientContext?: {
      medicalHistory?: string[];
      location?: string;
      age?: number;
      riskFactors?: string[];
    }
  ): Promise<Advisory> {
    const personalizedPrompt = this.buildPersonalizedPrompt(alert, patientContext);
    
    const context: ConversationContext = {
      conversationId: `patient_advisory_${Date.now()}`,
      currentTopic: 'patient_advisory',
      referencedPredictions: [],
      referencedAlerts: [alert.id]
    };

    const response = await this.geminiService.chat(personalizedPrompt, context);

    return this.parsePersonalizedResponse(response.content, alert, patientContext);
  }

  /**
   * Enhance advisory with additional metadata and validation
   */
  private enhanceAdvisory(advisory: Advisory, alert: DiseaseSpikeAlert): Advisory {
    const enhanced = { ...advisory };

    // Set severity based on alert severity and confidence
    enhanced.severity = this.calculateAdvisorySeverity(alert);

    // Set validity period based on disease type and severity
    enhanced.validUntil = this.calculateValidityPeriod(alert);

    // Add affected areas from alert
    if (alert.affectedAreas && alert.affectedAreas.length > 0) {
      enhanced.targetAudience = alert.affectedAreas;
    }

    // Ensure preventive actions are present
    if (!enhanced.preventiveActions || enhanced.preventiveActions.length === 0) {
      enhanced.preventiveActions = this.getDefaultPreventiveActions(alert.diseaseType);
    }

    // Set appropriate channels based on severity
    enhanced.channels = this.selectDistributionChannels(enhanced.severity);

    return enhanced;
  }

  /**
   * Build consolidated prompt for multiple alerts
   */
  private buildConsolidatedPrompt(
    primaryAlert: DiseaseSpikeAlert,
    relatedAlerts: DiseaseSpikeAlert[]
  ): string {
    const allAlerts = [primaryAlert, ...relatedAlerts];
    const diseaseTypes = allAlerts.map(a => a.diseaseType).join(', ');
    const affectedAreas = [...new Set(allAlerts.flatMap(a => a.affectedAreas))].join(', ');
    
    return `Generate a consolidated public health advisory for multiple disease risks:

Primary Alert:
- Disease: ${primaryAlert.diseaseType}
- Increase: ${primaryAlert.predictedIncrease}%
- Confidence: ${primaryAlert.confidenceScore}%
- Severity: ${primaryAlert.severity}

Related Alerts:
${relatedAlerts.map(alert => 
  `- ${alert.diseaseType}: ${alert.predictedIncrease}% increase (${alert.confidenceScore}% confidence)`
).join('\n')}

Affected Areas: ${affectedAreas}

Requirements:
1. Create a single, coherent advisory covering all diseases
2. Prioritize the most severe risks
3. Provide comprehensive preventive measures
4. Avoid redundant information
5. Maintain clear, actionable language
6. Include when to seek medical attention
7. Set appropriate severity level for the combined risks

Format as a complete public health advisory with title, description, preventive actions, and medical guidance.`;
  }

  /**
   * Build personalized prompt for patient advisory
   */
  private buildPersonalizedPrompt(
    alert: DiseaseSpikeAlert,
    patientContext?: {
      medicalHistory?: string[];
      location?: string;
      age?: number;
      riskFactors?: string[];
    }
  ): string {
    let contextInfo = '';
    
    if (patientContext) {
      if (patientContext.age) {
        contextInfo += `\nPatient Age: ${patientContext.age}`;
      }
      if (patientContext.location) {
        contextInfo += `\nLocation: ${patientContext.location}`;
      }
      if (patientContext.medicalHistory && patientContext.medicalHistory.length > 0) {
        contextInfo += `\nMedical History: ${patientContext.medicalHistory.join(', ')}`;
      }
      if (patientContext.riskFactors && patientContext.riskFactors.length > 0) {
        contextInfo += `\nRisk Factors: ${patientContext.riskFactors.join(', ')}`;
      }
    }

    return `Generate a personalized health advisory for a patient:

Disease Alert:
- Disease: ${alert.diseaseType}
- Predicted Increase: ${alert.predictedIncrease}%
- Confidence: ${alert.confidenceScore}%
- Affected Areas: ${alert.affectedAreas.join(', ')}
- Severity: ${alert.severity}

Patient Context:${contextInfo}

Requirements:
1. Personalize the advisory based on patient's age, location, and medical history
2. Highlight specific risks relevant to this patient
3. Provide tailored preventive measures
4. Include personalized medical guidance
5. Adjust urgency based on patient's risk profile
6. Use appropriate language for the patient's context

Format as a personalized health advisory with specific recommendations for this patient.`;
  }

  /**
   * Parse consolidated advisory response
   */
  private parseConsolidatedResponse(
    response: string,
    primaryAlert: DiseaseSpikeAlert,
    relatedAlerts: DiseaseSpikeAlert[]
  ): Advisory {
    const allAlerts = [primaryAlert, ...relatedAlerts];
    const diseaseTypes = allAlerts.map(a => a.diseaseType);
    const affectedAreas = [...new Set(allAlerts.flatMap(a => a.affectedAreas))];

    // Extract title, content, and preventive actions from response
    const lines = response.split('\n').filter(line => line.trim());
    let title = '', content = '', preventiveActions: string[] = [];

    // Simple parsing - in production, this would be more sophisticated
    const titleMatch = response.match(/(?:TITLE|Title):\s*(.+)/i);
    if (titleMatch) {
      title = titleMatch[1].trim();
    } else {
      title = `Health Advisory: ${diseaseTypes.join(', ')} Risk Alert`;
    }

    // Extract content (first few sentences)
    const sentences = response.split(/[.!?]+/).filter(s => s.trim().length > 10);
    content = sentences.slice(0, 3).join('. ') + '.';

    // Extract preventive actions (look for bullet points or numbered lists)
    const actionMatches = response.match(/(?:[-•*]\s*(.+)|^\d+\.\s*(.+))/gm);
    if (actionMatches) {
      preventiveActions = actionMatches.map(match => 
        match.replace(/^[-•*\d.]\s*/, '').trim()
      ).filter(action => action.length > 0);
    }

    return {
      id: `consolidated_advisory_${primaryAlert.id}_${Date.now()}`,
      type: 'public',
      title,
      content,
      severity: this.calculateConsolidatedSeverity(allAlerts),
      targetAudience: affectedAreas,
      channels: ['sms', 'email', 'push'],
      createdAt: new Date(),
      status: 'draft',
      metrics: { sent: 0, delivered: 0, read: 0 },
      preventiveActions,
      validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    };
  }

  /**
   * Parse personalized advisory response
   */
  private parsePersonalizedResponse(
    response: string,
    alert: DiseaseSpikeAlert,
    patientContext?: any
  ): Advisory {
    // Similar parsing logic as consolidated response
    const lines = response.split('\n').filter(line => line.trim());
    let title = '', content = '', preventiveActions: string[] = [];

    const titleMatch = response.match(/(?:TITLE|Title):\s*(.+)/i);
    if (titleMatch) {
      title = titleMatch[1].trim();
    } else {
      title = `Personal Health Advisory: ${alert.diseaseType}`;
    }

    const sentences = response.split(/[.!?]+/).filter(s => s.trim().length > 10);
    content = sentences.slice(0, 3).join('. ') + '.';

    const actionMatches = response.match(/(?:[-•*]\s*(.+)|^\d+\.\s*(.+))/gm);
    if (actionMatches) {
      preventiveActions = actionMatches.map(match => 
        match.replace(/^[-•*\d.]\s*/, '').trim()
      ).filter(action => action.length > 0);
    }

    return {
      id: `patient_advisory_${alert.id}_${Date.now()}`,
      type: 'targeted',
      title,
      content,
      severity: this.calculatePersonalizedSeverity(alert, patientContext),
      targetAudience: patientContext?.location ? [patientContext.location] : alert.affectedAreas,
      channels: ['sms', 'email', 'push'],
      createdAt: new Date(),
      status: 'draft',
      metrics: { sent: 0, delivered: 0, read: 0 },
      preventiveActions,
      validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    };
  }

  /**
   * Calculate advisory severity based on alert
   */
  private calculateAdvisorySeverity(alert: DiseaseSpikeAlert): 'Info' | 'Warning' | 'Alert' | 'Critical' {
    if (alert.severity === 'CRITICAL' || alert.confidenceScore > 90) {
      return 'Critical';
    } else if (alert.severity === 'HIGH' || alert.confidenceScore > 80) {
      return 'Alert';
    } else if (alert.severity === 'MEDIUM' || alert.confidenceScore > 60) {
      return 'Warning';
    } else {
      return 'Info';
    }
  }

  /**
   * Calculate consolidated severity for multiple alerts
   */
  private calculateConsolidatedSeverity(alerts: DiseaseSpikeAlert[]): 'Info' | 'Warning' | 'Alert' | 'Critical' {
    const severities = alerts.map(alert => this.calculateAdvisorySeverity(alert));
    
    if (severities.includes('Critical')) return 'Critical';
    if (severities.includes('Alert')) return 'Alert';
    if (severities.includes('Warning')) return 'Warning';
    return 'Info';
  }

  /**
   * Calculate personalized severity based on patient context
   */
  private calculatePersonalizedSeverity(
    alert: DiseaseSpikeAlert,
    patientContext?: any
  ): 'Info' | 'Warning' | 'Alert' | 'Critical' {
    let baseSeverity = this.calculateAdvisorySeverity(alert);
    
    // Increase severity for high-risk patients
    if (patientContext?.age && (patientContext.age > 65 || patientContext.age < 5)) {
      baseSeverity = this.increaseSeverity(baseSeverity);
    }
    
    if (patientContext?.riskFactors && patientContext.riskFactors.length > 0) {
      baseSeverity = this.increaseSeverity(baseSeverity);
    }
    
    return baseSeverity;
  }

  /**
   * Increase severity level by one step
   */
  private increaseSeverity(severity: 'Info' | 'Warning' | 'Alert' | 'Critical'): 'Info' | 'Warning' | 'Alert' | 'Critical' {
    switch (severity) {
      case 'Info': return 'Warning';
      case 'Warning': return 'Alert';
      case 'Alert': return 'Critical';
      case 'Critical': return 'Critical';
    }
  }

  /**
   * Calculate validity period based on disease and severity
   */
  private calculateValidityPeriod(alert: DiseaseSpikeAlert): Date {
    let days = 7; // Default 7 days
    
    // Adjust based on disease type
    switch (alert.diseaseType.toLowerCase()) {
      case 'flu':
      case 'covid':
        days = 14; // Longer for respiratory diseases
        break;
      case 'dengue':
      case 'malaria':
        days = 21; // Longer for vector-borne diseases
        break;
      case 'gastroenteritis':
        days = 5; // Shorter for acute conditions
        break;
    }
    
    // Adjust based on severity
    if (alert.severity === 'CRITICAL') {
      days = Math.min(days, 3); // Critical alerts expire quickly
    } else if (alert.severity === 'LOW') {
      days = Math.max(days, 14); // Low severity can last longer
    }
    
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  }

  /**
   * Get default preventive actions for disease type
   */
  private getDefaultPreventiveActions(diseaseType: string): string[] {
    const actions: Record<string, string[]> = {
      dengue: [
        'Eliminate standing water around your home',
        'Use mosquito repellent when outdoors',
        'Wear long-sleeved clothing during peak mosquito hours',
        'Seek medical attention if you develop fever, headache, or body aches'
      ],
      malaria: [
        'Sleep under insecticide-treated bed nets',
        'Use mosquito repellent containing DEET',
        'Wear protective clothing in the evening',
        'Seek immediate medical care for fever or flu-like symptoms'
      ],
      flu: [
        'Get vaccinated if not already done',
        'Wash hands frequently with soap and water',
        'Avoid close contact with sick individuals',
        'Stay home if you feel unwell'
      ],
      respiratory: [
        'Wear masks in crowded areas',
        'Maintain good ventilation indoors',
        'Practice good respiratory hygiene',
        'Seek medical care for persistent cough or breathing difficulties'
      ],
      gastroenteritis: [
        'Practice good hand hygiene',
        'Drink only safe, clean water',
        'Eat properly cooked and stored food',
        'Seek medical attention for severe dehydration'
      ]
    };

    return actions[diseaseType.toLowerCase()] || [
      'Follow general health precautions',
      'Maintain good hygiene practices',
      'Seek medical attention if symptoms develop',
      'Stay informed about local health updates'
    ];
  }

  /**
   * Select distribution channels based on severity
   */
  private selectDistributionChannels(severity: 'Info' | 'Warning' | 'Alert' | 'Critical'): ('sms' | 'email' | 'whatsapp' | 'push')[] {
    switch (severity) {
      case 'Critical':
        return ['sms', 'email', 'whatsapp', 'push'];
      case 'Alert':
        return ['sms', 'email', 'push'];
      case 'Warning':
        return ['email', 'push'];
      case 'Info':
        return ['email'];
    }
  }

  // Fallback methods

  private getFallbackPublicAdvisory(alert: DiseaseSpikeAlert): Advisory {
    return {
      id: `fallback_public_${alert.id}`,
      type: 'public',
      title: `${alert.diseaseType} Health Alert`,
      content: `Health authorities have detected increased ${alert.diseaseType} activity in your area. Please take appropriate precautions.`,
      severity: 'Warning',
      targetAudience: alert.affectedAreas,
      channels: ['email', 'sms'],
      createdAt: new Date(),
      status: 'draft',
      metrics: { sent: 0, delivered: 0, read: 0 },
      preventiveActions: this.getDefaultPreventiveActions(alert.diseaseType),
      validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    };
  }

  private getFallbackPatientAdvisory(alert: DiseaseSpikeAlert): Advisory {
    return {
      id: `fallback_patient_${alert.id}`,
      type: 'targeted',
      title: `Personal Health Advisory: ${alert.diseaseType}`,
      content: `Based on current health trends in your area, please be aware of increased ${alert.diseaseType} risk and take appropriate precautions.`,
      severity: 'Warning',
      targetAudience: alert.affectedAreas,
      channels: ['email', 'push'],
      createdAt: new Date(),
      status: 'draft',
      metrics: { sent: 0, delivered: 0, read: 0 },
      preventiveActions: this.getDefaultPreventiveActions(alert.diseaseType),
      validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    };
  }

  // Cache management
  private getFromCache(key: string): Advisory | null {
    const cached = this.cache.get(key);
    if (cached && cached.validUntil && cached.validUntil > new Date()) {
      return cached;
    }
    this.cache.delete(key);
    return null;
  }

  private setCache(key: string, advisory: Advisory): void {
    this.cache.set(key, advisory);
  }

  public clearCache(): void {
    this.cache.clear();
  }

  public getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }
}