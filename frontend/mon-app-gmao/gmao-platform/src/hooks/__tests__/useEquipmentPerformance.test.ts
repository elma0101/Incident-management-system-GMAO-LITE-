import { renderHook, waitFor } from '@testing-library/react';
import { useEquipmentPerformance } from '../useEquipmentPerformance';
import { MachineProps, MaintenanceRecord } from '../../types';

// Mock the performance service
jest.mock('../../services/equipmentPerformanceService', () => ({
  EquipmentPerformanceService: {
    calculatePerformanceMetrics: jest.fn(),
    generatePerformanceTrend: jest.fn(),
    checkPerformanceAlerts: jest.fn()
  }
}));

import { EquipmentPerformanceService } from '../../services/equipmentPerformanceService';

const mockEquipment: MachineProps = {
  id: 'eq1',
  name: 'Test Equipment',
  type: 'Machine',
  status: 'operational',
  location: 'Factory A',
  efficiency: 85
};

const mockMaintenanceRecords: MaintenanceRecord[] = [
  {
    id: '1',
    equipmentId: 'eq1',
    date: new Date('2024-01-01'),
    type: 'corrective',
    description: 'Repair',
    technician: 'Tech 1',
    technicianId: 'tech1',
    duration: 4,
    cost: 200,
    partsUsed: [],
    notes: 'Fixed',
    status: 'completed',
    completedAt: new Date('2024-01-01')
  }
];

const mockMetrics = {
  mtbf: 720,
  mttr: 4,
  availabilityRate: 95,
  performanceScore: 85,
  efficiency: 85,
  totalDowntime: 10,
  failureCount: 1,
  maintenanceCount: 2
};

const mockTrend = [
  {
    date: new Date('2024-01-01'),
    mtbf: 720,
    mttr: 4,
    availabilityRate: 95,
    performanceScore: 85
  }
];

const mockAlerts = [
  {
    id: 'alert1',
    equipmentId: 'eq1',
    type: 'mtbf_degraded' as const,
    severity: 'warning' as const,
    message: 'MTBF degraded',
    threshold: 168,
    currentValue: 100,
    createdAt: new Date()
  }
];

describe('useEquipmentPerformance', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (EquipmentPerformanceService.calculatePerformanceMetrics as jest.Mock).mockReturnValue(mockMetrics);
    (EquipmentPerformanceService.generatePerformanceTrend as jest.Mock).mockReturnValue(mockTrend);
    (EquipmentPerformanceService.checkPerformanceAlerts as jest.Mock).mockReturnValue(mockAlerts);
  });

  it('should initialize with default values', () => {
    const { result } = renderHook(() =>
      useEquipmentPerformance(null, [], { equipmentId: 'eq1' })
    );

    expect(result.current.currentMetrics).toBeNull();
    expect(result.current.performanceTrend).toEqual([]);
    expect(result.current.performanceAlerts).toEqual([]);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('should calculate metrics when equipment and maintenance records are provided', async () => {
    const { result } = renderHook(() =>
      useEquipmentPerformance(mockEquipment, mockMaintenanceRecords, { equipmentId: 'eq1' })
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.currentMetrics).toEqual(mockMetrics);
    expect(result.current.performanceTrend).toEqual(mockTrend);
    expect(result.current.performanceAlerts).toEqual(mockAlerts);
    expect(result.current.error).toBeNull();
  });

  it('should handle calculation errors gracefully', async () => {
    const errorMessage = 'Calculation failed';
    (EquipmentPerformanceService.calculatePerformanceMetrics as jest.Mock).mockImplementation(() => {
      throw new Error(errorMessage);
    });

    const { result } = renderHook(() =>
      useEquipmentPerformance(mockEquipment, mockMaintenanceRecords, { equipmentId: 'eq1' })
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe(errorMessage);
    expect(result.current.currentMetrics).toBeNull();
  });

  it('should refresh metrics when refreshMetrics is called', async () => {
    const { result } = renderHook(() =>
      useEquipmentPerformance(mockEquipment, mockMaintenanceRecords, { equipmentId: 'eq1' })
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // Clear previous calls
    jest.clearAllMocks();

    // Call refresh
    await result.current.refreshMetrics();

    expect(EquipmentPerformanceService.calculatePerformanceMetrics).toHaveBeenCalled();
    expect(EquipmentPerformanceService.generatePerformanceTrend).toHaveBeenCalled();
    expect(EquipmentPerformanceService.checkPerformanceAlerts).toHaveBeenCalled();
  });

  it('should calculate metrics for custom period', async () => {
    const { result } = renderHook(() =>
      useEquipmentPerformance(mockEquipment, mockMaintenanceRecords, { equipmentId: 'eq1' })
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-01-31');

    const customMetrics = await result.current.calculateMetricsForPeriod(startDate, endDate);

    expect(EquipmentPerformanceService.calculatePerformanceMetrics).toHaveBeenCalledWith(
      mockEquipment,
      mockMaintenanceRecords,
      startDate,
      endDate,
      expect.any(Number)
    );
    expect(customMetrics).toEqual(mockMetrics);
  });

  it('should return null for custom period when no equipment', async () => {
    const { result } = renderHook(() =>
      useEquipmentPerformance(null, mockMaintenanceRecords, { equipmentId: 'eq1' })
    );

    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-01-31');

    const customMetrics = await result.current.calculateMetricsForPeriod(startDate, endDate);

    expect(customMetrics).toBeNull();
  });

  it('should use custom options', async () => {
    const options = {
      equipmentId: 'eq1',
      periodDays: 60,
      trendDays: 180,
      autoRefresh: false,
      refreshInterval: 600000
    };

    renderHook(() =>
      useEquipmentPerformance(mockEquipment, mockMaintenanceRecords, options)
    );

    await waitFor(() => {
      expect(EquipmentPerformanceService.calculatePerformanceMetrics).toHaveBeenCalled();
    });

    // Check that the service was called with the correct period
    const callArgs = (EquipmentPerformanceService.calculatePerformanceMetrics as jest.Mock).mock.calls[0];
    const totalHours = callArgs[4];
    expect(totalHours).toBe(60 * 24); // 60 days * 24 hours
  });

  it('should recalculate when equipment or maintenance records change', async () => {
    const { result, rerender } = renderHook(
      ({ equipment, records }) =>
        useEquipmentPerformance(equipment, records, { equipmentId: 'eq1' }),
      {
        initialProps: {
          equipment: mockEquipment,
          records: mockMaintenanceRecords
        }
      }
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // Clear previous calls
    jest.clearAllMocks();

    // Update maintenance records
    const newRecords = [
      ...mockMaintenanceRecords,
      {
        id: '2',
        equipmentId: 'eq1',
        date: new Date('2024-02-01'),
        type: 'preventive' as const,
        description: 'Maintenance',
        technician: 'Tech 2',
        technicianId: 'tech2',
        duration: 2,
        cost: 100,
        partsUsed: [],
        notes: 'Routine',
        status: 'completed' as const,
        completedAt: new Date('2024-02-01')
      }
    ];

    rerender({
      equipment: mockEquipment,
      records: newRecords
    });

    await waitFor(() => {
      expect(EquipmentPerformanceService.calculatePerformanceMetrics).toHaveBeenCalled();
    });
  });

  it('should handle auto-refresh when enabled', async () => {
    jest.useFakeTimers();

    const { result } = renderHook(() =>
      useEquipmentPerformance(mockEquipment, mockMaintenanceRecords, {
        equipmentId: 'eq1',
        autoRefresh: true,
        refreshInterval: 1000
      })
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // Clear initial calls
    jest.clearAllMocks();

    // Fast-forward time
    jest.advanceTimersByTime(1000);

    await waitFor(() => {
      expect(EquipmentPerformanceService.calculatePerformanceMetrics).toHaveBeenCalled();
    });

    jest.useRealTimers();
  });

  it('should cleanup auto-refresh interval on unmount', () => {
    jest.useFakeTimers();
    const clearIntervalSpy = jest.spyOn(global, 'clearInterval');

    const { unmount } = renderHook(() =>
      useEquipmentPerformance(mockEquipment, mockMaintenanceRecords, {
        equipmentId: 'eq1',
        autoRefresh: true,
        refreshInterval: 1000
      })
    );

    unmount();

    expect(clearIntervalSpy).toHaveBeenCalled();

    jest.useRealTimers();
    clearIntervalSpy.mockRestore();
  });
});