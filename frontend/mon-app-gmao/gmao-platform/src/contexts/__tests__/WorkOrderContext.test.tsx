import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { WorkOrderProvider, useWorkOrderContext } from '../WorkOrderContext';
import { WorkOrderStatus } from '../../types';

// Mock component to test the context
const TestComponent: React.FC = () => {
  const {
    state,
    updateWorkOrderStatus,
    validateStatusTransition,
    getWorkOrder
  } = useWorkOrderContext();

  const handleStatusUpdate = async () => {
    await updateWorkOrderStatus('test-work-order-1', WorkOrderStatus.IN_PROGRESS);
  };

  return (
    <div>
      <div data-testid="online-status">
        {state.isOnline ? 'Online' : 'Offline'}
      </div>
      <div data-testid="sync-queue-count">
        {state.syncQueue.length}
      </div>
      <div data-testid="work-orders-count">
        {Object.keys(state.workOrders).length}
      </div>
      <button onClick={handleStatusUpdate} data-testid="update-status">
        Update Status
      </button>
      <div data-testid="can-transition">
        {validateStatusTransition(WorkOrderStatus.ASSIGNED, WorkOrderStatus.IN_PROGRESS) ? 'Yes' : 'No'}
      </div>
    </div>
  );
};

describe('WorkOrderContext', () => {
  beforeEach(() => {
    // Mock navigator.onLine
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: true
    });
  });

  it('should provide initial state', () => {
    render(
      <WorkOrderProvider>
        <TestComponent />
      </WorkOrderProvider>
    );

    expect(screen.getByTestId('online-status')).toHaveTextContent('Online');
    expect(screen.getByTestId('sync-queue-count')).toHaveTextContent('0');
    expect(screen.getByTestId('work-orders-count')).toHaveTextContent('0');
  });

  it('should validate status transitions correctly', () => {
    render(
      <WorkOrderProvider>
        <TestComponent />
      </WorkOrderProvider>
    );

    expect(screen.getByTestId('can-transition')).toHaveTextContent('Yes');
  });

  it('should handle offline status', () => {
    // Mock offline status
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: false
    });

    render(
      <WorkOrderProvider>
        <TestComponent />
      </WorkOrderProvider>
    );

    // Trigger offline event
    fireEvent(window, new Event('offline'));

    expect(screen.getByTestId('online-status')).toHaveTextContent('Offline');
  });

  it('should add updates to sync queue when offline', async () => {
    // Mock offline status
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: false
    });

    render(
      <WorkOrderProvider>
        <TestComponent />
      </WorkOrderProvider>
    );

    // Trigger offline event
    fireEvent(window, new Event('offline'));

    // Try to update status while offline
    fireEvent.click(screen.getByTestId('update-status'));

    await waitFor(() => {
      expect(screen.getByTestId('sync-queue-count')).toHaveTextContent('1');
    });
  });

  it('should handle online/offline transitions', () => {
    render(
      <WorkOrderProvider>
        <TestComponent />
      </WorkOrderProvider>
    );

    // Go offline
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: false
    });
    fireEvent(window, new Event('offline'));
    expect(screen.getByTestId('online-status')).toHaveTextContent('Offline');

    // Go back online
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: true
    });
    fireEvent(window, new Event('online'));
    expect(screen.getByTestId('online-status')).toHaveTextContent('Online');
  });
});

describe('WorkOrderContext Status Transitions', () => {
  const TestStatusTransitions: React.FC = () => {
    const { validateStatusTransition } = useWorkOrderContext();

    return (
      <div>
        <div data-testid="assigned-to-progress">
          {validateStatusTransition(WorkOrderStatus.ASSIGNED, WorkOrderStatus.IN_PROGRESS) ? 'Valid' : 'Invalid'}
        </div>
        <div data-testid="assigned-to-completed">
          {validateStatusTransition(WorkOrderStatus.ASSIGNED, WorkOrderStatus.COMPLETED) ? 'Valid' : 'Invalid'}
        </div>
        <div data-testid="progress-to-paused">
          {validateStatusTransition(WorkOrderStatus.IN_PROGRESS, WorkOrderStatus.PAUSED) ? 'Valid' : 'Invalid'}
        </div>
        <div data-testid="completed-to-assigned">
          {validateStatusTransition(WorkOrderStatus.COMPLETED, WorkOrderStatus.ASSIGNED) ? 'Valid' : 'Invalid'}
        </div>
      </div>
    );
  };

  it('should validate correct status transitions', () => {
    render(
      <WorkOrderProvider>
        <TestStatusTransitions />
      </WorkOrderProvider>
    );

    expect(screen.getByTestId('assigned-to-progress')).toHaveTextContent('Valid');
    expect(screen.getByTestId('progress-to-paused')).toHaveTextContent('Valid');
  });

  it('should reject invalid status transitions', () => {
    render(
      <WorkOrderProvider>
        <TestStatusTransitions />
      </WorkOrderProvider>
    );

    expect(screen.getByTestId('assigned-to-completed')).toHaveTextContent('Invalid');
    expect(screen.getByTestId('completed-to-assigned')).toHaveTextContent('Invalid');
  });
});