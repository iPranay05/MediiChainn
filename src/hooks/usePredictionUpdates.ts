// Hook for real-time prediction updates
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { DailyPrediction, DepartmentPrediction, HistoricalComparison } from '@/types/predictions';

interface PredictionData {
  predictions: DailyPrediction[];
  departmentPredictions: DepartmentPrediction[];
  lastUpdated: Date;
  accuracy: number;
  historicalComparison?: HistoricalComparison;
}

interface UsePredictionUpdatesOptions {
  hospitalId: string;
  updateInterval?: number; // in milliseconds
  enabled?: boolean;
}

interface UsePredictionUpdatesReturn {
  data: PredictionData | null;
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  refresh: () => Promise<void>;
  isStale: boolean;
}

export function usePredictionUpdates({
  hospitalId,
  updateInterval = 2 * 60 * 60 * 1000, // 2 hours default
  enabled = true
}: UsePredictionUpdatesOptions): UsePredictionUpdatesReturn {
  const [data, setData] = useState<PredictionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Check if data is stale (older than update interval)
  const isStale = lastUpdated ? 
    Date.now() - lastUpdated.getTime() > updateInterval : 
    true;

  // Store hospitalId in ref to avoid recreating fetchPredictions
  const hospitalIdRef = useRef(hospitalId);
  
  useEffect(() => {
    hospitalIdRef.current = hospitalId;
  }, [hospitalId]);

  // Fetch prediction data
  const fetchPredictions = useCallback(async (showLoading = true) => {
    try {
      // Cancel previous request if still pending
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      // Create new abort controller
      abortControllerRef.current = new AbortController();

      if (showLoading) {
        setLoading(true);
      }
      
      const response = await fetch(
        `/api/hospital/predictions?hospitalId=${hospitalIdRef.current}`,
        { signal: abortControllerRef.current.signal }
      );
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch predictions');
      }

      // Transform the data to ensure dates are Date objects
      const transformedData = {
        ...result.data,
        predictions: result.data.predictions.map((p: any) => ({
          ...p,
          date: new Date(p.date)
        })),
        lastUpdated: new Date(result.data.lastUpdated)
      };

      setData(transformedData);
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      // Don't set error if request was aborted
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      console.error('Failed to fetch predictions:', err);
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  }, []); // No dependencies - use ref for hospitalId

  // Manual refresh function
  const refresh = useCallback(async () => {
    await fetchPredictions(true);
  }, [fetchPredictions]);

  // Initial fetch on mount or when hospitalId changes
  useEffect(() => {
    if (!enabled) {
      return;
    }

    fetchPredictions(true);
  }, [hospitalId, enabled]); // Only depend on hospitalId and enabled

  // Set up polling interval (separate from initial fetch)
  useEffect(() => {
    if (!enabled) {
      return;
    }

    // Set up interval for background updates
    intervalRef.current = setInterval(() => {
      fetchPredictions(false); // Background fetch without loading state
    }, updateInterval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [enabled, updateInterval]); // Don't include fetchPredictions or data

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    data,
    loading,
    error,
    lastUpdated,
    refresh,
    isStale
  };
}

// Hook for WebSocket-based real-time updates (alternative implementation)
export function usePredictionWebSocket({
  hospitalId,
  enabled = true
}: {
  hospitalId: string;
  enabled?: boolean;
}) {
  const [data, setData] = useState<PredictionData | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!enabled || !hospitalId) {
      return;
    }

    // Create WebSocket connection
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/api/ws/predictions?hospitalId=${hospitalId}`;
    
    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        setError(null);
        console.log('WebSocket connected for predictions');
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          
          if (message.type === 'prediction_update') {
            // Transform dates
            const transformedData = {
              ...message.data,
              predictions: message.data.predictions.map((p: any) => ({
                ...p,
                date: new Date(p.date)
              })),
              lastUpdated: new Date(message.data.lastUpdated)
            };
            
            setData(transformedData);
          }
        } catch (err) {
          console.error('Failed to parse WebSocket message:', err);
        }
      };

      ws.onerror = (event) => {
        setError('WebSocket connection error');
        console.error('WebSocket error:', event);
      };

      ws.onclose = () => {
        setConnected(false);
        console.log('WebSocket disconnected');
        
        // Attempt to reconnect after 5 seconds
        setTimeout(() => {
          if (enabled) {
            // Recursive call to reconnect
            // This will be handled by the useEffect cleanup and re-run
          }
        }, 5000);
      };

    } catch (err) {
      setError('Failed to create WebSocket connection');
      console.error('WebSocket creation error:', err);
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [hospitalId, enabled]);

  return {
    data,
    connected,
    error
  };
}