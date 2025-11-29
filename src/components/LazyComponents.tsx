// Lazy Loading Components - Dynamic imports for better performance
'use client';

import dynamic from 'next/dynamic';
import { ComponentType } from 'react';

// Loading fallback component
const LoadingFallback = () => (
  <div className="flex items-center justify-center p-8">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
  </div>
);

// Error fallback component
const ErrorFallback = ({ error }: { error?: Error }) => (
  <div className="flex items-center justify-center p-8">
    <div className="text-center">
      <p className="text-red-600 mb-2">Failed to load component</p>
      {error && (
        <p className="text-sm text-gray-500">{error.message}</p>
      )}
    </div>
  </div>
);

/**
 * Lazy load AI Chat component
 */
export const LazyAIAgentChat = dynamic(
  () => import('@/components/hospital/AIAgentChat').then(mod => mod.default),
  {
    loading: () => <LoadingFallback />,
    ssr: false, // Disable SSR for AI chat
  }
);

/**
 * Lazy load Map component
 */
export const LazyMapComponent = dynamic(
  () => import('@/components/MapComponent').then(mod => mod.default),
  {
    loading: () => <LoadingFallback />,
    ssr: false, // Maps don't work well with SSR
  }
);

/**
 * Lazy load Disease Risk Map
 */
export const LazyDiseaseRiskMap = dynamic(
  () => import('@/components/patient/DiseaseRiskMap').then(mod => mod.default),
  {
    loading: () => <LoadingFallback />,
    ssr: false,
  }
);

/**
 * Lazy load Facility Map
 */
export const LazyFacilityMap = dynamic(
  () => import('@/components/FacilityMap').then(mod => mod.default),
  {
    loading: () => <LoadingFallback />,
    ssr: false,
  }
);

/**
 * Lazy load Chart libraries
 */
export const LazyChartComponent = dynamic(
  () => import('@/components/ui/ChartComponent').catch(() => {
    // Fallback if chart component doesn't exist
    return {
      default: () => (
        <div className="p-4 bg-gray-100 rounded">
          <p className="text-sm text-gray-600">Chart visualization</p>
        </div>
      ),
    };
  }),
  {
    loading: () => <LoadingFallback />,
    ssr: false,
  }
);

/**
 * Lazy load Analytics Visualizations
 */
export const LazyAnalyticsVisualizations = dynamic(
  () => import('@/components/AnalyticsVisualizations').then(mod => mod.default),
  {
    loading: () => <LoadingFallback />,
    ssr: false,
  }
);

/**
 * Lazy load Disease Spike Alerts
 */
export const LazyDiseaseSpikeAlerts = dynamic(
  () => import('@/components/hospital/DiseaseSpikeAlerts').then(mod => mod.default),
  {
    loading: () => <LoadingFallback />,
  }
);

/**
 * Lazy load Resource Recommendations
 */
export const LazyResourceRecommendations = dynamic(
  () => import('@/components/hospital/ResourceRecommendations').catch(() => {
    return {
      default: () => (
        <div className="p-4 bg-gray-100 rounded">
          <p className="text-sm text-gray-600">Resource recommendations will appear here</p>
        </div>
      ),
    };
  }),
  {
    loading: () => <LoadingFallback />,
  }
);

/**
 * Lazy load Agentic Task Panel
 */
export const LazyAgenticTaskPanel = dynamic(
  () => import('@/components/hospital/AgenticTaskPanel').catch(() => {
    return {
      default: () => (
        <div className="p-4 bg-gray-100 rounded">
          <p className="text-sm text-gray-600">Agentic tasks will appear here</p>
        </div>
      ),
    };
  }),
  {
    loading: () => <LoadingFallback />,
  }
);

/**
 * Lazy load Prediction Dashboard
 */
export const LazyPredictionDashboard = dynamic(
  () => import('@/components/hospital/PredictionDashboard').catch(() => {
    return {
      default: () => (
        <div className="p-4 bg-gray-100 rounded">
          <p className="text-sm text-gray-600">Prediction dashboard will appear here</p>
        </div>
      ),
    };
  }),
  {
    loading: () => <LoadingFallback />,
  }
);

/**
 * Lazy load Health Advisory Cards
 */
export const LazyHealthAdvisoryCard = dynamic(
  () => import('@/components/patient/HealthAdvisoryCard').catch(() => {
    return {
      default: () => (
        <div className="p-4 bg-gray-100 rounded">
          <p className="text-sm text-gray-600">Health advisories will appear here</p>
        </div>
      ),
    };
  }),
  {
    loading: () => <LoadingFallback />,
  }
);

/**
 * Lazy load Public Advisory Generator
 */
export const LazyPublicAdvisoryGenerator = dynamic(
  () => import('@/components/hospital/PublicAdvisoryGenerator').catch(() => {
    return {
      default: () => (
        <div className="p-4 bg-gray-100 rounded">
          <p className="text-sm text-gray-600">Advisory generator will appear here</p>
        </div>
      ),
    };
  }),
  {
    loading: () => <LoadingFallback />,
  }
);

/**
 * Lazy load Medical Voice Recognition
 */
export const LazyMedicalVoiceRecognition = dynamic(
  () => import('@/components/MedicalVoiceRecognition').then(mod => mod.default),
  {
    loading: () => <LoadingFallback />,
    ssr: false, // Voice recognition requires browser APIs
  }
);

/**
 * Lazy load Doctor Voice Recorder
 */
export const LazyDoctorVoiceRecorder = dynamic(
  () => import('@/components/DoctorVoiceRecorder').then(mod => mod.default),
  {
    loading: () => <LoadingFallback />,
    ssr: false,
  }
);

/**
 * Lazy load Aadhar Scanner
 */
export const LazyAadharScanner = dynamic(
  () => import('@/components/AadharScanner').then(mod => mod.default),
  {
    loading: () => <LoadingFallback />,
    ssr: false, // Camera access requires browser APIs
  }
);

/**
 * Lazy load DigiLocker Auth
 */
export const LazyDigiLockerAuth = dynamic(
  () => import('@/components/DigiLockerAuth').then(mod => mod.default),
  {
    loading: () => <LoadingFallback />,
    ssr: false,
  }
);

/**
 * Generic lazy loader with custom options
 */
export function createLazyComponent<P extends object>(
  importFn: () => Promise<{ default: ComponentType<P> }>,
  options?: {
    loading?: ComponentType;
    error?: ComponentType<{ error?: Error }>;
    ssr?: boolean;
  }
) {
  return dynamic(importFn, {
    loading: options?.loading || LoadingFallback,
    ssr: options?.ssr !== false,
  });
}

/**
 * Preload component for better UX
 */
export function preloadComponent(
  component: ReturnType<typeof dynamic>
): void {
  if (typeof window !== 'undefined' && 'preload' in component) {
    (component as any).preload();
  }
}

/**
 * Preload multiple components
 */
export function preloadComponents(
  components: Array<ReturnType<typeof dynamic>>
): void {
  components.forEach(preloadComponent);
}

// Export all lazy components
export const LazyComponents = {
  AIAgentChat: LazyAIAgentChat,
  MapComponent: LazyMapComponent,
  DiseaseRiskMap: LazyDiseaseRiskMap,
  FacilityMap: LazyFacilityMap,
  ChartComponent: LazyChartComponent,
  AnalyticsVisualizations: LazyAnalyticsVisualizations,
  DiseaseSpikeAlerts: LazyDiseaseSpikeAlerts,
  ResourceRecommendations: LazyResourceRecommendations,
  AgenticTaskPanel: LazyAgenticTaskPanel,
  PredictionDashboard: LazyPredictionDashboard,
  HealthAdvisoryCard: LazyHealthAdvisoryCard,
  PublicAdvisoryGenerator: LazyPublicAdvisoryGenerator,
  MedicalVoiceRecognition: LazyMedicalVoiceRecognition,
  DoctorVoiceRecorder: LazyDoctorVoiceRecorder,
  AadharScanner: LazyAadharScanner,
  DigiLockerAuth: LazyDigiLockerAuth,
};
