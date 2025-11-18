import { WorkOrder, TimeSession, MaterialConsumption, DigitalSignature } from '../types';
import { NetworkErrorHandler, NetworkError } from './networkErrorHandler';
import { WorkOrderValidationService, ValidationResult } from './workOrderValidation';

export interface RecoveryAction {
  type: 'retry' | 'rollback' | 'manual' | 'skip';
  description: string;
  execute: () => Promise<void>;
}

export interface ErrorRecoveryResult {
  recovered: boolean;
  actions: RecoveryAction[];
  error?: NetworkError;
  message: string;
}

export class WorkOrderErrorRecovery {
  private static offlineQueue = NetworkErrorHandler.createOfflineQueue();
  private static networkMonitor = NetworkErrorHandler.createNetworkMonitor();

  /**
   * Handles time tracking session errors with recovery options
   */
  static async handleTimeTrackingError(
    error: NetworkError,
    session: TimeSession,
    workOrderId: string
  ): Promise<ErrorRecoveryResult> {
    const actions: RecoveryAction[] = [];

    // Validation errors - provide correction actions
    if (error.code === 'OVERLAPPING_SESSION') {
      actions.push({
        type: 'manual',
        description: 'Adjust session start time to avoid overlap',
        execute: async () => {
          // This would trigger a UI dialog to adjust the session time
          throw new Error('Manual intervention required');
        }
      });

      actions.push({
        type: 'rollback',
        description: 'Cancel this session and keep existing one',
        execute: async () => {
          // Remove the conflicting session from local state
          localStorage.removeItem(`timeSession_${session.id}`);
        }
      });

      return {
        recovered: false,
        actions,
        error,
        message: 'Time session conflicts with existing session. Please choose a recovery action.'
      };
    }

    // Network errors - retry with offline fallback
    if (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT_ERROR') {
      actions.push({
        type: 'retry',
        description: 'Retry saving session',
        execute: async () => {
          const result = await NetworkErrorHandler.handleTimeTrackingOperation(
            () => this.saveTimeSession(session, workOrderId)
          );
          if (!result.success) {
            throw result.error;
          }
        }
      });

      actions.push({
        type: 'manual',
        description: 'Save session offline for later sync',
        execute: async () => {
          this.saveSessionOffline(session, workOrderId);
        }
      });

      // Auto-retry for network errors
      try {
        const result = await NetworkErrorHandler.handleTimeTrackingOperation(
          () => this.saveTimeSession(session, workOrderId)
        );
        
        if (result.success) {
          return {
            recovered: true,
            actions: [],
            message: 'Time session saved successfully after retry'
          };
        }
      } catch (retryError) {
        // Fall back to offline storage
        this.saveSessionOffline(session, workOrderId);
        return {
          recovered: true,
          actions: [],
          message: 'Time session saved offline. Will sync when connection is restored.'
        };
      }
    }

    // Invalid time range errors
    if (error.code === 'INVALID_TIME_RANGE') {
      actions.push({
        type: 'manual',
        description: 'Correct the end time to be after start time',
        execute: async () => {
          throw new Error('Manual time correction required');
        }
      });

      return {
        recovered: false,
        actions,
        error,
        message: 'Invalid time range detected. End time must be after start time.'
      };
    }

    return {
      recovered: false,
      actions,
      error,
      message: `Time tracking error: ${error.message}`
    };
  }

  /**
   * Handles material consumption errors with inventory recovery
   */
  static async handleMaterialConsumptionError(
    error: NetworkError,
    consumption: MaterialConsumption,
    workOrderId: string
  ): Promise<ErrorRecoveryResult> {
    const actions: RecoveryAction[] = [];

    // Insufficient inventory error
    if (error.code === 'INSUFFICIENT_INVENTORY') {
      actions.push({
        type: 'manual',
        description: 'Reduce quantity to available amount',
        execute: async () => {
          throw new Error('Manual quantity adjustment required');
        }
      });

      actions.push({
        type: 'manual',
        description: 'Request inventory replenishment',
        execute: async () => {
          // This would trigger an inventory request workflow
          throw new Error('Inventory replenishment request required');
        }
      });

      actions.push({
        type: 'skip',
        description: 'Skip this material consumption',
        execute: async () => {
          // Remove from pending consumption list
          localStorage.removeItem(`materialConsumption_${consumption.id}`);
        }
      });

      return {
        recovered: false,
        actions,
        error,
        message: 'Insufficient inventory available. Please choose how to proceed.'
      };
    }

    // Material not found error
    if (error.code === 'MATERIAL_NOT_FOUND') {
      actions.push({
        type: 'manual',
        description: 'Select a different material',
        execute: async () => {
          throw new Error('Material selection required');
        }
      });

      actions.push({
        type: 'skip',
        description: 'Skip this material consumption',
        execute: async () => {
          localStorage.removeItem(`materialConsumption_${consumption.id}`);
        }
      });

      return {
        recovered: false,
        actions,
        error,
        message: 'Material not found in inventory. Please select a different material or skip.'
      };
    }

    // Network errors - retry with offline fallback
    if (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT_ERROR') {
      actions.push({
        type: 'retry',
        description: 'Retry material consumption',
        execute: async () => {
          const result = await NetworkErrorHandler.handleMaterialOperation(
            () => this.saveMaterialConsumption(consumption, workOrderId)
          );
          if (!result.success) {
            throw result.error;
          }
        }
      });

      actions.push({
        type: 'manual',
        description: 'Save consumption offline for later sync',
        execute: async () => {
          this.saveConsumptionOffline(consumption, workOrderId);
        }
      });

      // Auto-retry for network errors
      try {
        const result = await NetworkErrorHandler.handleMaterialOperation(
          () => this.saveMaterialConsumption(consumption, workOrderId)
        );
        
        if (result.success) {
          return {
            recovered: true,
            actions: [],
            message: 'Material consumption saved successfully after retry'
          };
        }
      } catch (retryError) {
        // Fall back to offline storage
        this.saveConsumptionOffline(consumption, workOrderId);
        return {
          recovered: true,
          actions: [],
          message: 'Material consumption saved offline. Will sync when connection is restored.'
        };
      }
    }

    return {
      recovered: false,
      actions,
      error,
      message: `Material consumption error: ${error.message}`
    };
  }

  /**
   * Handles digital signature errors with recovery options
   */
  static async handleSignatureError(
    error: NetworkError,
    signature: DigitalSignature,
    workOrderId: string
  ): Promise<ErrorRecoveryResult> {
    const actions: RecoveryAction[] = [];

    // Invalid signature format error
    if (error.code === 'INVALID_SIGNATURE_FORMAT') {
      actions.push({
        type: 'manual',
        description: 'Recapture signature',
        execute: async () => {
          throw new Error('Signature recapture required');
        }
      });

      return {
        recovered: false,
        actions,
        error,
        message: 'Invalid signature format. Please capture the signature again.'
      };
    }

    // Signature too large error
    if (error.code === 'SIGNATURE_TOO_LARGE') {
      actions.push({
        type: 'manual',
        description: 'Reduce signature quality and retry',
        execute: async () => {
          // This would compress the signature image
          const compressedSignature = await this.compressSignature(signature);
          const result = await NetworkErrorHandler.handleSignatureOperation(
            () => this.saveSignature(compressedSignature, workOrderId)
          );
          if (!result.success) {
            throw result.error;
          }
        }
      });

      actions.push({
        type: 'manual',
        description: 'Recapture signature with lower quality',
        execute: async () => {
          throw new Error('Signature recapture with lower quality required');
        }
      });

      return {
        recovered: false,
        actions,
        error,
        message: 'Signature file is too large. Please try reducing quality or recapture.'
      };
    }

    // Network errors - retry with offline fallback
    if (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT_ERROR') {
      actions.push({
        type: 'retry',
        description: 'Retry signature upload',
        execute: async () => {
          const result = await NetworkErrorHandler.handleSignatureOperation(
            () => this.saveSignature(signature, workOrderId)
          );
          if (!result.success) {
            throw result.error;
          }
        }
      });

      actions.push({
        type: 'manual',
        description: 'Save signature offline for later sync',
        execute: async () => {
          this.saveSignatureOffline(signature, workOrderId);
        }
      });

      // Auto-retry for network errors
      try {
        const result = await NetworkErrorHandler.handleSignatureOperation(
          () => this.saveSignature(signature, workOrderId)
        );
        
        if (result.success) {
          return {
            recovered: true,
            actions: [],
            message: 'Signature saved successfully after retry'
          };
        }
      } catch (retryError) {
        // Fall back to offline storage
        this.saveSignatureOffline(signature, workOrderId);
        return {
          recovered: true,
          actions: [],
          message: 'Signature saved offline. Will sync when connection is restored.'
        };
      }
    }

    return {
      recovered: false,
      actions,
      error,
      message: `Signature error: ${error.message}`
    };
  }

  /**
   * Handles work order creation/update errors
   */
  static async handleWorkOrderError(
    error: NetworkError,
    workOrder: Partial<WorkOrder>,
    operation: 'create' | 'update'
  ): Promise<ErrorRecoveryResult> {
    const actions: RecoveryAction[] = [];

    // Validation errors
    if (error.code?.startsWith('VALIDATION_')) {
      const validation = WorkOrderValidationService.validateCompleteWorkOrder(workOrder);
      
      actions.push({
        type: 'manual',
        description: 'Fix validation errors and retry',
        execute: async () => {
          throw new Error(`Validation errors: ${validation.errors.map(e => e.message).join(', ')}`);
        }
      });

      return {
        recovered: false,
        actions,
        error,
        message: `Validation failed: ${validation.errors.map(e => e.message).join(', ')}`
      };
    }

    // Conflict errors (concurrent modifications)
    if (error.status === 409) {
      actions.push({
        type: 'manual',
        description: 'Refresh and merge changes',
        execute: async () => {
          throw new Error('Manual conflict resolution required');
        }
      });

      actions.push({
        type: 'rollback',
        description: 'Discard local changes',
        execute: async () => {
          // This would reload the work order from server
          throw new Error('Work order reload required');
        }
      });

      return {
        recovered: false,
        actions,
        error,
        message: 'Work order was modified by another user. Please resolve conflicts.'
      };
    }

    // Network errors - retry with offline fallback
    if (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT_ERROR') {
      actions.push({
        type: 'retry',
        description: `Retry ${operation} operation`,
        execute: async () => {
          const result = await NetworkErrorHandler.handleWorkOrderOperation(
            () => operation === 'create' 
              ? this.createWorkOrder(workOrder)
              : this.updateWorkOrder(workOrder),
            operation
          );
          if (!result.success) {
            throw result.error;
          }
        }
      });

      actions.push({
        type: 'manual',
        description: 'Save changes offline for later sync',
        execute: async () => {
          this.saveWorkOrderOffline(workOrder, operation);
        }
      });

      // Auto-retry for network errors
      try {
        const result = await NetworkErrorHandler.handleWorkOrderOperation(
          () => operation === 'create' 
            ? this.createWorkOrder(workOrder)
            : this.updateWorkOrder(workOrder),
          operation
        );
        
        if (result.success) {
          return {
            recovered: true,
            actions: [],
            message: `Work order ${operation} completed successfully after retry`
          };
        }
      } catch (retryError) {
        // Fall back to offline storage
        this.saveWorkOrderOffline(workOrder, operation);
        return {
          recovered: true,
          actions: [],
          message: `Work order changes saved offline. Will sync when connection is restored.`
        };
      }
    }

    return {
      recovered: false,
      actions,
      error,
      message: `Work order ${operation} error: ${error.message}`
    };
  }

  /**
   * Processes offline queue when connection is restored
   */
  static async processOfflineQueue(): Promise<void> {
    if (!this.networkMonitor.isOnline()) {
      return;
    }

    const results = await this.offlineQueue.process();
    
    // Handle failed sync attempts
    results
      .filter(result => !result.success)
      .forEach(result => {
        console.error(`Failed to sync offline operation ${result.id}:`, result.error);
        // Could trigger user notification about sync failures
      });
  }

  /**
   * Sets up automatic offline queue processing
   */
  static setupOfflineSync(): () => void {
    const cleanup = this.networkMonitor.onStatusChange(async (online) => {
      if (online) {
        // Wait a bit for connection to stabilize
        setTimeout(() => {
          this.processOfflineQueue();
        }, 2000);
      }
    });

    // Process queue periodically when online
    const interval = setInterval(() => {
      if (this.networkMonitor.isOnline()) {
        this.processOfflineQueue();
      }
    }, 30000); // Every 30 seconds

    return () => {
      cleanup();
      clearInterval(interval);
    };
  }

  // Private helper methods for API operations
  private static async saveTimeSession(session: TimeSession, workOrderId: string): Promise<void> {
    // This would call the actual API
    throw new Error('API implementation required');
  }

  private static async saveMaterialConsumption(consumption: MaterialConsumption, workOrderId: string): Promise<void> {
    // This would call the actual API
    throw new Error('API implementation required');
  }

  private static async saveSignature(signature: DigitalSignature, workOrderId: string): Promise<void> {
    // This would call the actual API
    throw new Error('API implementation required');
  }

  private static async createWorkOrder(workOrder: Partial<WorkOrder>): Promise<void> {
    // This would call the actual API
    throw new Error('API implementation required');
  }

  private static async updateWorkOrder(workOrder: Partial<WorkOrder>): Promise<void> {
    // This would call the actual API
    throw new Error('API implementation required');
  }

  // Private helper methods for offline storage
  private static saveSessionOffline(session: TimeSession, workOrderId: string): void {
    this.offlineQueue.add(
      `timeSession_${session.id}`,
      () => this.saveTimeSession(session, workOrderId),
      'timeSession'
    );
    
    // Also save to localStorage as backup
    localStorage.setItem(`timeSession_${session.id}`, JSON.stringify(session));
  }

  private static saveConsumptionOffline(consumption: MaterialConsumption, workOrderId: string): void {
    this.offlineQueue.add(
      `materialConsumption_${consumption.id}`,
      () => this.saveMaterialConsumption(consumption, workOrderId),
      'materialConsumption'
    );
    
    localStorage.setItem(`materialConsumption_${consumption.id}`, JSON.stringify(consumption));
  }

  private static saveSignatureOffline(signature: DigitalSignature, workOrderId: string): void {
    this.offlineQueue.add(
      `signature_${signature.id}`,
      () => this.saveSignature(signature, workOrderId),
      'signature'
    );
    
    localStorage.setItem(`signature_${signature.id}`, JSON.stringify(signature));
  }

  private static saveWorkOrderOffline(workOrder: Partial<WorkOrder>, operation: 'create' | 'update'): void {
    this.offlineQueue.add(
      `workOrder_${workOrder.id || 'new'}`,
      () => operation === 'create' 
        ? this.createWorkOrder(workOrder)
        : this.updateWorkOrder(workOrder),
      'workOrder'
    );
    
    localStorage.setItem(`workOrder_${workOrder.id || 'new'}`, JSON.stringify({ workOrder, operation }));
  }

  private static async compressSignature(signature: DigitalSignature): Promise<DigitalSignature> {
    // This would implement image compression logic
    // For now, just return the original signature
    return signature;
  }
}