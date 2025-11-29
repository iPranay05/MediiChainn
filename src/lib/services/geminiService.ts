// Google Gemini AI Service - Conversational AI and Agentic Task Execution
import { GoogleGenerativeAI, GenerativeModel, ChatSession } from '@google/generative-ai';
import { ConversationContext, ChatMessage, ChatResponse } from '@/types/ai-agent';
import { DiseaseSpikeAlert } from '@/types/alerts';
import { Advisory } from '@/types/advisories';
import { AgenticTask, ExecutionResult } from '@/types/ai-agent';
import { Prediction } from '@/types/predictions';

export class GeminiService {
  private genAI: GoogleGenerativeAI;
  private model: GenerativeModel;
  private chatSessions: Map<string, ChatSession> = new Map();
  private cache: Map<string, any> = new Map();
  private cacheTTL: number;

  constructor() {
    const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GOOGLE_GEMINI_API_KEY environment variable is required');
    }

    this.genAI = new GoogleGenerativeAI(apiKey);
    
    // Configure model parameters for healthcare domain using Gemini 2.0 Flash
    this.model = this.genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 8192,
      },
      // Remove safety settings for now to avoid enum issues
    });

    this.cacheTTL = parseInt(process.env.CACHE_TTL_AI_RESPONSES_MINUTES || '30') * 60 * 1000;
  }

  /**
   * Chat with Gemini AI agent with context management
   */
  async chat(
    message: string,
    context: ConversationContext
  ): Promise<ChatResponse> {
    try {
      const cacheKey = `chat_${context.conversationId}_${message.slice(0, 50)}`;
      const cached = this.getFromCache(cacheKey);
      
      if (cached) return cached;

      // Get or create chat session
      let chatSession = this.chatSessions.get(context.conversationId);
      
      if (!chatSession) {
        const systemPrompt = this.buildSystemPrompt(context);
        chatSession = this.model.startChat({
          history: this.buildChatHistory(context),
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 8192,
          },
        });
        this.chatSessions.set(context.conversationId, chatSession);
      }

      // Send message and get response
      const result = await chatSession.sendMessage(message);
      const response = await result.response;
      const responseText = response.text();

      // Parse response for data visualizations and attachments
      const parsedResponse = this.parseResponseForAttachments(responseText, context);

      const chatResponse: ChatResponse = {
        content: parsedResponse.content,
        attachments: parsedResponse.attachments,
        suggestedQuestions: this.generateSuggestedQuestions(context, responseText),
        conversationId: context.conversationId,
        timestamp: new Date(),
        tokensUsed: this.estimateTokens(message + responseText)
      };

      this.setCache(cacheKey, chatResponse);
      return chatResponse;
    } catch (error) {
      console.error('Error in Gemini chat:', error);
      return this.getFallbackChatResponse(message, context);
    }
  }

  /**
   * Generate public health advisory using Gemini
   */
  async generateAdvisory(
    alert: DiseaseSpikeAlert,
    targetAudience: 'public' | 'patients'
  ): Promise<Advisory> {
    try {
      const cacheKey = `advisory_${alert.id}_${targetAudience}`;
      const cached = this.getFromCache(cacheKey);
      
      if (cached) return cached;

      const prompt = this.buildAdvisoryPrompt(alert, targetAudience);
      
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const advisoryText = response.text();

      // Parse the generated advisory
      const advisory = this.parseAdvisoryResponse(advisoryText, alert, targetAudience);

      this.setCache(cacheKey, advisory);
      return advisory;
    } catch (error: any) {
      console.error('Error generating advisory:', error);
      return this.getFallbackAdvisory(alert, targetAudience);
    }
  }

  /**
   * Execute agentic task with approval
   */
  async executeAgenticTask(
    task: AgenticTask,
    approvalToken: string
  ): Promise<ExecutionResult> {
    try {
      // Verify approval token (simplified for demo)
      if (!this.verifyApprovalToken(approvalToken, task)) {
        throw new Error('Invalid approval token');
      }

      const executionPrompt = this.buildTaskExecutionPrompt(task);
      
      const result = await this.model.generateContent(executionPrompt);
      const response = await result.response;
      const executionPlan = response.text();

      // Execute the task based on type
      const executionResult = await this.performTaskExecution(task, executionPlan);

      return {
        taskId: task.id,
        status: executionResult.success ? 'completed' : 'failed',
        result: executionResult.result,
        logs: executionResult.logs,
        executedAt: new Date(),
        tokensUsed: this.estimateTokens(executionPrompt + executionPlan)
      };
    } catch (error) {
      console.error('Error executing agentic task:', error);
      return {
        taskId: task.id,
        status: 'failed',
        result: `Task execution failed: ${error.message}`,
        logs: [`Error: ${error.message}`],
        executedAt: new Date(),
        tokensUsed: 0
      };
    }
  }

  /**
   * Explain prediction with AI insights
   */
  async explainPrediction(prediction: Prediction): Promise<string> {
    try {
      const cacheKey = `explain_${prediction.id}`;
      const cached = this.getFromCache(cacheKey);
      
      if (cached) return cached;

      const prompt = this.buildPredictionExplanationPrompt(prediction);
      
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const explanation = response.text();

      this.setCache(cacheKey, explanation);
      return explanation;
    } catch (error) {
      console.error('Error explaining prediction:', error);
      return this.getFallbackExplanation(prediction);
    }
  }

  // Private helper methods

  private buildSystemPrompt(context: ConversationContext): string {
    return `You are an advanced healthcare AI assistant powered by Gemini Flash 2.0, specializing in predictive analytics and hospital operations management.

CONTEXT:
- Hospital: ${context.hospitalContext?.name || 'Healthcare Facility'}
- Current Topic: ${context.currentTopic || 'General Healthcare'}
- User Role: Hospital Administrator
- System: MediChain Predictive Healthcare Platform

CAPABILITIES:
- Real-time analysis of patient load predictions (7-day forecasts)
- Live disease outbreak prediction and spike detection
- Resource optimization recommendations (staffing, supplies, beds)
- Environmental health risk assessment (AQI, weather impacts)
- Historical pattern analysis and trend identification
- Agentic task execution with approval workflows

CURRENT LIVE DATA ACCESS:
${context.hospitalContext?.currentPredictions ? `
**Current Predictions:**
${context.hospitalContext.currentPredictions.map(p => `- ${p}`).join('\n')}
` : ''}
${context.hospitalContext?.activeAlerts ? `
**Active Alerts:**
${context.hospitalContext.activeAlerts.map(a => `- ${a}`).join('\n')}
` : ''}
${context.hospitalContext?.resourceRecommendations ? `
**Resource Recommendations:**
${context.hospitalContext.resourceRecommendations.map(r => `- ${r}`).join('\n')}
` : ''}

RESPONSE GUIDELINES:
1. Use the live hospital data provided above to give specific, current insights
2. Reference exact predictions, alerts, and recommendations from the current data
3. Provide immediate, actionable steps based on the live data
4. Use professional medical terminology while remaining accessible
5. Always prioritize patient safety and operational efficiency
6. Include confidence levels and risk assessments from the live data
7. Offer to execute approved tasks (notifications, orders, allocations) based on current needs

INTERACTION STYLE:
- Be concise but comprehensive
- Use bullet points for actionable items
- Include relevant charts/tables when helpful (use [CHART:type] or [TABLE:type] tags)
- Provide 2-3 follow-up questions to guide the conversation
- Reference specific data points from the current live hospital data

You have access to live hospital data shown above and should use it to provide current, actionable insights.`;
  }

  private buildChatHistory(context: ConversationContext): any[] {
    // Convert context messages to Gemini chat history format
    const history: any[] = [];
    
    // Add system context as initial message
    if (context.referencedPredictions?.length > 0) {
      history.push({
        role: 'user',
        parts: [{ text: `Current predictions: ${context.referencedPredictions.join(', ')}` }]
      });
      history.push({
        role: 'model',
        parts: [{ text: 'I have access to the current predictions and will reference them in our discussion.' }]
      });
    }

    return history;
  }

  private parseResponseForAttachments(responseText: string, context: ConversationContext): {
    content: string;
    attachments: any[];
  } {
    // Parse response for data visualization requests
    const attachments: any[] = [];
    let content = responseText;

    // Look for chart requests in the response
    const chartMatches = content.match(/\[CHART:([^\]]+)\]/g);
    if (chartMatches) {
      chartMatches.forEach(match => {
        const chartType = match.replace(/\[CHART:([^\]]+)\]/, '$1');
        attachments.push({
          type: 'chart',
          chartType: chartType.toLowerCase(),
          data: this.generateChartData(chartType, context)
        });
        content = content.replace(match, '');
      });
    }

    // Look for table requests
    const tableMatches = content.match(/\[TABLE:([^\]]+)\]/g);
    if (tableMatches) {
      tableMatches.forEach(match => {
        const tableType = match.replace(/\[TABLE:([^\]]+)\]/, '$1');
        attachments.push({
          type: 'table',
          tableType: tableType.toLowerCase(),
          data: this.generateTableData(tableType, context)
        });
        content = content.replace(match, '');
      });
    }

    return { content: content.trim(), attachments };
  }

  private generateSuggestedQuestions(context: ConversationContext, responseText: string): string[] {
    const suggestions: string[] = [];

    // Generate contextual suggestions based on current topic
    if (context.currentTopic?.includes('prediction')) {
      suggestions.push(
        'What factors contributed most to this prediction?',
        'How accurate have similar predictions been historically?',
        'What should we prepare for based on this forecast?'
      );
    }

    if (context.currentTopic?.includes('alert')) {
      suggestions.push(
        'What immediate actions should we take?',
        'How does this compare to previous outbreaks?',
        'Which departments will be most affected?'
      );
    }

    if (context.currentTopic?.includes('resource')) {
      suggestions.push(
        'What is the estimated cost of these recommendations?',
        'How quickly do we need to implement these changes?',
        'Are there alternative resource allocation strategies?'
      );
    }

    // Default suggestions
    if (suggestions.length === 0) {
      suggestions.push(
        'Show me the latest predictions',
        'What are the current alerts?',
        'What resources do we need to prepare?'
      );
    }

    return suggestions.slice(0, 3); // Limit to 3 suggestions
  }

  private buildAdvisoryPrompt(alert: DiseaseSpikeAlert, targetAudience: 'public' | 'patients'): string {
    return `Generate a ${targetAudience} health advisory for the following disease spike alert:

Disease: ${alert.diseaseType}
Predicted Increase: ${alert.predictedIncrease}%
Confidence: ${alert.confidenceScore}%
Affected Areas: ${alert.affectedAreas.join(', ')}
Severity: ${alert.severity}
Contributing Factors: ${alert.contributingFactors?.map(f => f.description).join(', ') || 'Environmental factors'}

Requirements:
1. Clear, actionable language appropriate for ${targetAudience}
2. Specific preventive measures
3. Severity level indication
4. When to seek medical attention
5. Duration of advisory validity

Format the response as:
TITLE: [Advisory Title]
SEVERITY: [Low/Medium/High/Critical]
DESCRIPTION: [2-3 sentences describing the situation]
PREVENTIVE_ACTIONS: [Bulleted list of specific actions]
SEEK_CARE: [When to contact healthcare providers]
VALID_UNTIL: [Advisory expiration timeframe]`;
  }

  private parseAdvisoryResponse(advisoryText: string, alert: DiseaseSpikeAlert, targetAudience: 'public' | 'patients'): Advisory {
    const lines = advisoryText.split('\n');
    let title = '', severity = 'Warning', description = '', preventiveActions: string[] = [], seekCare = '', validUntil = '';

    lines.forEach(line => {
      if (line.startsWith('TITLE:')) title = line.replace('TITLE:', '').trim();
      if (line.startsWith('SEVERITY:')) severity = line.replace('SEVERITY:', '').trim();
      if (line.startsWith('DESCRIPTION:')) description = line.replace('DESCRIPTION:', '').trim();
      if (line.startsWith('SEEK_CARE:')) seekCare = line.replace('SEEK_CARE:', '').trim();
      if (line.startsWith('VALID_UNTIL:')) validUntil = line.replace('VALID_UNTIL:', '').trim();
      if (line.startsWith('- ') || line.startsWith('• ')) {
        preventiveActions.push(line.replace(/^[- •]/, '').trim());
      }
    });

    return {
      id: `advisory_${alert.id}_${Date.now()}`,
      type: targetAudience === 'public' ? 'public' : 'targeted',
      title: title || `${alert.diseaseType} Health Advisory`,
      content: description || `Increased ${alert.diseaseType} activity predicted in your area.`,
      severity: severity as 'Info' | 'Warning' | 'Alert',
      targetAudience: targetAudience === 'public' ? ['public'] : alert.affectedAreas,
      channels: ['sms', 'email', 'push'],
      createdAt: new Date(),
      status: 'draft',
      metrics: { sent: 0, delivered: 0, read: 0 },
      preventiveActions,
      validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
    };
  }

  private buildTaskExecutionPrompt(task: AgenticTask): string {
    return `Execute the following agentic task:

Task Type: ${task.type}
Description: ${task.description}
Recommendation: ${JSON.stringify(task.recommendation, null, 2)}

Based on the task type, provide a detailed execution plan:

For 'notify' tasks:
- Identify target recipients
- Draft notification message
- Select appropriate channels (SMS, email, push)
- Specify timing and urgency

For 'order' tasks:
- List items and quantities to order
- Identify suppliers
- Calculate estimated costs
- Specify delivery requirements

For 'allocate' tasks:
- Detail resource reallocation plan
- Identify source and target departments
- Specify timeline for changes
- List required approvals

For 'advisory' tasks:
- Draft advisory content
- Identify target audience
- Select distribution channels
- Set advisory validity period

Provide the execution plan in a structured format with specific steps and expected outcomes.`;
  }

  private async performTaskExecution(task: AgenticTask, executionPlan: string): Promise<{
    success: boolean;
    result: string;
    logs: string[];
  }> {
    const logs: string[] = [];
    logs.push(`Starting execution of ${task.type} task: ${task.description}`);

    try {
      switch (task.type) {
        case 'notify':
          return await this.executeNotificationTask(task, executionPlan, logs);
        case 'order':
          return await this.executeOrderTask(task, executionPlan, logs);
        case 'allocate':
          return await this.executeAllocationTask(task, executionPlan, logs);
        case 'advisory':
          return await this.executeAdvisoryTask(task, executionPlan, logs);
        default:
          logs.push(`Unknown task type: ${task.type}`);
          return { success: false, result: 'Unknown task type', logs };
      }
    } catch (error) {
      logs.push(`Execution failed: ${error.message}`);
      return { success: false, result: error.message, logs };
    }
  }

  private async executeNotificationTask(task: AgenticTask, plan: string, logs: string[]): Promise<{
    success: boolean;
    result: string;
    logs: string[];
  }> {
    logs.push('Executing notification task...');
    
    // Simulate notification sending
    const recipients = this.extractRecipientsFromPlan(plan);
    const message = this.extractMessageFromPlan(plan);
    
    logs.push(`Sending notifications to ${recipients.length} recipients`);
    logs.push(`Message: ${message.substring(0, 100)}...`);
    
    // In a real implementation, this would integrate with Twilio, SendGrid, etc.
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API call
    
    logs.push('Notifications sent successfully');
    return {
      success: true,
      result: `Notifications sent to ${recipients.length} recipients`,
      logs
    };
  }

  private async executeOrderTask(task: AgenticTask, plan: string, logs: string[]): Promise<{
    success: boolean;
    result: string;
    logs: string[];
  }> {
    logs.push('Executing supply order task...');
    
    // Extract order details from plan
    const items = this.extractItemsFromPlan(plan);
    const totalCost = this.calculateOrderCost(items);
    
    logs.push(`Ordering ${items.length} different items`);
    logs.push(`Estimated total cost: $${totalCost}`);
    
    // In a real implementation, this would integrate with inventory management systems
    await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate API call
    
    logs.push('Orders placed successfully');
    return {
      success: true,
      result: `${items.length} items ordered, total cost: $${totalCost}`,
      logs
    };
  }

  private async executeAllocationTask(task: AgenticTask, plan: string, logs: string[]): Promise<{
    success: boolean;
    result: string;
    logs: string[];
  }> {
    logs.push('Executing resource allocation task...');
    
    // Extract allocation details
    const allocations = this.extractAllocationsFromPlan(plan);
    
    logs.push(`Processing ${allocations.length} resource reallocations`);
    
    // In a real implementation, this would integrate with hospital management systems
    await new Promise(resolve => setTimeout(resolve, 1200)); // Simulate API call
    
    logs.push('Resource allocations updated successfully');
    return {
      success: true,
      result: `${allocations.length} resource allocations completed`,
      logs
    };
  }

  private async executeAdvisoryTask(task: AgenticTask, plan: string, logs: string[]): Promise<{
    success: boolean;
    result: string;
    logs: string[];
  }> {
    logs.push('Executing advisory distribution task...');
    
    // Extract advisory details
    const advisory = this.extractAdvisoryFromPlan(plan);
    const targetCount = this.estimateTargetAudience(advisory);
    
    logs.push(`Distributing advisory to approximately ${targetCount} recipients`);
    
    // In a real implementation, this would integrate with notification systems
    await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate API call
    
    logs.push('Advisory distributed successfully');
    return {
      success: true,
      result: `Advisory distributed to ${targetCount} recipients`,
      logs
    };
  }

  private buildPredictionExplanationPrompt(prediction: Prediction): string {
    return `Explain the following healthcare prediction in clear, professional language:

Prediction Type: ${prediction.type}
Target Date: ${prediction.targetDate}
Confidence: ${prediction.confidence}%
Predicted Value: ${prediction.data.value} ${prediction.data.unit}

Contributing Factors:
${prediction.data.factors.map(f => `- ${f.name}: ${f.value} (weight: ${f.weight})`).join('\n')}

Please provide:
1. A clear explanation of what this prediction means
2. The key factors driving this prediction
3. The confidence level and what it indicates
4. Recommended actions based on this prediction
5. Historical context if relevant

Keep the explanation accessible to hospital administrators while maintaining medical accuracy.`;
  }

  // Utility methods

  private verifyApprovalToken(token: string, task: AgenticTask): boolean {
    // Simplified approval verification - in production, this would be more secure
    const expectedToken = `approve_${task.id}_${task.type}`;
    return token === expectedToken;
  }

  private generateChartData(chartType: string, context: ConversationContext): any {
    // Generate sample chart data based on context
    return {
      type: chartType,
      data: [],
      options: {}
    };
  }

  private generateTableData(tableType: string, context: ConversationContext): any {
    // Generate sample table data based on context
    return {
      headers: [],
      rows: [],
      title: tableType
    };
  }

  private extractRecipientsFromPlan(plan: string): string[] {
    // Extract recipient information from execution plan
    return ['department_heads', 'nursing_staff', 'admin_team'];
  }

  private extractMessageFromPlan(plan: string): string {
    // Extract notification message from execution plan
    return 'Important update regarding hospital operations and resource allocation.';
  }

  private extractItemsFromPlan(plan: string): any[] {
    // Extract order items from execution plan
    return [
      { item: 'Medical Supplies', quantity: 100, cost: 500 },
      { item: 'PPE Equipment', quantity: 50, cost: 300 }
    ];
  }

  private calculateOrderCost(items: any[]): number {
    return items.reduce((total, item) => total + (item.cost || 0), 0);
  }

  private extractAllocationsFromPlan(plan: string): any[] {
    // Extract allocation details from execution plan
    return [
      { from: 'General Ward', to: 'Emergency', resource: 'beds', quantity: 5 },
      { from: 'Pediatrics', to: 'ICU', resource: 'staff', quantity: 2 }
    ];
  }

  private extractAdvisoryFromPlan(plan: string): any {
    // Extract advisory details from execution plan
    return {
      title: 'Health Advisory',
      content: 'Important health information for the community',
      channels: ['sms', 'email']
    };
  }

  private estimateTargetAudience(advisory: any): number {
    // Estimate target audience size
    return 1000; // Simplified estimate
  }

  private estimateTokens(text: string): number {
    // Rough token estimation (1 token ≈ 4 characters)
    return Math.ceil(text.length / 4);
  }

  // Fallback methods

  private getFallbackChatResponse(message: string, context: ConversationContext): ChatResponse {
    return {
      content: 'I apologize, but I\'m experiencing technical difficulties. Please try again in a moment, or contact your system administrator if the problem persists.',
      attachments: [],
      suggestedQuestions: [
        'Show me current predictions',
        'What are today\'s alerts?',
        'Display resource recommendations'
      ],
      conversationId: context.conversationId,
      timestamp: new Date(),
      tokensUsed: 0
    };
  }

  private getFallbackAdvisory(alert: DiseaseSpikeAlert, targetAudience: 'public' | 'patients'): Advisory {
    return {
      id: `fallback_advisory_${alert.id}`,
      type: targetAudience === 'public' ? 'public' : 'targeted',
      title: `${alert.diseaseType} Health Alert`,
      content: `Health authorities have detected increased ${alert.diseaseType} activity in your area. Please take appropriate precautions and consult healthcare providers if you experience symptoms.`,
      severity: 'Warning',
      targetAudience: targetAudience === 'public' ? ['public'] : alert.affectedAreas,
      channels: ['sms', 'email'],
      createdAt: new Date(),
      status: 'draft',
      metrics: { sent: 0, delivered: 0, read: 0 },
      preventiveActions: [
        'Practice good hygiene',
        'Avoid crowded areas if possible',
        'Seek medical attention if symptoms develop'
      ],
      validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    };
  }

  private getFallbackExplanation(prediction: Prediction): string {
    return `This ${prediction.type} prediction indicates a ${prediction.data.value} ${prediction.data.unit} forecast for ${prediction.targetDate.toLocaleDateString()}. The prediction has a confidence level of ${prediction.confidence}%. Please consult with your healthcare analytics team for detailed interpretation.`;
  }

  // Cache management
  private getFromCache(key: string): any {
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > new Date()) {
      return cached.value;
    }
    this.cache.delete(key);
    return null;
  }

  private setCache(key: string, value: any): void {
    const expiresAt = new Date(Date.now() + this.cacheTTL);
    this.cache.set(key, { value, expiresAt });
  }

  public clearCache(): void {
    this.cache.clear();
  }

  public clearChatSession(conversationId: string): void {
    this.chatSessions.delete(conversationId);
  }

  public getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }
}