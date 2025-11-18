import { 
  TroubleshootingGuide, 
  TroubleshootingStep, 
  EquipmentAnomaly, 
  MachineProps 
} from '../types';

export class TroubleshootingGuideService {
  private static instance: TroubleshootingGuideService;
  private guides: Map<string, TroubleshootingGuide> = new Map();

  static getInstance(): TroubleshootingGuideService {
    if (!TroubleshootingGuideService.instance) {
      TroubleshootingGuideService.instance = new TroubleshootingGuideService();
      TroubleshootingGuideService.instance.initializeDefaultGuides();
    }
    return TroubleshootingGuideService.instance;
  }

  private initializeDefaultGuides(): void {
    // Initialize with common troubleshooting guides
    this.createDefaultGuides();
  }

  private createDefaultGuides(): void {
    // Performance Degradation Guide
    const performanceGuide: TroubleshootingGuide = {
      id: 'perf_degradation_general',
      equipmentType: 'general',
      anomalyType: 'performance',
      title: 'General Performance Degradation',
      description: 'Step-by-step guide for diagnosing and resolving performance issues',
      symptoms: [
        'Reduced output quality',
        'Increased cycle times',
        'Higher energy consumption',
        'Unusual noises or vibrations'
      ],
      steps: [
        {
          id: 'step_1',
          title: 'Visual Inspection',
          description: 'Perform a thorough visual inspection of the equipment',
          order: 1,
          type: 'check',
          expectedResult: 'No visible damage, leaks, or wear',
          tools: ['Flashlight', 'Safety glasses'],
          safetyNotes: ['Ensure equipment is safely shut down', 'Use proper PPE'],
          nextSteps: {
            onSuccess: 'step_2',
            onFailure: 'step_damage_found'
          }
        },
        {
          id: 'step_2',
          title: 'Check Lubrication',
          description: 'Verify lubrication levels and condition',
          order: 2,
          type: 'check',
          expectedResult: 'Proper lubrication levels, clean oil',
          tools: ['Dipstick', 'Oil analysis kit'],
          safetyNotes: ['Handle lubricants safely', 'Dispose of waste properly'],
          nextSteps: {
            onSuccess: 'step_3',
            onFailure: 'step_lubrication_issue'
          }
        },
        {
          id: 'step_3',
          title: 'Calibration Check',
          description: 'Verify equipment calibration and settings',
          order: 3,
          type: 'measurement',
          expectedResult: 'All parameters within specification',
          tools: ['Calibration tools', 'Measurement devices'],
          safetyNotes: ['Follow calibration procedures', 'Record all measurements'],
          nextSteps: {
            onSuccess: 'step_4',
            onFailure: 'step_calibration_issue'
          }
        },
        {
          id: 'step_4',
          title: 'Performance Test',
          description: 'Run equipment through performance test cycle',
          order: 4,
          type: 'action',
          expectedResult: 'Performance within acceptable range',
          tools: ['Test equipment', 'Data logger'],
          safetyNotes: ['Monitor equipment during test', 'Stop if abnormal conditions occur']
        }
      ],
      estimatedTime: 120, // minutes
      difficulty: 'medium',
      requiredSkills: ['Mechanical inspection', 'Basic diagnostics'],
      requiredTools: ['Basic hand tools', 'Measurement devices', 'Safety equipment'],
      safetyWarnings: [
        'Always follow lockout/tagout procedures',
        'Wear appropriate personal protective equipment',
        'Never bypass safety systems'
      ],
      createdAt: new Date(),
      createdBy: 'system',
      version: 1
    };

    // Efficiency Anomaly Guide
    const efficiencyGuide: TroubleshootingGuide = {
      id: 'efficiency_anomaly_general',
      equipmentType: 'general',
      anomalyType: 'efficiency',
      title: 'Equipment Efficiency Issues',
      description: 'Troubleshooting guide for equipment efficiency problems',
      symptoms: [
        'Lower than expected output',
        'Increased energy consumption',
        'Longer processing times',
        'Quality issues'
      ],
      steps: [
        {
          id: 'eff_step_1',
          title: 'Baseline Measurement',
          description: 'Establish current performance baseline',
          order: 1,
          type: 'measurement',
          expectedResult: 'Accurate current performance data',
          tools: ['Performance monitoring tools', 'Data collection sheets'],
          safetyNotes: ['Ensure safe measurement conditions']
        },
        {
          id: 'eff_step_2',
          title: 'Component Inspection',
          description: 'Inspect critical components for wear or damage',
          order: 2,
          type: 'check',
          expectedResult: 'Components in good condition',
          tools: ['Inspection tools', 'Measuring devices'],
          safetyNotes: ['Follow safety procedures for component access']
        },
        {
          id: 'eff_step_3',
          title: 'Process Optimization',
          description: 'Review and optimize process parameters',
          order: 3,
          type: 'action',
          expectedResult: 'Optimized process settings',
          tools: ['Process documentation', 'Adjustment tools'],
          safetyNotes: ['Make changes incrementally', 'Monitor results carefully']
        }
      ],
      estimatedTime: 90,
      difficulty: 'medium',
      requiredSkills: ['Process knowledge', 'Performance analysis'],
      requiredTools: ['Measurement tools', 'Process adjustment tools'],
      safetyWarnings: [
        'Understand process implications before making changes',
        'Monitor equipment closely during adjustments'
      ],
      createdAt: new Date(),
      createdBy: 'system',
      version: 1
    };

    // Temperature Anomaly Guide
    const temperatureGuide: TroubleshootingGuide = {
      id: 'temperature_anomaly_general',
      equipmentType: 'general',
      anomalyType: 'temperature',
      title: 'Temperature-Related Issues',
      description: 'Troubleshooting guide for temperature anomalies',
      symptoms: [
        'Overheating',
        'Temperature fluctuations',
        'Cooling system issues',
        'Thermal alarms'
      ],
      steps: [
        {
          id: 'temp_step_1',
          title: 'Temperature Monitoring',
          description: 'Monitor temperature at key points',
          order: 1,
          type: 'measurement',
          expectedResult: 'Temperature readings within normal range',
          tools: ['Thermometers', 'Thermal imaging camera'],
          safetyNotes: ['Be aware of hot surfaces', 'Use appropriate measuring tools']
        },
        {
          id: 'temp_step_2',
          title: 'Cooling System Check',
          description: 'Inspect cooling system components',
          order: 2,
          type: 'check',
          expectedResult: 'Cooling system functioning properly',
          tools: ['Visual inspection tools', 'Flow meters'],
          safetyNotes: ['Check for leaks safely', 'Verify system pressure']
        },
        {
          id: 'temp_step_3',
          title: 'Ventilation Assessment',
          description: 'Check ventilation and airflow',
          order: 3,
          type: 'check',
          expectedResult: 'Adequate ventilation and airflow',
          tools: ['Airflow meters', 'Smoke pencils'],
          safetyNotes: ['Ensure adequate ventilation during inspection']
        }
      ],
      estimatedTime: 60,
      difficulty: 'easy',
      requiredSkills: ['Basic thermal diagnostics', 'Cooling system knowledge'],
      requiredTools: ['Temperature measurement tools', 'Basic inspection tools'],
      safetyWarnings: [
        'Be cautious around hot surfaces',
        'Ensure proper ventilation during work'
      ],
      createdAt: new Date(),
      createdBy: 'system',
      version: 1
    };

    // Store default guides
    this.guides.set(performanceGuide.id, performanceGuide);
    this.guides.set(efficiencyGuide.id, efficiencyGuide);
    this.guides.set(temperatureGuide.id, temperatureGuide);
  }

  // Guide Management Methods
  createGuide(guide: Omit<TroubleshootingGuide, 'id' | 'createdAt' | 'version'>): TroubleshootingGuide {
    const newGuide: TroubleshootingGuide = {
      ...guide,
      id: `guide_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date(),
      version: 1
    };

    this.guides.set(newGuide.id, newGuide);
    return newGuide;
  }

  updateGuide(guideId: string, updates: Partial<TroubleshootingGuide>): TroubleshootingGuide | null {
    const guide = this.guides.get(guideId);
    if (!guide) return null;

    const updatedGuide: TroubleshootingGuide = {
      ...guide,
      ...updates,
      id: guide.id, // Preserve ID
      createdAt: guide.createdAt, // Preserve creation date
      updatedAt: new Date(),
      version: guide.version + 1
    };

    this.guides.set(guideId, updatedGuide);
    return updatedGuide;
  }

  deleteGuide(guideId: string): boolean {
    return this.guides.delete(guideId);
  }

  // Query Methods
  getGuide(guideId: string): TroubleshootingGuide | null {
    return this.guides.get(guideId) || null;
  }

  getGuidesByEquipment(equipmentId: string): TroubleshootingGuide[] {
    return Array.from(this.guides.values())
      .filter(guide => guide.equipmentId === equipmentId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  getGuidesByEquipmentType(equipmentType: string): TroubleshootingGuide[] {
    return Array.from(this.guides.values())
      .filter(guide => guide.equipmentType === equipmentType || guide.equipmentType === 'general')
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  getGuidesByAnomalyType(anomalyType: string): TroubleshootingGuide[] {
    return Array.from(this.guides.values())
      .filter(guide => guide.anomalyType === anomalyType)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  searchGuides(query: string): TroubleshootingGuide[] {
    const searchTerm = query.toLowerCase();
    return Array.from(this.guides.values())
      .filter(guide => 
        guide.title.toLowerCase().includes(searchTerm) ||
        guide.description.toLowerCase().includes(searchTerm) ||
        guide.symptoms.some(symptom => symptom.toLowerCase().includes(searchTerm))
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  // Recommendation Methods
  recommendGuides(anomaly: EquipmentAnomaly, equipment?: MachineProps): TroubleshootingGuide[] {
    const recommendations: TroubleshootingGuide[] = [];

    // First, look for guides specific to the equipment
    if (equipment) {
      const equipmentGuides = this.getGuidesByEquipment(equipment.id);
      recommendations.push(...equipmentGuides);

      // Then look for guides by equipment type
      const typeGuides = this.getGuidesByEquipmentType(equipment.type);
      recommendations.push(...typeGuides);
    }

    // Look for guides by anomaly type
    const anomalyGuides = this.getGuidesByAnomalyType(anomaly.type);
    recommendations.push(...anomalyGuides);

    // Look for guides that match symptoms
    const symptomGuides = Array.from(this.guides.values())
      .filter(guide => 
        anomaly.symptoms.some(symptom => 
          guide.symptoms.some(guideSymptom => 
            guideSymptom.toLowerCase().includes(symptom.toLowerCase()) ||
            symptom.toLowerCase().includes(guideSymptom.toLowerCase())
          )
        )
      );
    recommendations.push(...symptomGuides);

    // Remove duplicates and sort by relevance
    const uniqueGuides = recommendations.filter((guide, index, self) => 
      index === self.findIndex(g => g.id === guide.id)
    );

    return uniqueGuides.sort((a, b) => {
      // Prioritize equipment-specific guides
      if (a.equipmentId && !b.equipmentId) return -1;
      if (!a.equipmentId && b.equipmentId) return 1;
      
      // Then by difficulty (easier first for quick fixes)
      const difficultyOrder = { easy: 1, medium: 2, hard: 3, expert: 4 };
      const diffDiff = difficultyOrder[a.difficulty] - difficultyOrder[b.difficulty];
      if (diffDiff !== 0) return diffDiff;
      
      // Finally by estimated time (shorter first)
      return a.estimatedTime - b.estimatedTime;
    });
  }

  // Step Management Methods
  addStep(guideId: string, step: Omit<TroubleshootingStep, 'id'>): TroubleshootingStep | null {
    const guide = this.guides.get(guideId);
    if (!guide) return null;

    const newStep: TroubleshootingStep = {
      ...step,
      id: `step_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };

    guide.steps.push(newStep);
    guide.steps.sort((a, b) => a.order - b.order);
    guide.updatedAt = new Date();
    guide.version += 1;

    this.guides.set(guideId, guide);
    return newStep;
  }

  updateStep(guideId: string, stepId: string, updates: Partial<TroubleshootingStep>): TroubleshootingStep | null {
    const guide = this.guides.get(guideId);
    if (!guide) return null;

    const stepIndex = guide.steps.findIndex(step => step.id === stepId);
    if (stepIndex === -1) return null;

    guide.steps[stepIndex] = { ...guide.steps[stepIndex], ...updates };
    guide.updatedAt = new Date();
    guide.version += 1;

    this.guides.set(guideId, guide);
    return guide.steps[stepIndex];
  }

  removeStep(guideId: string, stepId: string): boolean {
    const guide = this.guides.get(guideId);
    if (!guide) return false;

    const stepIndex = guide.steps.findIndex(step => step.id === stepId);
    if (stepIndex === -1) return false;

    guide.steps.splice(stepIndex, 1);
    guide.updatedAt = new Date();
    guide.version += 1;

    this.guides.set(guideId, guide);
    return true;
  }

  // Utility Methods
  getAllGuides(): TroubleshootingGuide[] {
    return Array.from(this.guides.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  getGuideStatistics(): {
    total: number;
    byDifficulty: Record<string, number>;
    byEquipmentType: Record<string, number>;
    byAnomalyType: Record<string, number>;
    averageSteps: number;
    averageTime: number;
  } {
    const guides = Array.from(this.guides.values());
    
    const stats = {
      total: guides.length,
      byDifficulty: {} as Record<string, number>,
      byEquipmentType: {} as Record<string, number>,
      byAnomalyType: {} as Record<string, number>,
      averageSteps: 0,
      averageTime: 0
    };

    if (guides.length === 0) return stats;

    let totalSteps = 0;
    let totalTime = 0;

    guides.forEach(guide => {
      stats.byDifficulty[guide.difficulty] = (stats.byDifficulty[guide.difficulty] || 0) + 1;
      
      if (guide.equipmentType) {
        stats.byEquipmentType[guide.equipmentType] = (stats.byEquipmentType[guide.equipmentType] || 0) + 1;
      }
      
      if (guide.anomalyType) {
        stats.byAnomalyType[guide.anomalyType] = (stats.byAnomalyType[guide.anomalyType] || 0) + 1;
      }
      
      totalSteps += guide.steps.length;
      totalTime += guide.estimatedTime;
    });

    stats.averageSteps = Math.round(totalSteps / guides.length);
    stats.averageTime = Math.round(totalTime / guides.length);

    return stats;
  }

  // Import/Export Methods
  exportGuides(): TroubleshootingGuide[] {
    return this.getAllGuides();
  }

  importGuides(guides: TroubleshootingGuide[]): { imported: number; errors: string[] } {
    const result = { imported: 0, errors: [] as string[] };

    guides.forEach((guide, index) => {
      try {
        // Validate guide structure
        if (!guide.title || !guide.description || !guide.steps || guide.steps.length === 0) {
          result.errors.push(`Guide ${index + 1}: Missing required fields`);
          return;
        }

        // Generate new ID to avoid conflicts
        const importedGuide: TroubleshootingGuide = {
          ...guide,
          id: `imported_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          createdAt: new Date(),
          version: 1
        };

        this.guides.set(importedGuide.id, importedGuide);
        result.imported++;
      } catch (error) {
        result.errors.push(`Guide ${index + 1}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    });

    return result;
  }
}

export const troubleshootingGuideService = TroubleshootingGuideService.getInstance();