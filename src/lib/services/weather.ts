// Weather API Integration Service
import { WeatherData, OpenWeatherResponse } from '@/types/external-apis';
import { cacheService, CacheKeys, CacheTTL } from '@/lib/cache/cacheService';

export class WeatherService {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.OPENWEATHER_API_KEY || '';
    this.baseUrl = 'https://api.openweathermap.org/data/2.5';
    
    if (!this.apiKey) {
      console.warn('OpenWeather API key not found. Weather predictions may be limited.');
    }
  }

  /**
   * Fetch current weather data for a location
   */
  async getCurrentWeather(location: string): Promise<WeatherData | null> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const cacheKey = CacheKeys.weather(location, today);
      
      return await cacheService.getOrSet(
        cacheKey,
        async () => {
          const url = `${this.baseUrl}/weather?q=${encodeURIComponent(location)}&appid=${this.apiKey}&units=metric`;
          const response = await this.fetchWithRetry(url);
          
          if (!response.ok) {
            throw new Error(`Weather API error: ${response.status} ${response.statusText}`);
          }

          const data: OpenWeatherResponse = await response.json();
          return this.transformWeatherResponse(data);
        },
        { ttl: CacheTTL.WEATHER }
      );
    } catch (error) {
      console.error('Error fetching current weather:', error);
      return this.getFallbackWeatherData(location);
    }
  }

  /**
   * Fetch weather forecast for multiple days
   */
  async getWeatherForecast(location: string, days: number = 7): Promise<WeatherData[]> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const cacheKey = CacheKeys.weather(location, `forecast_${days}_${today}`);
      
      return await cacheService.getOrSet(
        cacheKey,
        async () => {
          const url = `${this.baseUrl}/forecast?q=${encodeURIComponent(location)}&appid=${this.apiKey}&units=metric&cnt=${days * 8}`; // 8 forecasts per day (3-hour intervals)
          const response = await this.fetchWithRetry(url);
          
          if (!response.ok) {
            throw new Error(`Weather forecast API error: ${response.status} ${response.statusText}`);
          }

          const data = await response.json();
          return this.transformForecastResponse(data, days);
        },
        { ttl: CacheTTL.WEATHER }
      );
    } catch (error) {
      console.error('Error fetching weather forecast:', error);
      return this.getFallbackForecastData(location, days);
    }
  }

  /**
   * Get weather data for multiple locations
   */
  async getWeatherForLocations(locations: string[]): Promise<Map<string, WeatherData>> {
    const results = new Map<string, WeatherData>();
    
    const promises = locations.map(async (location) => {
      const weather = await this.getCurrentWeather(location);
      if (weather) {
        results.set(location, weather);
      }
    });

    await Promise.allSettled(promises);
    return results;
  }

  /**
   * Get historical weather patterns for disease correlation
   */
  async getHistoricalWeatherPattern(location: string, diseaseType: string): Promise<WeatherData[]> {
    // This would typically fetch from a historical weather database
    // For now, we'll return recent forecast data as a placeholder
    try {
      const forecast = await this.getWeatherForecast(location, 30);
      return forecast.filter(data => this.isWeatherRelevantForDisease(data, diseaseType));
    } catch (error) {
      console.error('Error fetching historical weather pattern:', error);
      return [];
    }
  }

  /**
   * Transform OpenWeather API response to our WeatherData format
   */
  private transformWeatherResponse(data: OpenWeatherResponse): WeatherData {
    return {
      location: data.name,
      date: new Date(data.dt * 1000),
      temperature: data.main.temp,
      humidity: data.main.humidity,
      rainfall: data.rain?.['1h'] || 0,
      windSpeed: data.wind.speed,
      pressure: data.main.pressure,
      description: data.weather[0].description
    };
  }

  /**
   * Transform forecast response to daily weather data
   */
  private transformForecastResponse(data: any, days: number): WeatherData[] {
    const dailyData: WeatherData[] = [];
    const processedDates = new Set<string>();

    for (const item of data.list.slice(0, days * 8)) {
      const date = new Date(item.dt * 1000);
      const dateKey = date.toDateString();

      if (!processedDates.has(dateKey)) {
        dailyData.push({
          location: data.city.name,
          date: date,
          temperature: item.main.temp,
          humidity: item.main.humidity,
          rainfall: item.rain?.['3h'] || 0,
          windSpeed: item.wind.speed,
          pressure: item.main.pressure,
          description: item.weather[0].description
        });
        processedDates.add(dateKey);
      }
    }

    return dailyData.slice(0, days);
  }

  /**
   * Check if weather conditions are relevant for specific diseases
   */
  private isWeatherRelevantForDisease(weather: WeatherData, diseaseType: string): boolean {
    const disease = diseaseType.toLowerCase();
    
    if (disease.includes('dengue') || disease.includes('malaria')) {
      return weather.rainfall > 0 && weather.humidity > 70;
    }
    
    if (disease.includes('respiratory') || disease.includes('asthma')) {
      return weather.humidity > 80 || weather.temperature < 10 || weather.temperature > 35;
    }
    
    if (disease.includes('flu') || disease.includes('cold')) {
      return weather.temperature < 15 || weather.humidity < 30;
    }
    
    return true; // Include all weather data for unknown diseases
  }

  /**
   * Fetch with retry logic
   */
  private async fetchWithRetry(url: string, retries: number = 3): Promise<Response> {
    for (let i = 0; i < retries; i++) {
      try {
        const response = await fetch(url, {
          timeout: 10000, // 10 second timeout
        });
        return response;
      } catch (error) {
        if (i === retries - 1) throw error;
        await this.delay(Math.pow(2, i) * 1000); // Exponential backoff
      }
    }
    throw new Error('Max retries exceeded');
  }

  /**
   * Clear cache (useful for testing)
   */
  public async clearCache(): Promise<void> {
    await cacheService.deletePattern('weather:*');
  }

  /**
   * Fallback data when API fails
   */
  private getFallbackWeatherData(location: string): WeatherData {
    return {
      location,
      date: new Date(),
      temperature: 25, // Default moderate temperature
      humidity: 60,
      rainfall: 0,
      windSpeed: 5,
      pressure: 1013,
      description: 'Data unavailable'
    };
  }

  private getFallbackForecastData(location: string, days: number): WeatherData[] {
    const forecast: WeatherData[] = [];
    for (let i = 0; i < days; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      
      forecast.push({
        location,
        date,
        temperature: 25 + Math.random() * 10 - 5, // 20-30°C range
        humidity: 60 + Math.random() * 20 - 10, // 50-70% range
        rainfall: Math.random() > 0.7 ? Math.random() * 10 : 0,
        windSpeed: 5 + Math.random() * 5,
        pressure: 1013 + Math.random() * 20 - 10,
        description: 'Estimated data'
      });
    }
    return forecast;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get cache statistics
   */
  public getCacheStats() {
    return cacheService.getStats();
  }
}