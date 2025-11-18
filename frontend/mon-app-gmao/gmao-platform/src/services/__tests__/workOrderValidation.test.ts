import { WorkOrderValidationService, WorkOrderCreationData } from '../workOrderValidation';
import { TimeSession, MaterialConsumption, DigitalSignature, WorkOrderStatus } from '../../types';

describe('WorkOrderValidationService', () => {
  describe('validateWorkOrderCreation', () => {
    const validWorkOrderData: WorkOrderCreationData = {
      taskId: 'task-123',
      technicianId: 'tech-456',
      assignedBy: 'manager-789',
      dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
      priority: 'medium',
      title: 'Test Work Order',
      description: 'Test description',
      equipment: 'EQ-001',
      location: 'Building A',
      estimatedDuration: 120,
      instructions: 'Test instructions',
      requiredMaterials: [
        {
          materialId: 'MAT-001',
          requiredQuantity: 5,
          unit: 'pieces'
        }
      ]
    };

    it('should validate a valid work order creation', () => {
      const result = WorkOrderValidationService.validateWorkOrderCreation(validWorkOrderData);
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject work order with missing required fields', () => {
      const invalidData = {
        ...validWorkOrderData,
        taskId: '',
        technicianId: '',
        title: ''
      };

      const result = WorkOrderValidationService.validateWorkOrderCreation(invalidData);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(3);
      expect(result.errors.map(e => e.field)).toContain('taskId');
      expect(result.errors.map(e => e.field)).toContain('technicianId');
      expect(result.errors.map(e => e.field)).toContain('title');
    });

    it('should reject work order with past due date', () => {
      const invalidData = {
        ...validWorkOrderData,
        dueDate: new Date(Date.now() - 24 * 60 * 60 * 1000) // Yesterday
      };

      const result = WorkOrderValidationService.validateWorkOrderCreation(invalidData);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.code === 'INVALID_DATE')).toBe(true);
    });

    it('should warn about short timeframe', () => {
      const shortTimeframeData = {
        ...validWorkOrderData,
        dueDate: new Date(Date.now() + 60 * 60 * 1000) // 1 hour from now
      };

      const result = WorkOrderValidationService.validateWorkOrderCreation(shortTimeframeData);
      
      expect(result.isValid).toBe(true);
      expect(result.warnings.some(w => w.code === 'SHORT_TIMEFRAME')).toBe(true);
    });

    it('should reject invalid priority', () => {
      const invalidData = {
        ...validWorkOrderData,
        priority: 'invalid' as any
      };

      const result = WorkOrderValidationService.validateWorkOrderCreation(invalidData);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.code === 'INVALID_PRIORITY')).toBe(true);
    });

    it('should reject invalid duration', () => {
      const invalidData = {
        ...validWorkOrderData,
        estimatedDuration: -10
      };

      const result = WorkOrderValidationService.validateWorkOrderCreation(invalidData);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.code === 'INVALID_DURATION')).toBe(true);
    });

    it('should warn about long duration', () => {
      const longDurationData = {
        ...validWorkOrderData,
        estimatedDuration: 600 // 10 hours
      };

      const result = WorkOrderValidationService.validateWorkOrderCreation(longDurationData);
      
      expect(result.isValid).toBe(true);
      expect(result.warnings.some(w => w.code === 'LONG_DURATION')).toBe(true);
    });

    it('should validate material requirements', () => {
      const invalidMaterialData = {
        ...validWorkOrderData,
        requiredMaterials: [
          {
            materialId: '',
            requiredQuantity: -5,
            unit: ''
          }
        ]
      };

      const result = WorkOrderValidationService.validateWorkOrderCreation(invalidMaterialData);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.field.includes('requiredMaterials[0].materialId'))).toBe(true);
      expect(result.errors.some(e => e.field.includes('requiredMaterials[0].requiredQuantity'))).toBe(true);
      expect(result.errors.some(e => e.field.includes('requiredMaterials[0].unit'))).toBe(true);
    });
  });

  describe('validateTimeSession', () => {
    const validSession: Partial<TimeSession> = {
      workOrderId: 'wo-123',
      technicianId: 'tech-456',
      startTime: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
      endTime: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
      pausedTime: 0,
      totalDuration: 60,
      isActive: false
    };

    it('should validate a valid time session', () => {
      const result = WorkOrderValidationService.validateTimeSession(validSession);
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject session with missing required fields', () => {
      const invalidSession = {
        ...validSession,
        workOrderId: '',
        technicianId: ''
      };

      const result = WorkOrderValidationService.validateTimeSession(invalidSession);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.field === 'workOrderId')).toBe(true);
      expect(result.errors.some(e => e.field === 'technicianId')).toBe(true);
    });

    it('should reject future start time', () => {
      const futureSession = {
        ...validSession,
        startTime: new Date(Date.now() + 60 * 60 * 1000) // 1 hour in future
      };

      const result = WorkOrderValidationService.validateTimeSession(futureSession);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.code === 'INVALID_TIME')).toBe(true);
    });

    it('should reject end time before start time', () => {
      const invalidTimeRange = {
        ...validSession,
        startTime: new Date(Date.now() - 1 * 60 * 60 * 1000),
        endTime: new Date(Date.now() - 2 * 60 * 60 * 1000)
      };

      const result = WorkOrderValidationService.validateTimeSession(invalidTimeRange);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.code === 'INVALID_TIME_RANGE')).toBe(true);
    });

    it('should detect overlapping sessions', () => {
      const existingSessions: TimeSession[] = [
        {
          id: 'session-1',
          workOrderId: 'wo-123',
          technicianId: 'tech-456',
          startTime: new Date(Date.now() - 4 * 60 * 60 * 1000),
          endTime: new Date(Date.now() - 2 * 60 * 60 * 1000),
          pausedTime: 0,
          totalDuration: 120,
          isActive: false
        }
      ];

      const overlappingSession = {
        ...validSession,
        startTime: new Date(Date.now() - 3 * 60 * 60 * 1000), // Overlaps with existing
        endTime: new Date(Date.now() - 1 * 60 * 60 * 1000)
      };

      const result = WorkOrderValidationService.validateTimeSession(overlappingSession, existingSessions);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.code === 'OVERLAPPING_SESSION')).toBe(true);
    });

    it('should warn about old sessions', () => {
      const oldSession = {
        ...validSession,
        startTime: new Date(Date.now() - 30 * 60 * 60 * 1000) // 30 hours ago
      };

      const result = WorkOrderValidationService.validateTimeSession(oldSession);
      
      expect(result.isValid).toBe(true);
      expect(result.warnings.some(w => w.code === 'OLD_SESSION')).toBe(true);
    });

    it('should validate pause time', () => {
      const invalidPauseSession = {
        ...validSession,
        pausedTime: -10
      };

      const result = WorkOrderValidationService.validateTimeSession(invalidPauseSession);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.code === 'INVALID_PAUSE_TIME')).toBe(true);
    });
  });

  describe('validateMaterialConsumption', () => {
    const validConsumption: Partial<MaterialConsumption> = {
      workOrderId: 'wo-123',
      materialId: 'mat-456',
      materialName: 'Test Material',
      quantityUsed: 5,
      unit: 'pieces',
      warehouseId: 'wh-789',
      consumedBy: 'tech-456',
      consumedAt: new Date(),
      cost: 50
    };

    const mockInventory = [
      {
        materialId: 'mat-456',
        availableQuantity: 10,
        unit: 'pieces'
      }
    ];

    it('should validate valid material consumption', async () => {
      const result = await WorkOrderValidationService.validateMaterialConsumption(
        validConsumption,
        mockInventory
      );
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject consumption with missing required fields', async () => {
      const invalidConsumption = {
        ...validConsumption,
        materialId: '',
        quantityUsed: 0,
        unit: ''
      };

      const result = await WorkOrderValidationService.validateMaterialConsumption(invalidConsumption);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.field === 'materialId')).toBe(true);
      expect(result.errors.some(e => e.field === 'quantityUsed')).toBe(true);
      expect(result.errors.some(e => e.field === 'unit')).toBe(true);
    });

    it('should reject consumption exceeding inventory', async () => {
      const excessiveConsumption = {
        ...validConsumption,
        quantityUsed: 15 // More than available (10)
      };

      const result = await WorkOrderValidationService.validateMaterialConsumption(
        excessiveConsumption,
        mockInventory
      );
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.code === 'INSUFFICIENT_INVENTORY')).toBe(true);
    });

    it('should reject material not in inventory', async () => {
      const unknownMaterial = {
        ...validConsumption,
        materialId: 'unknown-material'
      };

      const result = await WorkOrderValidationService.validateMaterialConsumption(
        unknownMaterial,
        mockInventory
      );
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.code === 'MATERIAL_NOT_FOUND')).toBe(true);
    });

    it('should reject unit mismatch', async () => {
      const unitMismatch = {
        ...validConsumption,
        unit: 'kg' // Different from inventory unit 'pieces'
      };

      const result = await WorkOrderValidationService.validateMaterialConsumption(
        unitMismatch,
        mockInventory
      );
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.code === 'UNIT_MISMATCH')).toBe(true);
    });

    it('should warn about low inventory after consumption', async () => {
      const lowInventoryConsumption = {
        ...validConsumption,
        quantityUsed: 9.5 // Will leave 0.5, which is less than 10% of 10
      };

      const result = await WorkOrderValidationService.validateMaterialConsumption(
        lowInventoryConsumption,
        mockInventory
      );
      
      expect(result.isValid).toBe(true);
      expect(result.warnings.some(w => w.code === 'LOW_INVENTORY_WARNING')).toBe(true);
    });

    it('should warn about high cost consumption', async () => {
      const highCostConsumption = {
        ...validConsumption,
        cost: 1500 // High cost
      };

      const result = await WorkOrderValidationService.validateMaterialConsumption(
        highCostConsumption,
        mockInventory
      );
      
      expect(result.isValid).toBe(true);
      expect(result.warnings.some(w => w.code === 'HIGH_COST_WARNING')).toBe(true);
    });
  });

  describe('validateDigitalSignature', () => {
    const validSignature: Partial<DigitalSignature> = {
      workOrderId: 'wo-123',
      signatureType: 'technician_completion',
      signerName: 'John Doe',
      signerId: 'tech-456',
      signatureData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
      timestamp: new Date(),
      ipAddress: '192.168.1.1'
    };

    it('should validate valid digital signature', () => {
      const result = WorkOrderValidationService.validateDigitalSignature(validSignature);
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject signature with missing required fields', () => {
      const invalidSignature = {
        ...validSignature,
        workOrderId: '',
        signerName: '',
        signatureData: ''
      };

      const result = WorkOrderValidationService.validateDigitalSignature(invalidSignature);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.field === 'workOrderId')).toBe(true);
      expect(result.errors.some(e => e.field === 'signerName')).toBe(true);
      expect(result.errors.some(e => e.field === 'signatureData')).toBe(true);
    });

    it('should reject invalid signature type', () => {
      const invalidType = {
        ...validSignature,
        signatureType: 'invalid_type' as any
      };

      const result = WorkOrderValidationService.validateDigitalSignature(invalidType);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.code === 'INVALID_SIGNATURE_TYPE')).toBe(true);
    });

    it('should reject invalid signer name', () => {
      const invalidName = {
        ...validSignature,
        signerName: 'A' // Too short
      };

      const result = WorkOrderValidationService.validateDigitalSignature(invalidName);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.code === 'INVALID_NAME_LENGTH')).toBe(true);
    });

    it('should reject invalid signature data format', () => {
      const invalidFormat = {
        ...validSignature,
        signatureData: 'invalid-base64-data'
      };

      const result = WorkOrderValidationService.validateDigitalSignature(invalidFormat);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.code === 'INVALID_SIGNATURE_FORMAT')).toBe(true);
    });

    it('should reject invalid IP address', () => {
      const invalidIP = {
        ...validSignature,
        ipAddress: '999.999.999.999'
      };

      const result = WorkOrderValidationService.validateDigitalSignature(invalidIP);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.code === 'INVALID_IP_FORMAT')).toBe(true);
    });
  });

  describe('validateStatusTransition', () => {
    const mockWorkOrder = {
      signatures: [
        {
          id: 'sig-1',
          signatureType: 'technician_completion',
          signerName: 'John Doe'
        }
      ],
      timeTracking: [
        {
          id: 'time-1',
          isActive: false
        }
      ]
    };

    it('should allow valid status transitions', () => {
      const result = WorkOrderValidationService.validateStatusTransition(
        WorkOrderStatus.ASSIGNED,
        WorkOrderStatus.IN_PROGRESS,
        mockWorkOrder
      );
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject invalid status transitions', () => {
      const result = WorkOrderValidationService.validateStatusTransition(
        WorkOrderStatus.VERIFIED,
        WorkOrderStatus.ASSIGNED,
        mockWorkOrder
      );
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.code === 'INVALID_STATUS_TRANSITION')).toBe(true);
    });

    it('should require signature for completion', () => {
      const workOrderWithoutSignature = {
        ...mockWorkOrder,
        signatures: []
      };

      const result = WorkOrderValidationService.validateStatusTransition(
        WorkOrderStatus.IN_PROGRESS,
        WorkOrderStatus.COMPLETED,
        workOrderWithoutSignature
      );
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.code === 'MISSING_SIGNATURE')).toBe(true);
    });

    it('should reject completion with active time session', () => {
      const workOrderWithActiveSession = {
        ...mockWorkOrder,
        timeTracking: [
          {
            id: 'time-1',
            isActive: true
          }
        ]
      };

      const result = WorkOrderValidationService.validateStatusTransition(
        WorkOrderStatus.IN_PROGRESS,
        WorkOrderStatus.COMPLETED,
        workOrderWithActiveSession
      );
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.code === 'ACTIVE_TIME_SESSION')).toBe(true);
    });
  });
});