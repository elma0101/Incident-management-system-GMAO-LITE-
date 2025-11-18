import { WorkOrder, TimeSession, MaterialConsumption, DigitalSignature, WorkOrderStatus } from '../types';

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

export interface ValidationWarning {
  field: string;
  message: string;
  code: string;
}

export interface WorkOrderCreationData {
  taskId: string;
  technicianId: string;
  assignedBy: string;
  dueDate: Date;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  title: string;
  description: string;
  equipment: string;
  location: string;
  estimatedDuration: number;
  instructions?: string;
  requiredMaterials?: Array<{
    materialId: string;
    requiredQuantity: number;
    unit: string;
  }>;
}

export class WorkOrderValidationService {
  /**
   * Validates work order creation data
   */
  static validateWorkOrderCreation(data: WorkOrderCreationData): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    // Required field validation
    if (!data.taskId?.trim()) {
      errors.push({
        field: 'taskId',
        message: 'Task ID is required',
        code: 'REQUIRED_FIELD'
      });
    }

    if (!data.technicianId?.trim()) {
      errors.push({
        field: 'technicianId',
        message: 'Technician assignment is required',
        code: 'REQUIRED_FIELD'
      });
    }

    if (!data.assignedBy?.trim()) {
      errors.push({
        field: 'assignedBy',
        message: 'Assigning manager is required',
        code: 'REQUIRED_FIELD'
      });
    }

    if (!data.title?.trim()) {
      errors.push({
        field: 'title',
        message: 'Work order title is required',
        code: 'REQUIRED_FIELD'
      });
    }

    if (!data.description?.trim()) {
      errors.push({
        field: 'description',
        message: 'Work order description is required',
        code: 'REQUIRED_FIELD'
      });
    }

    if (!data.equipment?.trim()) {
      errors.push({
        field: 'equipment',
        message: 'Equipment identification is required',
        code: 'REQUIRED_FIELD'
      });
    }

    if (!data.location?.trim()) {
      errors.push({
        field: 'location',
        message: 'Work location is required',
        code: 'REQUIRED_FIELD'
      });
    }

    // Date validation
    if (!data.dueDate) {
      errors.push({
        field: 'dueDate',
        message: 'Due date is required',
        code: 'REQUIRED_FIELD'
      });
    } else {
      const now = new Date();
      const dueDate = new Date(data.dueDate);
      
      if (dueDate < now) {
        errors.push({
          field: 'dueDate',
          message: 'Due date cannot be in the past',
          code: 'INVALID_DATE'
        });
      }

      // Warning for very short timeframes
      const timeDiff = dueDate.getTime() - now.getTime();
      const hoursDiff = timeDiff / (1000 * 60 * 60);
      
      if (hoursDiff < 2) {
        warnings.push({
          field: 'dueDate',
          message: 'Due date is less than 2 hours from now',
          code: 'SHORT_TIMEFRAME'
        });
      }
    }

    // Priority validation
    const validPriorities = ['low', 'medium', 'high', 'urgent'];
    if (!validPriorities.includes(data.priority)) {
      errors.push({
        field: 'priority',
        message: 'Invalid priority level',
        code: 'INVALID_PRIORITY'
      });
    }

    // Duration validation
    if (data.estimatedDuration <= 0) {
      errors.push({
        field: 'estimatedDuration',
        message: 'Estimated duration must be greater than 0',
        code: 'INVALID_DURATION'
      });
    }

    if (data.estimatedDuration > 480) { // 8 hours in minutes
      warnings.push({
        field: 'estimatedDuration',
        message: 'Estimated duration exceeds 8 hours',
        code: 'LONG_DURATION'
      });
    }

    // Text field length validation
    if (data.title && data.title.length > 200) {
      errors.push({
        field: 'title',
        message: 'Title cannot exceed 200 characters',
        code: 'FIELD_TOO_LONG'
      });
    }

    if (data.description && data.description.length > 2000) {
      errors.push({
        field: 'description',
        message: 'Description cannot exceed 2000 characters',
        code: 'FIELD_TOO_LONG'
      });
    }

    if (data.instructions && data.instructions.length > 5000) {
      errors.push({
        field: 'instructions',
        message: 'Instructions cannot exceed 5000 characters',
        code: 'FIELD_TOO_LONG'
      });
    }

    // Material requirements validation
    if (data.requiredMaterials) {
      data.requiredMaterials.forEach((material, index) => {
        if (!material.materialId?.trim()) {
          errors.push({
            field: `requiredMaterials[${index}].materialId`,
            message: 'Material ID is required',
            code: 'REQUIRED_FIELD'
          });
        }

        if (material.requiredQuantity <= 0) {
          errors.push({
            field: `requiredMaterials[${index}].requiredQuantity`,
            message: 'Required quantity must be greater than 0',
            code: 'INVALID_QUANTITY'
          });
        }

        if (!material.unit?.trim()) {
          errors.push({
            field: `requiredMaterials[${index}].unit`,
            message: 'Material unit is required',
            code: 'REQUIRED_FIELD'
          });
        }
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Validates time tracking session data
   */
  static validateTimeSession(session: Partial<TimeSession>, existingSessions: TimeSession[] = []): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    if (!session.workOrderId?.trim()) {
      errors.push({
        field: 'workOrderId',
        message: 'Work order ID is required',
        code: 'REQUIRED_FIELD'
      });
    }

    if (!session.technicianId?.trim()) {
      errors.push({
        field: 'technicianId',
        message: 'Technician ID is required',
        code: 'REQUIRED_FIELD'
      });
    }

    if (!session.startTime) {
      errors.push({
        field: 'startTime',
        message: 'Start time is required',
        code: 'REQUIRED_FIELD'
      });
    } else {
      const startTime = new Date(session.startTime);
      const now = new Date();

      // Check if start time is in the future
      if (startTime > now) {
        errors.push({
          field: 'startTime',
          message: 'Start time cannot be in the future',
          code: 'INVALID_TIME'
        });
      }

      // Check if start time is too far in the past (more than 24 hours)
      const timeDiff = now.getTime() - startTime.getTime();
      const hoursDiff = timeDiff / (1000 * 60 * 60);
      
      if (hoursDiff > 24) {
        warnings.push({
          field: 'startTime',
          message: 'Start time is more than 24 hours ago',
          code: 'OLD_SESSION'
        });
      }
    }

    // Validate end time if provided
    if (session.endTime) {
      const endTime = new Date(session.endTime);
      const startTime = new Date(session.startTime!);

      if (endTime <= startTime) {
        errors.push({
          field: 'endTime',
          message: 'End time must be after start time',
          code: 'INVALID_TIME_RANGE'
        });
      }

      const duration = endTime.getTime() - startTime.getTime();
      const hours = duration / (1000 * 60 * 60);

      if (hours > 12) {
        warnings.push({
          field: 'endTime',
          message: 'Session duration exceeds 12 hours',
          code: 'LONG_SESSION'
        });
      }
    }

    // Check for overlapping sessions
    if (session.startTime && session.technicianId) {
      const newStart = new Date(session.startTime);
      const newEnd = session.endTime ? new Date(session.endTime) : new Date();

      const overlapping = existingSessions.find(existing => {
        if (existing.id === session.id) return false; // Skip self when updating
        
        const existingStart = new Date(existing.startTime);
        const existingEnd = existing.endTime ? new Date(existing.endTime) : new Date();

        return (
          (newStart >= existingStart && newStart < existingEnd) ||
          (newEnd > existingStart && newEnd <= existingEnd) ||
          (newStart <= existingStart && newEnd >= existingEnd)
        );
      });

      if (overlapping) {
        errors.push({
          field: 'startTime',
          message: 'Time session overlaps with existing session',
          code: 'OVERLAPPING_SESSION'
        });
      }
    }

    // Validate pause time
    if (session.pausedTime !== undefined) {
      if (session.pausedTime < 0) {
        errors.push({
          field: 'pausedTime',
          message: 'Paused time cannot be negative',
          code: 'INVALID_PAUSE_TIME'
        });
      }

      if (session.startTime && session.endTime) {
        const totalDuration = new Date(session.endTime).getTime() - new Date(session.startTime).getTime();
        if (session.pausedTime > totalDuration) {
          errors.push({
            field: 'pausedTime',
            message: 'Paused time cannot exceed total session duration',
            code: 'INVALID_PAUSE_TIME'
          });
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }  
/**
   * Validates material consumption data with inventory checks
   */
  static async validateMaterialConsumption(
    consumption: Partial<MaterialConsumption>,
    availableInventory?: { materialId: string; availableQuantity: number; unit: string }[]
  ): Promise<ValidationResult> {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    if (!consumption.workOrderId?.trim()) {
      errors.push({
        field: 'workOrderId',
        message: 'Work order ID is required',
        code: 'REQUIRED_FIELD'
      });
    }

    if (!consumption.materialId?.trim()) {
      errors.push({
        field: 'materialId',
        message: 'Material ID is required',
        code: 'REQUIRED_FIELD'
      });
    }

    if (!consumption.materialName?.trim()) {
      errors.push({
        field: 'materialName',
        message: 'Material name is required',
        code: 'REQUIRED_FIELD'
      });
    }

    if (!consumption.quantityUsed || consumption.quantityUsed <= 0) {
      errors.push({
        field: 'quantityUsed',
        message: 'Quantity used must be greater than 0',
        code: 'INVALID_QUANTITY'
      });
    }

    if (!consumption.unit?.trim()) {
      errors.push({
        field: 'unit',
        message: 'Unit is required',
        code: 'REQUIRED_FIELD'
      });
    }

    if (!consumption.warehouseId?.trim()) {
      errors.push({
        field: 'warehouseId',
        message: 'Warehouse ID is required',
        code: 'REQUIRED_FIELD'
      });
    }

    if (!consumption.consumedBy?.trim()) {
      errors.push({
        field: 'consumedBy',
        message: 'Consumer identification is required',
        code: 'REQUIRED_FIELD'
      });
    }

    // Validate consumption date
    if (consumption.consumedAt) {
      const consumedAt = new Date(consumption.consumedAt);
      const now = new Date();

      if (consumedAt > now) {
        errors.push({
          field: 'consumedAt',
          message: 'Consumption date cannot be in the future',
          code: 'INVALID_DATE'
        });
      }

      // Warning for old consumption entries
      const timeDiff = now.getTime() - consumedAt.getTime();
      const daysDiff = timeDiff / (1000 * 60 * 60 * 24);
      
      if (daysDiff > 7) {
        warnings.push({
          field: 'consumedAt',
          message: 'Consumption date is more than 7 days ago',
          code: 'OLD_CONSUMPTION'
        });
      }
    }

    // Inventory availability check
    if (availableInventory && consumption.materialId && consumption.quantityUsed) {
      const inventoryItem = availableInventory.find(item => item.materialId === consumption.materialId);
      
      if (!inventoryItem) {
        errors.push({
          field: 'materialId',
          message: 'Material not found in inventory',
          code: 'MATERIAL_NOT_FOUND'
        });
      } else {
        // Check unit compatibility
        if (inventoryItem.unit !== consumption.unit) {
          errors.push({
            field: 'unit',
            message: `Unit mismatch. Expected: ${inventoryItem.unit}, provided: ${consumption.unit}`,
            code: 'UNIT_MISMATCH'
          });
        }

        // Check quantity availability
        if (consumption.quantityUsed > inventoryItem.availableQuantity) {
          errors.push({
            field: 'quantityUsed',
            message: `Insufficient inventory. Available: ${inventoryItem.availableQuantity}, requested: ${consumption.quantityUsed}`,
            code: 'INSUFFICIENT_INVENTORY'
          });
        }

        // Warning for low inventory after consumption
        const remainingQuantity = inventoryItem.availableQuantity - consumption.quantityUsed;
        if (remainingQuantity < inventoryItem.availableQuantity * 0.1) { // Less than 10% remaining
          warnings.push({
            field: 'quantityUsed',
            message: 'This consumption will result in low inventory levels',
            code: 'LOW_INVENTORY_WARNING'
          });
        }
      }
    }

    // Validate cost if provided
    if (consumption.cost !== undefined) {
      if (consumption.cost < 0) {
        errors.push({
          field: 'cost',
          message: 'Cost cannot be negative',
          code: 'INVALID_COST'
        });
      }

      // Warning for high cost items
      if (consumption.cost > 1000) {
        warnings.push({
          field: 'cost',
          message: 'High cost material consumption requires approval',
          code: 'HIGH_COST_WARNING'
        });
      }
    }

    // Validate notes length
    if (consumption.notes && consumption.notes.length > 500) {
      errors.push({
        field: 'notes',
        message: 'Notes cannot exceed 500 characters',
        code: 'FIELD_TOO_LONG'
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Validates digital signature data
   */
  static validateDigitalSignature(signature: Partial<DigitalSignature>): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    if (!signature.workOrderId?.trim()) {
      errors.push({
        field: 'workOrderId',
        message: 'Work order ID is required',
        code: 'REQUIRED_FIELD'
      });
    }

    if (!signature.signatureType) {
      errors.push({
        field: 'signatureType',
        message: 'Signature type is required',
        code: 'REQUIRED_FIELD'
      });
    } else {
      const validTypes = ['technician_completion', 'supervisor_approval', 'customer_acceptance'];
      if (!validTypes.includes(signature.signatureType)) {
        errors.push({
          field: 'signatureType',
          message: 'Invalid signature type',
          code: 'INVALID_SIGNATURE_TYPE'
        });
      }
    }

    if (!signature.signerName?.trim()) {
      errors.push({
        field: 'signerName',
        message: 'Signer name is required',
        code: 'REQUIRED_FIELD'
      });
    } else {
      // Validate signer name format
      if (signature.signerName.length < 2) {
        errors.push({
          field: 'signerName',
          message: 'Signer name must be at least 2 characters',
          code: 'INVALID_NAME_LENGTH'
        });
      }

      if (signature.signerName.length > 100) {
        errors.push({
          field: 'signerName',
          message: 'Signer name cannot exceed 100 characters',
          code: 'FIELD_TOO_LONG'
        });
      }

      // Basic name validation (letters, spaces, hyphens, apostrophes)
      const nameRegex = /^[a-zA-Z\s\-'\.]+$/;
      if (!nameRegex.test(signature.signerName)) {
        errors.push({
          field: 'signerName',
          message: 'Signer name contains invalid characters',
          code: 'INVALID_NAME_FORMAT'
        });
      }
    }

    if (!signature.signerId?.trim()) {
      errors.push({
        field: 'signerId',
        message: 'Signer ID is required',
        code: 'REQUIRED_FIELD'
      });
    }

    if (!signature.signatureData?.trim()) {
      errors.push({
        field: 'signatureData',
        message: 'Signature data is required',
        code: 'REQUIRED_FIELD'
      });
    } else {
      // Validate base64 signature data
      try {
        // Check if it's a valid base64 string
        const base64Regex = /^data:image\/(png|jpeg|jpg);base64,/;
        if (!base64Regex.test(signature.signatureData)) {
          errors.push({
            field: 'signatureData',
            message: 'Invalid signature data format',
            code: 'INVALID_SIGNATURE_FORMAT'
          });
        } else {
          // Check signature data size (should not exceed 1MB)
          const sizeInBytes = (signature.signatureData.length * 3) / 4;
          if (sizeInBytes > 1024 * 1024) {
            errors.push({
              field: 'signatureData',
              message: 'Signature data exceeds maximum size (1MB)',
              code: 'SIGNATURE_TOO_LARGE'
            });
          }
        }
      } catch (error) {
        errors.push({
          field: 'signatureData',
          message: 'Invalid signature data encoding',
          code: 'INVALID_SIGNATURE_ENCODING'
        });
      }
    }

    // Validate timestamp
    if (signature.timestamp) {
      const timestamp = new Date(signature.timestamp);
      const now = new Date();

      if (timestamp > now) {
        errors.push({
          field: 'timestamp',
          message: 'Signature timestamp cannot be in the future',
          code: 'INVALID_TIMESTAMP'
        });
      }

      // Warning for old signatures
      const timeDiff = now.getTime() - timestamp.getTime();
      const hoursDiff = timeDiff / (1000 * 60 * 60);
      
      if (hoursDiff > 24) {
        warnings.push({
          field: 'timestamp',
          message: 'Signature timestamp is more than 24 hours old',
          code: 'OLD_SIGNATURE'
        });
      }
    }

    // Validate device info if provided
    if (signature.deviceInfo && signature.deviceInfo.length > 200) {
      errors.push({
        field: 'deviceInfo',
        message: 'Device info cannot exceed 200 characters',
        code: 'FIELD_TOO_LONG'
      });
    }

    // Validate IP address if provided
    if (signature.ipAddress) {
      const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
      const ipv6Regex = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
      
      if (!ipRegex.test(signature.ipAddress) && !ipv6Regex.test(signature.ipAddress)) {
        errors.push({
          field: 'ipAddress',
          message: 'Invalid IP address format',
          code: 'INVALID_IP_FORMAT'
        });
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Validates work order status transitions
   */
  static validateStatusTransition(
    currentStatus: WorkOrderStatus,
    newStatus: WorkOrderStatus,
    workOrder: Partial<WorkOrder>
  ): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    // Define valid status transitions
    const validTransitions: Record<WorkOrderStatus, WorkOrderStatus[]> = {
      [WorkOrderStatus.ASSIGNED]: [WorkOrderStatus.IN_PROGRESS, WorkOrderStatus.CANCELLED],
      [WorkOrderStatus.IN_PROGRESS]: [WorkOrderStatus.PAUSED, WorkOrderStatus.COMPLETED, WorkOrderStatus.CANCELLED],
      [WorkOrderStatus.PAUSED]: [WorkOrderStatus.IN_PROGRESS, WorkOrderStatus.CANCELLED],
      [WorkOrderStatus.COMPLETED]: [WorkOrderStatus.VERIFIED, WorkOrderStatus.IN_PROGRESS], // Allow reopening
      [WorkOrderStatus.VERIFIED]: [], // Final state
      [WorkOrderStatus.CANCELLED]: [WorkOrderStatus.ASSIGNED] // Allow reactivation
    };

    if (!validTransitions[currentStatus]?.includes(newStatus)) {
      errors.push({
        field: 'status',
        message: `Invalid status transition from ${currentStatus} to ${newStatus}`,
        code: 'INVALID_STATUS_TRANSITION'
      });
    }

    // Additional validation based on status requirements
    switch (newStatus) {
      case WorkOrderStatus.COMPLETED:
        // Check if required signatures are present
        if (!workOrder.signatures || workOrder.signatures.length === 0) {
          errors.push({
            field: 'signatures',
            message: 'Technician signature required to complete work order',
            code: 'MISSING_SIGNATURE'
          });
        }

        // Check if time tracking is complete
        if (!workOrder.timeTracking || workOrder.timeTracking.length === 0) {
          warnings.push({
            field: 'timeTracking',
            message: 'No time tracking sessions recorded',
            code: 'MISSING_TIME_TRACKING'
          });
        } else {
          const hasActiveSession = workOrder.timeTracking.some(session => session.isActive);
          if (hasActiveSession) {
            errors.push({
              field: 'timeTracking',
              message: 'Active time tracking session must be ended before completion',
              code: 'ACTIVE_TIME_SESSION'
            });
          }
        }
        break;

      case WorkOrderStatus.VERIFIED:
        // Check if supervisor signature is present
        const hasSupervisorSignature = workOrder.signatures?.some(
          sig => sig.signatureType === 'supervisor_approval'
        );
        if (!hasSupervisorSignature) {
          errors.push({
            field: 'signatures',
            message: 'Supervisor signature required for verification',
            code: 'MISSING_SUPERVISOR_SIGNATURE'
          });
        }
        break;

      case WorkOrderStatus.IN_PROGRESS:
        // Check if technician is available (not working on other active orders)
        // This would require additional context about other work orders
        break;
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Validates complete work order data
   */
  static validateCompleteWorkOrder(workOrder: Partial<WorkOrder>): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    // Basic work order validation
    const basicValidation = this.validateWorkOrderCreation(workOrder as WorkOrderCreationData);
    errors.push(...basicValidation.errors);
    warnings.push(...basicValidation.warnings);

    // Validate time tracking sessions
    if (workOrder.timeTracking) {
      workOrder.timeTracking.forEach((session, index) => {
        const sessionValidation = this.validateTimeSession(session, workOrder.timeTracking);
        sessionValidation.errors.forEach(error => {
          errors.push({
            ...error,
            field: `timeTracking[${index}].${error.field}`
          });
        });
        sessionValidation.warnings.forEach(warning => {
          warnings.push({
            ...warning,
            field: `timeTracking[${index}].${warning.field}`
          });
        });
      });
    }

    // Validate signatures
    if (workOrder.signatures) {
      workOrder.signatures.forEach((signature, index) => {
        const signatureValidation = this.validateDigitalSignature(signature);
        signatureValidation.errors.forEach(error => {
          errors.push({
            ...error,
            field: `signatures[${index}].${error.field}`
          });
        });
        signatureValidation.warnings.forEach(warning => {
          warnings.push({
            ...warning,
            field: `signatures[${index}].${warning.field}`
          });
        });
      });
    }

    // Cross-validation checks
    if (workOrder.actualDuration && workOrder.estimatedDuration) {
      const variance = Math.abs(workOrder.actualDuration - workOrder.estimatedDuration) / workOrder.estimatedDuration;
      if (variance > 0.5) { // More than 50% variance
        warnings.push({
          field: 'actualDuration',
          message: 'Actual duration significantly differs from estimate',
          code: 'DURATION_VARIANCE'
        });
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }
}