/**
 * MaintenanceSchedulerIntegration Service Tests
 * 
 * Tests for the integration between MaintenanceScheduler and API/task system
 */

import { MaintenanceSchedulerIntegration } from '../maintenanceSchedulerIntegration';
import {
  MachineProps,
  TaskProps,
  Priority,
  EquipmentStatus,
  EquipmentCriticality,
  MaintenanceIntervalUnit,
  MaintenanceType,
  TaskType,
  TaskStatus
} from '../../types';
import * as gmaoApi from '../../api/gmaoApi';

// Mock the API
jest.mock('../../api/gmaoApi', () => ({
  createTask: jest.fn(),
  scheduleMaintenanceForEquipment: jest.fn(),
  getEquipmentById: jest.fn(),
  updateEquipment: jest.fn(),
  addMaintenanceRecord: jest.fn(),
  completeMaintenanceTask: jest.fn(),
  getMaintenanceMetrics: jest.fn(),
  getEquipment: jest.fn()
}));

const mockedGmaoApi = gmaoApi as jest.Mocked<typeof gmaoApi>;

describe('MaintenanceSchedulerIntegration', () => {
  let integration: MaintenanceSchedulerIntegration;
  let mockEquipment: MachineProps;
  let mockTask: TaskProps;

  beforeEach(() => {
    integration = new MaintenanceSchedulerIntegration();
    
    mockEquipment = {
      id: 'eq-001',
      name: 'Test Equipment',
      code: 'TEST-001',
      type: 'Pump',
      location: 'Building A',
      status: EquipmentStatus.OPERATIONAL,
      priority: Priority.STANDARD,
      manufacturer: 'TestCorp',
      model: 'Model-X',
      serialNumber: 'SN123456',
      installationDate: new Date('2023-01-01'),
      lastMaintenance: new Date('2024-01-01'),
      nextMaintenance: new Date('2024-01-31'),
      maintenanceInterval: 30,
      maintenanceIntervalUnit: MaintenanceIntervalUnit.DAYS,
      maintenanceType: MaintenanceType.CALENDAR,
      criticality: EquipmentCriticality.MEDIUM,
      downtime: 0,
      maintenanceTasks: 0
    };

    mockTask = {
      id: 'task-001',
      title: 'Preventive Maintenance - Test Equipment',
      description: 'Scheduled maintenance',
      status: TaskStatus.UPCOMING,
      priority: Priority.STANDARD,
      type: TaskType.MAINTENANCE,
      assignee: 'tech-001',
      machine: 'Test Equipment',
      location: 'Building A',
      scheduledDate: new Date('2024-02-01'),
      estimatedDuration: 120,
      isUrgent: false,
      attachments: []
    };

    // Reset mocks
    jest.clearAllMocks();
  });

  describe('scheduleAndCreateMaintenanceTasks', () => {
    it('should schedule maintenance and create tasks successfully', async () => {
      // Mock API responses
      mockedGmaoApi.createTask.mockResolvedValue(mockTask);
      mockedGmaoApi.scheduleMaintenanceForEquipment.mockResolvedValue({});

      const result = await integration.scheduleAndCreateMaintenanceTasks([mockEquipment]);

      expect(result.successful).toHaveLength(1);
      expect(result.failed).toHaveLength(0);
      expect(result.successful[0].equipment).toBe(mockEquipment);
      expect(result.successful[0].task).toBe(mockTask);
      expect(result.successful[0].scheduledMaintenance).toBeDefined();

      expect(mockedGmaoApi.createTask).toHaveBeenCalledWith(
        expect.objectContaining({
          title: expect.stringContaining('Preventive Maintenance'),
          type: TaskType.MAINTENANCE,
          machine: mockEquipment.name,
          location: mockEquipment.location
        })
      );
    });

    it('should handle equipment without maintenance configuration', async () => {
      const equipmentWithoutConfig = { ...mockEquipment };
      equipmentWithoutConfig.maintenanceInterval = undefined;

      const result = await integration.scheduleAndCreateMaintenanceTasks([equipmentWithoutConfig]);

      expect(result.successful).toHaveLength(0);
      expect(result.failed).toHaveLength(1);
      expect(result.failed[0].equipment).toBe(equipmentWithoutConfig);
      expect(result.failed[0].error).toContain('no maintenance configuration');
    });

    it('should handle task creation failures', async () => {
      mockedGmaoApi.createTask.mockRejectedValue(new Error('Task creation failed'));

      const result = await integration.scheduleAndCreateMaintenanceTasks([mockEquipment]);

      expect(result.successful).toHaveLength(0);
      expect(result.failed).toHaveLength(1);
      expect(result.failed[0].error).toContain('Failed to create maintenance task');
    });

    it('should auto-assign technician when specified', async () => {
      mockedGmaoApi.createTask.mockResolvedValue(mockTask);
      mockedGmaoApi.scheduleMaintenanceForEquipment.mockResolvedValue({});

      await integration.scheduleAndCreateMaintenanceTasks([mockEquipment], {
        autoAssign: true,
        defaultAssignee: 'tech-001'
      });

      expect(mockedGmaoApi.createTask).toHaveBeenCalledWith(
        expect.objectContaining({
          assignee: 'tech-001'
        })
      );
    });
  });

  describe('checkAndAlertOverdueMaintenance', () => {
    it('should identify overdue equipment and generate alerts', async () => {
      // Make equipment overdue
      mockEquipment.nextMaintenance = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000); // 5 days ago

      const result = await integration.checkAndAlertOverdueMaintenance([mockEquipment]);

      expect(result.overdueEquipment).toHaveLength(1);
      expect(result.overdueEquipment[0].equipmentId).toBe(mockEquipment.id);
      expect(result.overdueEquipment[0].daysOverdue).toBe(5);

      expect(result.alertsGenerated).toHaveLength(1);
      expect(result.alertsGenerated[0].equipmentId).toBe(mockEquipment.id);
      expect(result.alertsGenerated[0].type).toBe('maintenance_due');
    });

    it('should return empty results for equipment not overdue', async () => {
      // Equipment is not overdue
      mockEquipment.nextMaintenance = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000); // 5 days from now

      const result = await integration.checkAndAlertOverdueMaintenance([mockEquipment]);

      expect(result.overdueEquipment).toHaveLength(0);
      expect(result.alertsGenerated).toHaveLength(0);
    });
  });

  describe('completeMaintenanceTask', () => {
    it('should complete maintenance task and update equipment', async () => {
      const completionData = {
        completedAt: new Date('2024-02-01'),
        actualDuration: 150,
        notes: 'Maintenance completed successfully',
        technicianId: 'tech-001'
      };

      const updatedEquipment = {
        ...mockEquipment,
        lastMaintenance: completionData.completedAt,
        nextMaintenance: new Date('2024-03-02')
      };

      mockedGmaoApi.getEquipmentById.mockResolvedValue(mockEquipment);
      mockedGmaoApi.updateEquipment.mockResolvedValue(updatedEquipment);
      mockedGmaoApi.addMaintenanceRecord.mockResolvedValue({});
      mockedGmaoApi.completeMaintenanceTask.mockResolvedValue({});

      const result = await integration.completeMaintenanceTask(
        'task-001',
        'eq-001',
        completionData
      );

      expect(result.updatedEquipment).toBe(updatedEquipment);
      expect(result.maintenanceRecord).toBeDefined();
      expect(result.maintenanceRecord.equipmentId).toBe('eq-001');
      expect(result.maintenanceRecord.type).toBe('preventive');
      expect(result.nextMaintenanceDate).toBeDefined();

      expect(mockedGmaoApi.updateEquipment).toHaveBeenCalledWith('eq-001', {
        lastMaintenance: completionData.completedAt,
        nextMaintenance: expect.any(Date)
      });
    });

    it('should handle API failures gracefully', async () => {
      const completionData = {
        completedAt: new Date('2024-02-01'),
        actualDuration: 150,
        technicianId: 'tech-001'
      };

      mockedGmaoApi.getEquipmentById.mockResolvedValue(mockEquipment);
      mockedGmaoApi.updateEquipment.mockResolvedValue(mockEquipment);
      mockedGmaoApi.addMaintenanceRecord.mockRejectedValue(new Error('API Error'));
      mockedGmaoApi.completeMaintenanceTask.mockRejectedValue(new Error('API Error'));

      // Should not throw error even if API calls fail
      const result = await integration.completeMaintenanceTask(
        'task-001',
        'eq-001',
        completionData
      );

      expect(result.updatedEquipment).toBeDefined();
      expect(result.maintenanceRecord).toBeDefined();
    });
  });

  describe('getMaintenanceMetrics', () => {
    it('should return maintenance metrics from API', async () => {
      const mockMetrics = {
        total_scheduled: 10,
        total_completed: 8,
        total_overdue: 2,
        average_completion_time: 135,
        on_time_completion_rate: 0.8,
        equipment_metrics: [
          {
            equipment_id: 'eq-001',
            equipment_name: 'Test Equipment',
            scheduled_count: 5,
            completed_count: 4,
            overdue_count: 1,
            average_duration: 140
          }
        ]
      };

      mockedGmaoApi.getMaintenanceMetrics.mockResolvedValue(mockMetrics);

      const result = await integration.getMaintenanceMetrics('eq-001');

      expect(result.totalScheduled).toBe(10);
      expect(result.totalCompleted).toBe(8);
      expect(result.totalOverdue).toBe(2);
      expect(result.averageCompletionTime).toBe(135);
      expect(result.onTimeCompletionRate).toBe(0.8);
      expect(result.equipmentMetrics).toHaveLength(1);
      expect(result.equipmentMetrics![0].equipmentId).toBe('eq-001');
    });

    it('should return default metrics if API fails', async () => {
      mockedGmaoApi.getMaintenanceMetrics.mockRejectedValue(new Error('API Error'));

      const result = await integration.getMaintenanceMetrics();

      expect(result.totalScheduled).toBe(0);
      expect(result.totalCompleted).toBe(0);
      expect(result.totalOverdue).toBe(0);
      expect(result.averageCompletionTime).toBe(0);
      expect(result.onTimeCompletionRate).toBe(0);
    });
  });

  describe('bulkScheduleMaintenance', () => {
    it('should schedule maintenance for all configured equipment', async () => {
      const equipment2 = { ...mockEquipment, id: 'eq-002', name: 'Equipment 2' };
      const task2 = { ...mockTask, id: 'task-002', title: 'Preventive Maintenance - Equipment 2' };

      mockedGmaoApi.getEquipment.mockResolvedValue([mockEquipment, equipment2]);
      mockedGmaoApi.createTask
        .mockResolvedValueOnce(mockTask)
        .mockResolvedValueOnce(task2);
      mockedGmaoApi.scheduleMaintenanceForEquipment.mockResolvedValue({});

      const result = await integration.bulkScheduleMaintenance();

      expect(result.processed).toBe(2);
      expect(result.successful).toBe(2);
      expect(result.failed).toBe(0);
      expect(result.results).toHaveLength(2);
      expect(result.results[0].success).toBe(true);
      expect(result.results[1].success).toBe(true);
    });

    it('should filter equipment based on provided filter', async () => {
      const equipment2 = { ...mockEquipment, id: 'eq-002', criticality: EquipmentCriticality.CRITICAL };

      mockedGmaoApi.getEquipment.mockResolvedValue([mockEquipment, equipment2]);
      mockedGmaoApi.createTask.mockResolvedValue(mockTask);
      mockedGmaoApi.scheduleMaintenanceForEquipment.mockResolvedValue({});

      const result = await integration.bulkScheduleMaintenance({
        equipmentFilter: (eq) => eq.criticality === EquipmentCriticality.CRITICAL
      });

      expect(result.processed).toBe(1);
      expect(result.successful).toBe(1);
      expect(result.results[0].equipmentId).toBe('eq-002');
    });
  });

  describe('getOverdueMaintenanceSummary', () => {
    it('should return overdue maintenance summary', async () => {
      const overdueEquipment1 = { ...mockEquipment, id: 'eq-001' };
      overdueEquipment1.nextMaintenance = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000); // 5 days overdue

      const overdueEquipment2 = { ...mockEquipment, id: 'eq-002', criticality: EquipmentCriticality.CRITICAL };
      overdueEquipment2.nextMaintenance = new Date(Date.now() - 35 * 24 * 60 * 60 * 1000); // 35 days overdue

      const currentEquipment = { ...mockEquipment, id: 'eq-003' };
      currentEquipment.nextMaintenance = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000); // Not overdue

      mockedGmaoApi.getEquipment.mockResolvedValue([overdueEquipment1, overdueEquipment2, currentEquipment]);

      const result = await integration.getOverdueMaintenanceSummary();

      expect(result.totalOverdue).toBe(2);
      expect(result.criticalOverdue).toBe(1); // The critical equipment
      expect(result.equipmentList).toHaveLength(2);
      
      // Check overdue by days grouping
      expect(result.overdueByDays.find(group => group.range === '1-7 days')?.count).toBe(1);
      expect(result.overdueByDays.find(group => group.range === '30+ days')?.count).toBe(1);
    });

    it('should handle empty equipment list', async () => {
      mockedGmaoApi.getEquipment.mockResolvedValue([]);

      const result = await integration.getOverdueMaintenanceSummary();

      expect(result.totalOverdue).toBe(0);
      expect(result.criticalOverdue).toBe(0);
      expect(result.highPriorityOverdue).toBe(0);
      expect(result.equipmentList).toHaveLength(0);
    });
  });

  describe('error handling', () => {
    it('should handle API failures in bulk operations', async () => {
      mockedGmaoApi.getEquipment.mockRejectedValue(new Error('API Error'));

      await expect(integration.bulkScheduleMaintenance()).rejects.toThrow('Bulk maintenance scheduling failed');
    });

    it('should handle equipment retrieval failures', async () => {
      mockedGmaoApi.getEquipment.mockRejectedValue(new Error('Equipment fetch failed'));

      await expect(integration.getOverdueMaintenanceSummary()).rejects.toThrow('Failed to get overdue maintenance summary');
    });
  });
});