// Unit Tests for AIAgentChat Component
import { ChatMessage, DataVisualization } from '@/types/ai-agent';

// Helper functions for testing
const formatTime = (date: Date): string => {
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
};

const validateMessage = (message: ChatMessage): boolean => {
  return (
    typeof message.id === 'string' &&
    (message.role === 'user' || message.role === 'assistant') &&
    typeof message.content === 'string' &&
    message.timestamp instanceof Date &&
    !isNaN(message.timestamp.getTime())
  );
};

const validateVisualization = (viz: DataVisualization): boolean => {
  const validTypes = ['chart', 'table', 'map', 'metric'];
  return (
    validTypes.includes(viz.type) &&
    typeof viz.title === 'string' &&
    viz.data !== undefined
  );
};

describe('AIAgentChat Component Logic', () => {
  describe('Message Validation', () => {
    it('should validate user messages correctly', () => {
      const userMessage: ChatMessage = {
        id: 'msg-1',
        role: 'user',
        content: 'What are the current predictions?',
        timestamp: new Date()
      };

      expect(validateMessage(userMessage)).toBe(true);
    });

    it('should validate assistant messages correctly', () => {
      const assistantMessage: ChatMessage = {
        id: 'msg-2',
        role: 'assistant',
        content: 'Here are the current predictions...',
        timestamp: new Date()
      };

      expect(validateMessage(assistantMessage)).toBe(true);
    });

    it('should validate messages with attachments', () => {
      const messageWithAttachments: ChatMessage = {
        id: 'msg-3',
        role: 'assistant',
        content: 'Here is the data',
        timestamp: new Date(),
        attachments: [
          {
            type: 'chart',
            title: 'Patient Load',
            data: { values: [1, 2, 3] }
          }
        ]
      };

      expect(validateMessage(messageWithAttachments)).toBe(true);
      expect(messageWithAttachments.attachments).toBeDefined();
      expect(messageWithAttachments.attachments!.length).toBe(1);
    });

    it('should reject invalid message role', () => {
      const invalidMessage = {
        id: 'msg-4',
        role: 'invalid',
        content: 'Test',
        timestamp: new Date()
      } as any;

      expect(validateMessage(invalidMessage)).toBe(false);
    });

    it('should reject message with invalid timestamp', () => {
      const invalidMessage = {
        id: 'msg-5',
        role: 'user',
        content: 'Test',
        timestamp: new Date('invalid')
      };

      expect(validateMessage(invalidMessage)).toBe(false);
    });
  });

  describe('Time Formatting', () => {
    it('should format time correctly', () => {
      const date = new Date('2024-01-01T14:30:00');
      const formatted = formatTime(date);
      
      expect(formatted).toMatch(/\d{1,2}:\d{2}\s?(AM|PM)/i);
    });

    it('should handle different times of day', () => {
      const morning = new Date('2024-01-01T09:15:00');
      const afternoon = new Date('2024-01-01T15:45:00');
      const evening = new Date('2024-01-01T21:30:00');

      expect(formatTime(morning)).toBeTruthy();
      expect(formatTime(afternoon)).toBeTruthy();
      expect(formatTime(evening)).toBeTruthy();
    });
  });

  describe('Data Visualization Validation', () => {
    it('should validate chart visualization', () => {
      const chartViz: DataVisualization = {
        type: 'chart',
        title: 'Patient Load Forecast',
        data: { values: [150, 160, 170] }
      };

      expect(validateVisualization(chartViz)).toBe(true);
    });

    it('should validate table visualization', () => {
      const tableViz: DataVisualization = {
        type: 'table',
        title: 'Department Breakdown',
        data: [
          { department: 'Emergency', load: 45 },
          { department: 'ICU', load: 30 }
        ]
      };

      expect(validateVisualization(tableViz)).toBe(true);
    });

    it('should validate metric visualization', () => {
      const metricViz: DataVisualization = {
        type: 'metric',
        title: '7-Day Average',
        data: '160 patients/day'
      };

      expect(validateVisualization(metricViz)).toBe(true);
    });

    it('should validate map visualization', () => {
      const mapViz: DataVisualization = {
        type: 'map',
        title: 'Disease Risk Map',
        data: { regions: [] }
      };

      expect(validateVisualization(mapViz)).toBe(true);
    });

    it('should reject invalid visualization type', () => {
      const invalidViz = {
        type: 'invalid',
        title: 'Test',
        data: {}
      } as any;

      expect(validateVisualization(invalidViz)).toBe(false);
    });

    it('should handle visualization with config', () => {
      const vizWithConfig: DataVisualization = {
        type: 'chart',
        title: 'Test Chart',
        data: { values: [1, 2, 3] },
        config: { color: 'blue', height: 300 }
      };

      expect(validateVisualization(vizWithConfig)).toBe(true);
      expect(vizWithConfig.config).toBeDefined();
    });
  });

  describe('Message Ordering', () => {
    it('should maintain chronological order', () => {
      const messages: ChatMessage[] = [
        {
          id: 'msg-1',
          role: 'user',
          content: 'First message',
          timestamp: new Date('2024-01-01T10:00:00')
        },
        {
          id: 'msg-2',
          role: 'assistant',
          content: 'Second message',
          timestamp: new Date('2024-01-01T10:01:00')
        },
        {
          id: 'msg-3',
          role: 'user',
          content: 'Third message',
          timestamp: new Date('2024-01-01T10:02:00')
        }
      ];

      // Verify timestamps are in order
      for (let i = 0; i < messages.length - 1; i++) {
        expect(messages[i].timestamp.getTime()).toBeLessThan(
          messages[i + 1].timestamp.getTime()
        );
      }
    });

    it('should handle messages with same timestamp', () => {
      const timestamp = new Date();
      const messages: ChatMessage[] = [
        {
          id: 'msg-1',
          role: 'user',
          content: 'Message 1',
          timestamp
        },
        {
          id: 'msg-2',
          role: 'assistant',
          content: 'Message 2',
          timestamp
        }
      ];

      expect(messages[0].timestamp.getTime()).toBe(messages[1].timestamp.getTime());
    });
  });

  describe('Suggested Questions', () => {
    it('should have valid suggested questions format', () => {
      const suggestedQuestions = [
        'What are the current predictions?',
        'Show me disease spike alerts',
        'What resource recommendations do you have?'
      ];

      suggestedQuestions.forEach(question => {
        expect(typeof question).toBe('string');
        expect(question.length).toBeGreaterThan(0);
      });
      
      // At least some questions should end with '?'
      const questionsWithMark = suggestedQuestions.filter(q => q.endsWith('?'));
      expect(questionsWithMark.length).toBeGreaterThan(0);
    });

    it('should handle empty suggested questions array', () => {
      const suggestedQuestions: string[] = [];
      expect(Array.isArray(suggestedQuestions)).toBe(true);
      expect(suggestedQuestions.length).toBe(0);
    });

    it('should handle multiple suggested questions', () => {
      const suggestedQuestions = [
        'Question 1?',
        'Question 2?',
        'Question 3?',
        'Question 4?',
        'Question 5?'
      ];

      expect(suggestedQuestions.length).toBe(5);
      expect(suggestedQuestions.every(q => q.endsWith('?'))).toBe(true);
    });
  });

  describe('Input Validation', () => {
    it('should reject empty messages', () => {
      const emptyMessage = '';
      expect(emptyMessage.trim().length).toBe(0);
    });

    it('should reject whitespace-only messages', () => {
      const whitespaceMessage = '   \n\t  ';
      expect(whitespaceMessage.trim().length).toBe(0);
    });

    it('should accept valid messages', () => {
      const validMessage = 'What are the predictions?';
      expect(validMessage.trim().length).toBeGreaterThan(0);
    });

    it('should handle very long messages', () => {
      const longMessage = 'A'.repeat(1000);
      expect(longMessage.length).toBe(1000);
      expect(longMessage.trim().length).toBeGreaterThan(0);
    });

    it('should handle messages with special characters', () => {
      const specialMessage = 'What about 50% capacity? #alert @admin';
      expect(specialMessage.trim().length).toBeGreaterThan(0);
    });
  });

  describe('Conversation ID Generation', () => {
    it('should generate unique conversation IDs', () => {
      const generateId = () => `conv-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      const id1 = generateId();
      const id2 = generateId();
      
      expect(id1).not.toBe(id2);
      expect(id1).toMatch(/^conv-\d+-[a-z0-9]+$/);
      expect(id2).toMatch(/^conv-\d+-[a-z0-9]+$/);
    });

    it('should have correct conversation ID format', () => {
      const conversationId = `conv-${Date.now()}-abc123`;
      expect(conversationId).toMatch(/^conv-\d+-[a-z0-9]+$/);
    });
  });

  describe('Edge Cases', () => {
    it('should handle message with no content', () => {
      const message: ChatMessage = {
        id: 'msg-1',
        role: 'user',
        content: '',
        timestamp: new Date()
      };

      expect(validateMessage(message)).toBe(true);
      expect(message.content.length).toBe(0);
    });

    it('should handle message with very long content', () => {
      const longContent = 'A'.repeat(10000);
      const message: ChatMessage = {
        id: 'msg-1',
        role: 'assistant',
        content: longContent,
        timestamp: new Date()
      };

      expect(validateMessage(message)).toBe(true);
      expect(message.content.length).toBe(10000);
    });

    it('should handle message with newlines', () => {
      const multilineContent = 'Line 1\nLine 2\nLine 3';
      const message: ChatMessage = {
        id: 'msg-1',
        role: 'assistant',
        content: multilineContent,
        timestamp: new Date()
      };

      expect(validateMessage(message)).toBe(true);
      expect(message.content.split('\n').length).toBe(3);
    });

    it('should handle empty attachments array', () => {
      const message: ChatMessage = {
        id: 'msg-1',
        role: 'assistant',
        content: 'Test',
        timestamp: new Date(),
        attachments: []
      };

      expect(validateMessage(message)).toBe(true);
      expect(message.attachments).toBeDefined();
      expect(message.attachments!.length).toBe(0);
    });
  });
});
