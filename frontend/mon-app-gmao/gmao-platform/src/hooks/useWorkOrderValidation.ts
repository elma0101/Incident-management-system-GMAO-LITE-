import { useState, useCallback, useEffect } from 'react';
import { WorkOrder, TimeSession, MaterialConsumption, DigitalSignature } from '../types';
import { 
  WorkOrderValidationService, 
  ValidationResult, 
  WorkOrderCreationData 
} from '../services/workOrderValidation';
import { 
  WorkOrderErrorRecovery, 
  ErrorRecoveryResult, 
  RecoveryAction 
} from '../services/workOrderErrorRecovery';
import { NetworkError } from '../services/networkErrorHandler';

export interface ValidationState {
  isValidating: boolean;
  validationResult: ValidationResult | null;
  hasErrors: boolean;
  hasWarnings: boolean;
}

export interface ErrorRecoveryState {
  isRecovering: boolean;
  recoveryResult: ErrorRecoveryResult | null;
  availableActions: RecoveryAction[];
}

export interface UseWorkOrderValidationReturn {
  // Validation state
  validation: ValidationState;
  
  // Error recovery state
  errorRecovery: ErrorRecoveryState;
  
  // Validation methods
  validateWorkOrderCreation: (data: WorkOrderCreationData) => Promise<ValidationResult>;
  validateTimeSession: (session: Partial<TimeSession>, existingSessions?: TimeSession[]) => Promise<ValidationResult>;
  validateMaterialConsumption: (consumption: Partial<MaterialConsumption>, inventory?: any[]) => Promise<ValidationResult>;
  validateDigitalSignature: (signature: Partial<DigitalSignature>) => Promise<ValidationResult>;
  validateCompleteWorkOrder: (workOrder: Partial<WorkOrder>) => Promise<ValidationResult>;
  
  // Error handling methods
  handleTimeTrackingError: (error: NetworkError, session: TimeSession, workOrderId: string) => Promise<ErrorRecoveryResult>;
  handleMaterialError: (error: NetworkError, consumption: MaterialConsumption, workOrderId: string) => Promise<ErrorRecoveryResult>;
  handleSignatureError: (error: NetworkError, signature: DigitalSignature, workOrderId: string) => Promise<ErrorRecoveryResult>;
  handleWorkOrderError: (error: NetworkError, workOrder: Partial<WorkOrder>, operation: 'create' | 'update') => Promise<ErrorRecoveryResult>;
  
  // Recovery actions
  executeRecoveryAction: (action: RecoveryAction) => Promise<void>;
  clearValidation: () => void;
  clearErrorRecovery: () => void;
}

export function useWorkOrderValidation(): UseWorkOrderValidationReturn {
  const [validation, setValidation] = useState<ValidationState>({
    isValidating: false,
    validationResult: null,
    hasErrors: false,
    hasWarnings: false
  });

  const [errorRecovery, setErrorRecovery] = useState<ErrorRecoveryState>({
    isRecovering: false,
    recoveryResult: null,
    availableActions: []
  });

  // Set up offline sync on mount
  useEffect(() => {
    const cleanup = WorkOrderErrorRecovery.setupOfflineSync();
    return cleanup;
  }, []);

  const updateValidationState = useCallback((result: ValidationResult | null) => {
    setValidation({
      isValidating: false,
      validationResult: result,
      hasErrors: result ? result.errors.length > 0 : false,
      hasWarnings: result ? result.warnings.length > 0 : false
    });
  }, []);

  const updateErrorRecoveryState = useCallback((result: ErrorRecoveryResult | null) => {
    setErrorRecovery({
      isRecovering: false,
      recoveryResult: result,
      availableActions: result ? result.actions : []
    });
  }, []);

  // Validation methods
  const validateWorkOrderCreation = useCallback(async (data: WorkOrderCreationData): Promise<ValidationResult> => {
    setValidation(prev => ({ ...prev, isValidating: true }));
    
    try {
      const result = WorkOrderValidationService.validateWorkOrderCreation(data);
      updateValidationState(result);
      return result;
    } catch (error) {
      const errorResult: ValidationResult = {
        isValid: false,
        errors: [{
          field: 'general',
          message: 'Validation failed due to unexpected error',
          code: 'VALIDATION_ERROR'
        }],
        warnings: []
      };
      updateValidationState(errorResult);
      return errorResult;
    }
  }, [updateValidationState]);

  const validateTimeSession = useCallback(async (
    session: Partial<TimeSession>, 
    existingSessions: TimeSession[] = []
  ): Promise<ValidationResult> => {
    setValidation(prev => ({ ...prev, isValidating: true }));
    
    try {
      const result = WorkOrderValidationService.validateTimeSession(session, existingSessions);
      updateValidationState(result);
      return result;
    } catch (error) {
      const errorResult: ValidationResult = {
        isValid: false,
        errors: [{
          field: 'general',
          message: 'Time session validation failed',
          code: 'VALIDATION_ERROR'
        }],
        warnings: []
      };
      updateValidationState(errorResult);
      return errorResult;
    }
  }, [updateValidationState]);

  const validateMaterialConsumption = useCallback(async (
    consumption: Partial<MaterialConsumption>,
    inventory?: any[]
  ): Promise<ValidationResult> => {
    setValidation(prev => ({ ...prev, isValidating: true }));
    
    try {
      const result = await WorkOrderValidationService.validateMaterialConsumption(consumption, inventory);
      updateValidationState(result);
      return result;
    } catch (error) {
      const errorResult: ValidationResult = {
        isValid: false,
        errors: [{
          field: 'general',
          message: 'Material consumption validation failed',
          code: 'VALIDATION_ERROR'
        }],
        warnings: []
      };
      updateValidationState(errorResult);
      return errorResult;
    }
  }, [updateValidationState]);

  const validateDigitalSignature = useCallback(async (
    signature: Partial<DigitalSignature>
  ): Promise<ValidationResult> => {
    setValidation(prev => ({ ...prev, isValidating: true }));
    
    try {
      const result = WorkOrderValidationService.validateDigitalSignature(signature);
      updateValidationState(result);
      return result;
    } catch (error) {
      const errorResult: ValidationResult = {
        isValid: false,
        errors: [{
          field: 'general',
          message: 'Digital signature validation failed',
          code: 'VALIDATION_ERROR'
        }],
        warnings: []
      };
      updateValidationState(errorResult);
      return errorResult;
    }
  }, [updateValidationState]);

  const validateCompleteWorkOrder = useCallback(async (
    workOrder: Partial<WorkOrder>
  ): Promise<ValidationResult> => {
    setValidation(prev => ({ ...prev, isValidating: true }));
    
    try {
      const result = WorkOrderValidationService.validateCompleteWorkOrder(workOrder);
      updateValidationState(result);
      return result;
    } catch (error) {
      const errorResult: ValidationResult = {
        isValid: false,
        errors: [{
          field: 'general',
          message: 'Work order validation failed',
          code: 'VALIDATION_ERROR'
        }],
        warnings: []
      };
      updateValidationState(errorResult);
      return errorResult;
    }
  }, [updateValidationState]);

  // Error handling methods
  const handleTimeTrackingError = useCallback(async (
    error: NetworkError,
    session: TimeSession,
    workOrderId: string
  ): Promise<ErrorRecoveryResult> => {
    setErrorRecovery(prev => ({ ...prev, isRecovering: true }));
    
    try {
      const result = await WorkOrderErrorRecovery.handleTimeTrackingError(error, session, workOrderId);
      updateErrorRecoveryState(result);
      return result;
    } catch (recoveryError) {
      const errorResult: ErrorRecoveryResult = {
        recovered: false,
        actions: [],
        error: error,
        message: 'Error recovery failed'
      };
      updateErrorRecoveryState(errorResult);
      return errorResult;
    }
  }, [updateErrorRecoveryState]);

  const handleMaterialError = useCallback(async (
    error: NetworkError,
    consumption: MaterialConsumption,
    workOrderId: string
  ): Promise<ErrorRecoveryResult> => {
    setErrorRecovery(prev => ({ ...prev, isRecovering: true }));
    
    try {
      const result = await WorkOrderErrorRecovery.handleMaterialConsumptionError(error, consumption, workOrderId);
      updateErrorRecoveryState(result);
      return result;
    } catch (recoveryError) {
      const errorResult: ErrorRecoveryResult = {
        recovered: false,
        actions: [],
        error: error,
        message: 'Material error recovery failed'
      };
      updateErrorRecoveryState(errorResult);
      return errorResult;
    }
  }, [updateErrorRecoveryState]);

  const handleSignatureError = useCallback(async (
    error: NetworkError,
    signature: DigitalSignature,
    workOrderId: string
  ): Promise<ErrorRecoveryResult> => {
    setErrorRecovery(prev => ({ ...prev, isRecovering: true }));
    
    try {
      const result = await WorkOrderErrorRecovery.handleSignatureError(error, signature, workOrderId);
      updateErrorRecoveryState(result);
      return result;
    } catch (recoveryError) {
      const errorResult: ErrorRecoveryResult = {
        recovered: false,
        actions: [],
        error: error,
        message: 'Signature error recovery failed'
      };
      updateErrorRecoveryState(errorResult);
      return errorResult;
    }
  }, [updateErrorRecoveryState]);

  const handleWorkOrderError = useCallback(async (
    error: NetworkError,
    workOrder: Partial<WorkOrder>,
    operation: 'create' | 'update'
  ): Promise<ErrorRecoveryResult> => {
    setErrorRecovery(prev => ({ ...prev, isRecovering: true }));
    
    try {
      const result = await WorkOrderErrorRecovery.handleWorkOrderError(error, workOrder, operation);
      updateErrorRecoveryState(result);
      return result;
    } catch (recoveryError) {
      const errorResult: ErrorRecoveryResult = {
        recovered: false,
        actions: [],
        error: error,
        message: 'Work order error recovery failed'
      };
      updateErrorRecoveryState(errorResult);
      return errorResult;
    }
  }, [updateErrorRecoveryState]);

  // Recovery action execution
  const executeRecoveryAction = useCallback(async (action: RecoveryAction): Promise<void> => {
    setErrorRecovery(prev => ({ ...prev, isRecovering: true }));
    
    try {
      await action.execute();
      // Clear recovery state after successful execution
      setErrorRecovery({
        isRecovering: false,
        recoveryResult: null,
        availableActions: []
      });
    } catch (error) {
      setErrorRecovery(prev => ({ 
        ...prev, 
        isRecovering: false 
      }));
      throw error;
    }
  }, []);

  // Clear methods
  const clearValidation = useCallback(() => {
    setValidation({
      isValidating: false,
      validationResult: null,
      hasErrors: false,
      hasWarnings: false
    });
  }, []);

  const clearErrorRecovery = useCallback(() => {
    setErrorRecovery({
      isRecovering: false,
      recoveryResult: null,
      availableActions: []
    });
  }, []);

  return {
    validation,
    errorRecovery,
    validateWorkOrderCreation,
    validateTimeSession,
    validateMaterialConsumption,
    validateDigitalSignature,
    validateCompleteWorkOrder,
    handleTimeTrackingError,
    handleMaterialError,
    handleSignatureError,
    handleWorkOrderError,
    executeRecoveryAction,
    clearValidation,
    clearErrorRecovery
  };
}