// Structured Logging System - Winston-style logger for healthcare system
export enum LogLevel {
  ERROR = 'ERROR',
  WARN = 'WARN',
  INFO = 'INFO',
  DEBUG = 'DEBUG',
}

export interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
  context?: Record<string, any>;
  error?: Error;
  requestId?: string;
  userId?: string;
  hospitalId?: string;
}

export class Logger {
  private static instance: Logger;
  private logLevel: LogLevel;
  private logs: LogEntry[] = [];
  private maxLogs: number = 1000;

  private constructor() {
    this.logLevel = this.getLogLevelFromEnv();
  }

  public static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  private getLogLevelFromEnv(): LogLevel {
    const envLevel = process.env.LOG_LEVEL?.toUpperCase();
    return (envLevel as LogLevel) || LogLevel.INFO;
  }

  private shouldLog(level: LogLevel): boolean {
    const levels = [LogLevel.ERROR, LogLevel.WARN, LogLevel.INFO, LogLevel.DEBUG];
    const currentLevelIndex = levels.indexOf(this.logLevel);
    const messageLevelIndex = levels.indexOf(level);
    return messageLevelIndex <= currentLevelIndex;
  }

  private formatLog(entry: LogEntry): string {
    const { level, message, timestamp, context, error, requestId, userId, hospitalId } = entry;
    
    let logString = `[${timestamp}] [${level}]`;
    
    if (requestId) logString += ` [RequestID: ${requestId}]`;
    if (userId) logString += ` [UserID: ${userId}]`;
    if (hospitalId) logString += ` [HospitalID: ${hospitalId}]`;
    
    logString += ` ${message}`;
    
    if (context && Object.keys(context).length > 0) {
      logString += ` | Context: ${JSON.stringify(context)}`;
    }
    
    if (error) {
      logString += ` | Error: ${error.message}`;
      if (error.stack) {
        logString += `\nStack: ${error.stack}`;
      }
    }
    
    return logString;
  }

  private writeLog(entry: LogEntry): void {
    if (!this.shouldLog(entry.level)) {
      return;
    }

    const formattedLog = this.formatLog(entry);
    
    // Console output with appropriate method
    switch (entry.level) {
      case LogLevel.ERROR:
        console.error(formattedLog);
        break;
      case LogLevel.WARN:
        console.warn(formattedLog);
        break;
      case LogLevel.INFO:
        console.info(formattedLog);
        break;
      case LogLevel.DEBUG:
        console.debug(formattedLog);
        break;
    }

    // Store in memory (for retrieval/analysis)
    this.logs.push(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift(); // Remove oldest log
    }

    // In production, send to external logging service (Datadog, LogRocket, etc.)
    if (process.env.NODE_ENV === 'production') {
      this.sendToExternalService(entry);
    }
  }

  private sendToExternalService(entry: LogEntry): void {
    // Placeholder for external logging service integration
    // In production, integrate with Datadog, LogRocket, Sentry, etc.
    if (process.env.LOGGING_ENDPOINT) {
      // Send to external service
      fetch(process.env.LOGGING_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      }).catch(err => {
        console.error('Failed to send log to external service:', err);
      });
    }
  }

  /**
   * Log error message
   */
  public error(
    message: string,
    error?: Error,
    context?: Record<string, any>,
    metadata?: { requestId?: string; userId?: string; hospitalId?: string }
  ): void {
    this.writeLog({
      level: LogLevel.ERROR,
      message,
      timestamp: new Date().toISOString(),
      context,
      error,
      ...metadata,
    });
  }

  /**
   * Log warning message
   */
  public warn(
    message: string,
    context?: Record<string, any>,
    metadata?: { requestId?: string; userId?: string; hospitalId?: string }
  ): void {
    this.writeLog({
      level: LogLevel.WARN,
      message,
      timestamp: new Date().toISOString(),
      context,
      ...metadata,
    });
  }

  /**
   * Log info message
   */
  public info(
    message: string,
    context?: Record<string, any>,
    metadata?: { requestId?: string; userId?: string; hospitalId?: string }
  ): void {
    this.writeLog({
      level: LogLevel.INFO,
      message,
      timestamp: new Date().toISOString(),
      context,
      ...metadata,
    });
  }

  /**
   * Log debug message
   */
  public debug(
    message: string,
    context?: Record<string, any>,
    metadata?: { requestId?: string; userId?: string; hospitalId?: string }
  ): void {
    this.writeLog({
      level: LogLevel.DEBUG,
      message,
      timestamp: new Date().toISOString(),
      context,
      ...metadata,
    });
  }

  /**
   * Log API request
   */
  public logApiRequest(
    method: string,
    path: string,
    statusCode: number,
    duration: number,
    metadata?: { requestId?: string; userId?: string; hospitalId?: string }
  ): void {
    this.info(
      `API Request: ${method} ${path}`,
      {
        method,
        path,
        statusCode,
        duration,
      },
      metadata
    );
  }

  /**
   * Log API response
   */
  public logApiResponse(
    method: string,
    path: string,
    statusCode: number,
    duration: number,
    metadata?: { requestId?: string; userId?: string; hospitalId?: string }
  ): void {
    const level = statusCode >= 500 ? LogLevel.ERROR : statusCode >= 400 ? LogLevel.WARN : LogLevel.INFO;
    
    this.writeLog({
      level,
      message: `API Response: ${method} ${path} - ${statusCode}`,
      timestamp: new Date().toISOString(),
      context: {
        method,
        path,
        statusCode,
        duration,
      },
      ...metadata,
    });
  }

  /**
   * Log prediction generation event
   */
  public logPredictionGeneration(
    predictionType: string,
    hospitalId: string,
    success: boolean,
    duration: number,
    metadata?: Record<string, any>
  ): void {
    this.info(
      `Prediction Generated: ${predictionType}`,
      {
        predictionType,
        hospitalId,
        success,
        duration,
        ...metadata,
      },
      { hospitalId }
    );
  }

  /**
   * Log integration failure
   */
  public logIntegrationFailure(
    service: string,
    operation: string,
    error: Error,
    metadata?: { requestId?: string; userId?: string; hospitalId?: string }
  ): void {
    this.error(
      `Integration Failure: ${service} - ${operation}`,
      error,
      {
        service,
        operation,
      },
      metadata
    );
  }

  /**
   * Log AI agent interaction
   */
  public logAIInteraction(
    conversationId: string,
    messageType: 'user' | 'assistant',
    tokensUsed: number,
    duration: number,
    metadata?: { userId?: string; hospitalId?: string }
  ): void {
    this.info(
      `AI Interaction: ${messageType}`,
      {
        conversationId,
        messageType,
        tokensUsed,
        duration,
      },
      metadata
    );
  }

  /**
   * Log agentic task execution
   */
  public logAgenticTask(
    taskId: string,
    taskType: string,
    status: 'pending' | 'executing' | 'completed' | 'failed',
    metadata?: { userId?: string; hospitalId?: string }
  ): void {
    const level = status === 'failed' ? LogLevel.ERROR : LogLevel.INFO;
    
    this.writeLog({
      level,
      message: `Agentic Task: ${taskType} - ${status}`,
      timestamp: new Date().toISOString(),
      context: {
        taskId,
        taskType,
        status,
      },
      ...metadata,
    });
  }

  /**
   * Get recent logs
   */
  public getRecentLogs(count: number = 100, level?: LogLevel): LogEntry[] {
    let logs = this.logs;
    
    if (level) {
      logs = logs.filter(log => log.level === level);
    }
    
    return logs.slice(-count);
  }

  /**
   * Get logs by request ID
   */
  public getLogsByRequestId(requestId: string): LogEntry[] {
    return this.logs.filter(log => log.requestId === requestId);
  }

  /**
   * Get logs by user ID
   */
  public getLogsByUserId(userId: string): LogEntry[] {
    return this.logs.filter(log => log.userId === userId);
  }

  /**
   * Get logs by hospital ID
   */
  public getLogsByHospitalId(hospitalId: string): LogEntry[] {
    return this.logs.filter(log => log.hospitalId === hospitalId);
  }

  /**
   * Clear all logs
   */
  public clearLogs(): void {
    this.logs = [];
  }

  /**
   * Set log level
   */
  public setLogLevel(level: LogLevel): void {
    this.logLevel = level;
  }

  /**
   * Get current log level
   */
  public getLogLevel(): LogLevel {
    return this.logLevel;
  }
}

// Export singleton instance
export const logger = Logger.getInstance();
