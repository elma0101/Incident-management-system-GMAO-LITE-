import { useCallback, useEffect, useState } from 'react';
import { useWorkOrderContext } from '../contexts/WorkOrderContext';
import { WorkOrder, WorkOrderStatus } from '../types';

interface UseWorkOrderStateOptions {
  workOrderId: string;
  autoSync?: boolean;
  syncInterval?: number;
}

interface UseWorkOrderStateReturn {
  workOrder: WorkOrder | null;
  loading: boolean;
  error: string | null;
  isOnline: boolean;
  hasPendingChanges: boolean;
  // Status management
  updateStatus: (status: WorkOrderStatus) => Promise<void>;
  canTransitionTo: (status: WorkOrderStatus) => boolean;
  // Sync operations
  sync: () => Promise<void>;
  retry: () => Promise<void>;
  // Optimistic updates info
  optimisticUpdatesCount: number;
}

export const useWorkOrderState = ({
  workOrderId,
  autoSync = true,
  syncInterval = 30000 // 30 seconds
}: UseWorkOrderStateOptions): UseWorkOrderStateReturn => {
  const {
    state,
    getWorkOrder,
    updateWorkOrderStatus,
    syncWorkOrders,
    retryFailedUpdates,
    validateStatusTransition
  } = useWorkOrderContext();

  const [lastSyncAttempt, setLastSyncAttempt] = useState<Date | null>(null);

  const workOrder = getWorkOrder(workOrderId);
  const loading = state.loading[workOrderId] || false;
  const error = state.errors[workOrderId] || null;
  const isOnline = state.isOnline;
  const optimisticUpdates = state.optimisticUpdates[workOrderId] || [];
  const hasPendingChanges = state.syncQueue.some(update => update.workOrderId === workOrderId);

  // Auto-sync functionality
  useEffect(() => {
    if (!autoSync || !isOnline) return;

    const interval = setInterval(async () => {
      try {
        await syncWorkOrders();
        setLastSyncAttempt(new Date());
      } catch (error) {
        console.error('Auto-sync failed:', error);
      }
    }, syncInterval);

    return () => clearInterval(interval);
  }, [autoSync, isOnline, syncInterval, syncWorkOrders]);

  // Sync when coming back online
  useEffect(() => {
    if (isOnline && hasPendingChanges) {
      syncWorkOrders().catch(console.error);
    }
  }, [isOnline, hasPendingChanges, syncWorkOrders]);

  const updateStatus = useCallback(async (status: WorkOrderStatus) => {
    if (!workOrder) {
      throw new Error('Work order not found');
    }

    await updateWorkOrderStatus(workOrderId, status);
  }, [workOrder, workOrderId, updateWorkOrderStatus]);

  const canTransitionTo = useCallback((status: WorkOrderStatus): boolean => {
    if (!workOrder) return false;
    return validateStatusTransition(workOrder.status, status);
  }, [workOrder, validateStatusTransition]);

  const sync = useCallback(async () => {
    await syncWorkOrders();
    setLastSyncAttempt(new Date());
  }, [syncWorkOrders]);

  const retry = useCallback(async () => {
    await retryFailedUpdates();
    setLastSyncAttempt(new Date());
  }, [retryFailedUpdates]);

  return {
    workOrder,
    loading,
    error,
    isOnline,
    hasPendingChanges,
    updateStatus,
    canTransitionTo,
    sync,
    retry,
    optimisticUpdatesCount: optimisticUpdates.length
  };
};

// Hook for managing multiple work orders
interface UseWorkOrdersStateOptions {
  technicianId?: string;
  status?: WorkOrderStatus[];
  autoSync?: boolean;
}

interface UseWorkOrdersStateReturn {
  workOrders: WorkOrder[];
  loading: boolean;
  error: string | null;
  isOnline: boolean;
  totalPendingChanges: number;
  sync: () => Promise<void>;
  retry: () => Promise<void>;
}

export const useWorkOrdersState = ({
  technicianId,
  status,
  autoSync = true
}: UseWorkOrdersStateOptions = {}): UseWorkOrdersStateReturn => {
  const { state, syncWorkOrders, retryFailedUpdates } = useWorkOrderContext();

  const workOrders = Object.values(state.workOrders).filter(workOrder => {
    if (technicianId && workOrder.technicianId !== technicianId) return false;
    if (status && !status.includes(workOrder.status)) return false;
    return true;
  });

  const loading = Object.values(state.loading).some(Boolean);
  const error = Object.values(state.errors).find(Boolean) || null;
  const isOnline = state.isOnline;
  const totalPendingChanges = state.syncQueue.length;

  // Auto-sync functionality
  useEffect(() => {
    if (!autoSync || !isOnline) return;

    const interval = setInterval(async () => {
      try {
        await syncWorkOrders();
      } catch (error) {
        console.error('Auto-sync failed:', error);
      }
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [autoSync, isOnline, syncWorkOrders]);

  const sync = useCallback(async () => {
    await syncWorkOrders();
  }, [syncWorkOrders]);

  const retry = useCallback(async () => {
    await retryFailedUpdates();
  }, [retryFailedUpdates]);

  return {
    workOrders,
    loading,
    error,
    isOnline,
    totalPendingChanges,
    sync,
    retry
  };
};

// Hook for work order status transitions
export const useWorkOrderStatusTransitions = (workOrderId: string) => {
  const { getWorkOrder, validateStatusTransition } = useWorkOrderContext();
  const workOrder = getWorkOrder(workOrderId);

  const getAvailableTransitions = useCallback((): WorkOrderStatus[] => {
    if (!workOrder) return [];

    return Object.values(WorkOrderStatus).filter(status => 
      validateStatusTransition(workOrder.status, status)
    );
  }, [workOrder, validateStatusTransition]);

  const getTransitionLabel = useCallback((status: WorkOrderStatus): string => {
    const labels: Record<WorkOrderStatus, string> = {
      [WorkOrderStatus.ASSIGNED]: 'Assign',
      [WorkOrderStatus.IN_PROGRESS]: 'Start Work',
      [WorkOrderStatus.PAUSED]: 'Pause',
      [WorkOrderStatus.COMPLETED]: 'Complete',
      [WorkOrderStatus.VERIFIED]: 'Verify',
      [WorkOrderStatus.CANCELLED]: 'Cancel'
    };
    return labels[status] || status;
  }, []);

  const getTransitionColor = useCallback((status: WorkOrderStatus): string => {
    const colors: Record<WorkOrderStatus, string> = {
      [WorkOrderStatus.ASSIGNED]: 'blue',
      [WorkOrderStatus.IN_PROGRESS]: 'green',
      [WorkOrderStatus.PAUSED]: 'orange',
      [WorkOrderStatus.COMPLETED]: 'purple',
      [WorkOrderStatus.VERIFIED]: 'teal',
      [WorkOrderStatus.CANCELLED]: 'red'
    };
    return colors[status] || 'gray';
  }, []);

  return {
    currentStatus: workOrder?.status,
    availableTransitions: getAvailableTransitions(),
    getTransitionLabel,
    getTransitionColor,
    canTransitionTo: (status: WorkOrderStatus) => 
      workOrder ? validateStatusTransition(workOrder.status, status) : false
  };
};