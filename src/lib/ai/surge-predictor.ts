// Types
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type CrowdDensity = 'LOW' | 'MEDIUM' | 'HIGH' | 'EXTREME';

export interface ExternalFactors {
  aqi: number; // Air Quality Index
  temperature: number; // Celsius
  humidity: number; // Percentage
  crowdDensity: CrowdDensity;
  isFestivalSeason: boolean;
  activeEpidemics: string[]; // e.g., ['Flu', 'Dengue']
  rainfall: number; // mm
}

export interface SymptomLog {
  symptom: string; // e.g., "Fever", "Cough", "Breathing Difficulty"
  severity: 'MILD' | 'MODERATE' | 'SEVERE';
  timestamp: number;
  location: string; // e.g., "Bandra", "Dadar"
}

export interface SurgePrediction {
  riskLevel: RiskLevel;
  predictedSurgeType: string; // e.g., "Respiratory", "Trauma", "Viral"
  confidenceScore: number; // 0-1
  targetDate: string;
  predictedPatientLoad: number; // Estimated count
  reasoning: string[];
}

export interface Recommendation {
  category: 'STAFFING' | 'SUPPLY' | 'ADVISORY' | 'COMMUNITY';
  action: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  targetAudience?: string; // For community alerts
}

// Mock Data Generator (for simulation)
export const getMockExternalFactors = (scenario: 'NORMAL' | 'GANESH_CHATURTHI' | 'SMOG_SPIKE' = 'NORMAL'): ExternalFactors => {
  if (scenario === 'GANESH_CHATURTHI') {
    return {
      aqi: 180,
      temperature: 34, // Hot
      humidity: 85, // Humid
      crowdDensity: 'EXTREME',
      isFestivalSeason: true,
      activeEpidemics: [],
      rainfall: 0,
    };
  }

  if (scenario === 'SMOG_SPIKE') {
    return {
      aqi: 450, // Hazardous
      temperature: 22,
      humidity: 40,
      crowdDensity: 'MEDIUM',
      isFestivalSeason: false,
      activeEpidemics: ['Respiratory Infections'],
      rainfall: 0,
    };
  }

  // Normal Day
  return {
    aqi: 80,
    temperature: 28,
    humidity: 65,
    crowdDensity: 'LOW',
    isFestivalSeason: false,
    activeEpidemics: [],
    rainfall: 0,
  };
};

// Core Logic Engine
export class SurgePredictor {

  static predict(factors: ExternalFactors, recentSymptoms: SymptomLog[] = []): SurgePrediction {
    let riskLevel: RiskLevel = 'LOW';
    let predictedSurgeType = 'General';
    let confidenceScore = 0.7;
    let predictedPatientLoad = 50; // Baseline
    const reasoning: string[] = [];

    // --- Rule 1: Crowd + Heat (Ganesh Chaturthi Scenario) ---
    if (factors.crowdDensity === 'EXTREME' && factors.temperature > 32 && factors.humidity > 70) {
      riskLevel = 'HIGH';
      predictedSurgeType = 'Dehydration & Trauma';
      confidenceScore = 0.90;
      predictedPatientLoad += 150; // Significant surge
      reasoning.push(`EXTREME CROWD + HIGH HEAT (${factors.temperature}°C) detected.`);
      reasoning.push('High risk of dehydration, heatstroke, and stampede-related injuries.');
    }

    // --- Rule 2: Pollution (Smog Scenario) ---
    if (factors.aqi > 300) {
      riskLevel = 'CRITICAL';
      predictedSurgeType = 'Respiratory Distress';
      confidenceScore = 0.95;
      predictedPatientLoad += 100;
      reasoning.push(`HAZARDOUS AIR QUALITY (AQI: ${factors.aqi}).`);
      reasoning.push('Expect surge in asthma attacks, COPD exacerbations, and pediatric respiratory cases.');
    } else if (factors.aqi > 150) {
      if (riskLevel !== 'CRITICAL') riskLevel = 'MEDIUM';
      predictedSurgeType = predictedSurgeType === 'General' ? 'Respiratory' : predictedSurgeType + ' & Respiratory';
      predictedPatientLoad += 40;
      reasoning.push(`Poor Air Quality (AQI: ${factors.aqi}) will increase OPD load.`);
    }

    // --- Rule 3: Symptom Clustering (Social Health Shield) ---
    const feverCases = recentSymptoms.filter(s => s.symptom.toLowerCase().includes('fever')).length;
    if (feverCases > 10) { // Threshold for "Outbreak"
      riskLevel = 'HIGH';
      predictedSurgeType = 'Viral Outbreak';
      predictedPatientLoad += feverCases * 3; // Multiplier effect
      reasoning.push(`CLUSTER DETECTED: ${feverCases} recent fever cases reported in this area.`);
      reasoning.push('Potential viral outbreak spreading in community.');
    }

    // --- Rule 4: Epidemics ---
    if (factors.activeEpidemics.length > 0) {
      riskLevel = 'HIGH';
      predictedSurgeType = factors.activeEpidemics.join(', ');
      predictedPatientLoad += 80;
      reasoning.push(`Active epidemic alert: ${factors.activeEpidemics.join(', ')}.`);
    }

    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 1); // Prediction for tomorrow

    return {
      riskLevel,
      predictedSurgeType,
      confidenceScore,
      targetDate: targetDate.toISOString().split('T')[0],
      predictedPatientLoad,
      reasoning,
    };
  }

  static generateRecommendations(prediction: SurgePrediction): Recommendation[] {
    const recommendations: Recommendation[] = [];

    // --- Staffing Recommendations ---
    if (prediction.predictedPatientLoad > 150) {
      recommendations.push({
        category: 'STAFFING',
        action: `Deploy 3 extra doctors and 5 nurses to Emergency/OPD for tomorrow's shift.`,
        priority: 'HIGH',
      });
    } else if (prediction.predictedPatientLoad > 100) {
      recommendations.push({
        category: 'STAFFING',
        action: 'Put 2 doctors on on-call standby.',
        priority: 'MEDIUM',
      });
    }

    // --- Supply Recommendations ---
    if (prediction.predictedSurgeType.includes('Respiratory')) {
      recommendations.push({
        category: 'SUPPLY',
        action: 'Urgent: Check Oxygen inventory and Nebulizer masks.',
        priority: 'HIGH',
      });
    }
    if (prediction.predictedSurgeType.includes('Dehydration')) {
      recommendations.push({
        category: 'SUPPLY',
        action: 'Stock up on IV Fluids (RL/NS) and ORS packets.',
        priority: 'HIGH',
      });
    }
    if (prediction.predictedSurgeType.includes('Viral')) {
      recommendations.push({
        category: 'SUPPLY',
        action: 'Ensure sufficient Paracetamol and Antipyretics stock.',
        priority: 'MEDIUM',
      });
    }

    // --- Community/Advisory Recommendations ---
    if (prediction.riskLevel === 'CRITICAL' || prediction.riskLevel === 'HIGH') {
      recommendations.push({
        category: 'COMMUNITY',
        action: `BROADCAST ALERT: "High ${prediction.predictedSurgeType} risk in your area. Stay indoors/hydrated."`,
        priority: 'HIGH',
        targetAudience: 'All Users in Zone',
      });
    }

    return recommendations;
  }

  // --- Social Health Shield Logic ---
  static calculatePersonalRisk(locationRisk: number, socialContactsSymptoms: number): number {
    // Base risk from location (0-100)
    let risk = locationRisk;

    // Add risk from social circle (Contagion effect)
    if (socialContactsSymptoms > 0) {
      risk += socialContactsSymptoms * 15; // Each sick friend increases risk significantly
    }

    return Math.min(risk, 100); // Cap at 100
  }
}
