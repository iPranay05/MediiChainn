// Prediction Accuracy Tracking Service
import { Prediction, ActualOutcome, PredictionAccuracy } from '@/types/predictions';

export class AccuracyTracker {
  private cache: Map<string, any> = new Map();
  private cacheTTL: number;

  constructor() {
    this.cacheTTL = parseInt(process.env.CACHE_TTL_HISTORICAL_HOURS || '24') * 60 * 60 * 1000;
  }

  /**
   * Store prediction for tracking
   */
  async storePrediction(prediction: Omit<Prediction, 'id'>): Promise<string> {
    try {
      const predictionId = `pred_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const predictionWithId: Prediction = {
        id: predictionId,
        ...prediction
      };

      // Store in cache (in real app, would store in database/blockchain)
      this.cache.set(predictionId, predictionWithId);
      
      return predictionId;
    } catch (error) {
      console.error('Error storing prediction:', error);
      throw error;
    }
  }

  /**
   * Update prediction with actual outcome
   */
  async updateWithActualOutcome(
    predictionId: string,
    actualValue: number,
    recordedAt: Date = new Date()
  ): Promise<ActualOutcome> {
    try {
      const prediction = this.cache.get(predictionId);
      
      if (!prediction) {
        throw new Error(`Prediction ${predictionId} not found`);
      }

      const deviation = actualValue - prediction.value;
      const deviationPercentage = (deviation / prediction.value) * 100;

      const actualOutcome: ActualOutcome = {
        id: `outcome_${predictionId}`,
        predictionId,
        value: actualValue,
        recordedAt,
        deviation,
        deviationPercentage
      };

      // Calculate accuracy
      const accuracy = this.calculateAccuracy(prediction.value, actualValue);
      
      // Update prediction
      prediction.actualOutcome = actualOutcome;
      prediction.accuracy = accuracy;
      
      this.cache.set(predictionId, prediction);

      return actualOutcome;
    } catch (error) {
      console.error('Error updating prediction with actual outcome:', error);
      throw error;
    }
  }

  /**
   * Get accuracy metrics
   */
  async getAccuracyMetrics(days: number = 30): Promise<PredictionAccuracy> {
    try {
      const predictions = Array.from(this.cache.values()) as Prediction[];
      const completedPredictions = predictions.filter(p => p.actualOutcome && p.accuracy !== undefined);
      
      if (completedPredictions.length === 0) {
        return {
          predictionType: 'ALL',
          accuracy: 0,
          totalPredictions: 0,
          timeframe: `${days} days`,
          lastUpdated: new Date()
        };
      }

      const totalAccuracy = completedPredictions.reduce((sum, p) => sum + (p.accuracy || 0), 0);
      const averageAccuracy = totalAccuracy / completedPredictions.length;

      return {
        predictionType: 'ALL',
        accuracy: Math.round(averageAccuracy * 100),
        totalPredictions: completedPredictions.length,
        timeframe: `${days} days`,
        lastUpdated: new Date()
      };
    } catch (error) {
      console.error('Error getting accuracy metrics:', error);
      return {
        predictionType: 'ALL',
        accuracy: 0,
        totalPredictions: 0,
        timeframe: `${days} days`,
        lastUpdated: new Date()
      };
    }
  }

  /**
   * Check if model retraining is needed
   */
  async checkModelPerformance(): Promise<{
    needsRetraining: boolean;
    currentAccuracy: number;
    threshold: number;
    recommendations: string[];
  }> {
    try {
      const threshold = parseFloat(process.env.MODEL_ACCURACY_THRESHOLD_PERCENT || '70');
      const metrics = await this.getAccuracyMetrics(30);
      
      const needsRetraining = metrics.accuracy < threshold;

      const recommendations: string[] = [];
      
      if (needsRetraining) {
        recommendations.push('Model accuracy below threshold - retraining recommended');
        recommendations.push('Review recent prediction factors');
      } else {
        recommendations.push('Model performance within acceptable range');
      }

      return {
        needsRetraining,
        currentAccuracy: metrics.accuracy,
        threshold,
        recommendations
      };
    } catch (error) {
      console.error('Error checking model performance:', error);
      return {
        needsRetraining: false,
        currentAccuracy: 0,
        threshold: 70,
        recommendations: ['Error checking model performance']
      };
    }
  }

  private calculateAccuracy(predictedValue: number, actualValue: number): number {
    if (predictedValue === 0) return actualValue === 0 ? 1 : 0;
    
    const error = Math.abs(predictedValue - actualValue) / Math.abs(predictedValue);
    const accuracy = Math.max(0, 1 - error);
    
    return accuracy;
  }

  public clearCache(): void {
    this.cache.clear();
  }
}