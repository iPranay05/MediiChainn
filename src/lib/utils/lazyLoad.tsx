'use client';

import dynamic from 'next/dynamic';
import { ComponentType } from 'react';

/**
 * Loading component for lazy-loaded components
 */
export function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center p-8">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
    </div>
  );
}

/**
 * Error component for lazy-loaded components
 */
export function LoadingError({ error, retry }: { error: Error; retry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center">
      <p className="text-red-600 mb-4">Failed to load component</p>
      {retry && (
        <button
          onClick={retry}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Retry
        </button>
      )}
    </div>
  );
}

/**
 * Lazy load a component with loading and error states
 */
export function lazyLoad<P extends object>(
  importFunc: () => Promise<{ default: ComponentType<P> }>,
  options?: {
    loading?: ComponentType;
    error?: ComponentType<{ error: Error; retry?: () => void }>;
  }
) {
  return dynamic(importFunc, {
    loading: options?.loading || LoadingSpinner,
    ssr: false,
  });
}

/**
 * Lazy load AI Chat component
 * Note: Component handles its own loading state
 */
export const LazyAIAgentChat = lazyLoad(
  () => import('@/components/hospital/AIAgentChat'),
  {
    loading: () => <div className="min-h-[200px]"></div>,
  }
);

/**
 * Lazy load Risk Map component
 */
export const LazyRiskMap = lazyLoad(
  () => import('@/components/patient/RiskMap'),
  {
    loading: () => (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-96 bg-gray-200 rounded"></div>
        </div>
      </div>
    ),
  }
);

/**
 * Lazy load Chart libraries
 * Note: Install react-chartjs-2 if you need charts
 */
// export const LazyChart = lazyLoad(
//   () => import('react-chartjs-2').then(mod => ({ default: mod.Line })),
//   {
//     loading: () => (
//       <div className="animate-pulse">
//         <div className="h-64 bg-gray-200 rounded"></div>
//       </div>
//     ),
//   }
// );

/**
 * Lazy load Disease Spike Alerts component
 * Note: Component handles its own loading state
 */
export const LazyDiseaseSpikeAlerts = lazyLoad(
  () => import('@/components/hospital/DiseaseSpikeAlerts'),
  {
    loading: () => <div className="min-h-[200px]"></div>,
  }
);

/**
 * Lazy load Prediction Dashboard component
 * Note: Component handles its own loading state
 */
export const LazyPredictionDashboard = lazyLoad(
  () => import('@/components/hospital/PredictionDashboard'),
  {
    loading: () => <div className="min-h-[200px]"></div>,
  }
);

/**
 * Lazy load Resource Recommendations component
 * Note: Component handles its own loading state
 */
export const LazyResourceRecommendations = lazyLoad(
  () => import('@/components/hospital/ResourceRecommendations'),
  {
    loading: () => <div className="min-h-[200px]"></div>,
  }
);

/**
 * Lazy load Agentic Task Panel component
 * Note: Component handles its own loading state
 */
export const LazyAgenticTaskPanel = lazyLoad(
  () => import('@/components/hospital/AgenticTaskPanel'),
  {
    loading: () => <div className="min-h-[200px]"></div>,
  }
);

/**
 * Preload a component
 */
export function preloadComponent(
  importFunc: () => Promise<{ default: ComponentType<any> }>
) {
  importFunc().catch(err => {
    console.error('Failed to preload component:', err);
  });
}

/**
 * Preload multiple components
 */
export function preloadComponents(
  importFuncs: Array<() => Promise<{ default: ComponentType<any> }>>
) {
  importFuncs.forEach(preloadComponent);
}
