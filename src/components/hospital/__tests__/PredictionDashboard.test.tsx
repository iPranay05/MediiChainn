// Unit Tests for PredictionDashboard Component - Data Transformations
import { DailyPrediction, DepartmentPrediction, HistoricalComparison } from '@/types/predictions';

// Helper functions extracted from component logic for testing
const getUtilizationPercentage = (predicted: number, capacity: number): number => {
  return Math.round((predicted / capacity) * 100);
};

const getRiskLevel = (utilizationRate: number): 'Low' | 'Medium' | 'High' | 'Critical' => {
  if (utilizationRate < 70) return 'Low';
  if (utilizationRate < 85) return 'Medium';
  if (utilizationRate < 95) return 'High';
  return 'Critical';
};

const calculateAverage = (predictions: DailyPrediction[]): number => {
  return Math.round(
    predictions.reduce((sum, p) => sum + p.predictedPatients, 0) / predictions.length
  );
};

const findPeakDay = (predictions: DailyPrediction[]): DailyPrediction => {
  return predictions.reduce((max, p) => 
    p.predictedPatients > max.predictedPatients ? p : max
  );
};

const calculateYearOverYearChange = (current: number, historical: number): number => {
  if (historical === 0) return 0;
  return Number(((current - historical) / historical * 100).toFixed(1));
};

describe('PredictionDashboard Data Transformations', () => {
  const mockPredictions: DailyPrediction[] = [
    {
      date: new Date('2024-01-01'),
      predictedPatients: 150,
      capacity: 200,
      utilizationRate: 75,
      riskLevel: 'Medium',
      confidence: 85
    },
    {
      date: new Date('2024-01-02'),
      predictedPatients: 180,
      capacity: 200,
      utilizationRate: 90,
      riskLevel: 'High',
      confidence: 82
    },
    {
      date: new Date('2024-01-03'),
      predictedPatients: 160,
      capacity: 200,
      utilizationRate: 80,
      riskLevel: 'Medium',
      confidence: 88
    },
    {
      date: new Date('2024-01-04'),
      predictedPatients: 140,
      capacity: 200,
      utilizationRate: 70,
      riskLevel: 'Low',
      confidence: 90
    },
    {
      date: new Date('2024-01-05'),
      predictedPatients: 170,
      capacity: 200,
      utilizationRate: 85,
      riskLevel: 'High',
      confidence: 84
    },
    {
      date: new Date('2024-01-06'),
      predictedPatients: 155,
      capacity: 200,
      utilizationRate: 77.5,
      riskLevel: 'Medium',
      confidence: 86
    },
    {
      date: new Date('2024-01-07'),
      predictedPatients: 165,
      capacity: 200,
      utilizationRate: 82.5,
      riskLevel: 'Medium',
      confidence: 83
    }
  ];

  describe('Utilization Percentage Calculation', () => {
    it('should calculate utilization percentage correctly', () => {
      expect(getUtilizationPercentage(150, 200)).toBe(75);
      expect(getUtilizationPercentage(180, 200)).toBe(90);
      expect(getUtilizationPercentage(100, 200)).toBe(50);
    });

    it('should round to nearest integer', () => {
      expect(getUtilizationPercentage(155, 200)).toBe(78);
      expect(getUtilizationPercentage(165, 200)).toBe(83);
    });

    it('should handle 100% utilization', () => {
      expect(getUtilizationPercentage(200, 200)).toBe(100);
    });

    it('should handle over-capacity scenarios', () => {
      expect(getUtilizationPercentage(220, 200)).toBe(110);
    });
  });

  describe('Risk Level Determination', () => {
    it('should return Low for utilization < 70%', () => {
      expect(getRiskLevel(50)).toBe('Low');
      expect(getRiskLevel(69)).toBe('Low');
    });

    it('should return Medium for utilization 70-84%', () => {
      expect(getRiskLevel(70)).toBe('Medium');
      expect(getRiskLevel(75)).toBe('Medium');
      expect(getRiskLevel(84)).toBe('Medium');
    });

    it('should return High for utilization 85-94%', () => {
      expect(getRiskLevel(85)).toBe('High');
      expect(getRiskLevel(90)).toBe('High');
      expect(getRiskLevel(94)).toBe('High');
    });

    it('should return Critical for utilization >= 95%', () => {
      expect(getRiskLevel(95)).toBe('Critical');
      expect(getRiskLevel(100)).toBe('Critical');
      expect(getRiskLevel(110)).toBe('Critical');
    });
  });

  describe('Average Calculation', () => {
    it('should calculate 7-day average correctly', () => {
      expect(calculateAverage(mockPredictions)).toBe(160);
    });

    it('should handle single prediction', () => {
      expect(calculateAverage([mockPredictions[0]])).toBe(150);
    });
  });

  describe('Peak Day Identification', () => {
    it('should identify the day with highest predicted patients', () => {
      const peakDay = findPeakDay(mockPredictions);
      expect(peakDay.predictedPatients).toBe(180);
      expect(peakDay.date).toEqual(new Date('2024-01-02'));
    });

    it('should handle single prediction', () => {
      const peakDay = findPeakDay([mockPredictions[0]]);
      expect(peakDay).toEqual(mockPredictions[0]);
    });
  });

  describe('Year-over-Year Change Calculation', () => {
    it('should calculate positive percentage change correctly', () => {
      expect(calculateYearOverYearChange(150, 140)).toBe(7.1);
    });

    it('should calculate negative percentage change correctly', () => {
      expect(calculateYearOverYearChange(140, 150)).toBe(-6.7);
    });

    it('should handle zero change', () => {
      expect(calculateYearOverYearChange(150, 150)).toBe(0);
    });

    it('should handle zero historical value', () => {
      expect(calculateYearOverYearChange(150, 0)).toBe(0);
    });
  });
});
