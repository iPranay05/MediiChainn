// Recommendation Engine - Staffing, Supplies, and Resource Optimization
import { 
  ResourceRecommendation, 
  StaffRecommendation, 
  SupplyRecommendation, 
  BedAllocation,
  Priority 
} from '@/types/recommendations';
import { DailyPrediction, DepartmentPrediction } from '@/types/predictions';
import { DiseaseSpikeAlert } from '@/types/alerts';

export class RecommendationEngine {
  private cache: Map<string, any> = new Map();
  private cacheTTL: number;

  constructor() {
    this.cacheTTL = parseInt(process.env.CACHE_TTL_PREDICTIONS_HOURS || '2') * 60 * 60 * 1000;
  }

  /**
   * Calculate staffing recommendations based on predicted load
   */
  async calculateStaffingNeeds(
    predictions: DailyPrediction[],
    departmentPredictions: DepartmentPrediction[],
    currentStaffing: any
  ): Promise<StaffRecommendation[]> {
    try {
      const cacheKey = `staffing_${JSON.stringify(predictions.slice(0, 3))}_${Date.now()}`;
      const cached = this.getFromCache(cacheKey);
      
      if (cached) return cached;

      const recommendations: StaffRecommendation[] = [];

      // Calculate staffing needs for each department
      for (const deptPrediction of departmentPredictions) {
        const staffRec = await this.calculateDepartmentStaffing(
          deptPrediction,
          predictions,
          currentStaffing
        );
        recommendations.push(staffRec);
      }

      // Sort by urgency (highest additional need first)
      recommendations.sort((a, b) => b.additionalNeeded - a.additionalNeeded);

      this.setCache(cacheKey, recommendations);
      return recommendations;
    } catch (error) {
      console.error('Error calculating staffing needs:', error);
      return this.getFallbackStaffingRecommendations();
    }
  }

  /**
   * Calculate staffing for a specific department
   */
  private async calculateDepartmentStaffing(
    deptPrediction: DepartmentPrediction,
    dailyPredictions: DailyPrediction[],
    currentStaffing: any
  ): Promise<StaffRecommendation> {
    const department = deptPrediction.department;
    const predictedLoad = deptPrediction.predictedLoad;
    const capacity = deptPrediction.currentCapacity;
    
    // Calculate utilization rate
    const utilizationRate = predictedLoad / capacity;
    
    // Base staffing ratios by department
    const staffingRatios = this.getDepartmentStaffingRatios(department);
    
    // Calculate required staff based on predicted load
    const requiredDoctors = Math.ceil(predictedLoad / staffingRatios.patientsPerDoctor);
    const requiredNurses = Math.ceil(predictedLoad / staffingRatios.patientsPerNurse);
    const requiredSupport = Math.ceil(predictedLoad / staffingRatios.patientsPerSupport);
    
    // Get current staffing (with fallback)
    const currentDoctors = currentStaffing?.[department]?.doctors || this.getDefaultStaffing(department).doctors;
    const currentNurses = currentStaffing?.[department]?.nurses || this.getDefaultStaffing(department).nurses;
    const currentSupport = currentStaffing?.[department]?.support || this.getDefaultStaffing(department).support;
    
    // Calculate additional needs
    const additionalDoctors = Math.max(0, requiredDoctors - currentDoctors);
    const additionalNurses = Math.max(0, requiredNurses - currentNurses);
    const additionalSupport = Math.max(0, requiredSupport - currentSupport);
    
    // Determine shift requirements based on peak hours
    const shift = this.determineOptimalShift(dailyPredictions, department);
    
    return {
      department,
      shift,
      currentStaff: currentDoctors + currentNurses + currentSupport,
      recommendedStaff: requiredDoctors + requiredNurses + requiredSupport,
      additionalNeeded: additionalDoctors + additionalNurses + additionalSupport,
      roles: [
        {
          role: 'doctor',
          current: currentDoctors,
          recommended: requiredDoctors,
          additional: additionalDoctors
        },
        {
          role: 'nurse',
          current: currentNurses,
          recommended: requiredNurses,
          additional: additionalNurses
        },
        {
          role: 'support',
          current: currentSupport,
          recommended: requiredSupport,
          additional: additionalSupport
        }
      ]
    };
  }

  /**
   * Calculate supply recommendations based on disease spikes
   */
  async calculateSupplyNeeds(
    diseaseSpikes: DiseaseSpikeAlert[],
    predictions: DailyPrediction[],
    currentInventory?: any
  ): Promise<SupplyRecommendation[]> {
    try {
      const cacheKey = `supplies_${diseaseSpikes.length}_${predictions.length}`;
      const cached = this.getFromCache(cacheKey);
      
      if (cached) return cached;

      const recommendations: SupplyRecommendation[] = [];

      // Calculate supplies needed for each disease spike
      for (const spike of diseaseSpikes) {
        const diseaseSupplies = await this.calculateDiseaseSupplies(
          spike,
          predictions,
          currentInventory
        );
        recommendations.push(...diseaseSupplies);
      }

      // Calculate general supplies based on patient load predictions
      const generalSupplies = await this.calculateGeneralSupplies(
        predictions,
        currentInventory
      );
      recommendations.push(...generalSupplies);

      // Consolidate duplicate items
      const consolidatedRecommendations = this.consolidateSupplyRecommendations(recommendations);

      // Sort by urgency and cost
      consolidatedRecommendations.sort((a, b) => {
        const urgencyOrder = { 'Urgent': 4, 'High': 3, 'Medium': 2, 'Low': 1 };
        const urgencyDiff = urgencyOrder[b.urgency] - urgencyOrder[a.urgency];
        if (urgencyDiff !== 0) return urgencyDiff;
        return b.estimatedCost - a.estimatedCost;
      });

      this.setCache(cacheKey, consolidatedRecommendations);
      return consolidatedRecommendations;
    } catch (error) {
      console.error('Error calculating supply needs:', error);
      return this.getFallbackSupplyRecommendations();
    }
  }

  /**
   * Calculate supplies needed for specific disease
   */
  private async calculateDiseaseSupplies(
    spike: DiseaseSpikeAlert,
    predictions: DailyPrediction[],
    currentInventory?: any
  ): Promise<SupplyRecommendation[]> {
    const diseaseType = spike.diseaseType.toLowerCase();
    const predictedIncrease = spike.predictedIncrease;
    const affectedPatients = Math.ceil(
      (predictions[0]?.predictedPatients || 100) * (predictedIncrease / 100)
    );

    const supplies: SupplyRecommendation[] = [];
    const diseaseSupplyMap = this.getDiseaseSupplyMapping();

    if (diseaseSupplyMap[diseaseType]) {
      for (const supply of diseaseSupplyMap[diseaseType]) {
        const requiredQuantity = Math.ceil(affectedPatients * supply.quantityPerPatient);
        const currentStock = currentInventory?.[supply.item] || 0;
        const orderQuantity = Math.max(0, requiredQuantity - currentStock);

        if (orderQuantity > 0) {
          supplies.push({
            item: supply.item,
            currentStock,
            recommendedStock: requiredQuantity,
            orderQuantity,
            urgency: this.calculateSupplyUrgency(spike.severity, orderQuantity, currentStock),
            supplier: supply.preferredSupplier,
            estimatedCost: orderQuantity * supply.unitCost
          });
        }
      }
    }

    return supplies;
  }

  /**
   * Calculate general supplies based on patient load
   */
  private async calculateGeneralSupplies(
    predictions: DailyPrediction[],
    currentInventory?: any
  ): Promise<SupplyRecommendation[]> {
    const supplies: SupplyRecommendation[] = [];
    const avgDailyPatients = predictions.reduce((sum, p) => sum + p.predictedPatients, 0) / predictions.length;
    
    const generalSupplies = [
      { item: 'Surgical Masks', quantityPerPatient: 2, unitCost: 0.5 },
      { item: 'Disposable Gloves', quantityPerPatient: 4, unitCost: 0.2 },
      { item: 'Hand Sanitizer (500ml)', quantityPerPatient: 0.1, unitCost: 3.0 },
      { item: 'Syringes (10ml)', quantityPerPatient: 1.5, unitCost: 0.3 },
      { item: 'Gauze Pads', quantityPerPatient: 3, unitCost: 0.4 },
      { item: 'Medical Tape', quantityPerPatient: 0.5, unitCost: 1.2 }
    ];

    for (const supply of generalSupplies) {
      const weeklyNeed = Math.ceil(avgDailyPatients * supply.quantityPerPatient * 7);
      const currentStock = currentInventory?.[supply.item] || 0;
      const orderQuantity = Math.max(0, weeklyNeed - currentStock);

      if (orderQuantity > 0) {
        supplies.push({
          item: supply.item,
          currentStock,
          recommendedStock: weeklyNeed,
          orderQuantity,
          urgency: this.calculateGeneralSupplyUrgency(currentStock, weeklyNeed),
          estimatedCost: orderQuantity * supply.unitCost
        });
      }
    }

    return supplies;
  }

  /**
   * Optimize bed allocation based on predictions
   */
  async optimizeBedAllocation(
    departmentPredictions: DepartmentPrediction[],
    currentBedAllocation: any
  ): Promise<BedAllocation[]> {
    try {
      const cacheKey = `beds_${JSON.stringify(departmentPredictions)}`;
      const cached = this.getFromCache(cacheKey);
      
      if (cached) return cached;

      const allocations: BedAllocation[] = [];
      const totalBeds = Object.values(currentBedAllocation || {}).reduce((sum: number, beds: any) => sum + beds, 500);

      // Calculate optimal bed distribution
      const totalPredictedLoad = departmentPredictions.reduce((sum, dept) => sum + dept.predictedLoad, 0);
      
      for (const deptPrediction of departmentPredictions) {
        const department = deptPrediction.department;
        const predictedLoad = deptPrediction.predictedLoad;
        const currentBeds = currentBedAllocation?.[department] || this.getDefaultBedAllocation(department);
        
        // Calculate optimal bed allocation based on predicted load proportion
        const loadProportion = predictedLoad / totalPredictedLoad;
        const optimalBeds = Math.ceil(totalBeds * loadProportion);
        
        // Add buffer for high-risk departments
        const riskMultiplier = deptPrediction.riskLevel === 'Critical' ? 1.2 : 
                              deptPrediction.riskLevel === 'High' ? 1.1 : 1.0;
        const recommendedBeds = Math.ceil(optimalBeds * riskMultiplier);
        
        // Determine reallocation source if more beds are needed
        let reallocationSource: string | undefined;
        let reasoning = `Based on predicted load of ${predictedLoad} patients`;
        
        if (recommendedBeds > currentBeds) {
          reallocationSource = this.findReallocationSource(
            departmentPredictions, 
            department, 
            recommendedBeds - currentBeds
          );
          reasoning += `. Additional ${recommendedBeds - currentBeds} beds needed`;
          if (reallocationSource) {
            reasoning += ` from ${reallocationSource}`;
          }
        }

        allocations.push({
          department,
          currentBeds,
          recommendedBeds,
          reallocationSource,
          reasoning
        });
      }

      // Sort by urgency (departments needing more beds first)
      allocations.sort((a, b) => (b.recommendedBeds - b.currentBeds) - (a.recommendedBeds - a.currentBeds));

      this.setCache(cacheKey, allocations);
      return allocations;
    } catch (error) {
      console.error('Error optimizing bed allocation:', error);
      return this.getFallbackBedAllocations();
    }
  }

  /**
   * Prioritize all recommendations by urgency and impact
   */
  async prioritizeRecommendations(
    staffingRecs: StaffRecommendation[],
    supplyRecs: SupplyRecommendation[],
    bedAllocations: BedAllocation[]
  ): Promise<ResourceRecommendation[]> {
    const recommendations: ResourceRecommendation[] = [];

    // Convert staffing recommendations
    staffingRecs.forEach((staffRec, index) => {
      if (staffRec.additionalNeeded > 0) {
        recommendations.push({
          id: `staff_${index}`,
          category: 'staff',
          recommendations: [{
            action: `Add ${staffRec.additionalNeeded} staff to ${staffRec.department}`,
            quantity: staffRec.additionalNeeded,
            department: staffRec.department,
            timeframe: staffRec.shift,
            reasoning: `Predicted load requires ${staffRec.recommendedStaff} total staff`
          }],
          justification: `Department predicted to exceed capacity. Current: ${staffRec.currentStaff}, Recommended: ${staffRec.recommendedStaff}`,
          priority: this.calculateStaffingPriority(staffRec),
          estimatedCost: this.calculateStaffingCost(staffRec),
          createdAt: new Date(),
          validUntil: new Date(Date.now() + 24 * 60 * 60 * 1000)
        });
      }
    });

    // Convert supply recommendations
    const groupedSupplies = this.groupSuppliesByUrgency(supplyRecs);
    Object.entries(groupedSupplies).forEach(([urgency, supplies], index) => {
      if (supplies.length > 0) {
        recommendations.push({
          id: `supply_${urgency}_${index}`,
          category: 'supplies',
          recommendations: supplies.map(supply => ({
            action: `Order ${supply.orderQuantity} units of ${supply.item}`,
            quantity: supply.orderQuantity,
            department: 'General',
            timeframe: urgency === 'Urgent' ? 'Immediate' : '24-48 hours',
            reasoning: `Current stock: ${supply.currentStock}, Required: ${supply.recommendedStock}`
          })),
          justification: `${urgency} priority supplies needed for predicted patient load`,
          priority: urgency as Priority,
          estimatedCost: supplies.reduce((sum, supply) => sum + supply.estimatedCost, 0),
          createdAt: new Date(),
          validUntil: new Date(Date.now() + 48 * 60 * 60 * 1000)
        });
      }
    });

    // Convert bed allocation recommendations
    bedAllocations.forEach((bedAlloc, index) => {
      if (bedAlloc.recommendedBeds !== bedAlloc.currentBeds) {
        const action = bedAlloc.recommendedBeds > bedAlloc.currentBeds ? 'Increase' : 'Decrease';
        const difference = Math.abs(bedAlloc.recommendedBeds - bedAlloc.currentBeds);
        
        recommendations.push({
          id: `bed_${index}`,
          category: 'beds',
          recommendations: [{
            action: `${action} ${bedAlloc.department} beds by ${difference}`,
            quantity: difference,
            department: bedAlloc.department,
            timeframe: '2-4 hours',
            reasoning: bedAlloc.reasoning
          }],
          justification: `Optimal bed allocation based on predicted patient load`,
          priority: this.calculateBedPriority(bedAlloc),
          estimatedCost: 0, // Bed reallocation typically has no direct cost
          createdAt: new Date(),
          validUntil: new Date(Date.now() + 12 * 60 * 60 * 1000)
        });
      }
    });

    // Sort by priority and estimated impact
    recommendations.sort((a, b) => {
      const priorityOrder = { 'Urgent': 4, 'High': 3, 'Medium': 2, 'Low': 1 };
      const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
      if (priorityDiff !== 0) return priorityDiff;
      return b.estimatedCost - a.estimatedCost;
    });

    return recommendations;
  }

  // Helper methods

  private getDepartmentStaffingRatios(department: string): {
    patientsPerDoctor: number;
    patientsPerNurse: number;
    patientsPerSupport: number;
  } {
    const ratios: Record<string, any> = {
      'Emergency': { patientsPerDoctor: 8, patientsPerNurse: 4, patientsPerSupport: 12 },
      'ICU': { patientsPerDoctor: 3, patientsPerNurse: 2, patientsPerSupport: 6 },
      'General': { patientsPerDoctor: 15, patientsPerNurse: 8, patientsPerSupport: 20 },
      'Pediatrics': { patientsPerDoctor: 12, patientsPerNurse: 6, patientsPerSupport: 15 },
      'Maternity': { patientsPerDoctor: 10, patientsPerNurse: 5, patientsPerSupport: 12 },
      'Surgery': { patientsPerDoctor: 6, patientsPerNurse: 3, patientsPerSupport: 8 }
    };

    return ratios[department] || { patientsPerDoctor: 12, patientsPerNurse: 6, patientsPerSupport: 15 };
  }

  private getDefaultStaffing(department: string): { doctors: number; nurses: number; support: number } {
    const defaults: Record<string, any> = {
      'Emergency': { doctors: 4, nurses: 8, support: 3 },
      'ICU': { doctors: 6, nurses: 12, support: 4 },
      'General': { doctors: 3, nurses: 6, support: 2 },
      'Pediatrics': { doctors: 2, nurses: 4, support: 2 },
      'Maternity': { doctors: 2, nurses: 5, support: 2 },
      'Surgery': { doctors: 4, nurses: 6, support: 3 }
    };

    return defaults[department] || { doctors: 3, nurses: 6, support: 2 };
  }

  private determineOptimalShift(predictions: DailyPrediction[], department: string): string {
    // Analyze peak hours based on department type
    const peakHours: Record<string, string> = {
      'Emergency': 'Day Shift (8AM-8PM)',
      'ICU': '24/7 Coverage',
      'General': 'Day Shift (6AM-6PM)',
      'Pediatrics': 'Day Shift (8AM-6PM)',
      'Maternity': '24/7 Coverage',
      'Surgery': 'Day Shift (7AM-7PM)'
    };

    return peakHours[department] || 'Day Shift (8AM-6PM)';
  }

  private getDiseaseSupplyMapping(): Record<string, any[]> {
    return {
      'dengue': [
        { item: 'Platelet Concentrate', quantityPerPatient: 2, unitCost: 150, preferredSupplier: 'Blood Bank' },
        { item: 'IV Fluids (Normal Saline)', quantityPerPatient: 4, unitCost: 5, preferredSupplier: 'Medical Supply Co' },
        { item: 'Paracetamol 500mg', quantityPerPatient: 20, unitCost: 0.1, preferredSupplier: 'Pharma Corp' },
        { item: 'Mosquito Repellent', quantityPerPatient: 1, unitCost: 8, preferredSupplier: 'General Supply' }
      ],
      'malaria': [
        { item: 'Artemisinin Combination Therapy', quantityPerPatient: 1, unitCost: 25, preferredSupplier: 'Pharma Corp' },
        { item: 'Rapid Diagnostic Test Kits', quantityPerPatient: 2, unitCost: 3, preferredSupplier: 'Diagnostic Supply' },
        { item: 'IV Fluids', quantityPerPatient: 3, unitCost: 5, preferredSupplier: 'Medical Supply Co' }
      ],
      'respiratory': [
        { item: 'Oxygen Cylinders', quantityPerPatient: 0.5, unitCost: 200, preferredSupplier: 'Medical Gas Co' },
        { item: 'Nebulizer Masks', quantityPerPatient: 2, unitCost: 15, preferredSupplier: 'Medical Equipment' },
        { item: 'Bronchodilators', quantityPerPatient: 3, unitCost: 12, preferredSupplier: 'Pharma Corp' },
        { item: 'N95 Masks', quantityPerPatient: 5, unitCost: 2, preferredSupplier: 'Safety Supply' }
      ],
      'flu': [
        { item: 'Antiviral Medications', quantityPerPatient: 1, unitCost: 45, preferredSupplier: 'Pharma Corp' },
        { item: 'Surgical Masks', quantityPerPatient: 10, unitCost: 0.5, preferredSupplier: 'Medical Supply Co' },
        { item: 'Fever Reducers', quantityPerPatient: 15, unitCost: 0.2, preferredSupplier: 'Pharma Corp' }
      ],
      'gastroenteritis': [
        { item: 'ORS Packets', quantityPerPatient: 10, unitCost: 0.5, preferredSupplier: 'Medical Supply Co' },
        { item: 'IV Fluids (Ringer Lactate)', quantityPerPatient: 3, unitCost: 6, preferredSupplier: 'Medical Supply Co' },
        { item: 'Probiotics', quantityPerPatient: 7, unitCost: 2, preferredSupplier: 'Pharma Corp' }
      ],
      'heat_stroke': [
        { item: 'Cooling Blankets', quantityPerPatient: 1, unitCost: 80, preferredSupplier: 'Medical Equipment' },
        { item: 'IV Fluids (Cold)', quantityPerPatient: 4, unitCost: 5, preferredSupplier: 'Medical Supply Co' },
        { item: 'Electrolyte Solutions', quantityPerPatient: 5, unitCost: 3, preferredSupplier: 'Medical Supply Co' }
      ]
    };
  }

  private calculateSupplyUrgency(severity: string, orderQuantity: number, currentStock: number): Priority {
    if (severity === 'CRITICAL' || currentStock === 0) return 'Urgent';
    if (severity === 'HIGH' || currentStock < orderQuantity * 0.2) return 'High';
    if (severity === 'MEDIUM' || currentStock < orderQuantity * 0.5) return 'Medium';
    return 'Low';
  }

  private calculateGeneralSupplyUrgency(currentStock: number, weeklyNeed: number): Priority {
    const stockRatio = currentStock / weeklyNeed;
    if (stockRatio < 0.1) return 'Urgent';
    if (stockRatio < 0.3) return 'High';
    if (stockRatio < 0.6) return 'Medium';
    return 'Low';
  }

  private consolidateSupplyRecommendations(recommendations: SupplyRecommendation[]): SupplyRecommendation[] {
    const consolidated: Record<string, SupplyRecommendation> = {};

    recommendations.forEach(rec => {
      if (consolidated[rec.item]) {
        consolidated[rec.item].orderQuantity += rec.orderQuantity;
        consolidated[rec.item].recommendedStock += rec.recommendedStock;
        consolidated[rec.item].estimatedCost += rec.estimatedCost;
        // Keep the highest urgency
        const urgencyOrder = { 'Urgent': 4, 'High': 3, 'Medium': 2, 'Low': 1 };
        if (urgencyOrder[rec.urgency] > urgencyOrder[consolidated[rec.item].urgency]) {
          consolidated[rec.item].urgency = rec.urgency;
        }
      } else {
        consolidated[rec.item] = { ...rec };
      }
    });

    return Object.values(consolidated);
  }

  private findReallocationSource(
    departmentPredictions: DepartmentPrediction[],
    targetDepartment: string,
    bedsNeeded: number
  ): string | undefined {
    // Find departments with excess capacity
    const excessCapacityDepts = departmentPredictions
      .filter(dept => 
        dept.department !== targetDepartment && 
        dept.riskLevel === 'Low' &&
        dept.predictedLoad < dept.currentCapacity * 0.7
      )
      .sort((a, b) => (a.predictedLoad / a.currentCapacity) - (b.predictedLoad / b.currentCapacity));

    return excessCapacityDepts.length > 0 ? excessCapacityDepts[0].department : undefined;
  }

  private getDefaultBedAllocation(department: string): number {
    const defaults: Record<string, number> = {
      'Emergency': 50,
      'ICU': 30,
      'General': 200,
      'Pediatrics': 80,
      'Maternity': 60,
      'Surgery': 80
    };

    return defaults[department] || 50;
  }

  private calculateStaffingPriority(staffRec: StaffRecommendation): Priority {
    const additionalRatio = staffRec.additionalNeeded / staffRec.currentStaff;
    if (additionalRatio > 0.5) return 'Urgent';
    if (additionalRatio > 0.3) return 'High';
    if (additionalRatio > 0.1) return 'Medium';
    return 'Low';
  }

  private calculateStaffingCost(staffRec: StaffRecommendation): number {
    // Simplified cost calculation (daily rates)
    const dailyRates = { doctor: 500, nurse: 300, support: 200 };
    let totalCost = 0;

    staffRec.roles.forEach(role => {
      if (role.additional > 0) {
        totalCost += role.additional * dailyRates[role.role];
      }
    });

    return totalCost;
  }

  private calculateBedPriority(bedAlloc: BedAllocation): Priority {
    const bedDifference = Math.abs(bedAlloc.recommendedBeds - bedAlloc.currentBeds);
    const changeRatio = bedDifference / bedAlloc.currentBeds;
    
    if (changeRatio > 0.3) return 'High';
    if (changeRatio > 0.15) return 'Medium';
    return 'Low';
  }

  private groupSuppliesByUrgency(supplies: SupplyRecommendation[]): Record<string, SupplyRecommendation[]> {
    const grouped: Record<string, SupplyRecommendation[]> = {
      'Urgent': [],
      'High': [],
      'Medium': [],
      'Low': []
    };

    supplies.forEach(supply => {
      grouped[supply.urgency].push(supply);
    });

    return grouped;
  }

  // Fallback methods

  private getFallbackStaffingRecommendations(): StaffRecommendation[] {
    return [
      {
        department: 'Emergency',
        shift: 'Day Shift',
        currentStaff: 15,
        recommendedStaff: 18,
        additionalNeeded: 3,
        roles: [
          { role: 'doctor', current: 4, recommended: 5, additional: 1 },
          { role: 'nurse', current: 8, recommended: 10, additional: 2 },
          { role: 'support', current: 3, recommended: 3, additional: 0 }
        ]
      }
    ];
  }

  private getFallbackSupplyRecommendations(): SupplyRecommendation[] {
    return [
      {
        item: 'Surgical Masks',
        currentStock: 100,
        recommendedStock: 500,
        orderQuantity: 400,
        urgency: 'Medium',
        estimatedCost: 200
      }
    ];
  }

  private getFallbackBedAllocations(): BedAllocation[] {
    return [
      {
        department: 'Emergency',
        currentBeds: 50,
        recommendedBeds: 60,
        reasoning: 'Increased patient load predicted'
      }
    ];
  }

  // Cache management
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

  public clearCache(): void {
    this.cache.clear();
  }
}