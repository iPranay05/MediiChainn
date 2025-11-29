// Unit Tests for GeminiService
import { GeminiService } from '../geminiService';
import { ConversationContext } from '@/types/ai-agent';
import { DiseaseSpikeAlert } from '@/types/alerts';

// Mock the Google Generative AI
jest.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
    getGenerativeModel: jest.fn().mockReturnValue({
      startChat: jest.fn().mockReturnValue({
        sendMessage: jest.fn().mockResolvedValue({
          response: {
            text: jest.fn().mockReturnValue('Mock AI response')
          }
        })
      }),
      generateContent: jest.fn().mockResolvedValue({
        response: {
          text: jest.fn().mockReturnValue('Mock generated content')
        }
      })
    })
  }))
}));

describe('GeminiService', () => {
  let geminiService: GeminiService;
  let mockContext: ConversationContext;

  beforeEach(() => {
    // Set up environment variable
    process.env.GOOGLE_GEMINI_API_KEY = 'test-api-key';
    
    geminiService = new GeminiService();
    
    mockContext = {
      conversationId: 'test-conversation-123',
      currentTopic: 'predictions',
      referencedPredictions: ['pred-1', 'pred-2'],
      referencedAlerts: ['alert-1'],
      hospitalContext: {
        hospitalId: 'hospital-1',
        name: 'Test Hospital',
        location: {
          latitude: 40.7128,
          longitude: -74.0060,
          address: '123 Test St, Test City'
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
      }
    };
  });

  afterEach(() => {
    geminiService.clearCache();
    delete process.env.GOOGLE_GEMINI_API_KEY;
  });

  describe('Constructor', () => {
    it('should throw error if API key is missing', () => {
      delete process.env.GOOGLE_GEMINI_API_KEY;
      expect(() => new GeminiService()).toThrow('GOOGLE_GEMINI_API_KEY environment variable is required');
    });

    it('should initialize successfully with API key', () => {
      expect(geminiService).toBeInstanceOf(GeminiService);
    });
  });

  describe('chat', () => {
    it('should return a chat response with required properties', async () => {
      const message = 'What are the current predictions?';
      
      const response = await geminiService.chat(message, mockContext);
      
      expect(response).toHaveProperty('content');
      expect(response).toHaveProperty('attachments');
      expect(response).toHaveProperty('suggestedQuestions');
      expect(response).toHaveProperty('conversationId');
      expect(response).toHaveProperty('timestamp');
      expect(response).toHaveProperty('tokensUsed');
      
      expect(typeof response.content).toBe('string');
      expect(Array.isArray(response.attachments)).toBe(true);
      expect(Array.isArray(response.suggestedQuestions)).toBe(true);
      expect(response.conversationId).toBe(mockContext.conversationId);
      expect(response.timestamp).toBeInstanceOf(Date);
      expect(typeof response.tokensUsed).toBe('number');
    });

    it('should generate contextual suggested questions', async () => {
      const message = 'Show me disease alerts';
      mockContext.currentTopic = 'alert';
      
      const response = await geminiService.chat(message, mockContext);
      
      expect(response.suggestedQuestions.length).toBeGreaterThan(0);
      expect(response.suggestedQuestions.length).toBeLessThanOrEqual(3);
    });

    it('should return fallback response on error', async () => {
      // Mock an error
      const mockError = new Error('API Error');
      jest.spyOn(console, 'error').mockImplementation(() => {});
      
      // Create a service that will fail
      const failingService = new GeminiService();
      (failingService as any).model = {
        startChat: jest.fn().mockImplementation(() => {
          throw mockError;
        })
      };
      
      const response = await failingService.chat('test message', mockContext);
      
      expect(response.content).toContain('technical difficulties');
      expect(response.suggestedQuestions.length).toBeGreaterThan(0);
    });
  });

  describe('generateAdvisory', () => {
    let mockAlert: DiseaseSpikeAlert;

    beforeEach(() => {
      mockAlert = {
        id: 'alert-123',
        diseaseType: 'dengue',
        predictedIncrease: 25,
        confidenceScore: 85,
        affectedAreas: ['Downtown', 'Suburbs'],
        severity: 'HIGH',
        timeframe: 'next 7 days',
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        contributingFactors: [
          {
            type: 'weather',
            description: 'High humidity and temperature',
            impact: 60
          }
        ],
        historicalComparison: {
          similarOutbreaks: [],
          averageIncrease: 15,
          lastOccurrence: new Date('2023-01-01')
        }
      };
    });

    it('should generate advisory with required properties', async () => {
      const advisory = await geminiService.generateAdvisory(mockAlert, 'public');
      
      expect(advisory).toHaveProperty('id');
      expect(advisory).toHaveProperty('type');
      expect(advisory).toHaveProperty('title');
      expect(advisory).toHaveProperty('content');
      expect(advisory).toHaveProperty('severity');
      expect(advisory).toHaveProperty('targetAudience');
      expect(advisory).toHaveProperty('channels');
      expect(advisory).toHaveProperty('createdAt');
      expect(advisory).toHaveProperty('status');
      expect(advisory).toHaveProperty('metrics');
      
      expect(advisory.type).toBe('public');
      expect(typeof advisory.title).toBe('string');
      expect(typeof advisory.content).toBe('string');
      expect(['Info', 'Warning', 'Alert', 'Critical']).toContain(advisory.severity);
      expect(Array.isArray(advisory.targetAudience)).toBe(true);
      expect(Array.isArray(advisory.channels)).toBe(true);
      expect(advisory.createdAt).toBeInstanceOf(Date);
      expect(advisory.status).toBe('draft');
    });

    it('should generate targeted advisory for patients', async () => {
      const advisory = await geminiService.generateAdvisory(mockAlert, 'patients');
      
      expect(advisory.type).toBe('targeted');
      expect(advisory.targetAudience).toEqual(mockAlert.affectedAreas);
    });

    it('should return fallback advisory on error', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      
      // Mock an error
      const failingService = new GeminiService();
      (failingService as any).model = {
        generateContent: jest.fn().mockRejectedValue(new Error('API Error'))
      };
      
      const advisory = await failingService.generateAdvisory(mockAlert, 'public');
      
      expect(advisory.title).toContain(mockAlert.diseaseType);
      expect(advisory.content).toContain('increased');
      expect(advisory.preventiveActions?.length).toBeGreaterThan(0);
    });
  });

  describe('explainPrediction', () => {
    let mockPrediction: any;

    beforeEach(() => {
      mockPrediction = {
        id: 'pred-123',
        type: 'patient_load',
        targetDate: new Date(),
        confidence: 85,
        data: {
          value: 150,
          unit: 'patients',
          factors: [
            { name: 'Weather', value: 'High humidity', weight: 0.3, source: 'weather-api' },
            { name: 'Historical', value: 'Seasonal pattern', weight: 0.5, source: 'historical-data' }
          ]
        }
      };
    });

    it('should return explanation string', async () => {
      const explanation = await geminiService.explainPrediction(mockPrediction);
      
      expect(typeof explanation).toBe('string');
      expect(explanation.length).toBeGreaterThan(0);
    });

    it('should return fallback explanation on error', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      
      const failingService = new GeminiService();
      (failingService as any).model = {
        generateContent: jest.fn().mockRejectedValue(new Error('API Error'))
      };
      
      const explanation = await failingService.explainPrediction(mockPrediction);
      
      expect(explanation).toContain(mockPrediction.type);
      expect(explanation).toContain(mockPrediction.confidence.toString());
    });
  });

  describe('executeAgenticTask', () => {
    let mockTask: any;

    beforeEach(() => {
      mockTask = {
        id: 'task-123',
        type: 'notify',
        description: 'Send notification to emergency department',
        status: 'pending',
        recommendation: {
          id: 'rec-123',
          category: 'staff',
          recommendations: [],
          justification: 'Test justification',
          priority: 'High',
          estimatedCost: 1000,
          createdAt: new Date(),
          validUntil: new Date()
        },
        executionLog: [],
        createdAt: new Date()
      };
    });

    it('should execute task and return result', async () => {
      const approvalToken = `approve_${mockTask.id}_${mockTask.type}`;
      
      const result = await geminiService.executeAgenticTask(mockTask, approvalToken);
      
      expect(result).toHaveProperty('taskId');
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('result');
      expect(result).toHaveProperty('logs');
      expect(result).toHaveProperty('executedAt');
      expect(result).toHaveProperty('tokensUsed');
      
      expect(result.taskId).toBe(mockTask.id);
      expect(['completed', 'failed']).toContain(result.status);
      expect(Array.isArray(result.logs)).toBe(true);
      expect(result.executedAt).toBeInstanceOf(Date);
    });

    it('should fail with invalid approval token', async () => {
      const invalidToken = 'invalid-token';
      
      const result = await geminiService.executeAgenticTask(mockTask, invalidToken);
      
      expect(result.status).toBe('failed');
      expect(result.result).toContain('Invalid approval token');
    });
  });

  describe('Cache Management', () => {
    it('should cache and retrieve chat responses', async () => {
      const message = 'Test message';
      
      // First call should hit the API
      const response1 = await geminiService.chat(message, mockContext);
      
      // Second call should return cached result
      const response2 = await geminiService.chat(message, mockContext);
      
      expect(response1.content).toBe(response2.content);
      expect(response1.timestamp).toEqual(response2.timestamp);
    });

    it('should provide cache statistics', () => {
      const stats = geminiService.getCacheStats();
      
      expect(stats).toHaveProperty('size');
      expect(stats).toHaveProperty('keys');
      expect(typeof stats.size).toBe('number');
      expect(Array.isArray(stats.keys)).toBe(true);
    });

    it('should clear cache', async () => {
      // Add something to cache
      await geminiService.chat('test', mockContext);
      
      let stats = geminiService.getCacheStats();
      expect(stats.size).toBeGreaterThan(0);
      
      // Clear cache
      geminiService.clearCache();
      
      stats = geminiService.getCacheStats();
      expect(stats.size).toBe(0);
    });

    it('should clear specific chat session', async () => {
      await geminiService.chat('test', mockContext);
      
      // Clear specific session
      geminiService.clearChatSession(mockContext.conversationId);
      
      // Should not affect cache stats (only chat sessions)
      const stats = geminiService.getCacheStats();
      expect(stats.size).toBeGreaterThan(0);
    });
  });

  describe('Utility Methods', () => {
    it('should estimate tokens correctly', () => {
      const text = 'This is a test message';
      const tokens = (geminiService as any).estimateTokens(text);
      
      expect(typeof tokens).toBe('number');
      expect(tokens).toBeGreaterThan(0);
      expect(tokens).toBe(Math.ceil(text.length / 4));
    });

    it('should verify approval tokens', () => {
      const taskId = 'task-123';
      const taskType = 'notify';
      const validToken = `approve_${taskId}_${taskType}`;
      const invalidToken = 'invalid-token';
      
      const mockTask = { id: taskId, type: taskType };
      
      expect((geminiService as any).verifyApprovalToken(validToken, mockTask)).toBe(true);
      expect((geminiService as any).verifyApprovalToken(invalidToken, mockTask)).toBe(false);
    });
  });
});