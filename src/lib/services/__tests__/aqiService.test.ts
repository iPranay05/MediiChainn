// AQI Service Unit Tests
import { AQIService } from '../aqiService';
import { AQIData } from '@/types/external-apis';

global.fetch = jest.fn();

describe('AQIService', () => {
  let aqiService: AQIService;

  beforeEach(() => {
    aqiService = new AQIService();
    aqiService.clearCache();
    jest.clearAllMocks();
  });

  describe('getCurrentAQI', () => {
    it('should fetch and return current AQI data', async () => {
      const mockResponse = {
        status: 'success',
        data: {
          city: 'Delhi',
          state: 'Delhi',
          country: 'India',
          current: {
            pollution: {
              ts: '2024-01-01T12:00:00.000Z',
              aqius: 150
            }
          }
        }
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const result = await aqiService.getCurrentAQI('Delhi');

      expect(result).toEqual({
        location: 'Delhi, Delhi',
        timestamp: new Date('2024-01-01T12:00:00.000Z'),
        aqi: 150,
        category: 'Unhealthy for Sensitive Groups'
      });
    });

    it('should return cached data when available', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: 'success',
          data: {
            city: 'Mumbai',
            state: 'Maharashtra',
            country: 'India',
            current: {
              pollution: {
                ts: new Date().toISOString(),
                aqius: 75
              }
            }
          }
        })
      });

      // First call
      await aqiService.getCurrentAQI('Mumbai');
      
      // Second call - should use cache
      const result = await aqiService.getCurrentAQI('Mumbai');

      expect(fetch).toHaveBeenCalledTimes(1);
      expect(result?.aqi).toBe(75);
    });

    it('should return fallback data when API fails', async () => {
      (fetch as jest.Mock).mockRejectedValueOnce(new Error('AQI API Error'));

      const result = await aqiService.getCurrentAQI('Chennai');

      expect(result).toEqual({
        location: 'Chennai',
        timestamp: expect.any(Date),
        aqi: 75,
        category: 'Moderate'
      });
    });

    it('should handle API error status', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: 'error',
          message: 'Invalid API key'
        })
      });

      const result = await aqiService.getCurrentAQI('Bangalore');

      expect(result).toEqual({
        location: 'Bangalore',
        timestamp: expect.any(Date),
        aqi: 75,
        category: 'Moderate'
      });
    });
  });

  describe('AQI category classification', () => {
    it('should correctly classify AQI categories', () => {
      const testCases = [
        { aqi: 25, expected: 'Good' },
        { aqi: 75, expected: 'Moderate' },
        { aqi: 125, expected: 'Unhealthy for Sensitive Groups' },
        { aqi: 175, expected: 'Unhealthy' },
        { aqi: 250, expected: 'Very Unhealthy' },
        { aqi: 350, expected: 'Hazardous' }
      ];

      testCases.forEach(({ aqi, expected }) => {
        const service = new AQIService();
        const category = (service as any).getAQICategory(aqi);
        expect(category).toBe(expected);
      });
    });
  });

  describe('cache management', () => {
    it('should clear cache successfully', () => {
      aqiService.clearCache();
      // Cache should be empty after clearing
      expect(aqiService.getCacheStats().size).toBe(0);
    });
  });
});