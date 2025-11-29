// Air Quality Index API Integration Service
import { AQIData, AirVisualResponse } from '@/types/external-apis';
import { cacheService, CacheKeys, CacheTTL } from '@/lib/cache/cacheService';

export class AQIService {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.AIRVISUAL_API_KEY || '';
    this.baseUrl = 'https://api.airvisual.com/v2';
  }

  async getCurrentAQI(city: string): Promise<AQIData | null> {
    try {
      const cacheKey = CacheKeys.aqi(city);
      
      return await cacheService.getOrSet(
        cacheKey,
        async () => {
          const url = `${this.baseUrl}/nearest_city?key=${this.apiKey}&lat=28.6139&lon=77.2090`;
          const response = await fetch(url);
          
          if (!response.ok) {
            throw new Error(`AQI API error: ${response.status}`);
          }

          const data: AirVisualResponse = await response.json();
          return this.transformAQIResponse(data);
        },
        { ttl: CacheTTL.AQI }
      );
    } catch (error) {
      console.error('Error fetching AQI data:', error);
      return this.getFallbackAQIData(city);
    }
  }

  private transformAQIResponse(data: AirVisualResponse): AQIData {
    const pollution = data.data.current.pollution;
    
    return {
      location: `${data.data.city}, ${data.data.state}`,
      timestamp: new Date(pollution.ts),
      aqi: pollution.aqius,
      category: this.getAQICategory(pollution.aqius) as any
    };
  }

  private getAQICategory(aqi: number): string {
    if (aqi <= 50) return 'Good';
    if (aqi <= 100) return 'Moderate';
    if (aqi <= 150) return 'Unhealthy for Sensitive Groups';
    if (aqi <= 200) return 'Unhealthy';
    if (aqi <= 300) return 'Very Unhealthy';
    return 'Hazardous';
  }

  private getFallbackAQIData(location: string): AQIData {
    return {
      location,
      timestamp: new Date(),
      aqi: 75,
      category: 'Moderate'
    };
  }
}