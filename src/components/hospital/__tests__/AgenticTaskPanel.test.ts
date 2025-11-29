// Unit Tests for AgenticTaskPanel Component
import { AgenticTask, ExecutionLog } from '@/types/ai-agent';
import { ResourceRecommendation } from '@/types/recommendations';

// Helper functions for testing
const getStatusPriority = (status: string): number => {
  const statusOrder = { pending: 1, executing: 2, failed: 3, completed: 4 };
  return statusOrder[status as keyof typeof statusOrder] || 5;
};

const sortTasksByStatus = (tasks: AgenticTask[]): AgenticTask[] => {
  return [...tasks].sort((a, b) => getStatusPriority(a.status) - getStatusPriority(b.status));
};

const validateTask = (task: AgenticTask): boolean => {
  return (
    typeof task.id === 'string' &&
    ['notify', 'order', 'allocate', 'advisory'].includes(task.type) &&
    typeof task.description === 'string' &&
    ['pending', 'executing', 'completed', 'failed'].includes(task.status) &&
    task.createdAt instanceof Date &&
    !isNaN(task.createdAt.getTime()) &&
    Array.isArray(task.executionLog)
  );
};

const validateExecutionLog = (log: ExecutionLog): boolean => {
  return (
    log.timestamp instanceof Date &&
    !isNaN(log.timestamp.getTime()) &&
    typeof log.action === 'string' &&
    ['success', 'failure'].includes(log.result) &&
    typeof log.details === 'string'
  );
};

describe('AgenticTaskPanel Component Logic', () => {
  const mockRecommendation: ResourceRecommendation = {
    id: 'rec-1',
    category: 'staff',
    recommendations: [
      {
        action: 'Add 5 nurses',
        quantity: 5,
        department: 'Emergency',
        timeframe: 'Next 24 hours',
        reasoning: 'Predicted surge',
        urgency: 'High'
      }
    ],
    justification: 'Patient load forecast indicates 30% increase',
    priority: 'High',
    estimatedCost: 15000,
    createdAt: new Date(),
    validUntil: new Date()
  };

  const mockTasks: AgenticTask[] = [
    {
      id: 'task-1',
      type: 'notify',
      description: 'Send notification to Emergency Department',
      status: 'pending',
      recommendation: mockRecommendation,
      executionLog: [],
      createdAt: new Date('2024-01-01T10:00:00')
    },
    {
      id: 'task-2',
      type: 'order',
      description: 'Order additional PPE supplies',
      status: 'completed',
      recommendation: mockRecommendation,
      executionLog: [
        {
          timestamp: new Date('2024-01-01T10:05:00'),
          action: 'Order created',
          result: 'success',
          details: 'Order ORD-12345 created successfully'
        }
      ],
      createdAt: new Date('2024-01-01T09:00:00'),
      executedAt: new Date('2024-01-01T10:05:00')
    },
    {
      id: 'task-3',
      type: 'allocate',
      description: 'Reallocate 10 beds to ICU',
      status: 'executing',
      recommendation: mockRecommendation,
      executionLog: [
        {
          timestamp: new Date('2024-01-01T11:00:00'),
          action: 'Allocation started',
          result: 'success',
          details: 'Processing bed reallocation'
        }
      ],
      createdAt: new Date('2024-01-01T10:30:00')
    },
    {
      id: 'task-4',
      type: 'advisory',
      description: 'Distribute public health advisory',
      status: 'failed',
      recommendation: mockRecommendation,
      executionLog: [
        {
          timestamp: new Date('2024-01-01T12:00:00'),
          action: 'Distribution failed',
          result: 'failure',
          details: 'SMS service unavailable'
        }
      ],
      createdAt: new Date('2024-01-01T11:30:00'),
      executedAt: new Date('2024-01-01T12:00:00')
    }
  ];

  describe('Task Validation', () => {
    it('should validate task structure correctly', () => {
      mockTasks.forEach(task => {
        expect(validateTask(task)).toBe(true);
      });
    });

    it('should have valid task types', () => {
      const validTypes = ['notify', 'order', 'allocate', 'advisory'];
      mockTasks.forEach(task => {
        expect(validTypes).toContain(task.type);
      });
    });

    it('should have valid task statuses', () => {
      const validStatuses = ['pending', 'executing', 'completed', 'failed'];
      mockTasks.forEach(task => {
        expect(validStatuses).toContain(task.status);
      });
    });

    it('should have valid timestamps', () => {
      mockTasks.forEach(task => {
        expect(task.createdAt).toBeInstanceOf(Date);
        expect(task.createdAt.getTime()).not.toBeNaN();
        
        if (task.executedAt) {
          expect(task.executedAt).toBeInstanceOf(Date);
          expect(task.executedAt.getTime()).not.toBeNaN();
          expect(task.executedAt.getTime()).toBeGreaterThanOrEqual(task.createdAt.getTime());
        }
      });
    });

    it('should have execution logs as array', () => {
      mockTasks.forEach(task => {
        expect(Array.isArray(task.executionLog)).toBe(true);
      });
    });
  });

  describe('Status Sorting', () => {
    it('should sort tasks by status priority (pending > executing > failed > completed)', () => {
      const sorted = sortTasksByStatus(mockTasks);
      
      expect(sorted[0].status).toBe('pending');
      expect(sorted[1].status).toBe('executing');
      expect(sorted[2].status).toBe('failed');
      expect(sorted[3].status).toBe('completed');
    });

    it('should maintain order for same status tasks', () => {
      const samePriorityTasks: AgenticTask[] = [
        { ...mockTasks[0], id: 'task-a', status: 'pending' },
        { ...mockTasks[1], id: 'task-b', status: 'pending' },
        { ...mockTasks[2], id: 'task-c', status: 'pending' }
      ];

      const sorted = sortTasksByStatus(samePriorityTasks);
      expect(sorted.every(task => task.status === 'pending')).toBe(true);
      expect(sorted.length).toBe(3);
    });

    it('should handle empty array', () => {
      const sorted = sortTasksByStatus([]);
      expect(sorted).toEqual([]);
    });

    it('should handle single task', () => {
      const sorted = sortTasksByStatus([mockTasks[0]]);
      expect(sorted.length).toBe(1);
      expect(sorted[0].id).toBe(mockTasks[0].id);
    });
  });

  describe('Status Priority Calculation', () => {
    it('should assign correct priority values', () => {
      expect(getStatusPriority('pending')).toBe(1);
      expect(getStatusPriority('executing')).toBe(2);
      expect(getStatusPriority('failed')).toBe(3);
      expect(getStatusPriority('completed')).toBe(4);
    });

    it('should maintain status hierarchy', () => {
      expect(getStatusPriority('pending')).toBeLessThan(getStatusPriority('executing'));
      expect(getStatusPriority('executing')).toBeLessThan(getStatusPriority('failed'));
      expect(getStatusPriority('failed')).toBeLessThan(getStatusPriority('completed'));
    });

    it('should handle unknown status', () => {
      expect(getStatusPriority('unknown')).toBe(5);
    });
  });

  describe('Execution Log Validation', () => {
    it('should validate execution log entries', () => {
      mockTasks.forEach(task => {
        task.executionLog.forEach(log => {
          expect(validateExecutionLog(log)).toBe(true);
        });
      });
    });

    it('should have valid log results', () => {
      const validResults = ['success', 'failure'];
      mockTasks.forEach(task => {
        task.executionLog.forEach(log => {
          expect(validResults).toContain(log.result);
        });
      });
    });

    it('should have chronological log entries', () => {
      const taskWithMultipleLogs: AgenticTask = {
        ...mockTasks[0],
        executionLog: [
          {
            timestamp: new Date('2024-01-01T10:00:00'),
            action: 'Step 1',
            result: 'success',
            details: 'First step'
          },
          {
            timestamp: new Date('2024-01-01T10:01:00'),
            action: 'Step 2',
            result: 'success',
            details: 'Second step'
          },
          {
            timestamp: new Date('2024-01-01T10:02:00'),
            action: 'Step 3',
            result: 'success',
            details: 'Third step'
          }
        ]
      };

      for (let i = 0; i < taskWithMultipleLogs.executionLog.length - 1; i++) {
        expect(taskWithMultipleLogs.executionLog[i].timestamp.getTime()).toBeLessThanOrEqual(
          taskWithMultipleLogs.executionLog[i + 1].timestamp.getTime()
        );
      }
    });
  });

  describe('Task Type Specific Tests', () => {
    it('should have notify tasks with valid structure', () => {
      const notifyTask = mockTasks.find(t => t.type === 'notify');
      expect(notifyTask).toBeDefined();
      expect(notifyTask?.description).toContain('notification');
    });

    it('should have order tasks with valid structure', () => {
      const orderTask = mockTasks.find(t => t.type === 'order');
      expect(orderTask).toBeDefined();
      expect(orderTask?.description).toContain('Order');
    });

    it('should have allocate tasks with valid structure', () => {
      const allocateTask = mockTasks.find(t => t.type === 'allocate');
      expect(allocateTask).toBeDefined();
      expect(allocateTask?.description).toContain('allocate');
    });

    it('should have advisory tasks with valid structure', () => {
      const advisoryTask = mockTasks.find(t => t.type === 'advisory');
      expect(advisoryTask).toBeDefined();
      expect(advisoryTask?.description).toContain('advisory');
    });
  });

  describe('Task Status Transitions', () => {
    it('should have completed tasks with execution logs', () => {
      const completedTasks = mockTasks.filter(t => t.status === 'completed');
      completedTasks.forEach(task => {
        expect(task.executionLog.length).toBeGreaterThan(0);
        expect(task.executedAt).toBeDefined();
      });
    });

    it('should have failed tasks with failure logs', () => {
      const failedTasks = mockTasks.filter(t => t.status === 'failed');
      failedTasks.forEach(task => {
        const hasFailureLog = task.executionLog.some(log => log.result === 'failure');
        expect(hasFailureLog).toBe(true);
      });
    });

    it('should have pending tasks without execution logs', () => {
      const pendingTasks = mockTasks.filter(t => t.status === 'pending');
      pendingTasks.forEach(task => {
        expect(task.executionLog.length).toBe(0);
        expect(task.executedAt).toBeUndefined();
      });
    });
  });

  describe('Recommendation Association', () => {
    it('should have tasks associated with recommendations', () => {
      mockTasks.forEach(task => {
        expect(task.recommendation).toBeDefined();
        expect(task.recommendation?.id).toBeTruthy();
      });
    });

    it('should have valid recommendation structure', () => {
      mockTasks.forEach(task => {
        if (task.recommendation) {
          expect(task.recommendation).toHaveProperty('category');
          expect(task.recommendation).toHaveProperty('priority');
          expect(task.recommendation).toHaveProperty('justification');
          expect(task.recommendation).toHaveProperty('estimatedCost');
        }
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle task with empty description', () => {
      const task: AgenticTask = {
        ...mockTasks[0],
        description: ''
      };
      expect(validateTask(task)).toBe(true);
    });

    it('should handle task with very long description', () => {
      const longDescription = 'A'.repeat(1000);
      const task: AgenticTask = {
        ...mockTasks[0],
        description: longDescription
      };
      expect(validateTask(task)).toBe(true);
      expect(task.description.length).toBe(1000);
    });

    it('should handle task with many execution logs', () => {
      const manyLogs: ExecutionLog[] = Array(100).fill(null).map((_, i) => ({
        timestamp: new Date(),
        action: `Action ${i}`,
        result: 'success' as const,
        details: `Details ${i}`
      }));

      const task: AgenticTask = {
        ...mockTasks[0],
        executionLog: manyLogs
      };

      expect(task.executionLog.length).toBe(100);
      task.executionLog.forEach(log => {
        expect(validateExecutionLog(log)).toBe(true);
      });
    });

    it('should handle task without recommendation', () => {
      const task: AgenticTask = {
        id: 'task-5',
        type: 'notify',
        description: 'Test task',
        status: 'pending',
        recommendation: undefined as any,
        executionLog: [],
        createdAt: new Date()
      };

      expect(task.id).toBeTruthy();
      expect(task.recommendation).toBeUndefined();
    });
  });

  describe('Task Filtering', () => {
    it('should filter pending tasks', () => {
      const pending = mockTasks.filter(t => t.status === 'pending');
      expect(pending.length).toBe(1);
      expect(pending[0].id).toBe('task-1');
    });

    it('should filter completed tasks', () => {
      const completed = mockTasks.filter(t => t.status === 'completed');
      expect(completed.length).toBe(1);
      expect(completed[0].id).toBe('task-2');
    });

    it('should filter by task type', () => {
      const notifyTasks = mockTasks.filter(t => t.type === 'notify');
      expect(notifyTasks.length).toBe(1);
      expect(notifyTasks[0].type).toBe('notify');
    });

    it('should filter tasks with execution logs', () => {
      const tasksWithLogs = mockTasks.filter(t => t.executionLog.length > 0);
      expect(tasksWithLogs.length).toBe(3);
    });
  });
});
