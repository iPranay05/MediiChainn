// Disease Spike Detection Algorithm
import { DiseaseSpikeAlert, EnvironmentalFactor, HistoricalPattern } from '@/types/alerts';
import { WeatherData, AQIData, SocialSignal, AdmissionData } from '@/types/external-apis';
import { WeatherService } from './weather';
import { AQIService } from './aqiService';
import { SocialSignalsService } from './socialSignals';
import { HospitalDataService } from './hospitalData';

export class DiseaseSpikeDetector {
  private weatherService: WeatherService;
  private aqiService: AQIService;
  private socialSignalsService: SocialSignalsService;
  private hospitalDataService: HospitalDataService;
  private cache: Map<string, any> = new Map();
  private cacheTTL: number;

  constructor() {
    this.weatherService = new WeatherService();
    this.aqiService = new AQIService();
    this.socialSignalsService = new SocialSignalsService();
    this.hospitalDataService = new HospitalDataService();
    this.cacheTTL = parseInt(process.env.CACHE_TTL_PREDICTIONS_HOURS || '2') * 60 * 60 * 1000;
  }

  /**
   * Detect disease spikes for a specific region
   */
  async detectDiseaseSpikes(region: string, timeframe: number = 7): Promise<DiseaseSpikeAlert[]> {
    try {
      const cacheKey = `disease_spikes_${region}_${timeframe}`;
      const cached = this.getFromCache(cacheKey);
      
      if (cached) return cached;

      // Get current environmental conditions
      const [currentWeather, currentAQI] = await Promise.all([
        this.weatherService.getCurrentWeather(region),
        this.aqiService.getCurrentAQI(region)
      ]);

      // Analyze different disease types
      const diseaseTypes = [
        'dengue', 'malaria', 'respiratory', 'flu', 'gastroenteritis', 'heat_stroke'
      ];

      const alerts: DiseaseSpikeAlert[] = [];

      for (const diseaseType of diseaseTypes) {
        const alert = await this.analyzeDisease(
          diseaseType,
          region,
          currentWeather,
          currentAQI,
          timeframe
        );

        if (alert) {
          alerts.push(alert);
        }
      }

      // Sort by severity and confidence
      alerts.sort((a, b) => {
        const severityOrder = { 'CRITICAL': 4, 'HIGH': 3, 'MEDIUM': 2, 'LOW': 1 };
        const severityDiff = severityOrder[b.severity] - severityOrder[a.severity];
        if (severityDiff !== 0) return severityDiff;
        return b.confidenceScore - a.confidenceScore;
      });

      this.setCache(cacheKey, alerts);
      return alerts;
    } catch (error) {
      console.error('Error detecting disease spikes:', error);
      return [];
    }
  }

  /**
   * Analyze specific disease for spike potential
   */
  private async analyzeDisease(
    diseaseType: string,
    region: string,
    weather: WeatherData | null,
    aqi: AQIData | null,
    timeframe: number
  ): Promise<DiseaseSpikeAlert | null> {
    try {
      // Get historical patterns
      const historicalPattern = await this.getHistoricalPattern(diseaseType, region);
      
      // Analyze environmental factors
      const environmentalFactors = this.analyzeEnvironmentalFactors(diseaseType, weather, aqi);
      
      // Get social signals
      const socialSignals = await this.socialSignalsService.analyzeTrends(
        this.getDiseaseKeywords(diseaseType),
        region
      );

      // Calculate spike probability
      const spikeAnalysis = this.calculateSpikeProbability(
        diseaseType,
        environmentalFactors,
        socialSignals,
        historicalPattern
      );

      // Check if spike threshold is exceeded
      const threshold = parseFloat(process.env.DISEASE_SPIKE_THRESHOLD_PERCENT || '20');
      
      if (spikeAnalysis.predictedIncrease >= threshold) {
        return {
          id: `spike_${diseaseType}_${region}_${Date.now()}`,
          diseaseType,
          predictedIncrease: spikeAnalysis.predictedIncrease,
          confidenceScore: spikeAnalysis.confidence,
          affectedAreas: [region],
          contributingFactors: environmentalFactors,
          historicalComparison: historicalPattern,
          severity: this.calculateSeverity(spikeAnalysis.predictedIncrease, spikeAnalysis.confidence),
          timeframe: `next ${timeframe} days`,
          createdAt: new Date(),
          expiresAt: new Date(Date.now() + timeframe * 24 * 60 * 60 * 1000)
        };
      }

      return null;
    } catch (error) {
      console.error(`Error analyzing ${diseaseType}:`, error);
      return null;
    }
  }

  /**
   * Calculate spike probability based on multiple factors
   */
  private calculateSpikeProbability(
    diseaseType: string,
    environmentalFactors: EnvironmentalFactor[],
    socialSignals: SocialSignal[],
    historicalPattern: HistoricalPattern
  ): { predictedIncrease: number; confidence: number } {
    let baseIncrease = 0;
    let confidence = 0.5;

    // Environmental factor contribution
    const envWeight = 0.4;
    const envScore = environmentalFactors.reduce((sum, factor) => sum + factor.impact, 0) / 100;
    baseIncrease += envScore * envWeight * 100;

    // Social signals contribution
    const socialWeight = 0.3;
    const avgSocialVolume = socialSignals.reduce((sum, signal) => sum + signal.volume, 0) / socialSignals.length;
    const socialScore = Math.min(avgSocialVolume / 1000, 1); // Normalize to 0-1
    baseIncrease += socialScore * socialWeight * 100;

    // Historical pattern contribution
    const historyWeight = 0.3;
    const historyScore = historicalPattern.trend === 'increasing' ? 0.8 : 
                        historicalPattern.trend === 'stable' ? 0.5 : 0.2;
    baseIncrease += historyScore * historyWeight * 100;

    // Adjust confidence based on data quality
    if (environmentalFactors.length > 2) confidence += 0.1;
    if (socialSignals.length > 0) confidence += 0.1;
    if (historicalPattern.confidence > 0.7) confidence += 0.2;

    // Disease-specific adjustments
    baseIncrease *= this.getDiseaseMultiplier(diseaseType);

    return {
      predictedIncrease: Math.round(baseIncrease),
      confidence: Math.min(0.95, confidence)
    };
  }

  /**
   * Analyze environmental factors for disease correlation
   */
  private analyzeEnvironmentalFactors(
    diseaseType: string,
    weather: WeatherData | null,
    aqi: AQIData | null
  ): EnvironmentalFactor[] {
    const factors: EnvironmentalFactor[] = [];

    if (weather) {
      // Temperature factor
      if (diseaseType === 'dengue' || diseaseType === 'malaria') {
        if (weather.temperature > 25 && weather.temperature < 35) {
          factors.push({
            type: 'weather',
            description: `Optimal temperature (${weather.temperature}°C) for mosquito breeding`,
            impact: 30,
            value: weather.temperature,
            source: 'weather_api'
          });
        }
      }

      if (diseaseType === 'heat_stroke' && weather.temperature > 40) {
        factors.push({
          type: 'weather',
          description: `Extreme heat (${weather.temperature}°C) increases heat stroke risk`,
          impact: 50,
          value: weather.temperature,
          source: 'weather_api'
        });
      }

      // Humidity factor
      if (weather.humidity > 70) {
        if (diseaseType === 'dengue' || diseaseType === 'malaria') {
          factors.push({
            type: 'weather',
            description: `High humidity (${weather.humidity}%) favors mosquito survival`,
            impact: 25,
            value: weather.humidity,
            source: 'weather_api'
          });
        }

        if (diseaseType === 'respiratory') {
          factors.push({
            type: 'weather',
            description: `High humidity (${weather.humidity}%) can worsen respiratory conditions`,
            impact: 20,
            value: weather.humidity,
            source: 'weather_api'
          });
        }
      }

      // Rainfall factor
      if (weather.rainfall > 5) {
        if (diseaseType === 'dengue' || diseaseType === 'malaria') {
          factors.push({
            type: 'weather',
            description: `Recent rainfall (${weather.rainfall}mm) creates breeding sites`,
            impact: 35,
            value: weather.rainfall,
            source: 'weather_api'
          });
        }

        if (diseaseType === 'gastroenteritis') {
          factors.push({
            type: 'weather',
            description: `Heavy rainfall (${weather.rainfall}mm) may contaminate water sources`,
            impact: 25,
            value: weather.rainfall,
            source: 'weather_api'
          });
        }
      }
    }

    if (aqi) {
      // Air quality factor
      if (diseaseType === 'respiratory' && aqi.aqi > 100) {
        factors.push({
          type: 'pollution',
          description: `Poor air quality (AQI: ${aqi.aqi}) increases respiratory disease risk`,
          impact: 40,
          value: aqi.aqi,
          source: 'aqi_api'
        });
      }

      if (diseaseType === 'flu' && aqi.aqi > 150) {
        factors.push({
          type: 'pollution',
          description: `Very poor air quality (AQI: ${aqi.aqi}) weakens immune system`,
          impact: 25,
          value: aqi.aqi,
          source: 'aqi_api'
        });
      }
    }

    // Seasonal factors
    const currentMonth = new Date().getMonth();
    if (diseaseType === 'dengue' && (currentMonth >= 5 && currentMonth <= 9)) { // June to October
      factors.push({
        type: 'seasonal',
        description: 'Monsoon season increases dengue transmission',
        impact: 30,
        value: currentMonth,
        source: 'seasonal_analysis'
      });
    }

    if (diseaseType === 'flu' && (currentMonth >= 10 || currentMonth <= 2)) { // Nov to March
      factors.push({
        type: 'seasonal',
        description: 'Winter season increases flu transmission',
        impact: 25,
        value: currentMonth,
        source: 'seasonal_analysis'
      });
    }

    return factors;
  }

  /**
   * Get historical pattern for disease
   */
  private async getHistoricalPattern(diseaseType: string, region: string): Promise<HistoricalPattern> {
    try {
      // This would typically query historical disease data
      // For now, we'll simulate based on disease characteristics
      const currentMonth = new Date().getMonth();
      
      let trend: 'increasing' | 'stable' | 'decreasing' = 'stable';
      let confidence = 0.6;
      let averageValue = 50;

      if (diseaseType === 'dengue') {
        // Dengue typically peaks during monsoon
        if (currentMonth >= 5 && currentMonth <= 9) {
          trend = 'increasing';
          confidence = 0.8;
          averageValue = 80;
        }
      } else if (diseaseType === 'flu') {
        // Flu peaks in winter
        if (currentMonth >= 10 || currentMonth <= 2) {
          trend = 'increasing';
          confidence = 0.7;
          averageValue = 70;
        }
      } else if (diseaseType === 'heat_stroke') {
        // Heat stroke peaks in summer
        if (currentMonth >= 3 && currentMonth <= 6) {
          trend = 'increasing';
          confidence = 0.9;
          averageValue = 60;
        }
      }

      return {
        period: 'last_year_same_period',
        averageValue,
        trend,
        seasonality: this.getSeasonality(diseaseType),
        confidence
      };
    } catch (error) {
      console.error('Error getting historical pattern:', error);
      return {
        period: 'unknown',
        averageValue: 50,
        trend: 'stable',
        confidence: 0.3
      };
    }
  }

  /**
   * Get disease-specific keywords for social monitoring
   */
  private getDiseaseKeywords(diseaseType: string): string[] {
    const keywordMap: Record<string, string[]> = {
      'dengue': ['dengue', 'fever', 'mosquito bite', 'body ache', 'platelet'],
      'malaria': ['malaria', 'fever', 'chills', 'mosquito', 'shivering'],
      'respiratory': ['breathing problem', 'asthma', 'cough', 'chest pain', 'shortness of breath'],
      'flu': ['flu', 'influenza', 'cold', 'cough', 'fever', 'body ache'],
      'gastroenteritis': ['stomach pain', 'diarrhea', 'vomiting', 'food poisoning', 'nausea'],
      'heat_stroke': ['heat stroke', 'heat exhaustion', 'dehydration', 'high temperature']
    };

    return keywordMap[diseaseType] || [diseaseType];
  }

  /**
   * Get disease-specific multiplier for spike calculation
   */
  private getDiseaseMultiplier(diseaseType: string): number {
    const multipliers: Record<string, number> = {
      'dengue': 1.2, // High transmission rate
      'malaria': 1.1,
      'respiratory': 1.0,
      'flu': 1.3, // Very contagious
      'gastroenteritis': 0.9,
      'heat_stroke': 0.8 // Individual condition
    };

    return multipliers[diseaseType] || 1.0;
  }

  /**
   * Get seasonality pattern for disease
   */
  private getSeasonality(diseaseType: string): string {
    const seasonalityMap: Record<string, string> = {
      'dengue': 'monsoon_peak',
      'malaria': 'post_monsoon_peak',
      'respiratory': 'winter_pollution_peak',
      'flu': 'winter_peak',
      'gastroenteritis': 'summer_peak',
      'heat_stroke': 'summer_peak'
    };

    return seasonalityMap[diseaseType] || 'no_clear_pattern';
  }

  /**
   * Calculate severity based on predicted increase and confidence
   */
  private calculateSeverity(predictedIncrease: number, confidence: number): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
    const weightedScore = predictedIncrease * confidence;

    if (weightedScore >= 60) return 'CRITICAL';
    if (weightedScore >= 40) return 'HIGH';
    if (weightedScore >= 25) return 'MEDIUM';
    return 'LOW';
  }

  /**
   * Cache management
   */
  private getFromCache(key: string): any {
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > new Date()) {
      return cached.value;
    }
    this.cache.delete(key);
    return null;
  }

  private setCache(key: string, value: any): void {
    const expiresAt = new Date(Date.now() + this.cacheTTL);
    this.cache.set(key, { value, expiresAt });
  }

  /**
   * Clear cache
   */
  public clearCache(): void {
    this.cache.clear();
  }
}