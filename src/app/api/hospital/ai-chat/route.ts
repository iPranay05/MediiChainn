// Hospital AI Chat API Endpoint
import { NextRequest, NextResponse } from 'next/server';
import { ChatResponse, ConversationContext } from '@/types/ai-agent';
import { GeminiService } from '@/lib/services/geminiService';

// Simple in-memory rate limiting (in production, use Redis or similar)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 20; // requests per window
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute

// Simple in-memory conversation storage (in production, use database)
const conversations = new Map<string, ConversationContext>();

// Initialize Gemini service
let geminiService: GeminiService | null = null;

function getGeminiService(): GeminiService {
  if (!geminiService) {
    try {
      geminiService = new GeminiService();
    } catch (error) {
      console.error('Failed to initialize Gemini service:', error);
      throw new Error('AI service unavailable');
    }
  }
  return geminiService;
}

function checkRateLimit(identifier: string): boolean {
  const now = Date.now();
  const userLimit = rateLimitMap.get(identifier);

  if (!userLimit || now > userLimit.resetTime) {
    rateLimitMap.set(identifier, {
      count: 1,
      resetTime: now + RATE_LIMIT_WINDOW
    });
    return true;
  }

  if (userLimit.count >= RATE_LIMIT) {
    return false;
  }

  userLimit.count++;
  return true;
}

function generateConversationId(): string {
  return `conv-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function getOrCreateConversation(conversationId: string | undefined, hospitalId: string): ConversationContext {
  if (conversationId && conversations.has(conversationId)) {
    return conversations.get(conversationId)!;
  }

  const newConversationId = conversationId || generateConversationId();
  const context: ConversationContext = {
    conversationId: newConversationId,
    currentTopic: 'general',
    referencedPredictions: [],
    referencedAlerts: [],
    hospitalContext: {
      name: 'MediChain Hospital',
      id: hospitalId,
      currentPredictions: [
        'Patient load: 179 (92% capacity)',
        'Peak day: Monday (210 patients)',
        'Risk level: HIGH for respiratory cases'
      ],
      activeAlerts: [
        'Dengue Fever: 40% increase predicted',
        'AQI 185: Respiratory cases up 25%',
        'Heat wave: 30% increase in heat-related illness'
      ],
      resourceRecommendations: [
        'Emergency staffing: +4 nurses needed',
        'Supply order: 100 platelet concentrates',
        'Bed allocation: Convert 4 beds to ICU'
      ]
    }
  };

  conversations.set(newConversationId, context);
  return context;
}

function generateSuggestedQuestions(topic: string): string[] {
  const questionsByTopic: Record<string, string[]> = {
    predictions: [
      'What are the predictions for next week?',
      'Show me department-wise breakdown',
      'What is the model accuracy?'
    ],
    alerts: [
      'What disease spikes are predicted?',
      'Show me high-priority alerts',
      'What are the contributing factors?'
    ],
    recommendations: [
      'What staffing changes do you recommend?',
      'Show me supply recommendations',
      'What about bed allocation?'
    ],
    general: [
      'What are the current predictions?',
      'Show me disease spike alerts',
      'What resource recommendations do you have?'
    ]
  };

  return questionsByTopic[topic] || questionsByTopic.general;
}

function generateMockResponse(message: string, context: ConversationContext): ChatResponse {
  const lowerMessage = message.toLowerCase();
  let content = '';
  let topic = 'general';
  const attachments = [];

  // Determine topic and generate response
  if (lowerMessage.includes('prediction') || lowerMessage.includes('forecast')) {
    topic = 'predictions';
    content = `Based on current data analysis, I can provide you with the following predictions:

• **7-Day Patient Load**: We're forecasting an average of 160 patients per day, with a peak of 180 patients expected on Day 2.
• **Risk Assessment**: Overall risk level is MEDIUM, with Emergency Department showing HIGH utilization (90%).
• **Model Confidence**: Our prediction model has an 87% accuracy rate over the past 30 days.

The predictions are updated every 2 hours and factor in historical patterns, weather data, and current trends.`;

    attachments.push({
      type: 'metric' as const,
      title: '7-Day Average',
      data: '160 patients/day'
    });
  } else if (lowerMessage.includes('alert') || lowerMessage.includes('disease') || lowerMessage.includes('spike')) {
    topic = 'alerts';
    content = `I've identified the following disease spike alerts:

• **Dengue Fever**: Predicted 25% increase in the next 7 days (85% confidence)
  - Affected areas: Downtown, Suburbs
  - Contributing factors: High humidity (60% impact), Seasonal patterns (30% impact)
  
• **Influenza**: Predicted 15% increase (72% confidence)
  - Affected areas: All districts
  - Contributing factors: Weather changes, School season

All alerts are prioritized by severity and confidence score. Would you like more details on any specific alert?`;
  } else if (lowerMessage.includes('recommend') || lowerMessage.includes('resource') || lowerMessage.includes('staff')) {
    topic = 'recommendations';
    content = `Based on current predictions and capacity analysis, here are my recommendations:

**Staffing (High Priority)**
• Add 5 nurses to Emergency Department within 24 hours
• Estimated cost: $15,000
• Justification: Predicted 30% surge in patient admissions

**Supplies (Urgent Priority)**
• Order 1,000 units of PPE supplies within 48 hours
• Estimated cost: $5,000
• Justification: Dengue outbreak predicted with 85% confidence

**Bed Allocation (Medium Priority)**
• Reallocate 10 beds to ICU over next 7 days
• Justification: ICU capacity projected to exceed 80%

Would you like me to help you approve any of these recommendations?`;
  } else {
    content = `Hello! I'm your AI Health Assistant. I can help you with:

• **Predictions**: View patient load forecasts, capacity utilization, and risk assessments
• **Disease Alerts**: Monitor predicted disease spikes and outbreaks
• **Resource Recommendations**: Get AI-generated suggestions for staffing, supplies, and bed allocation
• **Historical Analysis**: Compare current trends with past patterns

What would you like to know about?`;
  }

  // Update context
  context.currentTopic = topic;

  return {
    content,
    attachments,
    suggestedQuestions: generateSuggestedQuestions(topic),
    conversationId: context.conversationId,
    timestamp: new Date(),
    tokensUsed: Math.ceil(content.length / 4) // Rough estimate
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, conversationId, hospitalId } = body;

    // Validate input
    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Message is required' },
        { status: 400 }
      );
    }

    if (!hospitalId) {
      return NextResponse.json(
        { success: false, error: 'Hospital ID is required' },
        { status: 400 }
      );
    }

    // Check rate limit
    const identifier = hospitalId; // In production, use user ID or IP
    if (!checkRateLimit(identifier)) {
      return NextResponse.json(
        { success: false, error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      );
    }

    // Get or create conversation context
    const context = getOrCreateConversation(conversationId, hospitalId);

    // Use Gemini service for AI response
    let response: ChatResponse;
    
    try {
      const gemini = getGeminiService();
      response = await gemini.chat(message, context);
    } catch (error) {
      console.error('Gemini service error, falling back to mock response:', error);
      // Fallback to mock response if Gemini fails
      response = generateMockResponse(message, context);
    }

    return NextResponse.json({
      success: true,
      response
    });
  } catch (error) {
    console.error('Error in AI chat endpoint:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error'
      },
      { status: 500 }
    );
  }
}
