// Database Query Optimization - Connection pooling and query result caching
import { PrismaClient } from '@prisma/client';
import { cacheManager } from '../cache/cacheManager';
import { logger } from './logger';
import { monitoring } from './monitoring';

// Singleton Prisma client with connection pooling
let prisma: PrismaClient | null = null;

export function getPrismaClient(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient({
      log: process.env.NODE_ENV === 'development' 
        ? ['query', 'error', 'warn'] 
        : ['error'],
      datasources: {
        db: {
          url: process.env.DATABASE_URL,
        },
      },
    });

    // Add query logging middleware
    prisma.$use(async (params, next) => {
      const startTime = Date.now();
      const result = await next(params);
      const duration = Date.now() - startTime;

      // Log slow queries
      if (duration > 1000) {
        logger.warn(
          `Slow database query detected`,
          {
            model: params.model,
            action: params.action,
            duration,
          }
        );
      }

      // Record metric
      monitoring.recordMetric(
        'db_query_duration',
        duration,
        'ms',
        {
          model: params.model || 'unknown',
          action: params.action,
        }
      );

      return result;
    });
  }

  return prisma;
}

/**
 * Cached query wrapper - automatically caches query results
 */
export async function cachedQuery<T>(
  cacheKey: string,
  queryFn: () => Promise<T>,
  ttl?: number
): Promise<T> {
  const startTime = Date.now();

  try {
    // Try to get from cache
    const cached = cacheManager.get<T>('database', cacheKey);
    if (cached !== null) {
      monitoring.recordMetric(
        'db_cache_hit',
        1,
        'count',
        { cacheKey }
      );
      return cached;
    }

    // Execute query
    const result = await queryFn();

    // Cache result
    cacheManager.set('database', cacheKey, result, ttl);

    monitoring.recordMetric(
      'db_cache_miss',
      1,
      'count',
      { cacheKey }
    );

    return result;
  } catch (error) {
    logger.error(
      'Database query failed',
      error instanceof Error ? error : new Error(String(error)),
      { cacheKey }
    );
    throw error;
  } finally {
    const duration = Date.now() - startTime;
    monitoring.recordMetric(
      'db_query_total_duration',
      duration,
      'ms',
      { cacheKey }
    );
  }
}

/**
 * Batch query helper - execute multiple queries in parallel
 */
export async function batchQuery<T>(
  queries: Array<() => Promise<T>>
): Promise<T[]> {
  const startTime = Date.now();

  try {
    const results = await Promise.all(queries.map(q => q()));
    
    const duration = Date.now() - startTime;
    monitoring.recordMetric(
      'db_batch_query_duration',
      duration,
      'ms',
      { queryCount: queries.length }
    );

    return results;
  } catch (error) {
    logger.error(
      'Batch query failed',
      error instanceof Error ? error : new Error(String(error)),
      { queryCount: queries.length }
    );
    throw error;
  }
}

/**
 * Transaction wrapper with error handling
 */
export async function withTransaction<T>(
  fn: (tx: PrismaClient) => Promise<T>
): Promise<T> {
  const prisma = getPrismaClient();
  const startTime = Date.now();

  try {
    const result = await prisma.$transaction(async (tx) => {
      return await fn(tx as PrismaClient);
    });

    const duration = Date.now() - startTime;
    monitoring.recordMetric(
      'db_transaction_duration',
      duration,
      'ms'
    );

    return result;
  } catch (error) {
    logger.error(
      'Transaction failed',
      error instanceof Error ? error : new Error(String(error))
    );
    throw error;
  }
}

/**
 * Paginated query helper
 */
export interface PaginationOptions {
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function paginatedQuery<T>(
  countFn: () => Promise<number>,
  queryFn: (skip: number, take: number) => Promise<T[]>,
  options: PaginationOptions
): Promise<PaginatedResult<T>> {
  const { page, pageSize } = options;
  const skip = (page - 1) * pageSize;

  const [total, data] = await Promise.all([
    countFn(),
    queryFn(skip, pageSize),
  ]);

  return {
    data,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

/**
 * Optimized prediction queries
 */
export const PredictionQueries = {
  /**
   * Get recent predictions for hospital with caching
   */
  async getRecentPredictions(hospitalId: string, days: number = 7) {
    const cacheKey = `predictions_recent_${hospitalId}_${days}`;
    
    return cachedQuery(
      cacheKey,
      async () => {
        const prisma = getPrismaClient();
        const since = new Date();
        since.setDate(since.getDate() - days);

        return prisma.prediction.findMany({
          where: {
            hospitalId,
            createdAt: {
              gte: since,
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
          include: {
            actualOutcome: true,
          },
        });
      },
      2 * 60 * 60 * 1000 // 2 hour cache
    );
  },

  /**
   * Get predictions by type with caching
   */
  async getPredictionsByType(
    hospitalId: string,
    type: string,
    limit: number = 10
  ) {
    const cacheKey = `predictions_type_${hospitalId}_${type}_${limit}`;
    
    return cachedQuery(
      cacheKey,
      async () => {
        const prisma = getPrismaClient();
        
        return prisma.prediction.findMany({
          where: {
            hospitalId,
            type: type as any,
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: limit,
          include: {
            actualOutcome: true,
          },
        });
      },
      2 * 60 * 60 * 1000 // 2 hour cache
    );
  },

  /**
   * Get prediction accuracy stats
   */
  async getAccuracyStats(hospitalId: string, days: number = 30) {
    const cacheKey = `predictions_accuracy_${hospitalId}_${days}`;
    
    return cachedQuery(
      cacheKey,
      async () => {
        const prisma = getPrismaClient();
        const since = new Date();
        since.setDate(since.getDate() - days);

        const predictions = await prisma.prediction.findMany({
          where: {
            hospitalId,
            createdAt: {
              gte: since,
            },
            accuracy: {
              not: null,
            },
          },
          select: {
            accuracy: true,
            type: true,
          },
        });

        const totalAccuracy = predictions.reduce(
          (sum, p) => sum + (p.accuracy || 0),
          0
        );
        const avgAccuracy = predictions.length > 0 
          ? totalAccuracy / predictions.length 
          : 0;

        return {
          avgAccuracy,
          totalPredictions: predictions.length,
          byType: predictions.reduce((acc, p) => {
            if (!acc[p.type]) {
              acc[p.type] = { count: 0, totalAccuracy: 0 };
            }
            acc[p.type].count++;
            acc[p.type].totalAccuracy += p.accuracy || 0;
            return acc;
          }, {} as Record<string, { count: number; totalAccuracy: number }>),
        };
      },
      24 * 60 * 60 * 1000 // 24 hour cache
    );
  },
};

/**
 * Optimized alert queries
 */
export const AlertQueries = {
  /**
   * Get active alerts with caching
   */
  async getActiveAlerts(hospitalId: string) {
    const cacheKey = `alerts_active_${hospitalId}`;
    
    return cachedQuery(
      cacheKey,
      async () => {
        const prisma = getPrismaClient();
        const now = new Date();

        return prisma.alert.findMany({
          where: {
            affectedEntities: {
              path: '$',
              array_contains: hospitalId,
            },
            expiresAt: {
              gt: now,
            },
            acknowledged: false,
          },
          orderBy: [
            { severity: 'desc' },
            { createdAt: 'desc' },
          ],
          include: {
            actions: true,
          },
        });
      },
      5 * 60 * 1000 // 5 minute cache
    );
  },

  /**
   * Get alerts by severity
   */
  async getAlertsBySeverity(
    hospitalId: string,
    severity: string
  ) {
    const cacheKey = `alerts_severity_${hospitalId}_${severity}`;
    
    return cachedQuery(
      cacheKey,
      async () => {
        const prisma = getPrismaClient();
        const now = new Date();

        return prisma.alert.findMany({
          where: {
            affectedEntities: {
              path: '$',
              array_contains: hospitalId,
            },
            severity: severity as any,
            expiresAt: {
              gt: now,
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
          include: {
            actions: true,
          },
        });
      },
      5 * 60 * 1000 // 5 minute cache
    );
  },
};

/**
 * Optimized conversation queries
 */
export const ConversationQueries = {
  /**
   * Get conversation with messages
   */
  async getConversationWithMessages(conversationId: string) {
    const cacheKey = `conversation_${conversationId}`;
    
    return cachedQuery(
      cacheKey,
      async () => {
        const prisma = getPrismaClient();
        
        return prisma.conversation.findUnique({
          where: { id: conversationId },
          include: {
            messages: {
              orderBy: {
                timestamp: 'asc',
              },
            },
          },
        });
      },
      30 * 60 * 1000 // 30 minute cache
    );
  },

  /**
   * Get recent conversations for hospital
   */
  async getRecentConversations(hospitalId: string, limit: number = 10) {
    const cacheKey = `conversations_recent_${hospitalId}_${limit}`;
    
    return cachedQuery(
      cacheKey,
      async () => {
        const prisma = getPrismaClient();
        
        return prisma.conversation.findMany({
          where: { hospitalId },
          orderBy: {
            updatedAt: 'desc',
          },
          take: limit,
          include: {
            messages: {
              orderBy: {
                timestamp: 'desc',
              },
              take: 1, // Only get last message
            },
          },
        });
      },
      10 * 60 * 1000 // 10 minute cache
    );
  },
};

/**
 * Invalidate cache for specific patterns
 */
export function invalidateCache(pattern: string): void {
  const regex = new RegExp(pattern);
  cacheManager.invalidatePattern('database', regex);
  logger.info('Cache invalidated', { pattern });
}

/**
 * Cleanup expired cache entries
 */
export async function cleanupExpiredCache(): Promise<void> {
  const prisma = getPrismaClient();
  const now = new Date();

  try {
    const result = await prisma.cacheEntry.deleteMany({
      where: {
        expiresAt: {
          lt: now,
        },
      },
    });

    logger.info('Expired cache entries cleaned up', { count: result.count });
  } catch (error) {
    logger.error(
      'Failed to cleanup expired cache',
      error instanceof Error ? error : new Error(String(error))
    );
  }
}

// Schedule periodic cache cleanup
if (typeof window === 'undefined') {
  setInterval(() => {
    cleanupExpiredCache();
  }, 60 * 60 * 1000); // Every hour
}

/**
 * Disconnect Prisma client
 */
export async function disconnectPrisma(): Promise<void> {
  if (prisma) {
    await prisma.$disconnect();
    prisma = null;
  }
}
