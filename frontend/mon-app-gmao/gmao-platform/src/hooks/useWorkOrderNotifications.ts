import { useCallback, useEffect, useMemo } from 'react';
import { useNotifications, WorkOrderNotificationEvent } from '../contexts/NotificationContext';
import { WorkOrder, WorkOrderStatus, MaterialConsumption, DigitalSignature } from '../types';
import NotificationService from '../services/notificationService';

interface UseWorkOrderNotificationsReturn {
  // Notification senders
  notifyWorkOrderAssigned: (workOrder: WorkOrder) => Promise<void>;
  notifyWorkOrderStarted: (workOrder: WorkOrder, technicianName: string) => Promise<void>;
  notifyWorkOrderPaused: (workOrder: WorkOrder, technicianName: string, reason?: string) => Promise<void>;
  notifyWorkOrderResumed: (workOrder: WorkOrder, technicianName: string) => Promise<void>;
  notifyWorkOrderCompleted: (workOrder: WorkOrder, technicianName: string, actualDuration?: number) => Promise<void>;
  notifyWorkOrderVerified: (workOrder: WorkOrder, verifierName: string) => Promise<void>;
  notifyWorkOrderOverdue: (workOrder: WorkOrder) => Promise<void>;
  notifyMaterialConsumed: (workOrder: WorkOrder, material: MaterialConsumption, technicianName: string) => Promise<void>;
  notifySignatureRequired: (workOrder: WorkOrder, signatureType: string, requiredRole: string) => Promise<void>;
  notifySignatureCompleted: (workOrder: WorkOrder, signature: DigitalSignature) => Promise<void>;
  notifyWorkOrderCancelled: (workOrder: WorkOrder, cancelledBy: string, reason?: string) => Promise<void>;
  
  // Notification filters
  workOrderNotifications: any[];
  unreadWorkOrderCount: number;
  
  // Utility functions
  markWorkOrderNotificationRead: (notificationId: string) => void;
  clearWorkOrderNotifications: () => void;
  
  // Auto-check functions
  startOverdueCheck: () => void;
  stopOverdueCheck: () => void;
}

export const useWorkOrderNotifications = (): UseWorkOrderNotificationsReturn => {
  const { 
    messages, 
    markAsRead, 
    deleteMessage,
    isConnected 
  } = useNotifications();

  const notificationService = useMemo(() => NotificationService.getInstance(), []);

  // Filter work order notifications
  const workOrderNotifications = useMemo(() => {
    return messages.filter(message => 
      message.event.startsWith('work_order') || 
      message.category === 'work_order'
    );
  }, [messages]);

  // Count unread work order notifications
  const unreadWorkOrderCount = useMemo(() => {
    return workOrderNotifications.filter(notification => !notification.read).length;
  }, [workOrderNotifications]);

  // Notification sender functions
  const notifyWorkOrderAssigned = useCallback(async (workOrder: WorkOrder) => {
    await notificationService.sendWorkOrderAssignedNotification(workOrder);
  }, [notificationService]);

  const notifyWorkOrderStarted = useCallback(async (workOrder: WorkOrder, technicianName: string) => {
    await notificationService.sendWorkOrderStartedNotification(workOrder, technicianName);
  }, [notificationService]);

  const notifyWorkOrderPaused = useCallback(async (
    workOrder: WorkOrder, 
    technicianName: string, 
    reason?: string
  ) => {
    await notificationService.sendWorkOrderPausedNotification(workOrder, technicianName, reason);
  }, [notificationService]);

  const notifyWorkOrderResumed = useCallback(async (workOrder: WorkOrder, technicianName: string) => {
    await notificationService.sendWorkOrderResumedNotification(workOrder, technicianName);
  }, [notificationService]);

  const notifyWorkOrderCompleted = useCallback(async (
    workOrder: WorkOrder, 
    technicianName: string, 
    actualDuration?: number
  ) => {
    await notificationService.sendWorkOrderCompletedNotification(workOrder, technicianName, actualDuration);
  }, [notificationService]);

  const notifyWorkOrderVerified = useCallback(async (workOrder: WorkOrder, verifierName: string) => {
    await notificationService.sendWorkOrderVerifiedNotification(workOrder, verifierName);
  }, [notificationService]);

  const notifyWorkOrderOverdue = useCallback(async (workOrder: WorkOrder) => {
    await notificationService.sendWorkOrderOverdueNotification(workOrder);
  }, [notificationService]);

  const notifyMaterialConsumed = useCallback(async (
    workOrder: WorkOrder, 
    material: MaterialConsumption, 
    technicianName: string
  ) => {
    await notificationService.sendMaterialConsumedNotification(workOrder, material, technicianName);
  }, [notificationService]);

  const notifySignatureRequired = useCallback(async (
    workOrder: WorkOrder, 
    signatureType: string, 
    requiredRole: string
  ) => {
    await notificationService.sendSignatureRequiredNotification(workOrder, signatureType, requiredRole);
  }, [notificationService]);

  const notifySignatureCompleted = useCallback(async (workOrder: WorkOrder, signature: DigitalSignature) => {
    await notificationService.sendSignatureCompletedNotification(workOrder, signature);
  }, [notificationService]);

  const notifyWorkOrderCancelled = useCallback(async (
    workOrder: WorkOrder, 
    cancelledBy: string, 
    reason?: string
  ) => {
    await notificationService.sendWorkOrderCancelledNotification(workOrder, cancelledBy, reason);
  }, [notificationService]);

  // Utility functions
  const markWorkOrderNotificationRead = useCallback((notificationId: string) => {
    markAsRead(notificationId);
  }, [markAsRead]);

  const clearWorkOrderNotifications = useCallback(() => {
    workOrderNotifications.forEach(notification => {
      deleteMessage(notification.id);
    });
  }, [workOrderNotifications, deleteMessage]);

  // Auto-check for overdue work orders
  const startOverdueCheck = useCallback(() => {
    const checkInterval = setInterval(() => {
      if (isConnected) {
        notificationService.checkAndNotifyOverdueWorkOrders();
      }
    }, 5 * 60 * 1000); // Check every 5 minutes

    // Store interval ID for cleanup
    (window as any).__overdueCheckInterval = checkInterval;
  }, [notificationService, isConnected]);

  const stopOverdueCheck = useCallback(() => {
    const intervalId = (window as any).__overdueCheckInterval;
    if (intervalId) {
      clearInterval(intervalId);
      delete (window as any).__overdueCheckInterval;
    }
  }, []);

  // Auto-start overdue check when connected
  useEffect(() => {
    if (isConnected) {
      startOverdueCheck();
    } else {
      stopOverdueCheck();
    }

    return () => stopOverdueCheck();
  }, [isConnected, startOverdueCheck, stopOverdueCheck]);

  return {
    // Notification senders
    notifyWorkOrderAssigned,
    notifyWorkOrderStarted,
    notifyWorkOrderPaused,
    notifyWorkOrderResumed,
    notifyWorkOrderCompleted,
    notifyWorkOrderVerified,
    notifyWorkOrderOverdue,
    notifyMaterialConsumed,
    notifySignatureRequired,
    notifySignatureCompleted,
    notifyWorkOrderCancelled,
    
    // Notification data
    workOrderNotifications,
    unreadWorkOrderCount,
    
    // Utility functions
    markWorkOrderNotificationRead,
    clearWorkOrderNotifications,
    
    // Auto-check functions
    startOverdueCheck,
    stopOverdueCheck
  };
};

export default useWorkOrderNotifications;