import { renderHook, act } from '@testing-library/react';
import { useWorkOrderState, useWorkOrdersState, useWorkOrderStatusTransitions } from '../useWorkOrderState';
import { WorkOrderProvider } from '../../contexts/WorkOrderContext';
import { WorkOrderStatus } from '../../types';
import React from 'react';

// Mock work order data
const mockWorkOrder = {
  id: 'test-work-order-1',
  taskId: 'task-1',
  technicianId: 'tech-1',
  assignedBy: 'manager-1',
  assignedAt: new Date(),
  dueDate: new Date(),
  priority: 'high' as const,
  status: WorkOrderStatus.ASSIGNED,
  title: 'Test Work Order',
  description: 'Test description',
  equipment: 'Test Equipment',
  location: 'Test Location',
  estimatedDuration: 120,
  timeTracking: [],
  materialConsumption: [],
  notes: [],
  attachments: [],
  signatures: []
};

const wrapper = ({ children }: { children: React.ReactNode }) => (
  React.createElement(WorkOrderProvider, {}, children)
);

describe('useWorkOrderState', () => {
  beforeEach(() => {
    // Mock navigator.onLine
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: true
    });
  });

  it('should return initial state', () => {
    const { result } = renderHook(
      () => useWorkOrderState({ workOrderId: 'test-work-order-1' }),
      { wrapper }
    );

    expect(result.current.workOrder).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.isOnline).toBe(true);
    expect(result.current.hasPendingChanges).toBe(false);
    expect(result.current.optimisticUpdatesCount).toBe(0);
  });

  it('should provide status transition validation', () => {
    const { result } = renderHook(
      () => useWorkOrderState({ workOrderId: 'test-work-order-1' }),
      { wrapper }
    );

    expect(result.current.canTransitionTo(WorkOrderStatus.IN_PROGRESS)).toBe(false); // No work order loaded
  });

  it('should handle offline state', () => {
    // Mock offline status
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: false
    });

    const { result } = renderHook(
      () => useWorkOrderState({ workOrderId: 'test-work-order-1' }),
      { wrapper }
    );

    expect(result.current.isOnline).toBe(false);
  });
});

describe('useWorkOrdersState', () => {
  it('should return initial state for multiple work orders', () => {
    const { result } = renderHook(
      () => useWorkOrdersState(),
      { wrapper }
    );

    expect(result.current.workOrders).toEqual([]);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.isOnline).toBe(true);
    expect(result.current.totalPendingChanges).toBe(0);
  });

  it('should filter work orders by technician', () => {
    const { result } = renderHook(
      () => useWorkOrdersState({ technicianId: 'tech-1' }),
      { wrapper }
    );

    expect(result.current.workOrders).toEqual([]);
  });

  it('should filter work orders by status', () => {
    const { result } = renderHook(
      () => useWorkOrdersState({ status: [WorkOrderStatus.ASSIGNED, WorkOrderStatus.IN_PROGRESS] }),
      { wrapper }
    );

    expect(result.current.workOrders).toEqual([]);
  });
});

describe('useWorkOrderStatusTransitions', () => {
  it('should return empty transitions for non-existent work order', () => {
    const { result } = renderHook(
      () => useWorkOrderStatusTransitions('non-existent-id'),
      { wrapper }
    );

    expect(result.current.currentStatus).toBeUndefined();
    expect(result.current.availableTransitions).toEqual([]);
  });

  it('should provide transition labels and colors', () => {
    const { result } = renderHook(
      () => useWorkOrderStatusTransitions('test-work-order-1'),
      { wrapper }
    );

    expect(result.current.getTransitionLabel(WorkOrderStatus.IN_PROGRESS)).toBe('Start Work');
    expect(result.current.getTransitionLabel(WorkOrderStatus.COMPLETED)).toBe('Complete');
    expect(result.current.getTransitionLabel(WorkOrderStatus.PAUSED)).toBe('Pause');

    expect(result.current.getTransitionColor(WorkOrderStatus.IN_PROGRESS)).toBe('green');
    expect(result.current.getTransitionColor(WorkOrderStatus.COMPLETED)).toBe('purple');
    expect(result.current.getTransitionColor(WorkOrderStatus.CANCELLED)).toBe('red');
  });

  it('should validate status transitions', () => {
    const { result } = renderHook(
      () => useWorkOrderStatusTransitions('test-work-order-1'),
      { wrapper }
    );

    // Without a work order loaded, should return false
    expect(result.current.canTransitionTo(WorkOrderStatus.IN_PROGRESS)).toBe(false);
  });
});