/**
 * MaintenanceScheduler Integration Service
 * 
 * Integrates the MaintenanceScheduler service with the API and task system
 * Provides high-level functions for maintenance scheduling operations
 */

import { 
  MaintenanceScheduler, 
  MaintenanceScheduleResult,
  OverdueMaintenanceCheck,
  MaintenanceSchedulingOptions
} from './maintenanceScheduler';
import {
  MachineProps,
  TaskProps,
  ScheduledMaintenance,
  MaintenanceRecord,
  EquipmentAlert,
  Priority
} from '../types';
import * as gmaoApi from '../api/gmaoApi';

export class MaintenanceSchedulerIntegration {
  private scheduler: MaintenanceScheduler;

  constructor(options?: MaintenanceSchedulingOptions) {
    this.scheduler = new MaintenanceScheduler(options);
  }

  /**
   * Schedule maintenance for equipment and create tasks in the system
   * Requirement 3.2: Integration with existing task creation system
   */
  async scheduleAndCreateMaintenanceTasks(
    equipment: MachineProps[],
    options?: MaintenanceSchedulingOptions & {
      autoAssign?: boolean;
      defaultAssignee?: string;
    }
  ): Promise<{
    successful: Array<{ equipment: MachineProps; task: TaskProps; scheduledMaintenance: ScheduledMaintenance }>;
    failed: Array<{ equipment: MachineProps; error: string }>;
  }> {
    const successful: Array<{ equipment: MachineProps; task: TaskProps; scheduledMaintenance: ScheduledMaintenance }> = [];
    const failed: Array<{ equipment: MachineProps; error: string }> = [];

    // Schedule maintenance for all equipment
    const scheduleResults = await this.scheduler.scheduleMaintenanceForEquipment(equipment, options);

    for (let i = 0; i < equipment.length; i++) {
      const equipmentItem = equipment[i];
      const scheduleResult = scheduleResults[i];

      if (!scheduleResult.success || !scheduleResult.scheduledMaintenance) {
        failed.push({
          equipment: equipmentItem,
          error: scheduleResult.error || 'Failed to schedule maintenance'
        });
        continue;
      }

      try {
        // Convert scheduled maintenance to task
        const taskData = this.scheduler.convertMaintenanceToTask(
          scheduleResult.scheduledMaintenance,
          equipmentItem
        );

        // Assign technician if specified
        if (options?.autoAssign && options.defaultAssignee) {
          taskData.assignee = options.defaultAssignee;
        }

        // Create task in the system
        const createdTask = await gmaoApi.createTask(taskData);

        // Store maintenance schedule in the backend
        try {
          await gmaoApi.scheduleMaintenanceForEquipment(equipmentItem.id, {
            intervalDays: equipmentItem.maintenanceInterval,
            maintenanceType: equipmentItem.maintenanceType || 'calendar',
            priority: scheduleResult.scheduledMaintenance.priority,
            estimatedDuration: scheduleResult.scheduledMaintenance.estimatedDuration,
            leadTimeDays: options?.leadTimeDays
          });
        } catch (apiError) {
          console.warn('Failed to store maintenance schedule in backend:', apiError);
          // Continue with task creation even if schedule storage fails
        }

        successful.push({
          equipment: equipmentItem,
          task: createdTask,
          scheduledMaintenance: scheduleResult.scheduledMaintenance
        });

      } catch (error) {
        failed.push({
          equipment: equipmentItem,
          error: `Failed to create maintenance task: ${error instanceof Error ? error.message : 'Unknown error'}`
        });
      }
    }

    return { successful, failed };
  }

  /**
   * Check for overdue maintenance and generate alerts
   * Requirement 3.3, 3.4: Overdue maintenance detection and notifications
   */
  async checkAndAlertOverdueMaintenance(equipment: MachineProps[]): Promise<{
    overdueEquipment: OverdueMaintenanceCheck[];
    alertsGenerated: EquipmentAlert[];
    alertsCreated: EquipmentAlert[];
  }> {
    // Check for overdue maintenance
    const overdueEquipment = this.scheduler.checkOverdueMaintenance(equipment);

    // Generate alerts
    const alertsGenerated = this.scheduler.generateMaintenanceAlerts(overdueEquipment);

    // Store alerts in the system (if backend supports it)
    const alertsCreated: EquipmentAlert[] = [];
    for (const alert of alertsGenerated) {
      try {
        // Note: This would need to be implemented in the backend
        // For now, we'll just track them locally
        alertsCreated.push(alert);
      } catch (error) {
        console.warn('Failed to create alert in backend:', error);
      }
    }

    return {
      overdueEquipment,
      alertsGenerated,
      alertsCreated
    };
  }

  /**
   * Complete maintenance task and update equipment records
   * Requirement 3.3: Automatic maintenance date updates
   */
  async completeMaintenanceTask(
    taskId: string,
    equipmentId: string,
    completionData: {
      completedAt: Date;
      actualDuration: number;
      notes?: string;
      partsUsed?: Array<{ materialId: string; quantity: number; cost?: number }>;
      technicianId: string;
    }
  ): Promise<{
    updatedEquipment: MachineProps;
    maintenanceRecord: MaintenanceRecord;
    nextMaintenanceDate?: Date;
  }> {
    try {
      // Get current equipment data
      const equipment = await gmaoApi.getEquipmentById(equipmentId);

      // Calculate updated maintenance dates
      const maintenanceUpdates = this.scheduler.updateMaintenanceDatesAfterCompletion(
        equipment,
        completionData.completedAt
      );

      // Update equipment with new maintenance dates
      const updatedEquipment = await gmaoApi.updateEquipment(equipmentId, {
        lastMaintenance: maintenanceUpdates.lastMaintenance,
        nextMaintenance: maintenanceUpdates.nextMaintenance
      });

      // Create maintenance record
      const maintenanceRecord: MaintenanceRecord = {
        id: `maint_record_${Date.now()}`,
        equipmentId,
        date: completionData.completedAt,
        type: 'preventive',
        description: `Preventive maintenance completed`,
        technician: completionData.technicianId,
        technicianId: completionData.technicianId,
        duration: completionData.actualDuration,
        notes: completionData.notes,
        status: 'completed',
        completedAt: completionData.completedAt,
        nextMaintenanceDate: maintenanceUpdates.nextMaintenance,
        partsUsed: completionData.partsUsed?.map(part => ({
          materialId: part.materialId,
          materialName: '', // Would be filled from inventory
          quantity: part.quantity,
          unit: 'units',
          warehouseId: '',
          warehouseName: ''
        })) || []
      };

      // Store maintenance record in backend
      try {
        await gmaoApi.addMaintenanceRecord(equipmentId, {
          date: completionData.completedAt.toISOString(),
          type: 'preventive',
          description: maintenanceRecord.description,
          technician: completionData.technicianId,
          duration: completionData.actualDuration,
          notes: completionData.notes
        });
      } catch (apiError) {
        console.warn('Failed to store maintenance record in backend:', apiError);
      }

      // Complete the task in the system
      try {
        await gmaoApi.completeMaintenanceTask(taskId, {
          completedAt: completionData.completedAt.toISOString(),
          actualDuration: completionData.actualDuration,
          notes: completionData.notes,
          partsUsed: completionData.partsUsed,
          nextMaintenanceDate: maintenanceUpdates.nextMaintenance?.toISOString()
        });
      } catch (apiError) {
        console.warn('Failed to complete maintenance task in backend:', apiError);
      }

      return {
        updatedEquipment,
        maintenanceRecord,
        nextMaintenanceDate: maintenanceUpdates.nextMaintenance
      };

    } catch (error) {
      throw new Error(`Failed to complete maintenance task: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get maintenance metrics and performance data
   */
  async getMaintenanceMetrics(
    equipmentId?: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<{
    totalScheduled: number;
    totalCompleted: number;
    totalOverdue: number;
    averageCompletionTime: number;
    onTimeCompletionRate: number;
    equipmentMetrics?: Array<{
      equipmentId: string;
      equipmentName: string;
      scheduledCount: number;
      completedCount: number;
      overdueCount: number;
      averageDuration: number;
    }>;
  }> {
    try {
      const metrics = await gmaoApi.getMaintenanceMetrics(
        equipmentId,
        startDate?.toISOString(),
        endDate?.toISOString()
      );

      return {
        totalScheduled: metrics.total_scheduled || 0,
        totalCompleted: metrics.total_completed || 0,
        totalOverdue: metrics.total_overdue || 0,
        averageCompletionTime: metrics.average_completion_time || 0,
        onTimeCompletionRate: metrics.on_time_completion_rate || 0,
        equipmentMetrics: metrics.equipment_metrics?.map((item: any) => ({
          equipmentId: item.equipment_id,
          equipmentName: item.equipment_name,
          scheduledCount: item.scheduled_count,
          completedCount: item.completed_count,
          overdueCount: item.overdue_count,
          averageDuration: item.average_duration
        }))
      };
    } catch (error) {
      console.warn('Failed to get maintenance metrics from backend:', error);
      
      // Return default metrics if backend call fails
      return {
        totalScheduled: 0,
        totalCompleted: 0,
        totalOverdue: 0,
        averageCompletionTime: 0,
        onTimeCompletionRate: 0
      };
    }
  }

  /**
   * Bulk schedule maintenance for all equipment with maintenance configuration
   */
  async bulkScheduleMaintenance(
    options?: MaintenanceSchedulingOptions & {
      equipmentFilter?: (equipment: MachineProps) => boolean;
      autoAssign?: boolean;
      defaultAssignee?: string;
    }
  ): Promise<{
    processed: number;
    successful: number;
    failed: number;
    results: Array<{ equipmentId: string; success: boolean; error?: string; taskId?: string }>;
  }> {
    try {
      // Get all equipment
      const allEquipment = await gmaoApi.getEquipment();

      // Filter equipment that has maintenance configuration
      let equipmentToSchedule = allEquipment.filter(eq => 
        eq.maintenanceInterval && 
        eq.maintenanceIntervalUnit &&
        (options?.equipmentFilter ? options.equipmentFilter(eq) : true)
      );

      const results = await this.scheduleAndCreateMaintenanceTasks(equipmentToSchedule, options);

      return {
        processed: equipmentToSchedule.length,
        successful: results.successful.length,
        failed: results.failed.length,
        results: [
          ...results.successful.map(item => ({
            equipmentId: item.equipment.id,
            success: true,
            taskId: item.task.id
          })),
          ...results.failed.map(item => ({
            equipmentId: item.equipment.id,
            success: false,
            error: item.error
          }))
        ]
      };

    } catch (error) {
      throw new Error(`Bulk maintenance scheduling failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get overdue maintenance summary
   */
  async getOverdueMaintenanceSummary(): Promise<{
    totalOverdue: number;
    criticalOverdue: number;
    highPriorityOverdue: number;
    overdueByDays: Array<{ range: string; count: number }>;
    equipmentList: OverdueMaintenanceCheck[];
  }> {
    try {
      // Get all equipment
      const allEquipment = await gmaoApi.getEquipment();

      // Check for overdue maintenance
      const overdueEquipment = this.scheduler.checkOverdueMaintenance(allEquipment);

      // Calculate summary statistics
      const criticalOverdue = overdueEquipment.filter(eq => eq.priority === Priority.URGENT).length;
      const highPriorityOverdue = overdueEquipment.filter(eq => eq.priority === Priority.HIGH).length;

      // Group by overdue days
      const overdueByDays = [
        { range: '1-7 days', count: overdueEquipment.filter(eq => eq.daysOverdue >= 1 && eq.daysOverdue <= 7).length },
        { range: '8-14 days', count: overdueEquipment.filter(eq => eq.daysOverdue >= 8 && eq.daysOverdue <= 14).length },
        { range: '15-30 days', count: overdueEquipment.filter(eq => eq.daysOverdue >= 15 && eq.daysOverdue <= 30).length },
        { range: '30+ days', count: overdueEquipment.filter(eq => eq.daysOverdue > 30).length }
      ];

      return {
        totalOverdue: overdueEquipment.length,
        criticalOverdue,
        highPriorityOverdue,
        overdueByDays,
        equipmentList: overdueEquipment
      };

    } catch (error) {
      throw new Error(`Failed to get overdue maintenance summary: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

// Export singleton instance with default configuration
export const maintenanceSchedulerIntegration = new MaintenanceSchedulerIntegration();

// Export factory function for custom configurations
export const createMaintenanceSchedulerIntegration = (options?: MaintenanceSchedulingOptions) => 
  new MaintenanceSchedulerIntegration(options);