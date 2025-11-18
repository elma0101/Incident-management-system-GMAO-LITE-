import { troubleshootingGuideService } from '../troubleshootingGuideService';
import { TroubleshootingGuide, EquipmentAnomaly, MachineProps, EquipmentStatus, Priority } from '../../types';

describe('TroubleshootingGuideService', () => {
  const mockEquipment: MachineProps = {
    id: 'test-equipment-1',
    name: 'Test Equipment',
    code: 'TEST-001',
    type: 'Machine',
    location: 'Factory A',
    status: EquipmentStatus.OPERATIONAL,
    priority: Priority.STANDARD,
    downtime: 0,
    maintenanceTasks: 0
  };

  const mockAnomaly: EquipmentAnomaly = {
    id: 'anomaly-1',
    equipmentId: mockEquipment.id,
    type: 'efficiency',
    severity: 'medium',
    description: 'Equipment efficiency has dropped',
    detectedAt: new Date(),
    symptoms: ['Reduced output', 'Higher energy consumption'],
    possibleCauses: ['Worn components', 'Calibration issues'],
    recommendedActions: ['Inspect components', 'Check calibration'],
    status: 'active'
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createGuide', () => {
    it('should create a new troubleshooting guide', () => {
      const guideData = {
        equipmentType: 'Machine',
        anomalyType: 'efficiency',
        title: 'Test Guide',
        description: 'Test troubleshooting guide',
        symptoms: ['Test symptom'],
        steps: [
          {
            id: 'step-1',
            title: 'Test Step',
            description: 'Test step description',
            order: 1,
            type: 'check' as const
          }
        ],
        estimatedTime: 60,
        difficulty: 'medium' as const,
        requiredSkills: ['Basic diagnostics'],
        requiredTools: ['Multimeter'],
        safetyWarnings: ['Wear PPE'],
        createdBy: 'test-user'
      };

      const guide = troubleshootingGuideService.createGuide(guideData);

      expect(guide).toBeDefined();
      expect(guide.id).toBeDefined();
      expect(guide.title).toBe('Test Guide');
      expect(guide.version).toBe(1);
      expect(guide.createdAt).toBeDefined();
    });
  });

  describe('updateGuide', () => {
    it('should update an existing guide', () => {
      const guideData = {
        equipmentType: 'Machine',
        title: 'Original Guide',
        description: 'Original description',
        symptoms: ['Original symptom'],
        steps: [],
        estimatedTime: 60,
        difficulty: 'medium' as const,
        requiredSkills: [],
        requiredTools: [],
        safetyWarnings: [],
        createdBy: 'test-user'
      };

      const guide = troubleshootingGuideService.createGuide(guideData);
      
      const updates = {
        title: 'Updated Guide',
        description: 'Updated description'
      };

      const updatedGuide = troubleshootingGuideService.updateGuide(guide.id, updates);

      expect(updatedGuide).toBeDefined();
      expect(updatedGuide?.title).toBe('Updated Guide');
      expect(updatedGuide?.description).toBe('Updated description');
      expect(updatedGuide?.version).toBe(2);
      expect(updatedGuide?.updatedAt).toBeDefined();
    });

    it('should return null for non-existent guide', () => {
      const updates = { title: 'Updated Title' };
      const result = troubleshootingGuideService.updateGuide('non-existent', updates);

      expect(result).toBeNull();
    });
  });

  describe('deleteGuide', () => {
    it('should delete an existing guide', () => {
      const guideData = {
        equipmentType: 'Machine',
        title: 'Guide to Delete',
        description: 'This guide will be deleted',
        symptoms: [],
        steps: [],
        estimatedTime: 30,
        difficulty: 'easy' as const,
        requiredSkills: [],
        requiredTools: [],
        safetyWarnings: [],
        createdBy: 'test-user'
      };

      const guide = troubleshootingGuideService.createGuide(guideData);
      const deleted = troubleshootingGuideService.deleteGuide(guide.id);

      expect(deleted).toBe(true);

      const retrievedGuide = troubleshootingGuideService.getGuide(guide.id);
      expect(retrievedGuide).toBeNull();
    });

    it('should return false for non-existent guide', () => {
      const deleted = troubleshootingGuideService.deleteGuide('non-existent');
      expect(deleted).toBe(false);
    });
  });

  describe('getGuidesByEquipmentType', () => {
    it('should return guides for specific equipment type', () => {
      const machineGuideData = {
        equipmentType: 'Machine',
        title: 'Machine Guide',
        description: 'Guide for machines',
        symptoms: [],
        steps: [],
        estimatedTime: 60,
        difficulty: 'medium' as const,
        requiredSkills: [],
        requiredTools: [],
        safetyWarnings: [],
        createdBy: 'test-user'
      };

      const pumpGuideData = {
        equipmentType: 'Pump',
        title: 'Pump Guide',
        description: 'Guide for pumps',
        symptoms: [],
        steps: [],
        estimatedTime: 45,
        difficulty: 'easy' as const,
        requiredSkills: [],
        requiredTools: [],
        safetyWarnings: [],
        createdBy: 'test-user'
      };

      troubleshootingGuideService.createGuide(machineGuideData);
      troubleshootingGuideService.createGuide(pumpGuideData);

      const machineGuides = troubleshootingGuideService.getGuidesByEquipmentType('Machine');
      
      expect(machineGuides.length).toBeGreaterThan(0);
      machineGuides.forEach(guide => {
        expect(['Machine', 'general']).toContain(guide.equipmentType);
      });
    });
  });

  describe('getGuidesByAnomalyType', () => {
    it('should return guides for specific anomaly type', () => {
      const efficiencyGuideData = {
        anomalyType: 'efficiency',
        title: 'Efficiency Guide',
        description: 'Guide for efficiency issues',
        symptoms: [],
        steps: [],
        estimatedTime: 90,
        difficulty: 'medium' as const,
        requiredSkills: [],
        requiredTools: [],
        safetyWarnings: [],
        createdBy: 'test-user'
      };

      troubleshootingGuideService.createGuide(efficiencyGuideData);

      const efficiencyGuides = troubleshootingGuideService.getGuidesByAnomalyType('efficiency');
      
      expect(efficiencyGuides.length).toBeGreaterThan(0);
      efficiencyGuides.forEach(guide => {
        expect(guide.anomalyType).toBe('efficiency');
      });
    });
  });

  describe('searchGuides', () => {
    it('should find guides by title', () => {
      const guideData = {
        title: 'Unique Search Title',
        description: 'Test description',
        symptoms: [],
        steps: [],
        estimatedTime: 30,
        difficulty: 'easy' as const,
        requiredSkills: [],
        requiredTools: [],
        safetyWarnings: [],
        createdBy: 'test-user'
      };

      troubleshootingGuideService.createGuide(guideData);

      const results = troubleshootingGuideService.searchGuides('Unique Search');
      
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].title).toContain('Unique Search');
    });

    it('should find guides by description', () => {
      const guideData = {
        title: 'Test Guide',
        description: 'Unique description content',
        symptoms: [],
        steps: [],
        estimatedTime: 30,
        difficulty: 'easy' as const,
        requiredSkills: [],
        requiredTools: [],
        safetyWarnings: [],
        createdBy: 'test-user'
      };

      troubleshootingGuideService.createGuide(guideData);

      const results = troubleshootingGuideService.searchGuides('unique description');
      
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].description).toContain('Unique description');
    });

    it('should find guides by symptoms', () => {
      const guideData = {
        title: 'Test Guide',
        description: 'Test description',
        symptoms: ['Unique symptom pattern'],
        steps: [],
        estimatedTime: 30,
        difficulty: 'easy' as const,
        requiredSkills: [],
        requiredTools: [],
        safetyWarnings: [],
        createdBy: 'test-user'
      };

      troubleshootingGuideService.createGuide(guideData);

      const results = troubleshootingGuideService.searchGuides('unique symptom');
      
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].symptoms).toContain('Unique symptom pattern');
    });
  });

  describe('recommendGuides', () => {
    it('should recommend guides based on anomaly type', () => {
      const efficiencyGuideData = {
        anomalyType: 'efficiency',
        title: 'Efficiency Troubleshooting',
        description: 'Guide for efficiency problems',
        symptoms: ['Reduced output'],
        steps: [],
        estimatedTime: 60,
        difficulty: 'medium' as const,
        requiredSkills: [],
        requiredTools: [],
        safetyWarnings: [],
        createdBy: 'test-user'
      };

      troubleshootingGuideService.createGuide(efficiencyGuideData);

      const recommendations = troubleshootingGuideService.recommendGuides(mockAnomaly, mockEquipment);
      
      expect(recommendations.length).toBeGreaterThan(0);
      
      // Should include guides that match anomaly type
      const efficiencyGuides = recommendations.filter(guide => guide.anomalyType === 'efficiency');
      expect(efficiencyGuides.length).toBeGreaterThan(0);
    });

    it('should recommend guides based on equipment type', () => {
      const machineGuideData = {
        equipmentType: 'Machine',
        title: 'Machine Troubleshooting',
        description: 'General machine troubleshooting',
        symptoms: [],
        steps: [],
        estimatedTime: 45,
        difficulty: 'easy' as const,
        requiredSkills: [],
        requiredTools: [],
        safetyWarnings: [],
        createdBy: 'test-user'
      };

      troubleshootingGuideService.createGuide(machineGuideData);

      const recommendations = troubleshootingGuideService.recommendGuides(mockAnomaly, mockEquipment);
      
      expect(recommendations.length).toBeGreaterThan(0);
      
      // Should include guides that match equipment type
      const machineGuides = recommendations.filter(guide => 
        guide.equipmentType === 'Machine' || guide.equipmentType === 'general'
      );
      expect(machineGuides.length).toBeGreaterThan(0);
    });

    it('should recommend guides based on matching symptoms', () => {
      const symptomGuideData = {
        title: 'Symptom-based Guide',
        description: 'Guide based on symptoms',
        symptoms: ['Reduced output', 'Performance issues'],
        steps: [],
        estimatedTime: 30,
        difficulty: 'easy' as const,
        requiredSkills: [],
        requiredTools: [],
        safetyWarnings: [],
        createdBy: 'test-user'
      };

      troubleshootingGuideService.createGuide(symptomGuideData);

      const recommendations = troubleshootingGuideService.recommendGuides(mockAnomaly, mockEquipment);
      
      expect(recommendations.length).toBeGreaterThan(0);
      
      // Should include guides with matching symptoms
      const symptomMatches = recommendations.filter(guide => 
        guide.symptoms.some(symptom => 
          mockAnomaly.symptoms.some(anomalySymptom => 
            symptom.toLowerCase().includes(anomalySymptom.toLowerCase())
          )
        )
      );
      expect(symptomMatches.length).toBeGreaterThan(0);
    });

    it('should prioritize equipment-specific guides', () => {
      const equipmentSpecificData = {
        equipmentId: mockEquipment.id,
        title: 'Equipment-Specific Guide',
        description: 'Guide for this specific equipment',
        symptoms: [],
        steps: [],
        estimatedTime: 60,
        difficulty: 'medium' as const,
        requiredSkills: [],
        requiredTools: [],
        safetyWarnings: [],
        createdBy: 'test-user'
      };

      const generalData = {
        equipmentType: 'general',
        title: 'General Guide',
        description: 'General troubleshooting guide',
        symptoms: [],
        steps: [],
        estimatedTime: 90,
        difficulty: 'hard' as const,
        requiredSkills: [],
        requiredTools: [],
        safetyWarnings: [],
        createdBy: 'test-user'
      };

      troubleshootingGuideService.createGuide(equipmentSpecificData);
      troubleshootingGuideService.createGuide(generalData);

      const recommendations = troubleshootingGuideService.recommendGuides(mockAnomaly, mockEquipment);
      
      expect(recommendations.length).toBeGreaterThan(0);
      
      // Equipment-specific guide should come first
      const firstGuide = recommendations[0];
      expect(firstGuide.equipmentId).toBe(mockEquipment.id);
    });
  });

  describe('addStep', () => {
    it('should add a step to an existing guide', () => {
      const guideData = {
        title: 'Test Guide',
        description: 'Test description',
        symptoms: [],
        steps: [],
        estimatedTime: 30,
        difficulty: 'easy' as const,
        requiredSkills: [],
        requiredTools: [],
        safetyWarnings: [],
        createdBy: 'test-user'
      };

      const guide = troubleshootingGuideService.createGuide(guideData);

      const stepData = {
        title: 'New Step',
        description: 'New step description',
        order: 1,
        type: 'action' as const
      };

      const step = troubleshootingGuideService.addStep(guide.id, stepData);

      expect(step).toBeDefined();
      expect(step?.title).toBe('New Step');
      expect(step?.id).toBeDefined();

      const updatedGuide = troubleshootingGuideService.getGuide(guide.id);
      expect(updatedGuide?.steps).toHaveLength(1);
      expect(updatedGuide?.version).toBe(2);
    });

    it('should return null for non-existent guide', () => {
      const stepData = {
        title: 'Test Step',
        description: 'Test description',
        order: 1,
        type: 'check' as const
      };

      const step = troubleshootingGuideService.addStep('non-existent', stepData);
      expect(step).toBeNull();
    });
  });

  describe('updateStep', () => {
    it('should update an existing step', () => {
      const guideData = {
        title: 'Test Guide',
        description: 'Test description',
        symptoms: [],
        steps: [
          {
            id: 'original-step',
            title: 'Original Step',
            description: 'Original description',
            order: 1,
            type: 'check' as const
          }
        ],
        estimatedTime: 30,
        difficulty: 'easy' as const,
        requiredSkills: [],
        requiredTools: [],
        safetyWarnings: [],
        createdBy: 'test-user'
      };

      const guide = troubleshootingGuideService.createGuide(guideData);

      const updates = {
        title: 'Updated Step',
        description: 'Updated description'
      };

      const updatedStep = troubleshootingGuideService.updateStep(
        guide.id, 
        'original-step', 
        updates
      );

      expect(updatedStep).toBeDefined();
      expect(updatedStep?.title).toBe('Updated Step');
      expect(updatedStep?.description).toBe('Updated description');

      const updatedGuide = troubleshootingGuideService.getGuide(guide.id);
      expect(updatedGuide?.version).toBe(2);
    });
  });

  describe('removeStep', () => {
    it('should remove a step from a guide', () => {
      const guideData = {
        title: 'Test Guide',
        description: 'Test description',
        symptoms: [],
        steps: [
          {
            id: 'step-to-remove',
            title: 'Step to Remove',
            description: 'This step will be removed',
            order: 1,
            type: 'check' as const
          }
        ],
        estimatedTime: 30,
        difficulty: 'easy' as const,
        requiredSkills: [],
        requiredTools: [],
        safetyWarnings: [],
        createdBy: 'test-user'
      };

      const guide = troubleshootingGuideService.createGuide(guideData);

      const removed = troubleshootingGuideService.removeStep(guide.id, 'step-to-remove');

      expect(removed).toBe(true);

      const updatedGuide = troubleshootingGuideService.getGuide(guide.id);
      expect(updatedGuide?.steps).toHaveLength(0);
      expect(updatedGuide?.version).toBe(2);
    });
  });

  describe('getGuideStatistics', () => {
    it('should return correct statistics', () => {
      // Create guides with different properties
      const easyGuide = {
        title: 'Easy Guide',
        description: 'Easy troubleshooting',
        symptoms: [],
        steps: [{ id: '1', title: 'Step 1', description: 'Desc', order: 1, type: 'check' as const }],
        estimatedTime: 30,
        difficulty: 'easy' as const,
        requiredSkills: [],
        requiredTools: [],
        safetyWarnings: [],
        createdBy: 'test-user'
      };

      const hardGuide = {
        title: 'Hard Guide',
        description: 'Complex troubleshooting',
        symptoms: [],
        steps: [
          { id: '1', title: 'Step 1', description: 'Desc', order: 1, type: 'check' as const },
          { id: '2', title: 'Step 2', description: 'Desc', order: 2, type: 'action' as const }
        ],
        estimatedTime: 120,
        difficulty: 'hard' as const,
        requiredSkills: [],
        requiredTools: [],
        safetyWarnings: [],
        createdBy: 'test-user'
      };

      troubleshootingGuideService.createGuide(easyGuide);
      troubleshootingGuideService.createGuide(hardGuide);

      const stats = troubleshootingGuideService.getGuideStatistics();

      expect(stats.total).toBeGreaterThan(0);
      expect(stats.byDifficulty.easy).toBeGreaterThan(0);
      expect(stats.byDifficulty.hard).toBeGreaterThan(0);
      expect(stats.averageSteps).toBeGreaterThan(0);
      expect(stats.averageTime).toBeGreaterThan(0);
    });
  });

  describe('importGuides', () => {
    it('should import valid guides', () => {
      const guidesToImport: TroubleshootingGuide[] = [
        {
          id: 'import-1',
          title: 'Imported Guide 1',
          description: 'First imported guide',
          symptoms: ['Symptom 1'],
          steps: [
            {
              id: 'step-1',
              title: 'Step 1',
              description: 'First step',
              order: 1,
              type: 'check'
            }
          ],
          estimatedTime: 45,
          difficulty: 'medium',
          requiredSkills: ['Skill 1'],
          requiredTools: ['Tool 1'],
          safetyWarnings: ['Warning 1'],
          createdAt: new Date(),
          createdBy: 'import-user',
          version: 1
        }
      ];

      const result = troubleshootingGuideService.importGuides(guidesToImport);

      expect(result.imported).toBe(1);
      expect(result.errors).toHaveLength(0);

      const allGuides = troubleshootingGuideService.getAllGuides();
      const importedGuide = allGuides.find(guide => guide.title === 'Imported Guide 1');
      expect(importedGuide).toBeDefined();
    });

    it('should handle invalid guides', () => {
      const invalidGuides = [
        {
          // Missing required fields
          id: 'invalid-1',
          description: 'Invalid guide'
        } as TroubleshootingGuide
      ];

      const result = troubleshootingGuideService.importGuides(invalidGuides);

      expect(result.imported).toBe(0);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });
});