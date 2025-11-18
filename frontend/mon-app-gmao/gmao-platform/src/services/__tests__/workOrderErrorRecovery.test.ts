import { WorkOrderErrorRecovery } from '../workOrderErrorRecovery';
import { NetworkError } from '../networkErrorHandler';
import { TimeSession, MaterialConsumption, DigitalSignature } from '../../types';

// Mock the NetworkErrorHandler
jest.mock('../networkErrorHandler', () => ({
  NetworkErrorHandler: {
    handleTimeTrackingOperation: jest.fn(),
    handleMaterialOperation: jest.fn(),
    handleSignatureOperation: jest.fn(),
    handleWorkOrderOperation: jest.fn(),
    createOfflineQueue: jest.fn(() => ({
      add: jest.fn(),
      process: jest.fn().mockResolvedValue([]),
      clear: jest.fn(),
      size: jest.fn().mockReturnValue(0),
      getItems: jest.fn().mockReturnValue([])
    })),
    createNetworkMonitor: jest.fn(() => ({
      isOnline: jest.fn().mockReturnValue(true),
      onStatusChange: jest.fn().mockReturnValue(() => {})
    }))
  }
}));

describe('WorkOrderErrorRecovery', () => {
  const mockTimeSession: TimeSession = {
    id: 'session-1',
    workOrderId: 'wo-123',
    technicianId: 'tech-456',
    startTime: new Date(),
    endTime: new Date(),
    pausedTime: 0,
    totalDuration: 60,
    isActive: false
  };

  const mockMaterialConsumption: MaterialConsumption = {
    id: 'consumption-1',
    workOrderId: 'wo-123',
    materialId: 'mat-456',
    materialName: 'Test Material',
    quantityUsed: 5,
    unit: 'pieces',
    warehouseId: 'wh-789',
    warehouseName: 'Main Warehouse',
    consumedAt: new Date(),
    consumedBy: 'tech-456',
    cost: 50
  };

  const mockDigitalSignature: DigitalSignature = {
    id: 'sig-1',
    workOrderId: 'wo-123',
    signatureType: 'technician_completion',
    signerName: 'John Doe',
    signerId: 'tech-456',
    signatureData: 'data:image/png;base64,test',
    timestamp: new Date()
  };

  describe('handleTimeTrackingError', () => {
    it('should handle overlapping session error', async () => {
      const error: NetworkError = {
        name: 'ValidationError',
        message: 'Session overlaps',
        code: 'OVERLAPPING_SESSION'
      };

      const result = await WorkOrderErrorRecovery.handleTimeTrackingError(
        error,
        mockTimeSession,
        'wo-123'
      );

      expect(result.recovered).toBe(false);
      expect(result.actions).toHaveLength(2);
      expect(result.actions[0].type).toBe('manual');
      expect(result.actions[1].type).toBe('rollback');
      expect(result.message).toContain('conflicts with existing session');
    });

    it('should handle network error with auto-retry', async () => {
      const error: NetworkError = {
        name: 'NetworkError',
        message: 'Connection failed',
        code: 'NETWORK_ERROR'
      };

      // Mock successful retry
      const { NetworkErrorHandler } = require('../networkErrorHandler');
      NetworkErrorHandler.handleTimeTrackingOperation.mockResolvedValueOnce({
        success: true,
        data: 'success'
      });

      const result = await WorkOrderErrorRecovery.handleTimeTrackingError(
        error,
        mockTimeSession,
        'wo-123'
      );

      expect(result.recovered).toBe(true);
      expect(result.message).toContain('saved successfully after retry');
    });

    it('should fall back to offline storage on network failure', async () => {
      const error: NetworkError = {
        name: 'NetworkError',
        message: 'Connection failed',
        code: 'NETWORK_ERROR'
      };

      // Mock failed retry
      const { NetworkErrorHandler } = require('../networkErrorHandler');
      NetworkErrorHandler.handleTimeTrackingOperation.mockRejectedValueOnce(error);

      const result = await WorkOrderErrorRecovery.handleTimeTrackingError(
        error,
        mockTimeSession,
        'wo-123'
      );

      expect(result.recovered).toBe(true);
      expect(result.message).toContain('saved offline');
    });

    it('should handle invalid time range error', async () => {
      const error: NetworkError = {
        name: 'ValidationError',
        message: 'Invalid time range',
        code: 'INVALID_TIME_RANGE'
      };

      const result = await WorkOrderErrorRecovery.handleTimeTrackingError(
        error,
        mockTimeSession,
        'wo-123'
      );

      expect(result.recovered).toBe(false);
      expect(result.actions).toHaveLength(1);
      expect(result.actions[0].type).toBe('manual');
      expect(result.message).toContain('End time must be after start time');
    });
  });

  describe('handleMaterialConsumptionError', () => {
    it('should handle insufficient inventory error', async () => {
      const error: NetworkError = {
        name: 'ValidationError',
        message: 'Not enough inventory',
        code: 'INSUFFICIENT_INVENTORY'
      };

      const result = await WorkOrderErrorRecovery.handleMaterialConsumptionError(
        error,
        mockMaterialConsumption,
        'wo-123'
      );

      expect(result.recovered).toBe(false);
      expect(result.actions).toHaveLength(3);
      expect(result.actions[0].type).toBe('manual');
      expect(result.actions[1].type).toBe('manual');
      expect(result.actions[2].type).toBe('skip');
      expect(result.message).toContain('Insufficient inventory available');
    });

    it('should handle material not found error', async () => {
      const error: NetworkError = {
        name: 'ValidationError',
        message: 'Material not found',
        code: 'MATERIAL_NOT_FOUND'
      };

      const result = await WorkOrderErrorRecovery.handleMaterialConsumptionError(
        error,
        mockMaterialConsumption,
        'wo-123'
      );

      expect(result.recovered).toBe(false);
      expect(result.actions).toHaveLength(2);
      expect(result.actions[0].type).toBe('manual');
      expect(result.actions[1].type).toBe('skip');
      expect(result.message).toContain('Material not found in inventory');
    });

    it('should handle network error with retry', async () => {
      const error: NetworkError = {
        name: 'NetworkError',
        message: 'Connection failed',
        code: 'NETWORK_ERROR'
      };

      // Mock successful retry
      const { NetworkErrorHandler } = require('../networkErrorHandler');
      NetworkErrorHandler.handleMaterialOperation.mockResolvedValueOnce({
        success: true,
        data: 'success'
      });

      const result = await WorkOrderErrorRecovery.handleMaterialConsumptionError(
        error,
        mockMaterialConsumption,
        'wo-123'
      );

      expect(result.recovered).toBe(true);
      expect(result.message).toContain('saved successfully after retry');
    });
  });

  describe('handleSignatureError', () => {
    it('should handle invalid signature format error', async () => {
      const error: NetworkError = {
        name: 'ValidationError',
        message: 'Invalid format',
        code: 'INVALID_SIGNATURE_FORMAT'
      };

      const result = await WorkOrderErrorRecovery.handleSignatureError(
        error,
        mockDigitalSignature,
        'wo-123'
      );

      expect(result.recovered).toBe(false);
      expect(result.actions).toHaveLength(1);
      expect(result.actions[0].type).toBe('manual');
      expect(result.message).toContain('capture the signature again');
    });

    it('should handle signature too large error', async () => {
      const error: NetworkError = {
        name: 'ValidationError',
        message: 'File too large',
        code: 'SIGNATURE_TOO_LARGE'
      };

      const result = await WorkOrderErrorRecovery.handleSignatureError(
        error,
        mockDigitalSignature,
        'wo-123'
      );

      expect(result.recovered).toBe(false);
      expect(result.actions).toHaveLength(2);
      expect(result.actions[0].type).toBe('manual');
      expect(result.actions[1].type).toBe('manual');
      expect(result.message).toContain('too large');
    });

    it('should handle network error with retry', async () => {
      const error: NetworkError = {
        name: 'NetworkError',
        message: 'Connection failed',
        code: 'NETWORK_ERROR'
      };

      // Mock successful retry
      const { NetworkErrorHandler } = require('../networkErrorHandler');
      NetworkErrorHandler.handleSignatureOperation.mockResolvedValueOnce({
        success: true,
        data: 'success'
      });

      const result = await WorkOrderErrorRecovery.handleSignatureError(
        error,
        mockDigitalSignature,
        'wo-123'
      );

      expect(result.recovered).toBe(true);
      expect(result.message).toContain('saved successfully after retry');
    });
  });

  describe('handleWorkOrderError', () => {
    const mockWorkOrder = {
      id: 'wo-123',
      title: 'Test Work Order',
      description: 'Test description'
    };

    it('should handle validation errors', async () => {
      const error: NetworkError = {
        name: 'ValidationError',
        message: 'Validation failed',
        code: 'VALIDATION_ERROR'
      };

      const result = await WorkOrderErrorRecovery.handleWorkOrderError(
        error,
        mockWorkOrder,
        'create'
      );

      expect(result.recovered).toBe(false);
      expect(result.actions).toHaveLength(1);
      expect(result.actions[0].type).toBe('manual');
      expect(result.message).toContain('Validation failed');
    });

    it('should handle conflict errors', async () => {
      const error: NetworkError = {
        name: 'ConflictError',
        message: 'Conflict detected',
        status: 409
      };

      const result = await WorkOrderErrorRecovery.handleWorkOrderError(
        error,
        mockWorkOrder,
        'update'
      );

      expect(result.recovered).toBe(false);
      expect(result.actions).toHaveLength(2);
      expect(result.actions[0].type).toBe('manual');
      expect(result.actions[1].type).toBe('rollback');
      expect(result.message).toContain('modified by another user');
    });

    it('should handle network error with retry', async () => {
      const error: NetworkError = {
        name: 'NetworkError',
        message: 'Connection failed',
        code: 'NETWORK_ERROR'
      };

      // Mock successful retry
      const { NetworkErrorHandler } = require('../networkErrorHandler');
      NetworkErrorHandler.handleWorkOrderOperation.mockResolvedValueOnce({
        success: true,
        data: 'success'
      });

      const result = await WorkOrderErrorRecovery.handleWorkOrderError(
        error,
        mockWorkOrder,
        'create'
      );

      expect(result.recovered).toBe(true);
      expect(result.message).toContain('completed successfully after retry');
    });
  });

  describe('processOfflineQueue', () => {
    it('should process queue when online', async () => {
      const { NetworkErrorHandler } = require('../networkErrorHandler');
      
      // Access the static properties directly
      const mockQueue = {
        process: jest.fn().mockResolvedValue([
          { id: 'op1', success: true },
          { id: 'op2', success: false, error: new Error('failed') }
        ])
      };
      const mockMonitor = {
        isOnline: jest.fn().mockReturnValue(true)
      };

      // Mock the static properties
      (WorkOrderErrorRecovery as any).offlineQueue = mockQueue;
      (WorkOrderErrorRecovery as any).networkMonitor = mockMonitor;

      await WorkOrderErrorRecovery.processOfflineQueue();

      expect(mockQueue.process).toHaveBeenCalled();
    });

    it('should not process queue when offline', async () => {
      const mockQueue = {
        process: jest.fn()
      };
      const mockMonitor = {
        isOnline: jest.fn().mockReturnValue(false)
      };

      // Mock the static properties
      (WorkOrderErrorRecovery as any).offlineQueue = mockQueue;
      (WorkOrderErrorRecovery as any).networkMonitor = mockMonitor;

      await WorkOrderErrorRecovery.processOfflineQueue();

      expect(mockQueue.process).not.toHaveBeenCalled();
    });
  });

  describe('setupOfflineSync', () => {
    it('should set up network monitoring and periodic sync', () => {
      const mockMonitor = {
        onStatusChange: jest.fn().mockReturnValue(() => {})
      };

      // Mock the static property
      (WorkOrderErrorRecovery as any).networkMonitor = mockMonitor;
      
      const cleanup = WorkOrderErrorRecovery.setupOfflineSync();

      expect(mockMonitor.onStatusChange).toHaveBeenCalled();
      expect(typeof cleanup).toBe('function');

      // Test cleanup
      cleanup();
    });
  });

  describe('Recovery Action Execution', () => {
    it('should execute rollback action', async () => {
      const error: NetworkError = {
        name: 'ValidationError',
        message: 'Session overlaps',
        code: 'OVERLAPPING_SESSION'
      };

      const result = await WorkOrderErrorRecovery.handleTimeTrackingError(
        error,
        mockTimeSession,
        'wo-123'
      );

      const rollbackAction = result.actions.find(action => action.type === 'rollback');
      expect(rollbackAction).toBeDefined();

      // Execute the rollback action
      await rollbackAction!.execute();
      
      // Verify localStorage was called (mocked in test environment)
      // This would remove the conflicting session from local state
    });

    it('should execute skip action', async () => {
      const error: NetworkError = {
        name: 'ValidationError',
        message: 'Material not found',
        code: 'MATERIAL_NOT_FOUND'
      };

      const result = await WorkOrderErrorRecovery.handleMaterialConsumptionError(
        error,
        mockMaterialConsumption,
        'wo-123'
      );

      const skipAction = result.actions.find(action => action.type === 'skip');
      expect(skipAction).toBeDefined();

      // Execute the skip action
      await skipAction!.execute();
      
      // This would remove the material consumption from pending list
    });

    it('should throw error for manual actions requiring user intervention', async () => {
      const error: NetworkError = {
        name: 'ValidationError',
        message: 'Invalid format',
        code: 'INVALID_SIGNATURE_FORMAT'
      };

      const result = await WorkOrderErrorRecovery.handleSignatureError(
        error,
        mockDigitalSignature,
        'wo-123'
      );

      const manualAction = result.actions.find(action => action.type === 'manual');
      expect(manualAction).toBeDefined();

      // Manual actions should throw errors to indicate user intervention needed
      await expect(manualAction!.execute()).rejects.toThrow('Signature recapture required');
    });
  });
});