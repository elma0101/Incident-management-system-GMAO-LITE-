import { renderHook, act } from '@testing-library/react';
import { useWorkOrderValidation } from '../useWorkOrderValidation';
import { WorkOrderCreationData } from '../../services/workOrderValidation';
import { TimeSession, MaterialConsumption, DigitalSignature } from '../../types';
import { NetworkError } from '../../services/networkErrorHandler';

// Mock the validation and error recovery services
jest.mock('../../services/workOrderValidation', () => ({
  WorkOrderValidationService: {
    validateWorkOrderCreation: jest.fn(),
    validateTimeSession: jest.fn(),
    validateMaterialConsumption: jest.fn(),
    validateDigitalSignature: jest.fn(),
    validateCompleteWorkOrder: jest.fn()
  }
}));

jest.mock('../../services/workOrderErrorRecovery', () => ({
  WorkOrderErrorRecovery: {
    handleTimeTrackingError: jest.fn(),
    handleMaterialConsumptionError: jest.fn(),
    handleSignatureError: jest.fn(),
    handleWorkOrderError: jest.fn(),
    setupOfflineSync: jest.fn(() => () => {}) // Return cleanup function
  }
}));

describe('useWorkOrderValidation', () => {
  const mockWorkOrderData: WorkOrderCreationData = {
    taskId: 'task-123',
    technicianId: 'tech-456',
    assignedBy: 'manager-789',
    dueDate: new Date(),
    priority: 'medium',
    title: 'Test Work Order',
    description: 'Test description',
    equipment: 'EQ-001',
    location: 'Building A',
    estimatedDuration: 120
  };

  const mockTimeSession: Partial<TimeSession> = {
    workOrderId: 'wo-123',
    technicianId: 'tech-456',
    startTime: new Date(),
    endTime: new Date()
  };

  const mockMaterialConsumption: Partial<MaterialConsumption> = {
    workOrderId: 'wo-123',
    materialId: 'mat-456',
    materialName: 'Test Material',
    quantityUsed: 5,
    unit: 'pieces'
  };

  const mockDigitalSignature: Partial<DigitalSignature> = {
    workOrderId: 'wo-123',
    signatureType: 'technician_completion',
    signerName: 'John Doe',
    signerId: 'tech-456',
    signatureData: 'data:image/png;base64,test'
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('validation methods', () => {
    it('should validate work order creation successfully', async () => {
      const { WorkOrderValidationService } = require('../../services/workOrderValidation');
      WorkOrderValidationService.validateWorkOrderCreation.mockReturnValue({
        isValid: true,
        errors: [],
        warnings: []
      });

      const { result } = renderHook(() => useWorkOrderValidation());

      await act(async () => {
        const validationResult = await result.current.validateWorkOrderCreation(mockWorkOrderData);
        expect(validationResult.isValid).toBe(true);
      });

      expect(result.current.validation.hasErrors).toBe(false);
      expect(result.current.validation.hasWarnings).toBe(false);
      expect(WorkOrderValidationService.validateWorkOrderCreation).toHaveBeenCalledWith(mockWorkOrderData);
    });

    it('should handle validation errors', async () => {
      const { WorkOrderValidationService } = require('../../services/workOrderValidation');
      WorkOrderValidationService.validateWorkOrderCreation.mockReturnValue({
        isValid: false,
        errors: [{ field: 'title', message: 'Title is required', code: 'REQUIRED_FIELD' }],
        warnings: []
      });

      const { result } = renderHook(() => useWorkOrderValidation());

      await act(async () => {
        const validationResult = await result.current.validateWorkOrderCreation(mockWorkOrderData);
        expect(validationResult.isValid).toBe(false);
      });

      expect(result.current.validation.hasErrors).toBe(true);
      expect(result.current.validation.hasWarnings).toBe(false);
      expect(result.current.validation.validationResult?.errors).toHaveLength(1);
    });

    it('should handle validation warnings', async () => {
      const { WorkOrderValidationService } = require('../../services/workOrderValidation');
      WorkOrderValidationService.validateWorkOrderCreation.mockReturnValue({
        isValid: true,
        errors: [],
        warnings: [{ field: 'dueDate', message: 'Short timeframe', code: 'SHORT_TIMEFRAME' }]
      });

      const { result } = renderHook(() => useWorkOrderValidation());

      await act(async () => {
        await result.current.validateWorkOrderCreation(mockWorkOrderData);
      });

      expect(result.current.validation.hasErrors).toBe(false);
      expect(result.current.validation.hasWarnings).toBe(true);
      expect(result.current.validation.validationResult?.warnings).toHaveLength(1);
    });

    it('should validate time session', async () => {
      const { WorkOrderValidationService } = require('../../services/workOrderValidation');
      WorkOrderValidationService.validateTimeSession.mockReturnValue({
        isValid: true,
        errors: [],
        warnings: []
      });

      const { result } = renderHook(() => useWorkOrderValidation());

      await act(async () => {
        const validationResult = await result.current.validateTimeSession(mockTimeSession);
        expect(validationResult.isValid).toBe(true);
      });

      expect(WorkOrderValidationService.validateTimeSession).toHaveBeenCalledWith(mockTimeSession, []);
    });

    it('should validate material consumption', async () => {
      const { WorkOrderValidationService } = require('../../services/workOrderValidation');
      WorkOrderValidationService.validateMaterialConsumption.mockResolvedValue({
        isValid: true,
        errors: [],
        warnings: []
      });

      const { result } = renderHook(() => useWorkOrderValidation());

      await act(async () => {
        const validationResult = await result.current.validateMaterialConsumption(mockMaterialConsumption);
        expect(validationResult.isValid).toBe(true);
      });

      expect(WorkOrderValidationService.validateMaterialConsumption).toHaveBeenCalledWith(mockMaterialConsumption, undefined);
    });

    it('should validate digital signature', async () => {
      const { WorkOrderValidationService } = require('../../services/workOrderValidation');
      WorkOrderValidationService.validateDigitalSignature.mockReturnValue({
        isValid: true,
        errors: [],
        warnings: []
      });

      const { result } = renderHook(() => useWorkOrderValidation());

      await act(async () => {
        const validationResult = await result.current.validateDigitalSignature(mockDigitalSignature);
        expect(validationResult.isValid).toBe(true);
      });

      expect(WorkOrderValidationService.validateDigitalSignature).toHaveBeenCalledWith(mockDigitalSignature);
    });

    it('should handle validation exceptions', async () => {
      const { WorkOrderValidationService } = require('../../services/workOrderValidation');
      WorkOrderValidationService.validateWorkOrderCreation.mockImplementation(() => {
        throw new Error('Validation service error');
      });

      const { result } = renderHook(() => useWorkOrderValidation());

      await act(async () => {
        const validationResult = await result.current.validateWorkOrderCreation(mockWorkOrderData);
        expect(validationResult.isValid).toBe(false);
        expect(validationResult.errors[0].code).toBe('VALIDATION_ERROR');
      });

      expect(result.current.validation.hasErrors).toBe(true);
    });
  });

  describe('error handling methods', () => {
    const mockError: NetworkError = {
      name: 'NetworkError',
      message: 'Connection failed',
      code: 'NETWORK_ERROR'
    };

    it('should handle time tracking error', async () => {
      const { WorkOrderErrorRecovery } = require('../../services/workOrderErrorRecovery');
      WorkOrderErrorRecovery.handleTimeTrackingError.mockResolvedValue({
        recovered: true,
        actions: [],
        message: 'Recovered successfully'
      });

      const { result } = renderHook(() => useWorkOrderValidation());

      await act(async () => {
        const recoveryResult = await result.current.handleTimeTrackingError(
          mockError,
          mockTimeSession as TimeSession,
          'wo-123'
        );
        expect(recoveryResult.recovered).toBe(true);
      });

      expect(result.current.errorRecovery.recoveryResult?.recovered).toBe(true);
      expect(WorkOrderErrorRecovery.handleTimeTrackingError).toHaveBeenCalledWith(
        mockError,
        mockTimeSession,
        'wo-123'
      );
    });

    it('should handle material error', async () => {
      const { WorkOrderErrorRecovery } = require('../../services/workOrderErrorRecovery');
      WorkOrderErrorRecovery.handleMaterialConsumptionError.mockResolvedValue({
        recovered: false,
        actions: [{ type: 'retry', description: 'Retry operation', execute: jest.fn() }],
        message: 'Recovery actions available'
      });

      const { result } = renderHook(() => useWorkOrderValidation());

      await act(async () => {
        const recoveryResult = await result.current.handleMaterialError(
          mockError,
          mockMaterialConsumption as MaterialConsumption,
          'wo-123'
        );
        expect(recoveryResult.recovered).toBe(false);
        expect(recoveryResult.actions).toHaveLength(1);
      });

      expect(result.current.errorRecovery.availableActions).toHaveLength(1);
    });

    it('should handle signature error', async () => {
      const { WorkOrderErrorRecovery } = require('../../services/workOrderErrorRecovery');
      WorkOrderErrorRecovery.handleSignatureError.mockResolvedValue({
        recovered: false,
        actions: [],
        error: mockError,
        message: 'Signature error occurred'
      });

      const { result } = renderHook(() => useWorkOrderValidation());

      await act(async () => {
        const recoveryResult = await result.current.handleSignatureError(
          mockError,
          mockDigitalSignature as DigitalSignature,
          'wo-123'
        );
        expect(recoveryResult.recovered).toBe(false);
      });

      expect(WorkOrderErrorRecovery.handleSignatureError).toHaveBeenCalledWith(
        mockError,
        mockDigitalSignature,
        'wo-123'
      );
    });

    it('should handle work order error', async () => {
      const { WorkOrderErrorRecovery } = require('../../services/workOrderErrorRecovery');
      WorkOrderErrorRecovery.handleWorkOrderError.mockResolvedValue({
        recovered: true,
        actions: [],
        message: 'Work order recovered'
      });

      const { result } = renderHook(() => useWorkOrderValidation());

      await act(async () => {
        const recoveryResult = await result.current.handleWorkOrderError(
          mockError,
          mockWorkOrderData,
          'create'
        );
        expect(recoveryResult.recovered).toBe(true);
      });

      expect(WorkOrderErrorRecovery.handleWorkOrderError).toHaveBeenCalledWith(
        mockError,
        mockWorkOrderData,
        'create'
      );
    });

    it('should handle error recovery exceptions', async () => {
      const { WorkOrderErrorRecovery } = require('../../services/workOrderErrorRecovery');
      WorkOrderErrorRecovery.handleTimeTrackingError.mockRejectedValue(new Error('Recovery failed'));

      const { result } = renderHook(() => useWorkOrderValidation());

      await act(async () => {
        const recoveryResult = await result.current.handleTimeTrackingError(
          mockError,
          mockTimeSession as TimeSession,
          'wo-123'
        );
        expect(recoveryResult.recovered).toBe(false);
        expect(recoveryResult.message).toBe('Error recovery failed');
      });
    });
  });

  describe('recovery action execution', () => {
    it('should execute recovery action successfully', async () => {
      const mockAction = {
        type: 'retry' as const,
        description: 'Retry operation',
        execute: jest.fn().mockResolvedValue(undefined)
      };

      const { result } = renderHook(() => useWorkOrderValidation());

      await act(async () => {
        await result.current.executeRecoveryAction(mockAction);
      });

      expect(mockAction.execute).toHaveBeenCalled();
      expect(result.current.errorRecovery.recoveryResult).toBeNull();
    });

    it('should handle recovery action execution failure', async () => {
      const mockAction = {
        type: 'retry' as const,
        description: 'Retry operation',
        execute: jest.fn().mockRejectedValue(new Error('Action failed'))
      };

      const { result } = renderHook(() => useWorkOrderValidation());

      await act(async () => {
        await expect(result.current.executeRecoveryAction(mockAction)).rejects.toThrow('Action failed');
      });

      expect(result.current.errorRecovery.isRecovering).toBe(false);
    });
  });

  describe('state management', () => {
    it('should clear validation state', async () => {
      const { WorkOrderValidationService } = require('../../services/workOrderValidation');
      WorkOrderValidationService.validateWorkOrderCreation.mockReturnValue({
        isValid: false,
        errors: [{ field: 'title', message: 'Error', code: 'ERROR' }],
        warnings: []
      });

      const { result } = renderHook(() => useWorkOrderValidation());

      // Set some validation state
      await act(async () => {
        await result.current.validateWorkOrderCreation(mockWorkOrderData);
      });

      expect(result.current.validation.hasErrors).toBe(true);

      // Clear validation state
      act(() => {
        result.current.clearValidation();
      });

      expect(result.current.validation.hasErrors).toBe(false);
      expect(result.current.validation.validationResult).toBeNull();
    });

    it('should clear error recovery state', async () => {
      const { WorkOrderErrorRecovery } = require('../../services/workOrderErrorRecovery');
      WorkOrderErrorRecovery.handleTimeTrackingError.mockResolvedValue({
        recovered: false,
        actions: [{ type: 'retry', description: 'Retry', execute: jest.fn() }],
        message: 'Error occurred'
      });

      const { result } = renderHook(() => useWorkOrderValidation());

      // Set some error recovery state
      await act(async () => {
        await result.current.handleTimeTrackingError(
          { name: 'Error', message: 'Test error' },
          mockTimeSession as TimeSession,
          'wo-123'
        );
      });

      expect(result.current.errorRecovery.availableActions).toHaveLength(1);

      // Clear error recovery state
      act(() => {
        result.current.clearErrorRecovery();
      });

      expect(result.current.errorRecovery.availableActions).toHaveLength(0);
      expect(result.current.errorRecovery.recoveryResult).toBeNull();
    });

    it('should set up offline sync on mount', () => {
      const { WorkOrderErrorRecovery } = require('../../services/workOrderErrorRecovery');
      
      renderHook(() => useWorkOrderValidation());

      expect(WorkOrderErrorRecovery.setupOfflineSync).toHaveBeenCalled();
    });
  });

  describe('loading states', () => {
    it('should show validation loading state', async () => {
      const { WorkOrderValidationService } = require('../../services/workOrderValidation');
      
      // Mock a synchronous validation that sets loading state
      WorkOrderValidationService.validateWorkOrderCreation.mockImplementation(() => {
        // Return immediately but the hook should still set loading state
        return { isValid: true, errors: [], warnings: [] };
      });

      const { result } = renderHook(() => useWorkOrderValidation());

      await act(async () => {
        await result.current.validateWorkOrderCreation(mockWorkOrderData);
      });

      // After completion, loading should be false
      expect(result.current.validation.isValidating).toBe(false);
      expect(result.current.validation.validationResult?.isValid).toBe(true);
    });

    it('should show error recovery loading state', async () => {
      const { WorkOrderErrorRecovery } = require('../../services/workOrderErrorRecovery');
      
      const mockError: NetworkError = {
        name: 'NetworkError',
        message: 'Connection failed',
        code: 'NETWORK_ERROR'
      };

      // Mock a synchronous recovery that sets loading state
      WorkOrderErrorRecovery.handleTimeTrackingError.mockImplementation(() => {
        return Promise.resolve({ recovered: true, actions: [], message: 'Success' });
      });

      const { result } = renderHook(() => useWorkOrderValidation());

      await act(async () => {
        await result.current.handleTimeTrackingError(
          mockError,
          mockTimeSession as TimeSession,
          'wo-123'
        );
      });

      // After completion, loading should be false
      expect(result.current.errorRecovery.isRecovering).toBe(false);
      expect(result.current.errorRecovery.recoveryResult?.recovered).toBe(true);
    });
  });
});