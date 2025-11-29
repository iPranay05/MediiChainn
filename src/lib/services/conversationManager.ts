// Conversation Management Service - Context and History Management
import { ConversationContext, ChatMessage, AIAgentChat } from '@/types/ai-agent';
import { kv } from '@vercel/kv';

export class ConversationManager {
  private cache: Map<string, AIAgentChat> = new Map();
  private cacheTTL: number;
  private maxContextLength: number;
  private maxHistoryLength: number;

  constructor() {
    this.cacheTTL = parseInt(process.env.CACHE_TTL_CONVERSATIONS_HOURS || '24') * 60 * 60 * 1000;
    this.maxContextLength = parseInt(process.env.MAX_CONTEXT_LENGTH || '8000');
    this.maxHistoryLength = parseInt(process.env.MAX_HISTORY_LENGTH || '50');
  }

  /**
   * Create a new conversation session
   */
  async createConversation(
    hospitalId: string,
    userId: string,
    initialTopic?: string
  ): Promise<AIAgentChat> {
    const conversationId = this.generateConversationId(hospitalId, userId);
    
    const conversation: AIAgentChat = {
      conversationId,
      messages: [],
      context: {
        conversationId,
        currentTopic: initialTopic || 'general',
        referencedPredictions: [],
        referencedAlerts: [],
        hospitalContext: await this.getHospitalContext(hospitalId)
      },
      suggestedQuestions: this.getInitialSuggestedQuestions()
    };

    // Store in cache and persistent storage
    this.cache.set(conversationId, conversation);
    await this.persistConversation(conversation);

    return conversation;
  }

  /**
   * Get existing conversation or create new one
   */
  async getConversation(conversationId: string): Promise<AIAgentChat | null> {
    // Check cache first
    const cached = this.cache.get(conversationId);
    if (cached) {
      return cached;
    }

    // Try to load from persistent storage
    try {
      const stored = await kv.get<AIAgentChat>(`conversation:${conversationId}`);
      if (stored) {
        this.cache.set(conversationId, stored);
        return stored;
      }
    } catch (error) {
      console.warn('Failed to load conversation from storage:', error);
    }

    return null;
  }

  /**
   * Add message to conversation
   */
  async addMessage(
    conversationId: string,
    message: ChatMessage
  ): Promise<AIAgentChat> {
    let conversation = await this.getConversation(conversationId);
    
    if (!conversation) {
      throw new Error(`Conversation ${conversationId} not found`);
    }

    // Add message to history
    conversation.messages.push(message);

    // Prune history if too long
    if (conversation.messages.length > this.maxHistoryLength) {
      conversation.messages = conversation.messages.slice(-this.maxHistoryLength);
    }

    // Update context based on message content
    conversation.context = await this.updateContext(conversation.context, message);

    // Update cache and persistent storage
    this.cache.set(conversationId, conversation);
    await this.persistConversation(conversation);

    return conversation;
  }

  /**
   * Update conversation context
   */
  async updateContext(
    context: ConversationContext,
    message: ChatMessage
  ): Promise<ConversationContext> {
    const updatedContext = { ...context };

    // Extract topic from message content
    const detectedTopic = this.detectTopic(message.content);
    if (detectedTopic) {
      updatedContext.currentTopic = detectedTopic;
    }

    // Extract referenced predictions and alerts
    const predictions = this.extractPredictionReferences(message.content);
    const alerts = this.extractAlertReferences(message.content);

    if (predictions.length > 0) {
      updatedContext.referencedPredictions = [
        ...new Set([...updatedContext.referencedPredictions, ...predictions])
      ].slice(-10); // Keep last 10 references
    }

    if (alerts.length > 0) {
      updatedContext.referencedAlerts = [
        ...new Set([...updatedContext.referencedAlerts, ...alerts])
      ].slice(-10); // Keep last 10 references
    }

    return updatedContext;
  }

  /**
   * Prune conversation context to fit within limits
   */
  pruneContext(conversation: AIAgentChat): AIAgentChat {
    const prunedConversation = { ...conversation };
    
    // Calculate approximate context size
    const contextSize = this.estimateContextSize(conversation);
    
    if (contextSize > this.maxContextLength) {
      // Remove older messages while preserving recent context
      const messagesToKeep = Math.floor(this.maxHistoryLength * 0.7);
      prunedConversation.messages = conversation.messages.slice(-messagesToKeep);
      
      // Limit referenced items
      prunedConversation.context.referencedPredictions = 
        conversation.context.referencedPredictions.slice(-5);
      prunedConversation.context.referencedAlerts = 
        conversation.context.referencedAlerts.slice(-5);
    }

    return prunedConversation;
  }

  /**
   * Generate contextual suggested questions
   */
  generateSuggestedQuestions(conversation: AIAgentChat): string[] {
    const { currentTopic, referencedPredictions, referencedAlerts } = conversation.context;
    const suggestions: string[] = [];

    // Topic-based suggestions
    switch (currentTopic) {
      case 'predictions':
        suggestions.push(
          'What factors are driving these predictions?',
          'How accurate have similar predictions been?',
          'What should we prepare based on these forecasts?'
        );
        break;
      
      case 'alerts':
        suggestions.push(
          'What immediate actions should we take?',
          'How does this compare to previous incidents?',
          'Which departments will be most affected?'
        );
        break;
      
      case 'resources':
        suggestions.push(
          'What is the estimated cost of these recommendations?',
          'How quickly should we implement these changes?',
          'Are there alternative strategies?'
        );
        break;
      
      default:
        suggestions.push(
          'Show me the latest predictions',
          'What are the current alerts?',
          'What resources do we need to prepare?'
        );
    }

    // Context-based suggestions
    if (referencedPredictions.length > 0) {
      suggestions.push('Explain the confidence levels of these predictions');
    }

    if (referencedAlerts.length > 0) {
      suggestions.push('What are the recommended responses to these alerts?');
    }

    // Recent message-based suggestions
    const recentMessages = conversation.messages.slice(-3);
    if (recentMessages.some(m => m.content.toLowerCase().includes('cost'))) {
      suggestions.push('Show me a detailed cost breakdown');
    }

    if (recentMessages.some(m => m.content.toLowerCase().includes('staff'))) {
      suggestions.push('How will this affect our staffing schedule?');
    }

    // Return unique suggestions, limited to 3
    return [...new Set(suggestions)].slice(0, 3);
  }

  /**
   * Clear conversation history but preserve context
   */
  async clearHistory(conversationId: string): Promise<AIAgentChat | null> {
    const conversation = await this.getConversation(conversationId);
    
    if (!conversation) {
      return null;
    }

    // Clear messages but keep context
    conversation.messages = [];
    conversation.suggestedQuestions = this.getInitialSuggestedQuestions();

    // Update cache and storage
    this.cache.set(conversationId, conversation);
    await this.persistConversation(conversation);

    return conversation;
  }

  /**
   * Delete conversation completely
   */
  async deleteConversation(conversationId: string): Promise<boolean> {
    try {
      // Remove from cache
      this.cache.delete(conversationId);
      
      // Remove from persistent storage
      await kv.del(`conversation:${conversationId}`);
      
      return true;
    } catch (error) {
      console.error('Failed to delete conversation:', error);
      return false;
    }
  }

  /**
   * Get conversation statistics
   */
  async getConversationStats(conversationId: string): Promise<{
    messageCount: number;
    contextSize: number;
    topicHistory: string[];
    lastActivity: Date;
  } | null> {
    const conversation = await this.getConversation(conversationId);
    
    if (!conversation) {
      return null;
    }

    return {
      messageCount: conversation.messages.length,
      contextSize: this.estimateContextSize(conversation),
      topicHistory: this.extractTopicHistory(conversation),
      lastActivity: conversation.messages.length > 0 
        ? conversation.messages[conversation.messages.length - 1].timestamp
        : new Date()
    };
  }

  // Private helper methods

  private generateConversationId(hospitalId: string, userId: string): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    return `conv_${hospitalId}_${userId}_${timestamp}_${random}`;
  }

  private async getHospitalContext(hospitalId: string): Promise<any> {
    // In a real implementation, this would fetch from database
    // For now, return a mock context
    return {
      hospitalId,
      name: 'Healthcare Facility',
      location: {
        latitude: 40.7128,
        longitude: -74.0060,
        address: 'Healthcare District'
      },
      capacity: {
        totalBeds: 500,
        departments: []
      },
      staffing: {
        departments: []
      },
      alertThresholds: {
        patientLoadWarning: 80,
        diseaseSpikeThreshold: 20,
        capacityWarning: 85
      },
      notificationPreferences: {
        channels: ['email', 'sms'],
        departments: ['Emergency', 'ICU']
      }
    };
  }

  private getInitialSuggestedQuestions(): string[] {
    return [
      'Show me today\'s predictions',
      'What are the current alerts?',
      'What resources should we prepare?'
    ];
  }

  private detectTopic(content: string): string | null {
    const lowerContent = content.toLowerCase();
    
    if (lowerContent.includes('predict') || lowerContent.includes('forecast')) {
      return 'predictions';
    }
    
    if (lowerContent.includes('alert') || lowerContent.includes('spike') || lowerContent.includes('outbreak')) {
      return 'alerts';
    }
    
    if (lowerContent.includes('staff') || lowerContent.includes('supply') || lowerContent.includes('bed')) {
      return 'resources';
    }
    
    if (lowerContent.includes('cost') || lowerContent.includes('budget')) {
      return 'financial';
    }
    
    if (lowerContent.includes('patient') || lowerContent.includes('admission')) {
      return 'patients';
    }

    return null;
  }

  private extractPredictionReferences(content: string): string[] {
    const predictions: string[] = [];
    
    // Look for prediction IDs or references
    const predictionMatches = content.match(/pred[_-]?\w+/gi);
    if (predictionMatches) {
      predictions.push(...predictionMatches);
    }

    // Look for prediction-related terms
    if (content.toLowerCase().includes('7-day forecast')) {
      predictions.push('7-day-forecast');
    }
    
    if (content.toLowerCase().includes('patient load')) {
      predictions.push('patient-load-prediction');
    }

    return predictions;
  }

  private extractAlertReferences(content: string): string[] {
    const alerts: string[] = [];
    
    // Look for alert IDs or references
    const alertMatches = content.match(/alert[_-]?\w+/gi);
    if (alertMatches) {
      alerts.push(...alertMatches);
    }

    // Look for disease names that might be alerts
    const diseases = ['dengue', 'malaria', 'flu', 'covid', 'respiratory'];
    diseases.forEach(disease => {
      if (content.toLowerCase().includes(disease)) {
        alerts.push(`${disease}-alert`);
      }
    });

    return alerts;
  }

  private estimateContextSize(conversation: AIAgentChat): number {
    let size = 0;
    
    // Count message content
    conversation.messages.forEach(message => {
      size += message.content.length;
    });
    
    // Count context data
    size += JSON.stringify(conversation.context).length;
    
    return size;
  }

  private extractTopicHistory(conversation: AIAgentChat): string[] {
    const topics: string[] = [];
    
    conversation.messages.forEach(message => {
      const topic = this.detectTopic(message.content);
      if (topic && !topics.includes(topic)) {
        topics.push(topic);
      }
    });
    
    return topics;
  }

  private async persistConversation(conversation: AIAgentChat): Promise<void> {
    try {
      await kv.set(
        `conversation:${conversation.conversationId}`,
        conversation,
        { ex: Math.floor(this.cacheTTL / 1000) } // Convert to seconds
      );
    } catch (error) {
      console.warn('Failed to persist conversation:', error);
      // Continue without persistence - conversation will still work from cache
    }
  }

  // Cache management
  public getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }

  public clearCache(): void {
    this.cache.clear();
  }
}