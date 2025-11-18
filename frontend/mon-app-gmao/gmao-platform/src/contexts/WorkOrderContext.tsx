import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { WorkOrder, WorkOrderStatus, TimeSession, MaterialConsumption, DigitalSignature } from '../types';

// Work Order State Management Types
interface WorkOrderState {
  workOrders: Record<string, WorkOrder>;
  loading: Record<string, boolean>;
  errors: Record<string, string>;
  syncQueue: WorkOrderUpdate[];
  isOnline: boolean;
  lastSync: Date | null;
  optimisticUpdates: Record<string, WorkOrderUpdate[]>;
}

interface WorkOrderUpdate {
  id: string;
  workOrderId: string;
  type: 'status' | 'time_session' | 'material_consumption' | 'signature' | 'notes';
  data: any;
  timestamp: Date;
  retryCount: number;
}

interface WorkOrderContextType {
  state: WorkOrderState;
  // Work Order Operations
  getWorkOrder: (id: string) => WorkOrder | null;
  updateWorkOrderStatus: (id: string, status: WorkOrderStatus, optimistic?: boolean) => Promise<void>;
  addTimeSession: (workOrderId: string, session: Partial<TimeSession>) => Promise<void>;
  addMaterialConsumption: (workOrderId: string, consumption: MaterialConsumption) => Promise<void>;
  addSignature: (workOrderId: string, signature: DigitalSignature) => Promise<void>;
  // Sync Operations
  syncWorkOrders: () => Promise<void>;
  retryFailedUpdates: () => Promise<void>;
  // Validation
  validateStatusTransition: (currentStatus: WorkOrderStatus, newStatus: WorkOrderStatus) => boolean;
  // Conflict Resolution
  resolveConflict: (workOrderId: string, serverVersion: WorkOrder, localVersion: WorkOrder) => WorkOrder;
}

// Valid status transitions
const VALID_TRANSITIONS: Record<WorkOrderStatus, WorkOrderStatus[]> = {
  [WorkOrderStatus.ASSIGNED]: [WorkOrderStatus.IN_PROGRESS, WorkOrderStatus.CANCELLED],
  [WorkOrderStatus.IN_PROGRESS]: [WorkOrderStatus.PAUSED, WorkOrderStatus.COMPLETED, WorkOrderStatus.CANCELLED],
  [WorkOrderStatus.PAUSED]: [WorkOrderStatus.IN_PROGRESS, WorkOrderStatus.CANCELLED],
  [WorkOrderStatus.COMPLETED]: [WorkOrderStatus.VERIFIED, WorkOrderStatus.IN_PROGRESS],
  [WorkOrderStatus.VERIFIED]: [],
  [WorkOrderStatus.CANCELLED]: [WorkOrderStatus.ASSIGNED]
};

// Action Types
type WorkOrderAction =
  | { type: 'SET_WORK_ORDERS'; payload: WorkOrder[] }
  | { type: 'UPDATE_WORK_ORDER'; payload: { id: string; updates: Partial<WorkOrder> } }
  | { type: 'SET_LOADING'; payload: { id: string; loading: boolean } }
  | { type: 'SET_ERROR'; payload: { id: string; error: string } }
  | { type: 'ADD_TO_SYNC_QUEUE'; payload: WorkOrderUpdate }
  | { type: 'REMOVE_FROM_SYNC_QUEUE'; payload: string }
  | { type: 'SET_ONLINE_STATUS'; payload: boolean }
  | { type: 'SET_LAST_SYNC'; payload: Date }
  | { type: 'ADD_OPTIMISTIC_UPDATE'; payload: { workOrderId: string; update: WorkOrderUpdate } }
  | { type: 'REMOVE_OPTIMISTIC_UPDATE'; payload: { workOrderId: string; updateId: string } }
  | { type: 'CLEAR_OPTIMISTIC_UPDATES'; payload: string };

// Initial State
const initialState: WorkOrderState = {
  workOrders: {},
  loading: {},
  errors: {},
  syncQueue: [],
  isOnline: navigator.onLine,
  lastSync: null,
  optimisticUpdates: {}
};

// Reducer
function workOrderReducer(state: WorkOrderState, action: WorkOrderAction): WorkOrderState {
  switch (action.type) {
    case 'SET_WORK_ORDERS':
      return {
        ...state,
        workOrders: action.payload.reduce((acc, wo) => ({ ...acc, [wo.id]: wo }), {})
      };
    
    case 'UPDATE_WORK_ORDER':
      return {
        ...state,
        workOrders: {
          ...state.workOrders,
          [action.payload.id]: {
            ...state.workOrders[action.payload.id],
            ...action.payload.updates
          }
        }
      };
    
    case 'SET_LOADING':
      return {
        ...state,
        loading: {
          ...state.loading,
          [action.payload.id]: action.payload.loading
        }
      };
    
    case 'SET_ERROR':
      return {
        ...state,
        errors: {
          ...state.errors,
          [action.payload.id]: action.payload.error
        }
      };
    
    case 'ADD_TO_SYNC_QUEUE':
      return {
        ...state,
        syncQueue: [...state.syncQueue, action.payload]
      };
    
    case 'REMOVE_FROM_SYNC_QUEUE':
      return {
        ...state,
        syncQueue: state.syncQueue.filter(update => update.id !== action.payload)
      };
    
    case 'SET_ONLINE_STATUS':
      return {
        ...state,
        isOnline: action.payload
      };
    
    case 'SET_LAST_SYNC':
      return {
        ...state,
        lastSync: action.payload
      };
    
    case 'ADD_OPTIMISTIC_UPDATE':
      return {
        ...state,
        optimisticUpdates: {
          ...state.optimisticUpdates,
          [action.payload.workOrderId]: [
            ...(state.optimisticUpdates[action.payload.workOrderId] || []),
            action.payload.update
          ]
        }
      };
    
    case 'REMOVE_OPTIMISTIC_UPDATE':
      return {
        ...state,
        optimisticUpdates: {
          ...state.optimisticUpdates,
          [action.payload.workOrderId]: (state.optimisticUpdates[action.payload.workOrderId] || [])
            .filter(update => update.id !== action.payload.updateId)
        }
      };
    
    case 'CLEAR_OPTIMISTIC_UPDATES':
      return {
        ...state,
        optimisticUpdates: {
          ...state.optimisticUpdates,
          [action.payload]: []
        }
      };
    
    default:
      return state;
  }
}

const WorkOrderContext = createContext<WorkOrderContextType | null>(null);

export const useWorkOrderContext = () => {
  const context = useContext(WorkOrderContext);
  if (!context) {
    throw new Error('useWorkOrderContext must be used within a WorkOrderProvider');
  }
  return context;
};

interface WorkOrderProviderProps {
  children: React.ReactNode;
}

export const WorkOrderProvider: React.FC<WorkOrderProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(workOrderReducer, initialState);

  // Online/Offline Detection
  useEffect(() => {
    const handleOnline = () => {
      dispatch({ type: 'SET_ONLINE_STATUS', payload: true });
      // Trigger sync when coming back online
      syncWorkOrders();
    };

    const handleOffline = () => {
      dispatch({ type: 'SET_ONLINE_STATUS', payload: false });
    };

    // Set initial online status
    dispatch({ type: 'SET_ONLINE_STATUS', payload: navigator.onLine });

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Validate status transitions
  const validateStatusTransition = useCallback((currentStatus: WorkOrderStatus, newStatus: WorkOrderStatus): boolean => {
    return VALID_TRANSITIONS[currentStatus]?.includes(newStatus) || false;
  }, []);

  // Get work order with optimistic updates applied
  const getWorkOrder = useCallback((id: string): WorkOrder | null => {
    const baseWorkOrder = state.workOrders[id];
    if (!baseWorkOrder) return null;

    // Apply optimistic updates
    const optimisticUpdates = state.optimisticUpdates[id] || [];
    return optimisticUpdates.reduce((workOrder, update) => {
      switch (update.type) {
        case 'status':
          return { ...workOrder, status: update.data.status };
        case 'time_session':
          return {
            ...workOrder,
            timeTracking: [...workOrder.timeTracking, update.data]
          };
        case 'material_consumption':
          return {
            ...workOrder,
            materialConsumption: [...workOrder.materialConsumption, update.data]
          };
        case 'signature':
          return {
            ...workOrder,
            signatures: [...workOrder.signatures, update.data]
          };
        default:
          return workOrder;
      }
    }, baseWorkOrder);
  }, [state.workOrders, state.optimisticUpdates]);

  // Create update and add to sync queue
  const createUpdate = useCallback((workOrderId: string, type: WorkOrderUpdate['type'], data: any): WorkOrderUpdate => {
    return {
      id: `${workOrderId}-${type}-${Date.now()}`,
      workOrderId,
      type,
      data,
      timestamp: new Date(),
      retryCount: 0
    };
  }, []);

  // Update work order status
  const updateWorkOrderStatus = useCallback(async (id: string, status: WorkOrderStatus, optimistic = true) => {
    const currentWorkOrder = state.workOrders[id];
    
    // If work order doesn't exist, just add to sync queue
    if (!currentWorkOrder) {
      const update = createUpdate(id, 'status', { status });
      dispatch({ type: 'ADD_TO_SYNC_QUEUE', payload: update });
      return;
    }

    // Validate transition
    if (!validateStatusTransition(currentWorkOrder.status, status)) {
      throw new Error(`Invalid status transition from ${currentWorkOrder.status} to ${status}`);
    }

    const update = createUpdate(id, 'status', { status });

    if (optimistic) {
      // Apply optimistic update
      dispatch({ type: 'ADD_OPTIMISTIC_UPDATE', payload: { workOrderId: id, update } });
    }

    if (state.isOnline) {
      try {
        // Attempt immediate sync
        await syncUpdate(update);
        dispatch({ type: 'REMOVE_OPTIMISTIC_UPDATE', payload: { workOrderId: id, updateId: update.id } });
        dispatch({ type: 'UPDATE_WORK_ORDER', payload: { id, updates: { status } } });
      } catch (error) {
        // Add to sync queue for retry
        dispatch({ type: 'ADD_TO_SYNC_QUEUE', payload: update });
        throw error;
      }
    } else {
      // Add to sync queue for later
      dispatch({ type: 'ADD_TO_SYNC_QUEUE', payload: update });
    }
  }, [state.workOrders, state.isOnline, validateStatusTransition, createUpdate]);

  // Add time session
  const addTimeSession = useCallback(async (workOrderId: string, session: Partial<TimeSession>) => {
    const fullSession: TimeSession = {
      id: `session-${Date.now()}`,
      workOrderId,
      technicianId: session.technicianId || '',
      startTime: session.startTime || new Date(),
      endTime: session.endTime,
      pausedTime: session.pausedTime || 0,
      pauseReason: session.pauseReason,
      totalDuration: session.totalDuration || 0,
      isActive: session.isActive || false
    };

    const update = createUpdate(workOrderId, 'time_session', fullSession);

    // Apply optimistic update
    dispatch({ type: 'ADD_OPTIMISTIC_UPDATE', payload: { workOrderId, update } });

    if (state.isOnline) {
      try {
        await syncUpdate(update);
        dispatch({ type: 'REMOVE_OPTIMISTIC_UPDATE', payload: { workOrderId, updateId: update.id } });
        
        const currentWorkOrder = state.workOrders[workOrderId];
        if (currentWorkOrder) {
          dispatch({
            type: 'UPDATE_WORK_ORDER',
            payload: {
              id: workOrderId,
              updates: {
                timeTracking: [...currentWorkOrder.timeTracking, fullSession]
              }
            }
          });
        }
      } catch (error) {
        dispatch({ type: 'ADD_TO_SYNC_QUEUE', payload: update });
        throw error;
      }
    } else {
      dispatch({ type: 'ADD_TO_SYNC_QUEUE', payload: update });
    }
  }, [state.workOrders, state.isOnline, createUpdate]);

  // Add material consumption
  const addMaterialConsumption = useCallback(async (workOrderId: string, consumption: MaterialConsumption) => {
    const update = createUpdate(workOrderId, 'material_consumption', consumption);

    // Apply optimistic update
    dispatch({ type: 'ADD_OPTIMISTIC_UPDATE', payload: { workOrderId, update } });

    if (state.isOnline) {
      try {
        await syncUpdate(update);
        dispatch({ type: 'REMOVE_OPTIMISTIC_UPDATE', payload: { workOrderId, updateId: update.id } });
        
        const currentWorkOrder = state.workOrders[workOrderId];
        if (currentWorkOrder) {
          dispatch({
            type: 'UPDATE_WORK_ORDER',
            payload: {
              id: workOrderId,
              updates: {
                materialConsumption: [...currentWorkOrder.materialConsumption, consumption]
              }
            }
          });
        }
      } catch (error) {
        dispatch({ type: 'ADD_TO_SYNC_QUEUE', payload: update });
        throw error;
      }
    } else {
      dispatch({ type: 'ADD_TO_SYNC_QUEUE', payload: update });
    }
  }, [state.workOrders, state.isOnline, createUpdate]);

  // Add signature
  const addSignature = useCallback(async (workOrderId: string, signature: DigitalSignature) => {
    const update = createUpdate(workOrderId, 'signature', signature);

    // Apply optimistic update
    dispatch({ type: 'ADD_OPTIMISTIC_UPDATE', payload: { workOrderId, update } });

    if (state.isOnline) {
      try {
        await syncUpdate(update);
        dispatch({ type: 'REMOVE_OPTIMISTIC_UPDATE', payload: { workOrderId, updateId: update.id } });
        
        const currentWorkOrder = state.workOrders[workOrderId];
        if (currentWorkOrder) {
          dispatch({
            type: 'UPDATE_WORK_ORDER',
            payload: {
              id: workOrderId,
              updates: {
                signatures: [...currentWorkOrder.signatures, signature]
              }
            }
          });
        }
      } catch (error) {
        dispatch({ type: 'ADD_TO_SYNC_QUEUE', payload: update });
        throw error;
      }
    } else {
      dispatch({ type: 'ADD_TO_SYNC_QUEUE', payload: update });
    }
  }, [state.workOrders, state.isOnline, createUpdate]);

  // Sync individual update
  const syncUpdate = async (update: WorkOrderUpdate): Promise<void> => {
    // This would integrate with your actual API
    // For now, we'll simulate the API call
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (Math.random() > 0.1) { // 90% success rate
          resolve();
        } else {
          reject(new Error('Network error'));
        }
      }, 100);
    });
  };

  // Sync all pending updates
  const syncWorkOrders = useCallback(async () => {
    if (!state.isOnline || state.syncQueue.length === 0) return;

    const updates = [...state.syncQueue];
    
    for (const update of updates) {
      try {
        await syncUpdate(update);
        dispatch({ type: 'REMOVE_FROM_SYNC_QUEUE', payload: update.id });
        
        // Clear corresponding optimistic update
        dispatch({
          type: 'REMOVE_OPTIMISTIC_UPDATE',
          payload: { workOrderId: update.workOrderId, updateId: update.id }
        });
        
        // Apply the update to the actual work order
        const workOrder = state.workOrders[update.workOrderId];
        if (workOrder) {
          let updates: Partial<WorkOrder> = {};
          
          switch (update.type) {
            case 'status':
              updates.status = update.data.status;
              break;
            case 'time_session':
              updates.timeTracking = [...workOrder.timeTracking, update.data];
              break;
            case 'material_consumption':
              updates.materialConsumption = [...workOrder.materialConsumption, update.data];
              break;
            case 'signature':
              updates.signatures = [...workOrder.signatures, update.data];
              break;
          }
          
          dispatch({
            type: 'UPDATE_WORK_ORDER',
            payload: { id: update.workOrderId, updates }
          });
        }
      } catch (error) {
        // Increment retry count
        const updatedUpdate = { ...update, retryCount: update.retryCount + 1 };
        
        if (updatedUpdate.retryCount < 3) {
          // Update the sync queue with incremented retry count
          dispatch({ type: 'REMOVE_FROM_SYNC_QUEUE', payload: update.id });
          dispatch({ type: 'ADD_TO_SYNC_QUEUE', payload: updatedUpdate });
        } else {
          // Max retries reached, remove from queue and log error
          dispatch({ type: 'REMOVE_FROM_SYNC_QUEUE', payload: update.id });
          dispatch({
            type: 'SET_ERROR',
            payload: { id: update.workOrderId, error: `Failed to sync ${update.type} after 3 retries` }
          });
        }
      }
    }

    dispatch({ type: 'SET_LAST_SYNC', payload: new Date() });
  }, [state.isOnline, state.syncQueue, state.workOrders]);

  // Retry failed updates
  const retryFailedUpdates = useCallback(async () => {
    await syncWorkOrders();
  }, [syncWorkOrders]);

  // Conflict resolution
  const resolveConflict = useCallback((workOrderId: string, serverVersion: WorkOrder, localVersion: WorkOrder): WorkOrder => {
    // Simple conflict resolution strategy: server wins for most fields,
    // but merge arrays (time tracking, materials, signatures)
    const resolved: WorkOrder = {
      ...serverVersion,
      timeTracking: [
        ...serverVersion.timeTracking,
        ...localVersion.timeTracking.filter(local => 
          !serverVersion.timeTracking.some(server => server.id === local.id)
        )
      ],
      materialConsumption: [
        ...serverVersion.materialConsumption,
        ...localVersion.materialConsumption.filter(local =>
          !serverVersion.materialConsumption.some(server => server.id === local.id)
        )
      ],
      signatures: [
        ...serverVersion.signatures,
        ...localVersion.signatures.filter(local =>
          !serverVersion.signatures.some(server => server.id === local.id)
        )
      ]
    };

    return resolved;
  }, []);

  const contextValue: WorkOrderContextType = {
    state,
    getWorkOrder,
    updateWorkOrderStatus,
    addTimeSession,
    addMaterialConsumption,
    addSignature,
    syncWorkOrders,
    retryFailedUpdates,
    validateStatusTransition,
    resolveConflict
  };

  return (
    <WorkOrderContext.Provider value={contextValue}>
      {children}
    </WorkOrderContext.Provider>
  );
};