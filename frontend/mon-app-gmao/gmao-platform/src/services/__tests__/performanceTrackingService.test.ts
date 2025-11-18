import { PerformanceTrackingService } from '../performanceTrackingService';
import {
  WorkOrder,
  WorkOrderStatus,
  Priority,
  TechnicianPerformance,
  WorkOrderMetrics,
  DateRange,
  TimeSession,
  MaterialConsumption,
  WorkNote,
  WorkNoteType
} from '../../types';

// Mock work order data for testing
const createMockWorkOrder = (overrides: Partial<WorkOrder> = {}): WorkOrder => ({
  id: 'wo-1',
  taskId: 'task-1',
  technicianId: 'tech-1',
  assignedBy: 'manager-1',
  assignedAt: new Date('2024-01-01'),
  dueDate: new Date('2024-01-02'),
  priority: Priority.STANDARD,
  status: WorkOrderStatus.COMPLETED,
  title: 'Test Work Order',
  description: 'Test description',
  equipment: 'Test Equipment',
  location: 'Test Location',
  estimatedDuration: 120, // 2 hours in minutes
  timeTracking: [],
  materialConsumption: [],
  notes: [],
  attachments: [],
  signatures: [],
  actualDuration: 100, // 1 hour 40 minutes
  completedAt: new Date('2024-01-01T10:00:00'),
  ...overrides
});

const createMockTimeSession = (overrides: Partial<TimeSession> = {}): TimeSession => ({
  id: 'session-1',
  workOrderId: 'wo-1',
  technicianId: 'tech-1',
  startTime: new Date('2024-01-01T08:00:00'),
  endTime: new Date('2024-01-01T10:00:00'),
  totalDuration: 120,
  isActive: false,
  ...overrides
});

const createMockMaterialConsumption = (overrides: Partial<MaterialConsumption> = {}): MaterialConsumption => ({
  id: 'consumption-1',
  workOrderId: 'wo-1',
  materialId: 'material-1',
  materialName: 'Test Material',
  quantityUsed: 5,
  unit: 'pieces',
  warehouseId: 'warehouse-1',
  warehouseName: 'Main Warehouse',
  consumedAt: new Date('2024-01-01T09:00:00'),
  consumedBy: 'tech-1',
  cost: 50,
  ...overrides
});

describe('PerformanceTrackingService', () => {
  describe('calculateWorkOrderMetrics', () => {
    it('should calculate basic work order metrics correctly', () => {
      const workOrder = createMockWorkOrder({
        estimatedDuration: 120,
        actualDuration: 100,
        completedAt: new Date('2024-01-01T10:00:00'),
        dueDate: new Date('2024-01-02T10:00:00')
      });

      const metrics = PerformanceTrackingService.calculateWorkOrderMetrics(workOrder);

      expect(metrics.workOrderId).toBe('wo-1');
      expect(metrics.completionTime).toBe(100);
      expect(metrics.estimatedTime).toBe(120);
      expect(metrics.efficiency).toBe(120); // (120/100) * 100 = 120%
      expect(metrics.completedOnTime).toBe(true);
      expect(metrics.reworkRequired).toBe(false);
    });

    it('should detect when work order is completed late', () => {
      const workOrder = createMockWorkOrder({
        completedAt: new Date('2024-01-03T10:00:00'), // 1 day late
        dueDate: new Date('2024-01-02T10:00:00')
      });

      const metrics = PerformanceTrackingService.calculateWorkOrderMetrics(workOrder);

      expect(metrics.completedOnTime).toBe(false);
      expect(metrics.delayReason).toBeDefined();
    });

    it('should detect rework from notes', () => {
      const workOrder = createMockWorkOrder({
        notes: [
          {
            id: 'note-1',
            workOrderId: 'wo-1',
            content: 'Had to rework the installation due to alignment issues',
            createdAt: new Date(),
            createdBy: 'tech-1',
            type: WorkNoteType.ISSUE
          }
        ]
      });

      const metrics = PerformanceTrackingService.calculateWorkOrderMetrics(workOrder);

      expect(metrics.reworkRequired).toBe(true);
    });

    it('should cap efficiency at 200%', () => {
      const workOrder = createMockWorkOrder({
        estimatedDuration: 120,
        actualDuration: 30 // Very fast completion
      });

      const metrics = PerformanceTrackingService.calculateWorkOrderMetrics(workOrder);

      expect(metrics.efficiency).toBe(200); // Capped at 200%
    });
  });

  describe('calculateTechnicianPerformance', () => {
    it('should calculate technician performance correctly', () => {
      const period: DateRange = {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31')
      };

      const workOrders = [
        createMockWorkOrder({
          id: 'wo-1',
          technicianId: 'tech-1',
          status: WorkOrderStatus.COMPLETED,
          assignedAt: new Date('2024-01-01'),
          estimatedDuration: 120,
          actualDuration: 100,
          qualityRating: 4.5
        }),
        createMockWorkOrder({
          id: 'wo-2',
          technicianId: 'tech-1',
          status: WorkOrderStatus.COMPLETED,
          assignedAt: new Date('2024-01-02'),
          estimatedDuration: 60,
          actualDuration: 80,
          qualityRating: 4.0
        }),
        createMockWorkOrder({
          id: 'wo-3',
          technicianId: 'tech-1',
          status: WorkOrderStatus.IN_PROGRESS,
          assignedAt: new Date('2024-01-03')
        })
      ];

      const performance = PerformanceTrackingService.calculateTechnicianPerformance(
        'tech-1',
        'John Doe',
        workOrders,
        period
      );

      expect(performance.technicianId).toBe('tech-1');
      expect(performance.technicianName).toBe('John Doe');
      expect(performance.totalAssigned).toBe(3);
      expect(performance.totalCompleted).toBe(2);
      expect(performance.totalInProgress).toBe(1);
      expect(performance.averageQualityRating).toBe(4.25); // (4.5 + 4.0) / 2
    });

    it('should filter work orders by period correctly', () => {
      const period: DateRange = {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31')
      };

      const workOrders = [
        createMockWorkOrder({
          id: 'wo-1',
          technicianId: 'tech-1',
          assignedAt: new Date('2023-12-31') // Before period
        }),
        createMockWorkOrder({
          id: 'wo-2',
          technicianId: 'tech-1',
          assignedAt: new Date('2024-01-15') // Within period
        }),
        createMockWorkOrder({
          id: 'wo-3',
          technicianId: 'tech-1',
          assignedAt: new Date('2024-02-01') // After period
        })
      ];

      const performance = PerformanceTrackingService.calculateTechnicianPerformance(
        'tech-1',
        'John Doe',
        workOrders,
        period
      );

      expect(performance.totalAssigned).toBe(1); // Only wo-2 is within period
    });
  });

  describe('generatePerformanceReport', () => {
    it('should generate a complete performance report', () => {
      const period: DateRange = {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31')
      };

      const workOrders = [
        createMockWorkOrder({
          id: 'wo-1',
          technicianId: 'tech-1',
          status: WorkOrderStatus.COMPLETED,
          assignedAt: new Date('2024-01-01'),
          completedAt: new Date('2024-01-01T10:00:00'),
          dueDate: new Date('2024-01-01T12:00:00'),
          qualityRating: 4.5
        }),
        createMockWorkOrder({
          id: 'wo-2',
          technicianId: 'tech-2',
          status: WorkOrderStatus.COMPLETED,
          assignedAt: new Date('2024-01-02'),
          completedAt: new Date('2024-01-02T15:00:00'),
          dueDate: new Date('2024-01-02T14:00:00'), // Late completion
          qualityRating: 3.5
        })
      ];

      const report = PerformanceTrackingService.generatePerformanceReport(
        workOrders,
        period,
        'technician'
      );

      expect(report.reportType).toBe('technician');
      expect(report.period).toEqual(period);
      expect(report.data).toHaveLength(2); // Two technicians
      expect(report.summary.totalWorkOrders).toBe(2);
      expect(report.summary.averageQualityRating).toBe(4.0); // (4.5 + 3.5) / 2
      expect(report.summary.onTimeCompletionRate).toBe(50); // 1 out of 2 on time
    });

    it('should apply filters correctly', () => {
      const period: DateRange = {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31')
      };

      const workOrders = [
        createMockWorkOrder({
          id: 'wo-1',
          technicianId: 'tech-1',
          priority: Priority.HIGH,
          assignedAt: new Date('2024-01-01')
        }),
        createMockWorkOrder({
          id: 'wo-2',
          technicianId: 'tech-2',
          priority: Priority.STANDARD,
          assignedAt: new Date('2024-01-02')
        })
      ];

      const filters = {
        priorities: [Priority.HIGH]
      };

      const report = PerformanceTrackingService.generatePerformanceReport(
        workOrders,
        period,
        'technician',
        filters
      );

      expect(report.data).toHaveLength(1); // Only tech-1 with HIGH priority work
      expect(report.filters).toEqual(filters);
    });
  });

  describe('generatePerformanceAlerts', () => {
    it('should generate efficiency drop alerts', () => {
      const performanceData: TechnicianPerformance[] = [
        {
          technicianId: 'tech-1',
          technicianName: 'John Doe',
          period: { startDate: new Date(), endDate: new Date() },
          totalAssigned: 10,
          totalCompleted: 8,
          totalInProgress: 2,
          totalOverdue: 0,
          averageCompletionTime: 120,
          totalWorkingHours: 40,
          efficiency: 45, // Below 70% threshold
          averageQualityRating: 4.0,
          reworkCount: 1,
          customerSatisfactionScore: 4.2,
          materialAccuracy: 95,
          wastePercentage: 5
        }
      ];

      const alerts = PerformanceTrackingService.generatePerformanceAlerts(
        performanceData,
        []
      );

      expect(alerts).toHaveLength(1);
      expect(alerts[0].type).toBe('efficiency_drop');
      expect(alerts[0].severity).toBe('critical'); // Below 50%
      expect(alerts[0].technicianId).toBe('tech-1');
    });

    it('should generate material waste alerts', () => {
      const performanceData: TechnicianPerformance[] = [
        {
          technicianId: 'tech-1',
          technicianName: 'John Doe',
          period: { startDate: new Date(), endDate: new Date() },
          totalAssigned: 10,
          totalCompleted: 10,
          totalInProgress: 0,
          totalOverdue: 0,
          averageCompletionTime: 120,
          totalWorkingHours: 40,
          efficiency: 85,
          averageQualityRating: 4.0,
          reworkCount: 0,
          customerSatisfactionScore: 4.2,
          materialAccuracy: 95,
          wastePercentage: 20 // Above 15% threshold
        }
      ];

      const alerts = PerformanceTrackingService.generatePerformanceAlerts(
        performanceData,
        []
      );

      expect(alerts).toHaveLength(1);
      expect(alerts[0].type).toBe('material_waste');
      expect(alerts[0].severity).toBe('medium'); // Between 15-25%
    });

    it('should generate quality issue alerts', () => {
      const performanceData: TechnicianPerformance[] = [
        {
          technicianId: 'tech-1',
          technicianName: 'John Doe',
          period: { startDate: new Date(), endDate: new Date() },
          totalAssigned: 10,
          totalCompleted: 10,
          totalInProgress: 0,
          totalOverdue: 0,
          averageCompletionTime: 120,
          totalWorkingHours: 40,
          efficiency: 85,
          averageQualityRating: 2.5, // Below 3.0 threshold
          reworkCount: 0,
          customerSatisfactionScore: 4.2,
          materialAccuracy: 95,
          wastePercentage: 5
        }
      ];

      const alerts = PerformanceTrackingService.generatePerformanceAlerts(
        performanceData,
        []
      );

      expect(alerts).toHaveLength(1);
      expect(alerts[0].type).toBe('quality_issue');
      expect(alerts[0].severity).toBe('high'); // Between 2.0-3.0
    });
  });

  describe('calculatePerformanceTrends', () => {
    it('should calculate performance trends correctly', () => {
      const periods: DateRange[] = [
        { startDate: new Date('2024-01-01'), endDate: new Date('2024-01-31') },
        { startDate: new Date('2024-02-01'), endDate: new Date('2024-02-29') },
        { startDate: new Date('2024-03-01'), endDate: new Date('2024-03-31') }
      ];

      const performanceHistory: TechnicianPerformance[][] = [
        [{ // January
          technicianId: 'tech-1',
          technicianName: 'John Doe',
          period: periods[0],
          totalAssigned: 10,
          totalCompleted: 10,
          totalInProgress: 0,
          totalOverdue: 0,
          averageCompletionTime: 120,
          totalWorkingHours: 40,
          efficiency: 80,
          averageQualityRating: 4.0,
          reworkCount: 0,
          customerSatisfactionScore: 4.0,
          materialAccuracy: 95,
          wastePercentage: 5
        }],
        [{ // February
          technicianId: 'tech-1',
          technicianName: 'John Doe',
          period: periods[1],
          totalAssigned: 12,
          totalCompleted: 12,
          totalInProgress: 0,
          totalOverdue: 0,
          averageCompletionTime: 110,
          totalWorkingHours: 45,
          efficiency: 85,
          averageQualityRating: 4.2,
          reworkCount: 0,
          customerSatisfactionScore: 4.1,
          materialAccuracy: 96,
          wastePercentage: 4
        }],
        [{ // March
          technicianId: 'tech-1',
          technicianName: 'John Doe',
          period: periods[2],
          totalAssigned: 15,
          totalCompleted: 15,
          totalInProgress: 0,
          totalOverdue: 0,
          averageCompletionTime: 100,
          totalWorkingHours: 50,
          efficiency: 90,
          averageQualityRating: 4.5,
          reworkCount: 0,
          customerSatisfactionScore: 4.3,
          materialAccuracy: 97,
          wastePercentage: 3
        }]
      ];

      const trends = PerformanceTrackingService.calculatePerformanceTrends(
        performanceHistory,
        periods
      );

      expect(trends).toHaveLength(2); // Efficiency and Quality trends
      
      const efficiencyTrend = trends.find(t => t.metric === 'Efficiency');
      expect(efficiencyTrend).toBeDefined();
      expect(efficiencyTrend?.trend).toBe('improving'); // 80 -> 90 is > 5% improvement
      expect(efficiencyTrend?.values).toEqual([80, 85, 90]);

      const qualityTrend = trends.find(t => t.metric === 'Quality Rating');
      expect(qualityTrend).toBeDefined();
      expect(qualityTrend?.trend).toBe('improving'); // 4.0 -> 4.5 is > 5% improvement
    });
  });
});