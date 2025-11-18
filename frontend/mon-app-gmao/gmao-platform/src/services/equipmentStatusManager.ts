import { EquipmentStatus, MachineProps, Priority } from '../types';
import { notificationService } from './notificationService';

export interface StatusTransition {
  from: EquipmentStatus;
  to: EquipmentStatus;
  allowedRoles: string[];
  requiresApproval: boolean;
  validationRules?: (equipment: MachineProps) => string[];
}

export interface StatusChangeRequest {
  equipmentId: string;
  newStatus: EquipmentStatus;
  reason: string;
  requestedBy: string;
  approvedBy?: string;
  scheduledDate?: Date;
  notes?: string;
}

export interface StatusHistoryEntry {
  id: string;
  equipmentId: string;
  fromStatus: EquipmentStatus;
  toStatus: EquipmentStatus;
  changedBy: string;
  changedAt: Date;
  reason: string;
  notes?: string;
  approvedBy?: string;
  duration?: number; // Time spent in previous status (minutes)
}

export interface EquipmentAvailability {
  equipmentId: string;
  isAvailable: boolean;
  reason?: string;
  availableFrom?: Date;
  restrictions?: string[];
}

class EquipmentStatusManagerService {
  private statusTransitions: StatusTransition[] = [
    {
      from: EquipmentStatus.OPERATIONAL,
      to: EquipmentStatus.MAINTENANCE,
      allowedRoles: ['technician', 'supervisor', 'manager'],
      requiresApproval: false,
      validationRules: (equipment) => {
        const errors: string[] = [];
        if (equipment.priority === 'critical' && !equipment.nextMaintenance) {
          errors.push('Critical equipment requires scheduled maintenance date');
        }
        return errors;
      }
    },
    {
      from: EquipmentStatus.OPERATIONAL,
      to: EquipmentStatus.BREAKDOWN,
      allowedRoles: ['technician', 'supervisor', 'manager'],
      requiresApproval: false
    },
    {
      from: EquipmentStatus.OPERATIONAL,
      to: EquipmentStatus.STANDBY,
      allowedRoles: ['supervisor', 'manager'],
      requiresApproval: true
    },
    {
      from: EquipmentStatus.MAINTENANCE,
      to: EquipmentStatus.OPERATIONAL,
      allowedRoles: ['technician', 'supervisor', 'manager'],
      requiresApproval: false,
      validationRules: (equipment) => {
        const errors: string[] = [];
        // Validate maintenance completion requirements
        return errors;
      }
    },
    {
      from: EquipmentStatus.MAINTENANCE,
      to: EquipmentStatus.BREAKDOWN,
      allowedRoles: ['technician', 'supervisor', 'manager'],
      requiresApproval: false
    },
    {
      from: EquipmentStatus.BREAKDOWN,
      to: EquipmentStatus.OPERATIONAL,
      allowedRoles: ['technician', 'supervisor', 'manager'],
      requiresApproval: false,
      validationRules: (equipment) => {
        const errors: string[] = [];
        // Validate repair completion
        return errors;
      }
    },
    {
      from: EquipmentStatus.BREAKDOWN,
      to: EquipmentStatus.MAINTENANCE,
      allowedRoles: ['technician', 'supervisor', 'manager'],
      requiresApproval: false
    },
    {
      from: EquipmentStatus.STANDBY,
      to: EquipmentStatus.OPERATIONAL,
      allowedRoles: ['supervisor', 'manager'],
      requiresApproval: false
    },
    {
      from: EquipmentStatus.TESTING,
      to: EquipmentStatus.OPERATIONAL,
      allowedRoles: ['technician', 'supervisor', 'manager'],
      requiresApproval: false
    },
    {
      from: EquipmentStatus.TESTING,
      to: EquipmentStatus.MAINTENANCE,
      allowedRoles: ['technician', 'supervisor', 'manager'],
      requiresApproval: false
    },
    // Decommissioning requires manager approval
    {
      from: EquipmentStatus.OPERATIONAL,
      to: EquipmentStatus.DECOMMISSIONED,
      allowedRoles: ['manager'],
      requiresApproval: true
    },
    {
      from: EquipmentStatus.STANDBY,
      to: EquipmentStatus.DECOMMISSIONED,
      allowedRoles: ['manager'],
      requiresApproval: true
    }
  ];

  private statusHistory: Map<string, StatusHistoryEntry[]> = new Map();
  private pendingApprovals: Map<string, StatusChangeRequest[]> = new Map();

  /**
   * Validates if a status transition is allowed
   */
  validateStatusTransition(
    equipment: MachineProps,
    newStatus: EquipmentStatus,
    userRole: string
  ): { isValid: boolean; errors: string[] } {
    const currentStatus = equipment.status as EquipmentStatus;
    const errors: string[] = [];

    // Find applicable transition rule
    const transition = this.statusTransitions.find(
      t => t.from === currentStatus && t.to === newStatus
    );

    if (!transition) {
      errors.push(`Transition from ${currentStatus} to ${newStatus} is not allowed`);
      return { isValid: false, errors };
    }

    // Check role permissions
    if (!transition.allowedRoles.includes(userRole)) {
      errors.push(`User role '${userRole}' is not authorized for this status change`);
    }

    // Run custom validation rules
    if (transition.validationRules) {
      const validationErrors = transition.validationRules(equipment);
      errors.push(...validationErrors);
    }

    return { isValid: errors.length === 0, errors };
  }

  /**
   * Requests a status change for equipment
   */
  async requestStatusChange(request: StatusChangeRequest): Promise<{
    success: boolean;
    requiresApproval: boolean;
    errors?: string[];
  }> {
    try {
      // This would typically fetch equipment from API
      const equipment = await this.getEquipmentById(request.equipmentId);
      if (!equipment) {
        return { success: false, requiresApproval: false, errors: ['Equipment not found'] };
      }

      const currentStatus = equipment.status as EquipmentStatus;
      const transition = this.statusTransitions.find(
        t => t.from === currentStatus && t.to === request.newStatus
      );

      if (!transition) {
        return { 
          success: false, 
          requiresApproval: false, 
          errors: [`Invalid status transition from ${currentStatus} to ${request.newStatus}`] 
        };
      }

      if (transition.requiresApproval) {
        // Add to pending approvals
        const pending = this.pendingApprovals.get(request.equipmentId) || [];
        pending.push(request);
        this.pendingApprovals.set(request.equipmentId, pending);

        // Notify approvers
        await this.notifyApprovers(request, equipment);

        return { success: true, requiresApproval: true };
      } else {
        // Execute status change immediately
        return await this.executeStatusChange(request, equipment);
      }
    } catch (error) {
      console.error('Error requesting status change:', error);
      return { 
        success: false, 
        requiresApproval: false, 
        errors: ['Failed to process status change request'] 
      };
    }
  }

  /**
   * Executes a status change
   */
  private async executeStatusChange(
    request: StatusChangeRequest,
    equipment: MachineProps
  ): Promise<{ success: boolean; requiresApproval: boolean; errors?: string[] }> {
    const previousStatus = equipment.status as EquipmentStatus;
    
    try {
      // Update equipment status
      const updatedEquipment = {
        ...equipment,
        status: request.newStatus,
        updatedAt: new Date(),
        updatedBy: request.requestedBy
      };

      // This would typically call API to update equipment
      await this.updateEquipmentStatus(updatedEquipment);

      // Record status history
      await this.recordStatusHistory({
        id: this.generateId(),
        equipmentId: request.equipmentId,
        fromStatus: previousStatus,
        toStatus: request.newStatus,
        changedBy: request.requestedBy,
        changedAt: new Date(),
        reason: request.reason,
        notes: request.notes,
        approvedBy: request.approvedBy
      });

      // Send notifications
      await this.notifyStatusChange(updatedEquipment, previousStatus, request);

      // Handle status-specific actions
      await this.handleStatusSpecificActions(updatedEquipment, previousStatus);

      return { success: true, requiresApproval: false };
    } catch (error) {
      console.error('Error executing status change:', error);
      return { 
        success: false, 
        requiresApproval: false, 
        errors: ['Failed to execute status change'] 
      };
    }
  }

  /**
   * Approves a pending status change request
   */
  async approveStatusChange(
    equipmentId: string,
    requestId: string,
    approvedBy: string,
    notes?: string
  ): Promise<{ success: boolean; errors?: string[] }> {
    const pending = this.pendingApprovals.get(equipmentId) || [];
    const requestIndex = pending.findIndex(r => r.equipmentId === requestId);

    if (requestIndex === -1) {
      return { success: false, errors: ['Pending request not found'] };
    }

    const request = { ...pending[requestIndex], approvedBy, notes };
    
    // Remove from pending
    pending.splice(requestIndex, 1);
    this.pendingApprovals.set(equipmentId, pending);

    // Execute the approved change
    const equipment = await this.getEquipmentById(equipmentId);
    if (!equipment) {
      return { success: false, errors: ['Equipment not found'] };
    }

    const result = await this.executeStatusChange(request, equipment);
    return { success: result.success, errors: result.errors };
  }

  /**
   * Checks equipment availability for task assignment
   */
  checkEquipmentAvailability(equipment: MachineProps): EquipmentAvailability {
    const status = equipment.status as EquipmentStatus;
    const restrictions: string[] = [];

    switch (status) {
      case EquipmentStatus.OPERATIONAL:
        return {
          equipmentId: equipment.id,
          isAvailable: true
        };

      case EquipmentStatus.MAINTENANCE:
        return {
          equipmentId: equipment.id,
          isAvailable: false,
          reason: 'Equipment is currently under maintenance',
          availableFrom: equipment.nextMaintenance,
          restrictions: ['No new tasks can be assigned']
        };

      case EquipmentStatus.BREAKDOWN:
        return {
          equipmentId: equipment.id,
          isAvailable: false,
          reason: 'Equipment is broken down and requires repair',
          restrictions: ['Emergency repair tasks only']
        };

      case EquipmentStatus.STANDBY:
        return {
          equipmentId: equipment.id,
          isAvailable: true,
          reason: 'Equipment is on standby - limited availability',
          restrictions: ['Low priority tasks only', 'Requires supervisor approval']
        };

      case EquipmentStatus.TESTING:
        return {
          equipmentId: equipment.id,
          isAvailable: false,
          reason: 'Equipment is being tested',
          restrictions: ['Testing tasks only']
        };

      case EquipmentStatus.DECOMMISSIONED:
        return {
          equipmentId: equipment.id,
          isAvailable: false,
          reason: 'Equipment has been decommissioned',
          restrictions: ['No tasks allowed']
        };

      default:
        return {
          equipmentId: equipment.id,
          isAvailable: false,
          reason: 'Unknown equipment status'
        };
    }
  }

  /**
   * Gets status history for equipment
   */
  getStatusHistory(equipmentId: string): StatusHistoryEntry[] {
    return this.statusHistory.get(equipmentId) || [];
  }

  /**
   * Gets pending approval requests
   */
  getPendingApprovals(equipmentId?: string): StatusChangeRequest[] {
    if (equipmentId) {
      return this.pendingApprovals.get(equipmentId) || [];
    }
    
    // Return all pending approvals
    const allPending: StatusChangeRequest[] = [];
    this.pendingApprovals.forEach(requests => {
      allPending.push(...requests);
    });
    return allPending;
  }

  /**
   * Records status history entry
   */
  private async recordStatusHistory(entry: StatusHistoryEntry): Promise<void> {
    const history = this.statusHistory.get(entry.equipmentId) || [];
    
    // Calculate duration in previous status
    const lastEntry = history[history.length - 1];
    if (lastEntry) {
      const duration = Math.floor(
        (entry.changedAt.getTime() - lastEntry.changedAt.getTime()) / (1000 * 60)
      );
      lastEntry.duration = duration;
    }

    history.push(entry);
    this.statusHistory.set(entry.equipmentId, history);

    // This would typically save to database
    console.log('Status history recorded:', entry);
  }

  /**
   * Handles status-specific actions
   */
  private async handleStatusSpecificActions(
    equipment: MachineProps,
    previousStatus: EquipmentStatus
  ): Promise<void> {
    const newStatus = equipment.status as EquipmentStatus;

    switch (newStatus) {
      case EquipmentStatus.MAINTENANCE:
        // Cancel non-critical tasks, reschedule others
        await this.handleMaintenanceStatusActions(equipment);
        break;

      case EquipmentStatus.BREAKDOWN:
        // Create emergency repair task, notify critical stakeholders
        await this.handleBreakdownStatusActions(equipment);
        break;

      case EquipmentStatus.OPERATIONAL:
        if (previousStatus === EquipmentStatus.MAINTENANCE || previousStatus === EquipmentStatus.BREAKDOWN) {
          // Update maintenance records, resume scheduled tasks
          await this.handleOperationalStatusActions(equipment, previousStatus);
        }
        break;

      case EquipmentStatus.DECOMMISSIONED:
        // Archive equipment, transfer tasks, update inventory
        await this.handleDecommissionedStatusActions(equipment);
        break;
    }
  }

  private async handleMaintenanceStatusActions(equipment: MachineProps): Promise<void> {
    // Implementation would handle maintenance-specific actions
    console.log(`Equipment ${equipment.name} entered maintenance status`);
  }

  private async handleBreakdownStatusActions(equipment: MachineProps): Promise<void> {
    // Implementation would handle breakdown-specific actions
    console.log(`Equipment ${equipment.name} broke down - creating emergency repair task`);
  }

  private async handleOperationalStatusActions(
    equipment: MachineProps,
    previousStatus: EquipmentStatus
  ): Promise<void> {
    // Implementation would handle return to operational status
    console.log(`Equipment ${equipment.name} returned to operational status from ${previousStatus}`);
  }

  private async handleDecommissionedStatusActions(equipment: MachineProps): Promise<void> {
    // Implementation would handle decommissioning actions
    console.log(`Equipment ${equipment.name} has been decommissioned`);
  }

  /**
   * Notifies stakeholders of status changes
   */
  private async notifyStatusChange(
    equipment: MachineProps,
    previousStatus: EquipmentStatus,
    request: StatusChangeRequest
  ): Promise<void> {
    const message = `Equipment "${equipment.name}" status changed from ${previousStatus} to ${equipment.status}`;
    
    await notificationService.createNotification({
      id: this.generateId(),
      type: 'equipment_status_change',
      title: 'Equipment Status Changed',
      message,
      priority: this.getNotificationPriority(equipment.status as EquipmentStatus),
      equipmentId: equipment.id,
      createdAt: new Date(),
      read: false,
      metadata: {
        equipmentName: equipment.name,
        previousStatus,
        newStatus: equipment.status,
        changedBy: request.requestedBy,
        reason: request.reason
      }
    });
  }

  /**
   * Notifies approvers of pending status change requests
   */
  private async notifyApprovers(
    request: StatusChangeRequest,
    equipment: MachineProps
  ): Promise<void> {
    const message = `Status change approval required for equipment "${equipment.name}" (${request.newStatus})`;
    
    await notificationService.createNotification({
      id: this.generateId(),
      type: 'approval_required',
      title: 'Equipment Status Change Approval Required',
      message,
      priority: 'medium',
      equipmentId: equipment.id,
      createdAt: new Date(),
      read: false,
      metadata: {
        equipmentName: equipment.name,
        requestedStatus: request.newStatus,
        requestedBy: request.requestedBy,
        reason: request.reason
      }
    });
  }

  private getNotificationPriority(status: EquipmentStatus): Priority {
    switch (status) {
      case EquipmentStatus.BREAKDOWN:
        return 'high';
      case EquipmentStatus.MAINTENANCE:
        return 'medium';
      case EquipmentStatus.DECOMMISSIONED:
        return 'medium';
      default:
        return 'low';
    }
  }

  // Mock methods - would be replaced with actual API calls
  private async getEquipmentById(id: string): Promise<MachineProps | null> {
    // Mock implementation
    return null;
  }

  private async updateEquipmentStatus(equipment: MachineProps): Promise<void> {
    // Mock implementation
    console.log('Equipment status updated:', equipment);
  }

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }
}

export const equipmentStatusManager = new EquipmentStatusManagerService();