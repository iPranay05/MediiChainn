// Weather Service Unit Tests
import { WeatherService } from '../weather';
import { WeatherData } from '@/types/external-apis';

// Mock fetch globally
global.fetch = jest.fn();

describe('WeatherService', () => {
  let weatherService: WeatherService;

  beforeEach(() => {
    weatherService = new WeatherService();
    weatherService.clearCache();
    jest.clearAllMocks();
  });

  describe('getCurrentWeather', () => {
    it('should fetch and return current weather data', async () => {
      const mockResponse = {
        name: 'Delhi',
        dt: 1640995200,
        main: {
          temp: 25.5,
          humidity: 65,
          pressure: 1013
        },
        wind: {
          speed: 3.5
        },
        weather: [{
          description: 'clear sky'
        }],
        rain: {
          '1h': 0
        }
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const result = await weatherService.getCurrentWeather('Delhi');

      expect(result).toEqual({
        location: 'Delhi',
        date: new Date(1640995200 * 1000),
        temperature: 25.5,
        humidity: 65,
        rainfall: 0,
        windSpeed: 3.5,
        pressure: 1013,
        description: 'clear sky'
      });
    });

    it('should return cached data when available', async () => {
      const mockWeatherData: WeatherData = {
        location: 'Mumbai',
        date: new Date(),
        temperature: 28,
        humidity: 70,
        rainfall: 5,
        windSpeed: 4,
        pressure: 1010,
        description: 'light rain'
      };

      // First call - should fetch from API
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          name: 'Mumbai',
          dt: Math.floor(Date.now() / 1000),
          main: { temp: 28, humidity: 70, pressure: 1010 },
          wind: { speed: 4 },
          weather: [{ description: 'light rain' }],
          rain: { '1h': 5 }
        })
      });

      await weatherService.getCurrentWeather('Mumbai');

      // Second call - should use cache
      const result = await weatherService.getCurrentWeather('Mumbai');

      expect(fetch).toHaveBeenCalledTimes(1);
      expect(result?.location).toBe('Mumbai');
    });

    it('should return fallback data when API fails', async () => {
      (fetch as jest.Mock).mockRejectedValueOnce(new Error('API Error'));

      const result = await weatherService.getCurrentWeather('Chennai');

      expect(result).toEqual({
        location: 'Chennai',
        date: expect.any(Date),
        temperature: 25,
        humidity: 60,
        rainfall: 0,
        windSpeed: 5,
        pressure: 1013,
        description: 'Data unavailable'
      });
    });
  });

  describe('getWeatherForecast', () => {
    it('should fetch and return weather forecast', async () => {
      const mockForecastResponse = {
        city: { name: 'Bangalore' },
        list: [
          {
            dt: 1640995200,
            main: { temp: 22, humidity: 60, pressure: 1015 },
            wind: { speed: 2 },
            weather: [{ description: 'partly cloudy' }],
            rain: {}
          },
          {
            dt: 1641081600,
            main: { temp: 24, humidity: 65, pressure: 1012 },
            wind: { speed: 3 },
            weather: [{ description: 'sunny' }],
            rain: {}
          }
        ]
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockForecastResponse
      });

      const result = await weatherService.getWeatherForecast('Bangalore', 2);

      expect(result).toHaveLength(2);
      expect(result[0].location).toBe('Bangalore');
      expect(result[0].temperature).toBe(22);
    });

    it('should return fallback forecast when API fails', async () => {
      (fetch as jest.Mock).mockRejectedValueOnce(new Error('Forecast API Error'));

      const result = await weatherService.getWeatherForecast('Kolkata', 3);

      expect(result).toHaveLength(3);
      expect(result[0].location).toBe('Kolkata');
      expect(result[0].description).toBe('Estimated data');
    });
  });

  describe('getWeatherForLocations', () => {
    it('should fetch weather for multiple locations', async () => {
      const locations = ['Delhi', 'Mumbai'];
      
      (fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            name: 'Delhi',
            dt: Math.floor(Date.now() / 1000),
            main: { temp: 25, humidity: 60, pressure: 1013 },
            wind: { speed: 3 },
            weather: [{ description: 'clear' }]
          })
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            name: 'Mumbai',
            dt: Math.floor(Date.now() / 1000),
            main: { temp: 28, humidity: 75, pressure: 1010 },
            wind: { speed: 4 },
            weather: [{ description: 'humid' }]
          })
        });

      const result = await weatherService.getWeatherForLocations(locations);

      expect(result.size).toBe(2);
      expect(result.get('Delhi')?.temperature).toBe(25);
      expect(result.get('Mumbai')?.temperature).toBe(28);
    });
  });

  describe('cache management', () => {
    it('should clear cache successfully', () => {
      weatherService.clearCache();
      const stats = weatherService.getCacheStats();
      expect(stats.size).toBe(0);
    });

    it('should provide cache statistics', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          name: 'Test City',
          dt: Math.floor(Date.now() / 1000),
          main: { temp: 20, humidity: 50, pressure: 1013 },
          wind: { speed: 2 },
          weather: [{ description: 'test' }]
        })
      });

      await weatherService.getCurrentWeather('Test City');
      const stats = weatherService.getCacheStats();
      
      expect(stats.size).toBeGreaterThan(0);
      expect(stats.keys).toContain('current_Test City');
    });
  });
});