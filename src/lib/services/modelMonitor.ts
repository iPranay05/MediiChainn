// Model Performance Monitoring Service
import { AccuracyTracker } from './accuracyTracker';
import { PredictionAccuracy } from '@/types/predictions';

export class ModelMonitor {
  private accuracyTracker: AccuracyTracker;
  private monitoringInterval: NodeJS.Timeout | null = null;
  private alertCallbacks: ((alert: ModelAlert) => void)[] = [];

  constructor() {
    this.accuracyTracker = new AccuracyTracker();
  }

  /**
   * Start continuous monitoring
   */
  startMonitoring(intervalMinutes: number = 60): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }

    this.monitoringInterval = setInterval(async () => {
      await this.performHealthCheck();
    }, intervalMinutes * 60 * 1000);

    console.log(`Model monitoring started with ${intervalMinutes} minute intervals`);
  }

  /**
   * Stop monitoring
   */
  stopMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
    console.log('Model monitoring stopped');
  }

  /**
   * Perform comprehensive model health check
   */
  async performHealthCheck(): Promise<ModelHealthReport> {
    try {
      const [performance, accuracyTrends, systemHealth] = await Promise.all([
        this.accuracyTracker.checkModelPerformance(),
        this.getAccuracyTrends(),
        this.checkSystemHealth()
      ]);

      const report: ModelHealthReport = {
        timestamp: new Date(),
        performance,
        accuracyTrends,
        systemHealth,
        overallStatus: this.calculateOverallStatus(performance, systemHealth),
        recommendations: this.generateRecommendations(performance, systemHealth)
      };

      // Check for alerts
      await this.checkForAlerts(report);

      return report;
    } catch (error) {
      console.error('Error performing model health check:', error);
      return this.getErrorReport(error);
    }
  }

  /**
   * Get accuracy trends over time
   */
  async getAccuracyTrends(): Promise<AccuracyTrend[]> {
    try {
      const periods = [7, 14, 30];
      const trends: AccuracyTrend[] = [];

      for (const days of periods) {
        const metrics = await this.accuracyTracker.getAccuracyMetrics(days);
        trends.push({
          period: `${days} days`,
          accuracy: metrics.accuracy,
          totalPredictions: metrics.totalPredictions,
          trend: this.calculateTrend(metrics.accuracy, days)
        });
      }

      return trends;
    } catch (error) {
      console.error('Error getting accuracy trends:', error);
      return [];
    }
  }

  /**
   * Check system health metrics
   */
  async checkSystemHealth(): Promise<SystemHealth> {
    try {
      // Check cache performance
      const cacheHitRate = this.calculateCacheHitRate();
      
      // Check API response times (simulated)
      const apiResponseTime = await this.checkAPIResponseTimes();
      
      // Check memory usage (simulated)
      const memoryUsage = this.getMemoryUsage();

      return {
        cacheHitRate,
        apiResponseTime,
        memoryUsage,
        status: this.calculateSystemStatus(cacheHitRate, apiResponseTime, memoryUsage)
      };
    } catch (error) {
      console.error('Error checking system health:', error);
      return {
        cacheHitRate: 0,
        apiResponseTime: 0,
        memoryUsage: 0,
        status: 'error'
      };
    }
  }

  /**
   * Register alert callback
   */
  onAlert(callback: (alert: ModelAlert) => void): void {
    this.alertCallbacks.push(callback);
  }

  /**
   * Check for alerts and trigger callbacks
   */
  private async checkForAlerts(report: ModelHealthReport): Promise<void> {
    const alerts: ModelAlert[] = [];

    // Check accuracy threshold
    if (report.performance.needsRetraining) {
      alerts.push({
        type: 'accuracy_threshold',
        severity: report.performance.currentAccuracy < 50 ? 'critical' : 'warning',
        message: `Model accuracy (${report.performance.currentAccuracy}%) below threshold (${report.performance.threshold}%)`,
        timestamp: new Date(),
        recommendations: report.performance.recommendations
      });
    }

    // Check system health
    if (report.systemHealth.status === 'error' || report.systemHealth.status === 'degraded') {
      alerts.push({
        type: 'system_health',
        severity: report.systemHealth.status === 'error' ? 'critical' : 'warning',
        message: 'System health issues detected',
        timestamp: new Date(),
        recommendations: ['Check system resources', 'Review API connections']
      });
    }

    // Check accuracy trends
    const recentTrend = report.accuracyTrends.find(t => t.period === '7 days');
    if (recentTrend && recentTrend.trend === 'declining') {
      alerts.push({
        type: 'accuracy_trend',
        severity: 'warning',
        message: 'Model accuracy showing declining trend',
        timestamp: new Date(),
        recommendations: ['Monitor closely', 'Consider model updates']
      });
    }

    // Trigger alert callbacks
    alerts.forEach(alert => {
      this.alertCallbacks.forEach(callback => {
        try {
          callback(alert);
        } catch (error) {
          console.error('Error in alert callback:', error);
        }
      });
    });
  }

  /**
   * Calculate overall system status
   */
  private calculateOverallStatus(
    performance: any,
    systemHealth: SystemHealth
  ): 'healthy' | 'warning' | 'critical' | 'error' {
    if (systemHealth.status === 'error') return 'error';
    if (performance.needsRetraining && performance.currentAccuracy < 50) return 'critical';
    if (performance.needsRetraining || systemHealth.status === 'degraded') return 'warning';
    return 'healthy';
  }

  /**
   * Generate recommendations based on health check
   */
  private generateRecommendations(performance: any, systemHealth: SystemHealth): string[] {
    const recommendations: string[] = [];

    recommendations.push(...performance.recommendations);

    if (systemHealth.cacheHitRate < 0.7) {
      recommendations.push('Optimize caching strategy');
    }

    if (systemHealth.apiResponseTime > 5000) {
      recommendations.push('Investigate API performance issues');
    }

    if (systemHealth.memoryUsage > 0.8) {
      recommendations.push('Monitor memory usage');
    }

    return [...new Set(recommendations)]; // Remove duplicates
  }

  /**
   * Calculate trend direction
   */
  private calculateTrend(currentAccuracy: number, days: number): 'improving' | 'stable' | 'declining' {
    // This is simplified - in a real implementation, you'd compare with historical data
    if (days === 7) {
      // Compare 7-day with 14-day (simulated)
      const baseline = 75; // Simulated baseline
      if (currentAccuracy > baseline + 5) return 'improving';
      if (currentAccuracy < baseline - 5) return 'declining';
    }
    return 'stable';
  }

  /**
   * Calculate cache hit rate (simulated)
   */
  private calculateCacheHitRate(): number {
    return 0.85; // 85% hit rate (simulated)
  }

  /**
   * Check API response times (simulated)
   */
  private async checkAPIResponseTimes(): Promise<number> {
    return 1500; // 1.5 seconds average (simulated)
  }

  /**
   * Get memory usage (simulated)
   */
  private getMemoryUsage(): number {
    return 0.65; // 65% memory usage (simulated)
  }

  /**
   * Calculate system status
   */
  private calculateSystemStatus(
    cacheHitRate: number,
    apiResponseTime: number,
    memoryUsage: number
  ): 'healthy' | 'degraded' | 'error' {
    if (cacheHitRate < 0.5 || apiResponseTime > 10000 || memoryUsage > 0.9) {
      return 'error';
    }
    if (cacheHitRate < 0.7 || apiResponseTime > 5000 || memoryUsage > 0.8) {
      return 'degraded';
    }
    return 'healthy';
  }

  /**
   * Get error report
   */
  private getErrorReport(error: any): ModelHealthReport {
    return {
      timestamp: new Date(),
      performance: {
        needsRetraining: false,
        currentAccuracy: 0,
        threshold: 70,
        recommendations: ['System error - check logs']
      },
      accuracyTrends: [],
      systemHealth: {
        cacheHitRate: 0,
        apiResponseTime: 0,
        memoryUsage: 0,
        status: 'error'
      },
      overallStatus: 'error',
      recommendations: ['System error occurred', 'Check system logs', 'Contact support if needed']
    };
  }
}

// Type definitions
export interface ModelHealthReport {
  timestamp: Date;
  performance: {
    needsRetraining: boolean;
    currentAccuracy: number;
    threshold: number;
    recommendations: string[];
  };
  accuracyTrends: AccuracyTrend[];
  systemHealth: SystemHealth;
  overallStatus: 'healthy' | 'warning' | 'critical' | 'error';
  recommendations: string[];
}

export interface AccuracyTrend {
  period: string;
  accuracy: number;
  totalPredictions: number;
  trend: 'improving' | 'stable' | 'declining';
}

export interface SystemHealth {
  cacheHitRate: number;
  apiResponseTime: number;
  memoryUsage: number;
  status: 'healthy' | 'degraded' | 'error';
}

export interface ModelAlert {
  type: 'accuracy_threshold' | 'system_health' | 'accuracy_trend';
  severity: 'info' | 'warning' | 'critical';
  message: string;
  timestamp: Date;
  recommendations: string[];
}