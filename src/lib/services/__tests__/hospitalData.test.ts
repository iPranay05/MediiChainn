// Hospital Data Service Unit Tests
import { HospitalDataService } from '../hospitalData';
import { AdmissionData } from '@/types/external-apis';

describe('HospitalDataService', () => {
  let hospitalDataService: HospitalDataService;

  beforeEach(() => {
    hospitalDataService = new HospitalDataService();
    hospitalDataService.clearCache();
  });

  describe('getAdmissionHistory', () => {
    it('should return admission history for date range', async () => {
      const hospitalId = 'hospital_001';
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-07');

      const result = await hospitalDataService.getAdmissionHistory(hospitalId, startDate, endDate);

      expect(result).toBeInstanceOf(Array);
      expect(result.length).toBeGreaterThan(0);
      
      // Check that all results are within date range
      result.forEach(admission => {
        expect(admission.date).toBeInstanceOf(Date);
        expect(admission.date.getTime()).toBeGreaterThanOrEqual(startDate.getTime());
        expect(admission.date.getTime()).toBeLessThanOrEqual(endDate.getTime());
        expect(admission.hospitalId).toBe(hospitalId);
      });
    });

    it('should return cached data on subsequent calls', async () => {
      const hospitalId = 'hospital_002';
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-03');

      // First call
      const result1 = await hospitalDataService.getAdmissionHistory(hospitalId, startDate, endDate);
      
      // Second call - should return same data (cached)
      const result2 = await hospitalDataService.getAdmissionHistory(hospitalId, startDate, endDate);

      expect(result1).toEqual(result2);
    });

    it('should include all required departments', async () => {
      const hospitalId = 'hospital_003';
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-01');

      const result = await hospitalDataService.getAdmissionHistory(hospitalId, startDate, endDate);
      
      const departments = [...new Set(result.map(admission => admission.department))];
      const expectedDepartments = ['Emergency', 'ICU', 'General', 'Pediatrics', 'Maternity', 'Surgery'];
      
      expectedDepartments.forEach(dept => {
        expect(departments).toContain(dept);
      });
    });
  });

  describe('getAdmissionStatistics', () => {
    it('should calculate admission statistics correctly', async () => {
      const hospitalId = 'hospital_004';
      const days = 7;

      const result = await hospitalDataService.getAdmissionStatistics(hospitalId, days);

      expect(result).toHaveProperty('totalAdmissions');
      expect(result).toHaveProperty('averageDaily');
      expect(result).toHaveProperty('peakDay');
      expect(result).toHaveProperty('departmentBreakdown');

      expect(typeof result.totalAdmissions).toBe('number');
      expect(typeof result.averageDaily).toBe('number');
      expect(result.peakDay).toBeInstanceOf(Date);
      expect(typeof result.departmentBreakdown).toBe('object');

      // Average should be total divided by days
      expect(result.averageDaily).toBeCloseTo(result.totalAdmissions / days, 1);
    });

    it('should have department breakdown with positive values', async () => {
      const hospitalId = 'hospital_005';
      
      const result = await hospitalDataService.getAdmissionStatistics(hospitalId, 30);
      
      Object.values(result.departmentBreakdown).forEach(count => {
        expect(count).toBeGreaterThanOrEqual(0);
      });
    });
  });

  describe('getCurrentOccupancy', () => {
    it('should return current occupancy data', async () => {
      const hospitalId = 'hospital_006';

      const result = await hospitalDataService.getCurrentOccupancy(hospitalId);

      expect(result).toHaveProperty('totalBeds');
      expect(result).toHaveProperty('occupiedBeds');
      expect(result).toHaveProperty('occupancyRate');
      expect(result).toHaveProperty('departmentOccupancy');

      expect(typeof result.totalBeds).toBe('number');
      expect(typeof result.occupiedBeds).toBe('number');
      expect(typeof result.occupancyRate).toBe('number');

      // Occupancy rate should be between 0 and 1
      expect(result.occupancyRate).toBeGreaterThanOrEqual(0);
      expect(result.occupancyRate).toBeLessThanOrEqual(1);

      // Occupied beds should not exceed total beds
      expect(result.occupiedBeds).toBeLessThanOrEqual(result.totalBeds);
    });

    it('should have department occupancy data', async () => {
      const hospitalId = 'hospital_007';

      const result = await hospitalDataService.getCurrentOccupancy(hospitalId);
      
      Object.values(result.departmentOccupancy).forEach(dept => {
        expect(dept).toHaveProperty('total');
        expect(dept).toHaveProperty('occupied');
        expect(dept).toHaveProperty('rate');
        
        expect(dept.occupied).toBeLessThanOrEqual(dept.total);
        expect(dept.rate).toBeCloseTo(dept.occupied / dept.total, 2);
      });
    });
  });

  describe('getSeasonalPatterns', () => {
    it('should return seasonal admission patterns', async () => {
      const hospitalId = 'hospital_008';

      const result = await hospitalDataService.getSeasonalPatterns(hospitalId);

      expect(result).toBeInstanceOf(Array);
      
      if (result.length > 0) {
        result.forEach(pattern => {
          expect(pattern).toHaveProperty('month');
          expect(pattern).toHaveProperty('averageAdmissions');
          expect(pattern).toHaveProperty('trend');
          
          expect(typeof pattern.month).toBe('string');
          expect(typeof pattern.averageAdmissions).toBe('number');
          expect(['increasing', 'stable', 'decreasing']).toContain(pattern.trend);
        });
      }
    });
  });

  describe('cache management', () => {
    it('should clear cache successfully', () => {
      hospitalDataService.clearCache();
      // Cache clearing should not throw errors
      expect(() => hospitalDataService.clearCache()).not.toThrow();
    });
  });

  describe('data validation', () => {
    it('should return valid admission data structure', async () => {
      const hospitalId = 'hospital_009';
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-02');

      const result = await hospitalDataService.getAdmissionHistory(hospitalId, startDate, endDate);

      result.forEach(admission => {
        expect(admission).toHaveProperty('hospitalId');
        expect(admission).toHaveProperty('date');
        expect(admission).toHaveProperty('department');
        expect(admission).toHaveProperty('admissions');
        expect(admission).toHaveProperty('discharges');
        expect(admission).toHaveProperty('occupancy');
        expect(admission).toHaveProperty('averageStay');

        expect(typeof admission.admissions).toBe('number');
        expect(typeof admission.discharges).toBe('number');
        expect(typeof admission.occupancy).toBe('number');
        expect(typeof admission.averageStay).toBe('number');

        expect(admission.admissions).toBeGreaterThanOrEqual(0);
        expect(admission.discharges).toBeGreaterThanOrEqual(0);
        expect(admission.averageStay).toBeGreaterThan(0);
      });
    });
  });
});