import { renderHook, act } from '@testing-library/react';
import { usePerformanceTracking } from '../usePerformanceTracking';
import {
  WorkOrder,
  WorkOrderStatus,
  Priority,
  DateRange,
  QualityRating,
  CustomerSatisfaction
} from '../../types';

// Mock the PerformanceTrackingService
jest.mock('../../services/performanceTrackingService', () => ({
  PerformanceTrackingService: {
    generatePerformanceReport: jest.fn(),
    calculateWorkOrderMetrics: jest.fn(),
    generatePerformanceAlerts: jest.fn()
  }
}));

const mockWorkOrders: WorkOrder[] = [
  {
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
    estimatedDuration: 120,
    timeTracking: [],
    materialConsumption: [],
    notes: [],
    attachments: [],
    signatures: [],
    actualDuration: 100,
    completedAt: new Date('2024-01-01T10:00:00')
  }
];

describe('usePerformanceTracking', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with default state', () => {
    const { result } = renderHook(() =>
      usePerformanceTracking({ workOrders: [] })
    );

    expect(result.current.performanceData).toEqual([]);
    expect(result.current.performanceReport).toBeNull();
    expect(result.current.alerts).toEqual([]);
    expect(result.current.trends).toEqual([]);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('should generate report when work orders are provided', async () => {
    const mockReport = {
      id: 'report-1',
      reportType: 'technician' as const,
      period: { startDate: new Date(), endDate: new Date() },
      generatedAt: new Date(),
      generatedBy: 'system',
      data: [],
      summary: {
        totalWorkOrders: 1,
        averageEfficiency: 85,
        averageQualityRating: 4.0,
        averageCustomerSatisfaction: 4.2,
        totalMaterialWaste: 5,
        onTimeCompletionRate: 90,
        reworkRate: 10,
        topPerformers: [],
        improvementAreas: []
      }
    };

    const { PerformanceTrackingService } = require('../../services/performanceTrackingService');
    PerformanceTrackingService.generatePerformanceReport.mockReturnValue(mockReport);
    PerformanceTrackingService.generatePerformanceAlerts.mockReturnValue([]);

    const { result } = renderHook(() =>
      usePerformanceTracking({ workOrders: mockWorkOrders })
    );

    // Wait for the effect to run
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.performanceReport).toEqual(mockReport);
    expect(PerformanceTrackingService.generatePerformanceReport).toHaveBeenCalledWith(
      mockWorkOrders,
      expect.any(Object), // DateRange
      'technician',
      undefined
    );
  });

  it('should calculate metrics for individual work order', () => {
    const mockMetrics = {
      workOrderId: 'wo-1',
      completionTime: 100,
      estimatedTime: 120,
      efficiency: 120,
      materialAccuracy: 95,
      wastePercentage: 5,
      reworkRequired: false,
      completedOnTime: true
    };

    const { PerformanceTrackingService } = require('../../services/performanceTrackingService');
    PerformanceTrackingService.calculateWorkOrderMetrics.mockReturnValue(mockMetrics);

    const { result } = renderHook(() =>
      usePerformanceTracking({ workOrders: mockWorkOrders })
    );

    const metrics = result.current.calculateMetrics(mockWorkOrders[0]);

    expect(metrics).toEqual(mockMetrics);
    expect(PerformanceTrackingService.calculateWorkOrderMetrics).toHaveBeenCalledWith(mockWorkOrders[0]);
  });

  it('should submit quality rating', async () => {
    const { result } = renderHook(() =>
      usePerformanceTracking({ workOrders: mockWorkOrders })
    );

    const qualityRating: QualityRating = {
      id: 'rating-1',
      workOrderId: 'wo-1',
      ratedBy: 'user-1',
      ratedAt: new Date(),
      overallRating: 4,
      workQuality: 4,
      timeliness: 4,
      communication: 4,
      problemSolving: 4,
      followUpRequired: false
    };

    await act(async () => {
      await result.current.submitQualityRating(qualityRating);
    });

    expect(result.current.error).toBeNull();
  });

  it('should submit customer satisfaction', async () => {
    const { result } = renderHook(() =>
      usePerformanceTracking({ workOrders: mockWorkOrders })
    );

    const customerSatisfaction: CustomerSatisfaction = {
      id: 'satisfaction-1',
      workOrderId: 'wo-1',
      rating: 5,
      wouldRecommend: true,
      submittedAt: new Date(),
      followUpRequested: false
    };

    await act(async () => {
      await result.current.submitCustomerSatisfaction(customerSatisfaction);
    });

    expect(result.current.error).toBeNull();
  });

  it('should acknowledge alerts', async () => {
    const mockAlerts = [
      {
        id: 'alert-1',
        type: 'efficiency_drop' as const,
        severity: 'high' as const,
        technicianId: 'tech-1',
        message: 'Efficiency dropped',
        threshold: 70,
        actualValue: 60,
        createdAt: new Date(),
        acknowledged: false
      }
    ];

    const { result } = renderHook(() =>
      usePerformanceTracking({ workOrders: mockWorkOrders })
    );

    // Set initial alerts
    act(() => {
      (result.current as any).setAlerts?.(mockAlerts);
    });

    await act(async () => {
      await result.current.acknowledgeAlert('alert-1');
    });

    expect(result.current.error).toBeNull();
  });

  it('should get top performers by metric', async () => {
    const mockPerformanceData = [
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
        efficiency: 90,
        averageQualityRating: 4.5,
        reworkCount: 0,
        customerSatisfactionScore: 4.8,
        materialAccuracy: 98,
        wastePercentage: 2
      },
      {
        technicianId: 'tech-2',
        technicianName: 'Jane Smith',
        period: { startDate: new Date(), endDate: new Date() },
        totalAssigned: 8,
        totalCompleted: 8,
        totalInProgress: 0,
        totalOverdue: 0,
        averageCompletionTime: 110,
        totalWorkingHours: 35,
        efficiency: 85,
        averageQualityRating: 4.2,
        reworkCount: 1,
        customerSatisfactionScore: 4.5,
        materialAccuracy: 95,
        wastePercentage: 5
      }
    ];

    const mockReport = {
      id: 'report-1',
      reportType: 'technician' as const,
      period: { startDate: new Date(), endDate: new Date() },
      generatedAt: new Date(),
      generatedBy: 'system',
      data: mockPerformanceData,
      summary: {
        totalWorkOrders: 2,
        averageEfficiency: 87.5,
        averageQualityRating: 4.35,
        averageCustomerSatisfaction: 4.65,
        totalMaterialWaste: 3.5,
        onTimeCompletionRate: 90,
        reworkRate: 10,
        topPerformers: [],
        improvementAreas: []
      }
    };

    const { PerformanceTrackingService } = require('../../services/performanceTrackingService');
    PerformanceTrackingService.generatePerformanceReport.mockReturnValue(mockReport);
    PerformanceTrackingService.generatePerformanceAlerts.mockReturnValue([]);

    const { result } = renderHook(() =>
      usePerformanceTracking({ workOrders: mockWorkOrders })
    );

    // Wait for the effect to run and populate performance data
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    const topPerformers = result.current.getTopPerformers('efficiency', 1);

    expect(topPerformers).toHaveLength(1);
    expect(topPerformers[0].technicianId).toBe('tech-1'); // Higher efficiency
  });

  it('should get performance by technician', async () => {
    const mockPerformanceData = [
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
        efficiency: 90,
        averageQualityRating: 4.5,
        reworkCount: 0,
        customerSatisfactionScore: 4.8,
        materialAccuracy: 98,
        wastePercentage: 2
      }
    ];

    const mockReport = {
      id: 'report-1',
      reportType: 'technician' as const,
      period: { startDate: new Date(), endDate: new Date() },
      generatedAt: new Date(),
      generatedBy: 'system',
      data: mockPerformanceData,
      summary: {
        totalWorkOrders: 1,
        averageEfficiency: 90,
        averageQualityRating: 4.5,
        averageCustomerSatisfaction: 4.8,
        totalMaterialWaste: 2,
        onTimeCompletionRate: 100,
        reworkRate: 0,
        topPerformers: [],
        improvementAreas: []
      }
    };

    const { PerformanceTrackingService } = require('../../services/performanceTrackingService');
    PerformanceTrackingService.generatePerformanceReport.mockReturnValue(mockReport);
    PerformanceTrackingService.generatePerformanceAlerts.mockReturnValue([]);

    const { result } = renderHook(() =>
      usePerformanceTracking({ workOrders: mockWorkOrders })
    );

    // Wait for the effect to run and populate performance data
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    const performance = result.current.getPerformanceByTechnician('tech-1');

    expect(performance).toEqual(mockPerformanceData[0]);
  });

  it('should get alerts for technician', async () => {
    const mockAlerts = [
      {
        id: 'alert-1',
        type: 'efficiency_drop' as const,
        severity: 'high' as const,
        technicianId: 'tech-1',
        message: 'Efficiency dropped',
        threshold: 70,
        actualValue: 60,
        createdAt: new Date(),
        acknowledged: false
      },
      {
        id: 'alert-2',
        type: 'quality_issue' as const,
        severity: 'medium' as const,
        technicianId: 'tech-2',
        message: 'Quality issue',
        threshold: 3.0,
        actualValue: 2.5,
        createdAt: new Date(),
        acknowledged: false
      }
    ];

    const mockReport = {
      id: 'report-1',
      reportType: 'technician' as const,
      period: { startDate: new Date(), endDate: new Date() },
      generatedAt: new Date(),
      generatedBy: 'system',
      data: [],
      summary: {
        totalWorkOrders: 0,
        averageEfficiency: 0,
        averageQualityRating: 0,
        averageCustomerSatisfaction: 0,
        totalMaterialWaste: 0,
        onTimeCompletionRate: 0,
        reworkRate: 0,
        topPerformers: [],
        improvementAreas: []
      }
    };

    const { PerformanceTrackingService } = require('../../services/performanceTrackingService');
    PerformanceTrackingService.generatePerformanceReport.mockReturnValue(mockReport);
    PerformanceTrackingService.generatePerformanceAlerts.mockReturnValue(mockAlerts);

    const { result } = renderHook(() =>
      usePerformanceTracking({ workOrders: mockWorkOrders })
    );

    // Wait for the effect to run and populate alerts
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    const technicianAlerts = result.current.getAlertsForTechnician('tech-1');

    expect(technicianAlerts).toHaveLength(1);
    expect(technicianAlerts[0].technicianId).toBe('tech-1');
  });

  it('should handle errors gracefully', async () => {
    const { PerformanceTrackingService } = require('../../services/performanceTrackingService');
    PerformanceTrackingService.generatePerformanceReport.mockImplementation(() => {
      throw new Error('Test error');
    });

    const { result } = renderHook(() =>
      usePerformanceTracking({ workOrders: mockWorkOrders })
    );

    // Wait for the effect to run and handle the error
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.error).toBe('Test error');
    expect(result.current.loading).toBe(false);
  });

  it('should export report in different formats', async () => {
    const mockReport = {
      id: 'report-1',
      reportType: 'technician' as const,
      period: { startDate: new Date(), endDate: new Date() },
      generatedAt: new Date(),
      generatedBy: 'system',
      data: [],
      summary: {
        totalWorkOrders: 1,
        averageEfficiency: 85,
        averageQualityRating: 4.0,
        averageCustomerSatisfaction: 4.2,
        totalMaterialWaste: 5,
        onTimeCompletionRate: 90,
        reworkRate: 10,
        topPerformers: [],
        improvementAreas: []
      }
    };

    const { PerformanceTrackingService } = require('../../services/performanceTrackingService');
    PerformanceTrackingService.generatePerformanceReport.mockReturnValue(mockReport);
    PerformanceTrackingService.generatePerformanceAlerts.mockReturnValue([]);

    const { result } = renderHook(() =>
      usePerformanceTracking({ workOrders: mockWorkOrders })
    );

    // Wait for the effect to run and populate the report
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    // Mock URL.createObjectURL and document methods
    global.URL.createObjectURL = jest.fn(() => 'mock-url');
    global.URL.revokeObjectURL = jest.fn();
    const mockLink = {
      href: '',
      download: '',
      click: jest.fn()
    };
    document.createElement = jest.fn(() => mockLink as any);
    document.body.appendChild = jest.fn();
    document.body.removeChild = jest.fn();

    await act(async () => {
      await result.current.exportReport('json');
    });

    expect(document.createElement).toHaveBeenCalledWith('a');
    expect(mockLink.click).toHaveBeenCalled();
  });
});