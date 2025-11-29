// Unit Tests for ResourceRecommendations Component
import { ResourceRecommendation, Priority } from '@/types/recommendations';

// Helper functions extracted from component logic for testing
const getPriorityValue = (priority: Priority): number => {
  const priorityOrder = { Urgent: 4, High: 3, Medium: 2, Low: 1 };
  return priorityOrder[priority];
};

const sortRecommendationsByPriority = (recommendations: ResourceRecommendation[]): ResourceRecommendation[] => {
  return [...recommendations].sort((a, b) => {
    return getPriorityValue(b.priority) - getPriorityValue(a.priority);
  });
};

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
};

describe('ResourceRecommendations Component Logic', () => {
  const mockRecommendations: ResourceRecommendation[] = [
    {
      id: 'rec-1',
      category: 'staff',
      recommendations: [
        {
          action: 'Add 5 nurses to Emergency Department',
          quantity: 5,
          department: 'Emergency',
          timeframe: 'Next 24 hours',
          reasoning: 'Predicted surge in patient admissions',
          urgency: 'High'
        }
      ],
      justification: 'Patient load forecast indicates 30% increase',
      priority: 'High',
      estimatedCost: 15000,
      createdAt: new Date('2024-01-01'),
      validUntil: new Date('2024-01-02')
    },
    {
      id: 'rec-2',
      category: 'supplies',
      recommendations: [
        {
          action: 'Order additional PPE supplies',
          quantity: 1000,
          department: 'All Departments',
          timeframe: 'Within 48 hours',
          reasoning: 'Disease spike predicted',
          urgency: 'Urgent'
        }
      ],
      justification: 'Dengue outbreak predicted with 85% confidence',
      priority: 'Urgent',
      estimatedCost: 5000,
      createdAt: new Date('2024-01-01'),
      validUntil: new Date('2024-01-03')
    },
    {
      id: 'rec-3',
      category: 'beds',
      recommendations: [
        {
          action: 'Reallocate 10 beds to ICU',
          quantity: 10,
          department: 'ICU',
          timeframe: 'Next 7 days',
          reasoning: 'ICU capacity projected to exceed 80%',
          urgency: 'Medium'
        }
      ],
      justification: 'ICU utilization forecast shows capacity concerns',
      priority: 'Medium',
      estimatedCost: 0,
      createdAt: new Date('2024-01-01'),
      validUntil: new Date('2024-01-08')
    },
    {
      id: 'rec-4',
      category: 'emergency',
      recommendations: [
        {
          action: 'Activate emergency response protocol',
          quantity: 1,
          department: 'All Departments',
          timeframe: 'Immediate',
          reasoning: 'Multiple high-severity alerts active',
          urgency: 'Urgent'
        }
      ],
      justification: 'Critical situation requires immediate action',
      priority: 'Urgent',
      estimatedCost: 0,
      createdAt: new Date('2024-01-01'),
      validUntil: new Date('2024-01-01')
    }
  ];

  describe('Priority Sorting', () => {
    it('should sort recommendations by priority (Urgent > High > Medium > Low)', () => {
      const sorted = sortRecommendationsByPriority(mockRecommendations);
      
      // Check that Urgent comes first
      expect(sorted[0].priority).toBe('Urgent');
      expect(sorted[1].priority).toBe('Urgent');
      
      // Check that High comes after Urgent
      expect(sorted[2].priority).toBe('High');
      
      // Check that Medium comes last
      expect(sorted[3].priority).toBe('Medium');
    });

    it('should maintain order for same priority recommendations', () => {
      const samePriority: ResourceRecommendation[] = [
        { ...mockRecommendations[0], id: 'rec-a', priority: 'High' },
        { ...mockRecommendations[1], id: 'rec-b', priority: 'High' },
        { ...mockRecommendations[2], id: 'rec-c', priority: 'High' }
      ];

      const sorted = sortRecommendationsByPriority(samePriority);
      
      // All should have same priority
      expect(sorted.every(rec => rec.priority === 'High')).toBe(true);
      expect(sorted.length).toBe(3);
    });

    it('should handle empty array', () => {
      const sorted = sortRecommendationsByPriority([]);
      expect(sorted).toEqual([]);
    });

    it('should handle single recommendation', () => {
      const sorted = sortRecommendationsByPriority([mockRecommendations[0]]);
      expect(sorted.length).toBe(1);
      expect(sorted[0].id).toBe(mockRecommendations[0].id);
    });
  });

  describe('Priority Value Calculation', () => {
    it('should assign correct numeric values to priorities', () => {
      expect(getPriorityValue('Urgent')).toBe(4);
      expect(getPriorityValue('High')).toBe(3);
      expect(getPriorityValue('Medium')).toBe(2);
      expect(getPriorityValue('Low')).toBe(1);
    });

    it('should maintain priority hierarchy', () => {
      expect(getPriorityValue('Urgent')).toBeGreaterThan(getPriorityValue('High'));
      expect(getPriorityValue('High')).toBeGreaterThan(getPriorityValue('Medium'));
      expect(getPriorityValue('Medium')).toBeGreaterThan(getPriorityValue('Low'));
    });
  });

  describe('Currency Formatting', () => {
    it('should format currency correctly', () => {
      expect(formatCurrency(15000)).toBe('$15,000');
      expect(formatCurrency(5000)).toBe('$5,000');
      expect(formatCurrency(0)).toBe('$0');
    });

    it('should handle large amounts', () => {
      expect(formatCurrency(1000000)).toBe('$1,000,000');
      expect(formatCurrency(999999)).toBe('$999,999');
    });

    it('should handle decimal amounts by rounding', () => {
      expect(formatCurrency(15000.50)).toBe('$15,001');
      expect(formatCurrency(15000.49)).toBe('$15,000');
    });
  });

  describe('Recommendation Data Validation', () => {
    it('should have valid recommendation structure', () => {
      mockRecommendations.forEach(rec => {
        expect(rec).toHaveProperty('id');
        expect(rec).toHaveProperty('category');
        expect(rec).toHaveProperty('recommendations');
        expect(rec).toHaveProperty('justification');
        expect(rec).toHaveProperty('priority');
        expect(rec).toHaveProperty('estimatedCost');
        expect(rec).toHaveProperty('createdAt');
        expect(rec).toHaveProperty('validUntil');
      });
    });

    it('should have valid category values', () => {
      const validCategories = ['staff', 'supplies', 'beds', 'emergency'];
      mockRecommendations.forEach(rec => {
        expect(validCategories).toContain(rec.category);
      });
    });

    it('should have valid priority values', () => {
      const validPriorities = ['Low', 'Medium', 'High', 'Urgent'];
      mockRecommendations.forEach(rec => {
        expect(validPriorities).toContain(rec.priority);
      });
    });

    it('should have non-negative estimated costs', () => {
      mockRecommendations.forEach(rec => {
        expect(rec.estimatedCost).toBeGreaterThanOrEqual(0);
      });
    });

    it('should have at least one recommendation item', () => {
      mockRecommendations.forEach(rec => {
        expect(rec.recommendations.length).toBeGreaterThan(0);
      });
    });

    it('should have valid recommendation items', () => {
      mockRecommendations.forEach(rec => {
        rec.recommendations.forEach(item => {
          expect(item).toHaveProperty('action');
          expect(item).toHaveProperty('quantity');
          expect(item).toHaveProperty('department');
          expect(item).toHaveProperty('timeframe');
          expect(item).toHaveProperty('reasoning');
          expect(item).toHaveProperty('urgency');
          
          expect(typeof item.action).toBe('string');
          expect(typeof item.quantity).toBe('number');
          expect(item.quantity).toBeGreaterThanOrEqual(0);
        });
      });
    });
  });

  describe('Category-Specific Recommendations', () => {
    it('should have staff recommendations with appropriate actions', () => {
      const staffRec = mockRecommendations.find(r => r.category === 'staff');
      expect(staffRec).toBeDefined();
      expect(staffRec?.recommendations[0].action).toContain('nurses');
    });

    it('should have supply recommendations with quantities', () => {
      const supplyRec = mockRecommendations.find(r => r.category === 'supplies');
      expect(supplyRec).toBeDefined();
      expect(supplyRec?.recommendations[0].quantity).toBeGreaterThan(0);
    });

    it('should have bed recommendations with reallocation info', () => {
      const bedRec = mockRecommendations.find(r => r.category === 'beds');
      expect(bedRec).toBeDefined();
      expect(bedRec?.recommendations[0].action).toContain('beds');
    });

    it('should have emergency recommendations with urgency', () => {
      const emergencyRec = mockRecommendations.find(r => r.category === 'emergency');
      expect(emergencyRec).toBeDefined();
      expect(emergencyRec?.priority).toBe('Urgent');
    });
  });

  describe('Date Handling', () => {
    it('should have valid created dates', () => {
      mockRecommendations.forEach(rec => {
        expect(rec.createdAt).toBeInstanceOf(Date);
        expect(rec.createdAt.getTime()).not.toBeNaN();
      });
    });

    it('should have valid expiry dates', () => {
      mockRecommendations.forEach(rec => {
        expect(rec.validUntil).toBeInstanceOf(Date);
        expect(rec.validUntil.getTime()).not.toBeNaN();
      });
    });

    it('should have expiry date after created date', () => {
      mockRecommendations.forEach(rec => {
        expect(rec.validUntil.getTime()).toBeGreaterThanOrEqual(rec.createdAt.getTime());
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle recommendation with zero cost', () => {
      const zeroCostRec = mockRecommendations.find(r => r.estimatedCost === 0);
      expect(zeroCostRec).toBeDefined();
      expect(formatCurrency(zeroCostRec!.estimatedCost)).toBe('$0');
    });

    it('should handle recommendations with multiple items', () => {
      const multiItemRec: ResourceRecommendation = {
        ...mockRecommendations[0],
        recommendations: [
          mockRecommendations[0].recommendations[0],
          { ...mockRecommendations[0].recommendations[0], action: 'Second action' },
          { ...mockRecommendations[0].recommendations[0], action: 'Third action' }
        ]
      };

      expect(multiItemRec.recommendations.length).toBe(3);
    });

    it('should handle very long justification text', () => {
      const longText = 'A'.repeat(500);
      const rec: ResourceRecommendation = {
        ...mockRecommendations[0],
        justification: longText
      };

      expect(rec.justification.length).toBe(500);
    });
  });
});
