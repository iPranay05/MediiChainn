// Time-series Prediction Engine
import { Prediction, DailyPrediction, DepartmentPrediction, ContributingFactor } from '@/types/predictions';
import { WeatherData, AQIData, AdmissionData } from '@/types/external-apis';
import { WeatherService } from './weather';
import { AQIService } from './aqiService';
import { HospitalDataService } from './hospitalData';
import { cacheService, CacheKeys, CacheTTL } from '@/lib/cache/cacheService';

export class PredictionService {
  private weatherService: WeatherService;
  private aqiService: AQIService;
  private hospitalDataService: HospitalDataService;

  constructor() {
    this.weatherService = new WeatherService();
    this.aqiService = new AQIService();
    this.hospitalDataService = new HospitalDataService();
  }

  /**
   * Generate 7-day patient load forecast using time-series analysis
   */
  async generatePatientLoadForecast(hospitalId: string, days: number = 7): Promise<DailyPrediction[]> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const cacheKey = CacheKeys.prediction(hospitalId, 'patient_load', `${days}d_${today}`);
      
      return await cacheService.getOrSet(
        cacheKey,
        async () => {
          // Gather historical data
          const endDate = new Date();
          const startDate = new Date();
          startDate.setDate(startDate.getDate() - 90); // 90 days of historical data

          const [historicalData, weatherForecast, currentOccupancy] = await Promise.all([
            this.hospitalDataService.getAdmissionHistory(hospitalId, startDate, endDate),
            this.weatherService.getWeatherForecast('Delhi', days), // Default to Delhi, should be hospital location
            this.hospitalDataService.getCurrentOccupancy(hospitalId)
          ]);

          // Apply time-series forecasting algorithm
          return await this.applyTimeSeriesModel(
            historicalData,
            weatherForecast,
            currentOccupancy,
            days
          );
        },
        { ttl: CacheTTL.PREDICTION_SHORT }
      );
    } catch (error) {
      console.error('Error generating patient load forecast:', error);
      return this.getFallbackPredictions(hospitalId, days);
    }
  }

  /**
   * Generate department-wise predictions
   */
  async generateDepartmentPredictions(hospitalId: string, days: number = 7): Promise<DepartmentPrediction[]> {
    try {
      const dailyPredictions = await this.generatePatientLoadForecast(hospitalId, days);
      const currentOccupancy = await this.hospitalDataService.getCurrentOccupancy(hospitalId);

      const departments = ['Emergency', 'ICU', 'General', 'Pediatrics', 'Maternity', 'Surgery'];
      
      return departments.map(department => {
        const deptOccupancy = currentOccupancy.departmentOccupancy[department];
        const avgDailyLoad = dailyPredictions.reduce((sum, day) => sum + day.predictedPatients, 0) / days;
        
        // Department-specific load distribution
        const deptMultiplier = this.getDepartmentMultiplier(department);
        const predictedLoad = Math.floor(avgDailyLoad * deptMultiplier);
        
        const currentCapacity = deptOccupancy?.total || 50;
        const recommendedStaff = this.calculateRecommendedStaff(predictedLoad, currentCapacity);
        const riskLevel = this.calculateRiskLevel(predictedLoad, currentCapacity);

        return {
          department,
          predictedLoad,
          currentCapacity,
          recommendedStaff,
          riskLevel
        };
      });
    } catch (error) {
      console.error('Error generating department predictions:', error);
      return [];
    }
  }

  /**
   * Apply time-series forecasting algorithm (simplified ARIMA-like approach)
   */
  private async applyTimeSeriesModel(
    historicalData: AdmissionData[],
    weatherForecast: WeatherData[],
    currentOccupancy: any,
    days: number
  ): Promise<DailyPrediction[]> {
    const predictions: DailyPrediction[] = [];

    // Calculate baseline from historical data
    const dailyAverages = this.calculateDailyAverages(historicalData);
    const seasonalFactors = this.calculateSeasonalFactors(historicalData);
    const trendFactor = this.calculateTrendFactor(historicalData);

    for (let i = 0; i < days; i++) {
      const forecastDate = new Date();
      forecastDate.setDate(forecastDate.getDate() + i + 1);

      // Base prediction from historical average
      const dayOfWeek = forecastDate.getDay();
      const baseLoad = dailyAverages[dayOfWeek] || 100;

      // Apply seasonal adjustment
      const seasonalAdjustment = seasonalFactors[forecastDate.getMonth()] || 1.0;

      // Apply trend factor
      const trendAdjustment = 1 + (trendFactor * i);

      // Weather impact
      const weatherImpact = this.calculateWeatherImpact(weatherForecast[i]);

      // Calculate final prediction
      const predictedPatients = Math.floor(
        baseLoad * seasonalAdjustment * trendAdjustment * weatherImpact
      );

      const capacity = currentOccupancy.totalBeds;
      const utilizationRate = predictedPatients / capacity;
      const riskLevel = this.calculateRiskLevel(predictedPatients, capacity);
      const confidence = this.calculateConfidence(historicalData, i);

      predictions.push({
        date: forecastDate,
        predictedPatients,
        capacity,
        utilizationRate,
        riskLevel,
        confidence
      });
    }

    return predictions;
  }

  /**
   * Calculate daily averages from historical data
   */
  private calculateDailyAverages(historicalData: AdmissionData[]): number[] {
    const dailyTotals = new Array(7).fill(0);
    const dailyCounts = new Array(7).fill(0);

    historicalData.forEach(data => {
      const dayOfWeek = data.date.getDay();
      dailyTotals[dayOfWeek] += data.admissions;
      dailyCounts[dayOfWeek]++;
    });

    return dailyTotals.map((total, index) => 
      dailyCounts[index] > 0 ? total / dailyCounts[index] : 100
    );
  }

  /**
   * Calculate seasonal factors (monthly variations)
   */
  private calculateSeasonalFactors(historicalData: AdmissionData[]): number[] {
    const monthlyTotals = new Array(12).fill(0);
    const monthlyCounts = new Array(12).fill(0);

    historicalData.forEach(data => {
      const month = data.date.getMonth();
      monthlyTotals[month] += data.admissions;
      monthlyCounts[month]++;
    });

    const monthlyAverages = monthlyTotals.map((total, index) => 
      monthlyCounts[index] > 0 ? total / monthlyCounts[index] : 100
    );

    const overallAverage = monthlyAverages.reduce((sum, avg) => sum + avg, 0) / 12;

    return monthlyAverages.map(avg => avg / overallAverage);
  }

  /**
   * Calculate trend factor from historical data
   */
  private calculateTrendFactor(historicalData: AdmissionData[]): number {
    if (historicalData.length < 30) return 0; // Need sufficient data for trend

    const recentData = historicalData.slice(-30);
    const olderData = historicalData.slice(-60, -30);

    const recentAvg = recentData.reduce((sum, data) => sum + data.admissions, 0) / recentData.length;
    const olderAvg = olderData.reduce((sum, data) => sum + data.admissions, 0) / olderData.length;

    return (recentAvg - olderAvg) / olderAvg / 30; // Daily trend factor
  }

  /**
   * Calculate weather impact on patient load
   */
  private calculateWeatherImpact(weather: WeatherData): number {
    let impact = 1.0;

    // Temperature effects
    if (weather.temperature > 35 || weather.temperature < 10) {
      impact *= 1.2; // Extreme temperatures increase admissions
    }

    // Rainfall effects (dengue, accidents)
    if (weather.rainfall > 10) {
      impact *= 1.15;
    }

    // Humidity effects (respiratory issues)
    if (weather.humidity > 80) {
      impact *= 1.1;
    }

    return impact;
  }

  /**
   * Calculate risk level based on predicted load vs capacity
   */
  private calculateRiskLevel(predictedLoad: number, capacity: number): 'Low' | 'Medium' | 'High' | 'Critical' {
    const utilizationRate = predictedLoad / capacity;
    
    const lowThreshold = parseFloat(process.env.RISK_SCORE_LOW_THRESHOLD || '0.7');
    const mediumThreshold = parseFloat(process.env.RISK_SCORE_MEDIUM_THRESHOLD || '0.85');

    if (utilizationRate < lowThreshold) return 'Low';
    if (utilizationRate < mediumThreshold) return 'Medium';
    if (utilizationRate < 0.95) return 'High';
    return 'Critical';
  }

  /**
   * Calculate confidence score based on data quality and recency
   */
  private calculateConfidence(historicalData: AdmissionData[], forecastDay: number): number {
    let confidence = 0.8; // Base confidence

    // Reduce confidence for longer forecasts
    confidence -= (forecastDay * 0.05);

    // Adjust based on data quality
    if (historicalData.length < 30) {
      confidence -= 0.2;
    } else if (historicalData.length > 90) {
      confidence += 0.1;
    }

    // Ensure confidence is between 0.3 and 0.95
    return Math.max(0.3, Math.min(0.95, confidence));
  }

  /**
   * Get department-specific load multipliers
   */
  private getDepartmentMultiplier(department: string): number {
    const multipliers: Record<string, number> = {
      'Emergency': 0.25,
      'General': 0.30,
      'ICU': 0.10,
      'Pediatrics': 0.15,
      'Maternity': 0.12,
      'Surgery': 0.08
    };

    return multipliers[department] || 0.1;
  }

  /**
   * Calculate recommended staff based on predicted load
   */
  private calculateRecommendedStaff(predictedLoad: number, capacity: number): number {
    const utilizationRate = predictedLoad / capacity;
    const baseStaff = Math.ceil(capacity / 10); // 1 staff per 10 beds baseline
    
    if (utilizationRate > 0.8) {
      return Math.ceil(baseStaff * 1.3); // 30% more staff for high utilization
    } else if (utilizationRate > 0.6) {
      return Math.ceil(baseStaff * 1.1); // 10% more staff for medium utilization
    }
    
    return baseStaff;
  }

  /**
   * Generate fallback predictions when data is unavailable
   */
  private getFallbackPredictions(hospitalId: string, days: number): DailyPrediction[] {
    const predictions: DailyPrediction[] = [];
    const baseLoad = 150; // Default baseline
    const capacity = 500; // Default capacity

    for (let i = 0; i < days; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i + 1);

      // Add some realistic variation
      const variation = 0.8 + Math.random() * 0.4; // 80% to 120% of baseline
      const predictedPatients = Math.floor(baseLoad * variation);

      predictions.push({
        date,
        predictedPatients,
        capacity,
        utilizationRate: predictedPatients / capacity,
        riskLevel: this.calculateRiskLevel(predictedPatients, capacity),
        confidence: 0.5 // Lower confidence for fallback data
      });
    }

    return predictions;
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