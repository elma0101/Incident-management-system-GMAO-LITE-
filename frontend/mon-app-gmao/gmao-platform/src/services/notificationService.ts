import { 
  NotificationMessage, 
  NotificationCategory, 
  NotificationPriority, 
  WorkOrderNotificationEvent 
} from '../contexts/NotificationContext';
import { WorkOrder, WorkOrderStatus, Priority, MaterialConsumption, DigitalSignature } from '../types';

class NotificationService {
  private static instance: NotificationService;
  private apiBaseUrl: string;

  private constructor() {
    this.apiBaseUrl = 'http://localhost:8000/api/v1';
  }

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  // Send work order assignment notification
  async sendWorkOrderAssignedNotification(workOrder: WorkOrder): Promise<void> {
    const notification: Partial<NotificationMessage> = {
      event: WorkOrderNotificationEvent.WORK_ORDER_ASSIGNED,
      category: NotificationCategory.WORK_ORDER,
      priority: this.mapPriorityToNotificationPriority(workOrder.priority),
      title: 'New Work Order Assigned',
      message: `You have been assigned work order for ${workOrder.equipment}`,
      data: {
        workOrderId: workOrder.id,
        taskId: workOrder.taskId,
        equipment: workOrder.equipment,
        location: workOrder.location,
        priority: workOrder.priority,
        dueDate: workOrder.dueDate,
        estimatedDuration: workOrder.estimatedDuration,
        canStart: true
      },
      userId: workOrder.technicianId,
      workOrderId: workOrder.id,
      taskId: workOrder.taskId
    };

    await this.sendNotification(notification);
  }

  // Send work order started notification
  async sendWorkOrderStartedNotification(workOrder: WorkOrder, technicianName: string): Promise<void> {
    const notification: Partial<NotificationMessage> = {
      event: WorkOrderNotificationEvent.WORK_ORDER_STARTED,
      category: NotificationCategory.WORK_ORDER,
      priority: NotificationPriority.MEDIUM,
      title: 'Work Order Started',
      message: `${technicianName} has started work on ${workOrder.equipment}`,
      data: {
        workOrderId: workOrder.id,
        taskId: workOrder.taskId,
        equipment: workOrder.equipment,
        technician: technicianName,
        startedAt: new Date().toISOString()
      },
      workOrderId: workOrder.id,
      taskId: workOrder.taskId
    };

    // Send to managers and supervisors
    await this.sendNotificationToRoles(notification, ['manager', 'supervisor']);
  }

  // Send work order paused notification
  async sendWorkOrderPausedNotification(
    workOrder: WorkOrder, 
    technicianName: string, 
    reason?: string
  ): Promise<void> {
    const notification: Partial<NotificationMessage> = {
      event: WorkOrderNotificationEvent.WORK_ORDER_PAUSED,
      category: NotificationCategory.WORK_ORDER,
      priority: NotificationPriority.MEDIUM,
      title: 'Work Order Paused',
      message: `${technicianName} has paused work on ${workOrder.equipment}${reason ? `: ${reason}` : ''}`,
      data: {
        workOrderId: workOrder.id,
        taskId: workOrder.taskId,
        equipment: workOrder.equipment,
        technician: technicianName,
        pauseReason: reason,
        pausedAt: new Date().toISOString()
      },
      workOrderId: workOrder.id,
      taskId: workOrder.taskId
    };

    await this.sendNotificationToRoles(notification, ['manager', 'supervisor']);
  }

  // Send work order resumed notification
  async sendWorkOrderResumedNotification(workOrder: WorkOrder, technicianName: string): Promise<void> {
    const notification: Partial<NotificationMessage> = {
      event: WorkOrderNotificationEvent.WORK_ORDER_RESUMED,
      category: NotificationCategory.WORK_ORDER,
      priority: NotificationPriority.MEDIUM,
      title: 'Work Order Resumed',
      message: `${technicianName} has resumed work on ${workOrder.equipment}`,
      data: {
        workOrderId: workOrder.id,
        taskId: workOrder.taskId,
        equipment: workOrder.equipment,
        technician: technicianName,
        resumedAt: new Date().toISOString()
      },
      workOrderId: workOrder.id,
      taskId: workOrder.taskId
    };

    await this.sendNotificationToRoles(notification, ['manager', 'supervisor']);
  }

  // Send work order completed notification
  async sendWorkOrderCompletedNotification(
    workOrder: WorkOrder, 
    technicianName: string,
    actualDuration?: number
  ): Promise<void> {
    const notification: Partial<NotificationMessage> = {
      event: WorkOrderNotificationEvent.WORK_ORDER_COMPLETED,
      category: NotificationCategory.WORK_ORDER,
      priority: NotificationPriority.HIGH,
      title: 'Work Order Completed',
      message: `${technicianName} has completed work on ${workOrder.equipment}`,
      data: {
        workOrderId: workOrder.id,
        taskId: workOrder.taskId,
        equipment: workOrder.equipment,
        technician: technicianName,
        completedAt: workOrder.completedAt,
        estimatedDuration: workOrder.estimatedDuration,
        actualDuration: actualDuration,
        efficiency: actualDuration && workOrder.estimatedDuration 
          ? (workOrder.estimatedDuration / actualDuration) * 100 
          : undefined
      },
      workOrderId: workOrder.id,
      taskId: workOrder.taskId
    };

    await this.sendNotificationToRoles(notification, ['manager', 'supervisor']);
  }

  // Send work order verified notification
  async sendWorkOrderVerifiedNotification(
    workOrder: WorkOrder, 
    verifierName: string
  ): Promise<void> {
    const notification: Partial<NotificationMessage> = {
      event: WorkOrderNotificationEvent.WORK_ORDER_VERIFIED,
      category: NotificationCategory.WORK_ORDER,
      priority: NotificationPriority.MEDIUM,
      title: 'Work Order Verified',
      message: `Work order for ${workOrder.equipment} has been verified by ${verifierName}`,
      data: {
        workOrderId: workOrder.id,
        taskId: workOrder.taskId,
        equipment: workOrder.equipment,
        verifier: verifierName,
        verifiedAt: new Date().toISOString()
      },
      userId: workOrder.technicianId,
      workOrderId: workOrder.id,
      taskId: workOrder.taskId
    };

    await this.sendNotification(notification);
  }

  // Send work order overdue notification
  async sendWorkOrderOverdueNotification(workOrder: WorkOrder): Promise<void> {
    const notification: Partial<NotificationMessage> = {
      event: WorkOrderNotificationEvent.WORK_ORDER_OVERDUE,
      category: NotificationCategory.WORK_ORDER,
      priority: NotificationPriority.URGENT,
      title: 'Work Order Overdue',
      message: `Work order for ${workOrder.equipment} is overdue`,
      data: {
        workOrderId: workOrder.id,
        taskId: workOrder.taskId,
        equipment: workOrder.equipment,
        dueDate: workOrder.dueDate,
        overdueDays: Math.floor((Date.now() - new Date(workOrder.dueDate).getTime()) / (1000 * 60 * 60 * 24))
      },
      userId: workOrder.technicianId,
      workOrderId: workOrder.id,
      taskId: workOrder.taskId
    };

    // Send to both technician and managers
    await this.sendNotification(notification);
    await this.sendNotificationToRoles(notification, ['manager', 'supervisor']);
  }

  // Send material consumption notification
  async sendMaterialConsumedNotification(
    workOrder: WorkOrder, 
    materialConsumption: MaterialConsumption,
    technicianName: string
  ): Promise<void> {
    const notification: Partial<NotificationMessage> = {
      event: WorkOrderNotificationEvent.MATERIAL_CONSUMED,
      category: NotificationCategory.WORK_ORDER,
      priority: NotificationPriority.LOW,
      title: 'Material Consumed',
      message: `${materialConsumption.materialName} consumed for ${workOrder.equipment}`,
      data: {
        workOrderId: workOrder.id,
        taskId: workOrder.taskId,
        equipment: workOrder.equipment,
        technician: technicianName,
        materialId: materialConsumption.materialId,
        materialName: materialConsumption.materialName,
        quantity: materialConsumption.quantityUsed,
        unit: materialConsumption.unit,
        warehouse: materialConsumption.warehouseName,
        cost: materialConsumption.cost
      },
      workOrderId: workOrder.id,
      taskId: workOrder.taskId
    };

    await this.sendNotificationToRoles(notification, ['manager', 'inventory_manager']);
  }

  // Send signature required notification
  async sendSignatureRequiredNotification(
    workOrder: WorkOrder, 
    signatureType: string,
    requiredRole: string
  ): Promise<void> {
    const notification: Partial<NotificationMessage> = {
      event: WorkOrderNotificationEvent.SIGNATURE_REQUIRED,
      category: NotificationCategory.WORK_ORDER,
      priority: NotificationPriority.HIGH,
      title: 'Signature Required',
      message: `${signatureType} signature required for ${workOrder.equipment}`,
      data: {
        workOrderId: workOrder.id,
        taskId: workOrder.taskId,
        equipment: workOrder.equipment,
        signatureType: signatureType,
        requiredRole: requiredRole
      },
      workOrderId: workOrder.id,
      taskId: workOrder.taskId
    };

    await this.sendNotificationToRoles(notification, [requiredRole]);
  }

  // Send signature completed notification
  async sendSignatureCompletedNotification(
    workOrder: WorkOrder, 
    signature: DigitalSignature
  ): Promise<void> {
    const notification: Partial<NotificationMessage> = {
      event: WorkOrderNotificationEvent.SIGNATURE_COMPLETED,
      category: NotificationCategory.WORK_ORDER,
      priority: NotificationPriority.MEDIUM,
      title: 'Signature Completed',
      message: `${signature.signatureType} signature completed for ${workOrder.equipment}`,
      data: {
        workOrderId: workOrder.id,
        taskId: workOrder.taskId,
        equipment: workOrder.equipment,
        signatureType: signature.signatureType,
        signerName: signature.signerName,
        signedAt: signature.timestamp
      },
      workOrderId: workOrder.id,
      taskId: workOrder.taskId
    };

    // Send to technician and managers
    await this.sendNotification({ ...notification, userId: workOrder.technicianId });
    await this.sendNotificationToRoles(notification, ['manager', 'supervisor']);
  }

  // Send work order cancelled notification
  async sendWorkOrderCancelledNotification(
    workOrder: WorkOrder, 
    cancelledBy: string,
    reason?: string
  ): Promise<void> {
    const notification: Partial<NotificationMessage> = {
      event: WorkOrderNotificationEvent.WORK_ORDER_CANCELLED,
      category: NotificationCategory.WORK_ORDER,
      priority: NotificationPriority.MEDIUM,
      title: 'Work Order Cancelled',
      message: `Work order for ${workOrder.equipment} has been cancelled${reason ? `: ${reason}` : ''}`,
      data: {
        workOrderId: workOrder.id,
        taskId: workOrder.taskId,
        equipment: workOrder.equipment,
        cancelledBy: cancelledBy,
        cancelledAt: new Date().toISOString(),
        reason: reason
      },
      userId: workOrder.technicianId,
      workOrderId: workOrder.id,
      taskId: workOrder.taskId
    };

    await this.sendNotification(notification);
  }

  // Helper method to map work order priority to notification priority
  private mapPriorityToNotificationPriority(priority: Priority): NotificationPriority {
    switch (priority) {
      case Priority.URGENT:
        return NotificationPriority.URGENT;
      case Priority.HIGH:
        return NotificationPriority.HIGH;
      case Priority.STANDARD:
        return NotificationPriority.MEDIUM;
      default:
        return NotificationPriority.MEDIUM;
    }
  }

  // Send notification to specific user
  private async sendNotification(notification: Partial<NotificationMessage>): Promise<void> {
    try {
      const response = await fetch(`${this.apiBaseUrl}/notifications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...notification,
          id: `${Date.now()}-${Math.random()}`,
          timestamp: new Date().toISOString(),
          read: false
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to send notification: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error sending notification:', error);
      // In a real application, you might want to queue this for retry
    }
  }

  // Send notification to users with specific roles
  private async sendNotificationToRoles(
    notification: Partial<NotificationMessage>, 
    roles: string[]
  ): Promise<void> {
    try {
      const response = await fetch(`${this.apiBaseUrl}/notifications/broadcast`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...notification,
          id: `${Date.now()}-${Math.random()}`,
          timestamp: new Date().toISOString(),
          read: false,
          targetRoles: roles
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to broadcast notification: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error broadcasting notification:', error);
    }
  }

  // Batch send notifications for multiple work orders
  async sendBatchNotifications(notifications: Partial<NotificationMessage>[]): Promise<void> {
    try {
      const response = await fetch(`${this.apiBaseUrl}/notifications/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          notifications: notifications.map(n => ({
            ...n,
            id: `${Date.now()}-${Math.random()}`,
            timestamp: new Date().toISOString(),
            read: false
          }))
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to send batch notifications: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error sending batch notifications:', error);
    }
  }

  // Check for overdue work orders and send notifications
  async checkAndNotifyOverdueWorkOrders(): Promise<void> {
    try {
      const response = await fetch(`${this.apiBaseUrl}/work-orders/overdue`);
      if (response.ok) {
        const overdueWorkOrders: WorkOrder[] = await response.json();
        
        for (const workOrder of overdueWorkOrders) {
          await this.sendWorkOrderOverdueNotification(workOrder);
        }
      }
    } catch (error) {
      console.error('Error checking overdue work orders:', error);
    }
  }
}

export default NotificationService;