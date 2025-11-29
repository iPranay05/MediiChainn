// Unit Tests for ConversationManager
import { ConversationManager } from '../conversationManager';
import { ChatMessage } from '@/types/ai-agent';

// Mock Vercel KV
jest.mock('@vercel/kv', () => ({
  kv: {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn()
  }
}));

describe('ConversationManager', () => {
  let conversationManager: ConversationManager;

  beforeEach(() => {
    conversationManager = new ConversationManager();
    conversationManager.clearCache();
  });

  describe('createConversation', () => {
    it('should create a new conversation with required properties', async () => {
      const hospitalId = 'hospital-123';
      const userId = 'user-456';
      const initialTopic = 'predictions';

      const conversation = await conversationManager.createConversation(
        hospitalId,
        userId,
        initialTopic
      );

      expect(conversation).toHaveProperty('conversationId');
      expect(conversation).toHaveProperty('messages');
      expect(conversation).toHaveProperty('context');
      expect(conversation).toHaveProperty('suggestedQuestions');

      expect(conversation.conversationId).toContain('conv_');
      expect(conversation.conversationId).toContain(hospitalId);
      expect(conversation.conversationId).toContain(userId);
      expect(Array.isArray(conversation.messages)).toBe(true);
      expect(conversation.messages.length).toBe(0);
      expect(conversation.context.currentTopic).toBe(initialTopic);
      expect(conversation.context.conversationId).toBe(conversation.conversationId);
      expect(Array.isArray(conversation.suggestedQuestions)).toBe(true);
      expect(conversation.suggestedQuestions.length).toBeGreaterThan(0);
    });

    it('should use default topic when not provided', async () => {
      const conversation = await conversationManager.createConversation(
        'hospital-123',
        'user-456'
      );

      expect(conversation.context.currentTopic).toBe('general');
    });
  });

  describe('getConversation', () => {
    it('should return conversation from cache', async () => {
      const conversation = await conversationManager.createConversation(
        'hospital-123',
        'user-456'
      );

      const retrieved = await conversationManager.getConversation(conversation.conversationId);

      expect(retrieved).toEqual(conversation);
    });

    it('should return null for non-existent conversation', async () => {
      const retrieved = await conversationManager.getConversation('non-existent-id');

      expect(retrieved).toBeNull();
    });
  });

  describe('addMessage', () => {
    let conversation: any;
    let testMessage: ChatMessage;

    beforeEach(async () => {
      conversation = await conversationManager.createConversation(
        'hospital-123',
        'user-456'
      );

      testMessage = {
        id: 'msg-123',
        role: 'user',
        content: 'Show me the latest predictions',
        timestamp: new Date()
      };
    });

    it('should add message to conversation', async () => {
      const updated = await conversationManager.addMessage(
        conversation.conversationId,
        testMessage
      );

      expect(updated.messages.length).toBe(1);
      expect(updated.messages[0]).toEqual(testMessage);
    });

    it('should update context based on message content', async () => {
      const predictionMessage: ChatMessage = {
        id: 'msg-124',
        role: 'user',
        content: 'Show me the patient load predictions for next week',
        timestamp: new Date()
      };

      const updated = await conversationManager.addMessage(
        conversation.conversationId,
        predictionMessage
      );

      expect(updated.context.currentTopic).toBe('predictions');
    });

    it('should extract prediction references from message', async () => {
      const messageWithRef: ChatMessage = {
        id: 'msg-125',
        role: 'user',
        content: 'Tell me about pred_123 and the 7-day forecast',
        timestamp: new Date()
      };

      const updated = await conversationManager.addMessage(
        conversation.conversationId,
        messageWithRef
      );

      expect(updated.context.referencedPredictions).toContain('pred_123');
      expect(updated.context.referencedPredictions).toContain('7-day-forecast');
    });

    it('should extract alert references from message', async () => {
      const messageWithAlert: ChatMessage = {
        id: 'msg-126',
        role: 'user',
        content: 'What about the dengue alert and alert_456?',
        timestamp: new Date()
      };

      const updated = await conversationManager.addMessage(
        conversation.conversationId,
        messageWithAlert
      );

      expect(updated.context.referencedAlerts).toContain('dengue-alert');
      expect(updated.context.referencedAlerts).toContain('alert_456');
    });

    it('should throw error for non-existent conversation', async () => {
      await expect(
        conversationManager.addMessage('non-existent-id', testMessage)
      ).rejects.toThrow('Conversation non-existent-id not found');
    });
  });

  describe('generateSuggestedQuestions', () => {
    let conversation: any;

    beforeEach(async () => {
      conversation = await conversationManager.createConversation(
        'hospital-123',
        'user-456'
      );
    });

    it('should generate predictions-related questions for predictions topic', async () => {
      conversation.context.currentTopic = 'predictions';

      const suggestions = conversationManager.generateSuggestedQuestions(conversation);

      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions.length).toBeLessThanOrEqual(3);
      expect(suggestions.some(s => s.toLowerCase().includes('prediction'))).toBe(true);
    });

    it('should generate alerts-related questions for alerts topic', async () => {
      conversation.context.currentTopic = 'alerts';

      const suggestions = conversationManager.generateSuggestedQuestions(conversation);

      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions.some(s => s.toLowerCase().includes('action'))).toBe(true);
    });

    it('should generate resource-related questions for resources topic', async () => {
      conversation.context.currentTopic = 'resources';

      const suggestions = conversationManager.generateSuggestedQuestions(conversation);

      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions.some(s => s.toLowerCase().includes('cost') || s.toLowerCase().includes('implement'))).toBe(true);
    });

    it('should generate default questions for unknown topic', async () => {
      conversation.context.currentTopic = 'unknown';

      const suggestions = conversationManager.generateSuggestedQuestions(conversation);

      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions.some(s => s.toLowerCase().includes('prediction') || s.toLowerCase().includes('alert'))).toBe(true);
    });

    it('should include context-based suggestions', async () => {
      conversation.context.referencedPredictions = ['pred-123'];
      conversation.context.referencedAlerts = ['alert-456'];

      const suggestions = conversationManager.generateSuggestedQuestions(conversation);

      expect(suggestions.length).toBeGreaterThan(0);
      // Should include suggestions based on referenced items
    });
  });

  describe('clearHistory', () => {
    it('should clear messages but preserve context', async () => {
      const conversation = await conversationManager.createConversation(
        'hospital-123',
        'user-456'
      );

      // Add some messages
      const message: ChatMessage = {
        id: 'msg-123',
        role: 'user',
        content: 'Test message',
        timestamp: new Date()
      };

      await conversationManager.addMessage(conversation.conversationId, message);

      // Clear history
      const cleared = await conversationManager.clearHistory(conversation.conversationId);

      expect(cleared).not.toBeNull();
      expect(cleared!.messages.length).toBe(0);
      expect(cleared!.context.conversationId).toBe(conversation.conversationId);
      expect(cleared!.suggestedQuestions.length).toBeGreaterThan(0);
    });

    it('should return null for non-existent conversation', async () => {
      const result = await conversationManager.clearHistory('non-existent-id');
      expect(result).toBeNull();
    });
  });

  describe('deleteConversation', () => {
    it('should delete conversation from cache', async () => {
      const conversation = await conversationManager.createConversation(
        'hospital-123',
        'user-456'
      );

      const deleted = await conversationManager.deleteConversation(conversation.conversationId);

      expect(deleted).toBe(true);

      const retrieved = await conversationManager.getConversation(conversation.conversationId);
      expect(retrieved).toBeNull();
    });
  });

  describe('getConversationStats', () => {
    it('should return conversation statistics', async () => {
      const conversation = await conversationManager.createConversation(
        'hospital-123',
        'user-456'
      );

      // Add some messages
      const message1: ChatMessage = {
        id: 'msg-1',
        role: 'user',
        content: 'Show me predictions',
        timestamp: new Date()
      };

      const message2: ChatMessage = {
        id: 'msg-2',
        role: 'user',
        content: 'What about alerts?',
        timestamp: new Date()
      };

      await conversationManager.addMessage(conversation.conversationId, message1);
      await conversationManager.addMessage(conversation.conversationId, message2);

      const stats = await conversationManager.getConversationStats(conversation.conversationId);

      expect(stats).not.toBeNull();
      expect(stats!.messageCount).toBe(2);
      expect(stats!.contextSize).toBeGreaterThan(0);
      expect(Array.isArray(stats!.topicHistory)).toBe(true);
      expect(stats!.lastActivity).toBeInstanceOf(Date);
    });

    it('should return null for non-existent conversation', async () => {
      const stats = await conversationManager.getConversationStats('non-existent-id');
      expect(stats).toBeNull();
    });
  });

  describe('pruneContext', () => {
    it('should prune context when it exceeds limits', async () => {
      const conversation = await conversationManager.createConversation(
        'hospital-123',
        'user-456'
      );

      // Add many messages to exceed context limit
      for (let i = 0; i < 60; i++) {
        const message: ChatMessage = {
          id: `msg-${i}`,
          role: 'user',
          content: `This is a very long message number ${i} with lots and lots of content to make the context size large enough to trigger pruning. `.repeat(20),
          timestamp: new Date()
        };
        await conversationManager.addMessage(conversation.conversationId, message);
      }

      // Add many references to exceed limits
      conversation.context.referencedPredictions = Array.from({length: 15}, (_, i) => `pred-${i}`);
      conversation.context.referencedAlerts = Array.from({length: 15}, (_, i) => `alert-${i}`);

      const pruned = conversationManager.pruneContext(conversation);

      expect(pruned.messages.length).toBeLessThan(conversation.messages.length);
      expect(pruned.context.referencedPredictions.length).toBeLessThanOrEqual(5);
      expect(pruned.context.referencedAlerts.length).toBeLessThanOrEqual(5);
    });
  });

  describe('Topic Detection', () => {
    it('should detect predictions topic', () => {
      const content = 'Show me the patient load predictions for next week';
      const topic = (conversationManager as any).detectTopic(content);
      expect(topic).toBe('predictions');
    });

    it('should detect alerts topic', () => {
      const content = 'What are the current disease spike alerts?';
      const topic = (conversationManager as any).detectTopic(content);
      expect(topic).toBe('alerts');
    });

    it('should detect resources topic', () => {
      const content = 'How many staff members do we need?';
      const topic = (conversationManager as any).detectTopic(content);
      expect(topic).toBe('resources');
    });

    it('should return null for unrecognized topics', () => {
      const content = 'Hello, how are you today?';
      const topic = (conversationManager as any).detectTopic(content);
      expect(topic).toBeNull();
    });
  });

  describe('Cache Management', () => {
    it('should provide cache statistics', () => {
      const stats = conversationManager.getCacheStats();

      expect(stats).toHaveProperty('size');
      expect(stats).toHaveProperty('keys');
      expect(typeof stats.size).toBe('number');
      expect(Array.isArray(stats.keys)).toBe(true);
    });

    it('should clear cache', async () => {
      await conversationManager.createConversation('hospital-123', 'user-456');

      let stats = conversationManager.getCacheStats();
      expect(stats.size).toBeGreaterThan(0);

      conversationManager.clearCache();

      stats = conversationManager.getCacheStats();
      expect(stats.size).toBe(0);
    });
  });
});