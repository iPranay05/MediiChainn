// Monitoring and Alerting System - Track system health and performance
import { logger } from './logger';

export interface PerformanceMetric {
  name: string;
  value: number;
  unit: string;
  timestamp: Date;
  tags?: Record<string, string>;
}

export interface HealthCheck {
  service: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  responseTime?: number;
  lastCheck: Date;
  error?: string;
}

export interface Alert {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  message: string;
  timestamp: Date;
  resolved: boolean;
  metadata?: Record<string, any>;
}

export class MonitoringService {
  private static instance: MonitoringService;
  private metrics: PerformanceMetric[] = [];
  private healthChecks: Map<string, HealthCheck> = new Map();
  private alerts: Alert[] = [];
  private maxMetrics: number = 10000;
  private maxAlerts: number = 1000;

  // Thresholds
  private readonly THRESHOLDS = {
    API_RESPONSE_TIME_WARNING: 2000, // 2 seconds
    API_RESPONSE_TIME_CRITICAL: 5000, // 5 seconds
    ERROR_RATE_WARNING: 0.05, // 5%
    ERROR_RATE_CRITICAL: 0.10, // 10%
    PREDICTION_ACCURACY_WARNING: 0.75, // 75%
    PREDICTION_ACCURACY_CRITICAL: 0.70, // 70%
    MEMORY_USAGE_WARNING: 0.80, // 80%
    MEMORY_USAGE_CRITICAL: 0.90, // 90%
  };

  private constructor() {
    this.startHealthCheckInterval();
  }

  public static getInstance(): MonitoringService {
    if (!MonitoringService.instance) {
      MonitoringService.instance = new MonitoringService();
    }
    return MonitoringService.instance;
  }

  /**
   * Record performance metric
   */
  public recordMetric(
    name: string,
    value: number,
    unit: string,
    tags?: Record<string, string>
  ): void {
    const metric: PerformanceMetric = {
      name,
      value,
      unit,
      timestamp: new Date(),
      tags,
    };

    this.metrics.push(metric);

    // Trim old metrics
    if (this.metrics.length > this.maxMetrics) {
      this.metrics = this.metrics.slice(-this.maxMetrics);
    }

    // Check thresholds and create alerts if needed
    this.checkMetricThresholds(metric);

    // Send to external monitoring service in production
    if (process.env.NODE_ENV === 'production') {
      this.sendMetricToExternalService(metric);
    }
  }

  /**
   * Record API response time
   */
  public recordAPIResponseTime(
    method: string,
    path: string,
    statusCode: number,
    duration: number
  ): void {
    this.recordMetric(
      'api_response_time',
      duration,
      'ms',
      { method, path, statusCode: statusCode.toString() }
    );

    // Check for slow responses
    if (duration > this.THRESHOLDS.API_RESPONSE_TIME_CRITICAL) {
      this.createAlert(
        'critical',
        'Critical API Response Time',
        `API endpoint ${method} ${path} took ${duration}ms to respond`,
        { method, path, duration, statusCode }
      );
    } else if (duration > this.THRESHOLDS.API_RESPONSE_TIME_WARNING) {
      this.createAlert(
        'warning',
        'Slow API Response',
        `API endpoint ${method} ${path} took ${duration}ms to respond`,
        { method, path, duration, statusCode }
      );
    }
  }

  /**
   * Record prediction accuracy
   */
  public recordPredictionAccuracy(
    predictionType: string,
    accuracy: number,
    hospitalId: string
  ): void {
    this.recordMetric(
      'prediction_accuracy',
      accuracy,
      'percentage',
      { predictionType, hospitalId }
    );

    // Check accuracy thresholds
    if (accuracy < this.THRESHOLDS.PREDICTION_ACCURACY_CRITICAL) {
      this.createAlert(
        'critical',
        'Critical Prediction Accuracy Drop',
        `Prediction accuracy for ${predictionType} dropped to ${(accuracy * 100).toFixed(1)}%`,
        { predictionType, accuracy, hospitalId }
      );
    } else if (accuracy < this.THRESHOLDS.PREDICTION_ACCURACY_WARNING) {
      this.createAlert(
        'warning',
        'Low Prediction Accuracy',
        `Prediction accuracy for ${predictionType} is ${(accuracy * 100).toFixed(1)}%`,
        { predictionType, accuracy, hospitalId }
      );
    }
  }

  /**
   * Record error rate
   */
  public recordErrorRate(
    service: string,
    errorRate: number
  ): void {
    this.recordMetric(
      'error_rate',
      errorRate,
      'percentage',
      { service }
    );

    // Check error rate thresholds
    if (errorRate > this.THRESHOLDS.ERROR_RATE_CRITICAL) {
      this.createAlert(
        'critical',
        'Critical Error Rate',
        `Error rate for ${service} is ${(errorRate * 100).toFixed(1)}%`,
        { service, errorRate }
      );
    } else if (errorRate > this.THRESHOLDS.ERROR_RATE_WARNING) {
      this.createAlert(
        'warning',
        'Elevated Error Rate',
        `Error rate for ${service} is ${(errorRate * 100).toFixed(1)}%`,
        { service, errorRate }
      );
    }
  }

  /**
   * Update health check status
   */
  public updateHealthCheck(
    service: string,
    status: 'healthy' | 'degraded' | 'unhealthy',
    responseTime?: number,
    error?: string
  ): void {
    const healthCheck: HealthCheck = {
      service,
      status,
      responseTime,
      lastCheck: new Date(),
      error,
    };

    this.healthChecks.set(service, healthCheck);

    // Create alert for unhealthy services
    if (status === 'unhealthy') {
      this.createAlert(
        'critical',
        'Service Unhealthy',
        `Service ${service} is unhealthy: ${error || 'Unknown error'}`,
        { service, error }
      );
    } else if (status === 'degraded') {
      this.createAlert(
        'warning',
        'Service Degraded',
        `Service ${service} is experiencing degraded performance`,
        { service, responseTime }
      );
    }

    logger.info(
      `Health check: ${service} - ${status}`,
      { service, status, responseTime, error }
    );
  }

  /**
   * Create alert
   */
  private createAlert(
    severity: 'critical' | 'warning' | 'info',
    title: string,
    message: string,
    metadata?: Record<string, any>
  ): void {
    const alert: Alert = {
      id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      severity,
      title,
      message,
      timestamp: new Date(),
      resolved: false,
      metadata,
    };

    this.alerts.push(alert);

    // Trim old alerts
    if (this.alerts.length > this.maxAlerts) {
      this.alerts = this.alerts.slice(-this.maxAlerts);
    }

    // Log alert
    const logLevel = severity === 'critical' ? 'error' : severity === 'warning' ? 'warn' : 'info';
    logger[logLevel](
      `Alert: ${title}`,
      metadata
    );

    // Send to external alerting service
    if (process.env.NODE_ENV === 'production') {
      this.sendAlertToExternalService(alert);
    }

    // Send immediate notification for critical alerts
    if (severity === 'critical') {
      this.sendCriticalAlertNotification(alert);
    }
  }

  /**
   * Check metric thresholds
   */
  private checkMetricThresholds(metric: PerformanceMetric): void {
    // Custom threshold checks based on metric name
    switch (metric.name) {
      case 'memory_usage':
        if (metric.value > this.THRESHOLDS.MEMORY_USAGE_CRITICAL) {
          this.createAlert(
            'critical',
            'Critical Memory Usage',
            `Memory usage is at ${(metric.value * 100).toFixed(1)}%`,
            { value: metric.value }
          );
        } else if (metric.value > this.THRESHOLDS.MEMORY_USAGE_WARNING) {
          this.createAlert(
            'warning',
            'High Memory Usage',
            `Memory usage is at ${(metric.value * 100).toFixed(1)}%`,
            { value: metric.value }
          );
        }
        break;
    }
  }

  /**
   * Get metrics by name
   */
  public getMetrics(
    name: string,
    since?: Date,
    tags?: Record<string, string>
  ): PerformanceMetric[] {
    let filtered = this.metrics.filter(m => m.name === name);

    if (since) {
      filtered = filtered.filter(m => m.timestamp >= since);
    }

    if (tags) {
      filtered = filtered.filter(m => {
        if (!m.tags) return false;
        return Object.entries(tags).every(([key, value]) => m.tags![key] === value);
      });
    }

    return filtered;
  }

  /**
   * Get average metric value
   */
  public getAverageMetric(
    name: string,
    since?: Date,
    tags?: Record<string, string>
  ): number | null {
    const metrics = this.getMetrics(name, since, tags);
    if (metrics.length === 0) return null;

    const sum = metrics.reduce((acc, m) => acc + m.value, 0);
    return sum / metrics.length;
  }

  /**
   * Get all health checks
   */
  public getHealthChecks(): HealthCheck[] {
    return Array.from(this.healthChecks.values());
  }

  /**
   * Get health check for service
   */
  public getHealthCheck(service: string): HealthCheck | undefined {
    return this.healthChecks.get(service);
  }

  /**
   * Get active alerts
   */
  public getActiveAlerts(severity?: 'critical' | 'warning' | 'info'): Alert[] {
    let alerts = this.alerts.filter(a => !a.resolved);

    if (severity) {
      alerts = alerts.filter(a => a.severity === severity);
    }

    return alerts.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * Resolve alert
   */
  public resolveAlert(alertId: string): boolean {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.resolved = true;
      logger.info(`Alert resolved: ${alert.title}`, { alertId });
      return true;
    }
    return false;
  }

  /**
   * Get system health summary
   */
  public getSystemHealth(): {
    overall: 'healthy' | 'degraded' | 'unhealthy';
    services: HealthCheck[];
    activeAlerts: number;
    criticalAlerts: number;
  } {
    const services = this.getHealthChecks();
    const activeAlerts = this.getActiveAlerts();
    const criticalAlerts = activeAlerts.filter(a => a.severity === 'critical').length;

    let overall: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

    if (services.some(s => s.status === 'unhealthy') || criticalAlerts > 0) {
      overall = 'unhealthy';
    } else if (services.some(s => s.status === 'degraded') || activeAlerts.length > 0) {
      overall = 'degraded';
    }

    return {
      overall,
      services,
      activeAlerts: activeAlerts.length,
      criticalAlerts,
    };
  }

  /**
   * Start periodic health checks
   */
  private startHealthCheckInterval(): void {
    // Run health checks every 5 minutes
    setInterval(() => {
      this.performHealthChecks();
    }, 5 * 60 * 1000);

    // Run initial health check
    this.performHealthChecks();
  }

  /**
   * Perform health checks on all services
   */
  private async performHealthChecks(): Promise<void> {
    const services = [
      'database',
      'gemini_ai',
      'weather_api',
      'aqi_api',
      'cache',
    ];

    for (const service of services) {
      try {
        const startTime = Date.now();
        const isHealthy = await this.checkServiceHealth(service);
        const responseTime = Date.now() - startTime;

        if (isHealthy) {
          this.updateHealthCheck(service, 'healthy', responseTime);
        } else {
          this.updateHealthCheck(service, 'unhealthy', responseTime, 'Health check failed');
        }
      } catch (error) {
        this.updateHealthCheck(
          service,
          'unhealthy',
          undefined,
          error instanceof Error ? error.message : 'Unknown error'
        );
      }
    }
  }

  /**
   * Check individual service health
   */
  private async checkServiceHealth(service: string): Promise<boolean> {
    // Placeholder for actual health check logic
    // In production, implement actual health checks for each service
    return true;
  }

  /**
   * Send metric to external monitoring service
   */
  private sendMetricToExternalService(metric: PerformanceMetric): void {
    // Placeholder for external monitoring service integration
    // In production, integrate with Datadog, New Relic, etc.
    if (process.env.MONITORING_ENDPOINT) {
      fetch(process.env.MONITORING_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(metric),
      }).catch(err => {
        console.error('Failed to send metric to external service:', err);
      });
    }
  }

  /**
   * Send alert to external alerting service
   */
  private sendAlertToExternalService(alert: Alert): void {
    // Placeholder for external alerting service integration
    // In production, integrate with PagerDuty, Opsgenie, etc.
    if (process.env.ALERTING_ENDPOINT) {
      fetch(process.env.ALERTING_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(alert),
      }).catch(err => {
        console.error('Failed to send alert to external service:', err);
      });
    }
  }

  /**
   * Send critical alert notification
   */
  private sendCriticalAlertNotification(alert: Alert): void {
    // In production, send immediate notifications via SMS, email, etc.
    logger.error(
      `CRITICAL ALERT: ${alert.title}`,
      undefined,
      { alert }
    );
  }

  /**
   * Clear all metrics
   */
  public clearMetrics(): void {
    this.metrics = [];
  }

  /**
   * Clear all alerts
   */
  public clearAlerts(): void {
    this.alerts = [];
  }
}

// Export singleton instance
export const monitoring = MonitoringService.getInstance();
