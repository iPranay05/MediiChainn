import { NextRequest, NextResponse } from 'next/server';
import { 
  HospitalConfig, 
  ConfigUpdateRequest, 
  ConfigValidationError 
} from '@/types/hospital-config';

// Mock data - in production, this would come from database
const mockConfig: HospitalConfig = {
  hospitalId: 'hospital_1',
  name: 'Central Medical Center',
  location: {
    latitude: 40.7128,
    longitude: -74.0060,
    address: '123 Medical Plaza',
    city: 'New York',
    state: 'NY',
    zipCode: '10001'
  },
  capacity: {
    totalBeds: 500,
    departments: [
      {
        id: 'dept_1',
        name: 'Emergency',
        beds: 50,
        equipment: ['Ventilators', 'Defibrillators', 'Monitors'],
        specializations: ['Trauma', 'Critical Care']
      },
      {
        id: 'dept_2',
        name: 'ICU',
        beds: 100,
        equipment: ['Ventilators', 'ECMO', 'Dialysis'],
        specializations: ['Critical Care', 'Respiratory']
      },
      {
        id: 'dept_3',
        name: 'General Ward',
        beds: 250,
        equipment: ['Monitors', 'IV Pumps'],
        specializations: ['General Medicine']
      },
      {
        id: 'dept_4',
        name: 'Pediatrics',
        beds: 100,
        equipment: ['Pediatric Monitors', 'Incubators'],
        specializations: ['Pediatric Care', 'Neonatology']
      }
    ]
  },
  staffing: {
    departments: [
      {
        departmentId: 'dept_1',
        department: 'Emergency',
        doctors: 20,
        nurses: 50,
        support: 30,
        shifts: 3,
        shiftHours: 8
      },
      {
        departmentId: 'dept_2',
        department: 'ICU',
        doctors: 15,
        nurses: 60,
        support: 20,
        shifts: 3,
        shiftHours: 8
      },
      {
        departmentId: 'dept_3',
        department: 'General Ward',
        doctors: 30,
        nurses: 80,
        support: 40,
        shifts: 3,
        shiftHours: 8
      },
      {
        departmentId: 'dept_4',
        department: 'Pediatrics',
        doctors: 12,
        nurses: 40,
        support: 15,
        shifts: 3,
        shiftHours: 8
      }
    ]
  },
  alertThresholds: {
    patientLoadWarning: 70,
    patientLoadCritical: 85,
    diseaseSpikeThreshold: 20,
    capacityWarning: 80,
    capacityCritical: 95,
    accuracyThreshold: 70
  },
  notificationPreferences: {
    channels: ['email', 'sms'],
    departments: [],
    alertTypes: []
  },
  updatedAt: new Date(),
  updatedBy: 'admin'
};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const hospitalId = searchParams.get('hospitalId');

    if (!hospitalId) {
      return NextResponse.json(
        { error: 'Hospital ID is required' },
        { status: 400 }
      );
    }

    // In production, fetch from database
    return NextResponse.json({
      success: true,
      config: mockConfig
    });
  } catch (error) {
    console.error('Error fetching config:', error);
    return NextResponse.json(
      { error: 'Failed to fetch configuration' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: ConfigUpdateRequest = await request.json();
    const { hospitalId, updates, recalculateRiskScores } = body;

    if (!hospitalId || !updates) {
      return NextResponse.json(
        { error: 'Hospital ID and updates are required' },
        { status: 400 }
      );
    }

    // Validate configuration
    const validationErrors = validateConfig(updates);
    if (validationErrors.length > 0) {
      return NextResponse.json(
        { 
          success: false,
          validationErrors 
        },
        { status: 400 }
      );
    }

    // Merge updates with existing config
    const updatedConfig: HospitalConfig = {
      ...mockConfig,
      ...updates,
      updatedAt: new Date(),
      hospitalId
    };

    // Recalculate risk scores if requested
    let affectedPredictions = 0;
    if (recalculateRiskScores) {
      affectedPredictions = await recalculateRiskScoresForHospital(
        hospitalId,
        updatedConfig
      );
    }

    // In production, save to database
    return NextResponse.json({
      success: true,
      config: updatedConfig,
      riskScoresRecalculated: recalculateRiskScores,
      affectedPredictions
    });
  } catch (error) {
    console.error('Error updating config:', error);
    return NextResponse.json(
      { error: 'Failed to update configuration' },
      { status: 500 }
    );
  }
}

function validateConfig(config: Partial<HospitalConfig>): ConfigValidationError[] {
  const errors: ConfigValidationError[] = [];

  // Validate capacity
  if (config.capacity) {
    if (config.capacity.totalBeds <= 0) {
      errors.push({
        field: 'capacity.totalBeds',
        message: 'Total beds must be greater than 0',
        severity: 'error'
      });
    }

    const departmentBeds = config.capacity.departments?.reduce(
      (sum, dept) => sum + dept.beds,
      0
    ) || 0;

    if (departmentBeds > config.capacity.totalBeds) {
      errors.push({
        field: 'capacity.departments',
        message: 'Sum of department beds exceeds total beds',
        severity: 'error'
      });
    }
  }

  // Validate alert thresholds
  if (config.alertThresholds) {
    const thresholds = config.alertThresholds;

    if (thresholds.patientLoadWarning >= thresholds.patientLoadCritical) {
      errors.push({
        field: 'alertThresholds.patientLoadWarning',
        message: 'Warning threshold must be less than critical threshold',
        severity: 'error'
      });
    }

    if (thresholds.capacityWarning >= thresholds.capacityCritical) {
      errors.push({
        field: 'alertThresholds.capacityWarning',
        message: 'Capacity warning must be less than critical threshold',
        severity: 'error'
      });
    }

    if (thresholds.accuracyThreshold < 50 || thresholds.accuracyThreshold > 100) {
      errors.push({
        field: 'alertThresholds.accuracyThreshold',
        message: 'Accuracy threshold must be between 50% and 100%',
        severity: 'warning'
      });
    }
  }

  // Validate staffing
  if (config.staffing) {
    config.staffing.departments?.forEach((dept, index) => {
      if (dept.doctors < 0 || dept.nurses < 0 || dept.support < 0) {
        errors.push({
          field: `staffing.departments[${index}]`,
          message: `${dept.department}: Staff counts cannot be negative`,
          severity: 'error'
        });
      }

      if (dept.shifts < 1 || dept.shifts > 4) {
        errors.push({
          field: `staffing.departments[${index}].shifts`,
          message: `${dept.department}: Number of shifts must be between 1 and 4`,
          severity: 'error'
        });
      }
    });
  }

  return errors;
}

async function recalculateRiskScoresForHospital(
  hospitalId: string,
  config: HospitalConfig
): Promise<number> {
  // In production, this would:
  // 1. Fetch all active predictions for the hospital
  // 2. Recalculate risk scores based on new thresholds
  // 3. Update predictions in database
  // 4. Return count of affected predictions

  // Mock implementation
  console.log(`Recalculating risk scores for hospital ${hospitalId}`);
  console.log('New thresholds:', config.alertThresholds);

  // Simulate recalculation
  const affectedPredictions = Math.floor(Math.random() * 50) + 10;
  
  return affectedPredictions;
}
