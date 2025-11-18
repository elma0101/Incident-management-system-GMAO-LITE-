import { useState, useCallback } from 'react';
import { MachineProps, EquipmentAuditEntry } from '../types';
import { equipmentAuditService } from '../services/equipmentAuditService';

interface UseEquipmentAuditOptions {
  userId?: string;
  userName?: string;
  userRole?: string;
}

export const useEquipmentAudit = (options: UseEquipmentAuditOptions = {}) => {
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    userId = 'current_user',
    userName = 'Current User',
    userRole = 'technician'
  } = options;

  /**
   * Track equipment creation
   */
  const trackCreation = useCallback(async (
    equipment: MachineProps,
    reason?: string
  ): Promise<EquipmentAuditEntry | null> => {
    try {
      setIsTracking(true);
      setError(null);

      const auditEntry = await equipmentAuditService.trackEquipmentCreation(
        equipment,
        userId,
        userName,
        userRole,
        reason
      );

      return auditEntry;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to track equipment creation';
      setError(errorMessage);
      console.error('Equipment audit tracking error:', err);
      return null;
    } finally {
      setIsTracking(false);
    }
  }, [userId, userName, userRole]);

  /**
   * Track equipment updates
   */
  const trackUpdate = useCallback(async (
    previousEquipment: MachineProps,
    updatedEquipment: MachineProps,
    reason?: string
  ): Promise<EquipmentAuditEntry | null> => {
    try {
      setIsTracking(true);
      setError(null);

      const auditEntry = await equipmentAuditService.trackEquipmentUpdate(
        previousEquipment,
        updatedEquipment,
        userId,
        userName,
        userRole,
        reason
      );

      return auditEntry;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to track equipment update';
      setError(errorMessage);
      console.error('Equipment audit tracking error:', err);
      return null;
    } finally {
      setIsTracking(false);
    }
  }, [userId, userName, userRole]);

  /**
   * Track status changes
   */
  const trackStatusChange = useCallback(async (
    equipment: MachineProps,
    oldStatus: string,
    newStatus: string,
    reason?: string
  ): Promise<EquipmentAuditEntry | null> => {
    try {
      setIsTracking(true);
      setError(null);

      const auditEntry = await equipmentAuditService.trackStatusChange(
        equipment,
        oldStatus,
        newStatus,
        userId,
        userName,
        userRole,
        reason
      );

      return auditEntry;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to track status change';
      setError(errorMessage);
      console.error('Equipment audit tracking error:', err);
      return null;
    } finally {
      setIsTracking(false);
    }
  }, [userId, userName, userRole]);

  /**
   * Track file operations
   */
  const trackFileOperation = useCallback(async (
    equipmentId: string,
    action: 'file_added' | 'file_removed',
    fileName: string,
    fileType: string
  ): Promise<EquipmentAuditEntry | null> => {
    try {
      setIsTracking(true);
      setError(null);

      const auditEntry = await equipmentAuditService.trackFileChange(
        equipmentId,
        action,
        fileName,
        fileType,
        userId,
        userName,
        userRole
      );

      return auditEntry;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to track file operation';
      setError(errorMessage);
      console.error('Equipment audit tracking error:', err);
      return null;
    } finally {
      setIsTracking(false);
    }
  }, [userId, userName, userRole]);

  /**
   * Enhanced equipment operations with automatic audit tracking
   */
  const createEquipmentWithAudit = useCallback(async (
    equipment: MachineProps,
    reason?: string
  ): Promise<{ equipment: MachineProps; auditEntry: EquipmentAuditEntry | null }> => {
    // In a real implementation, this would also call the API to create the equipment
    const auditEntry = await trackCreation(equipment, reason);
    
    return {
      equipment,
      auditEntry
    };
  }, [trackCreation]);

  const updateEquipmentWithAudit = useCallback(async (
    previousEquipment: MachineProps,
    updatedEquipment: MachineProps,
    reason?: string
  ): Promise<{ equipment: MachineProps; auditEntry: EquipmentAuditEntry | null }> => {
    // In a real implementation, this would also call the API to update the equipment
    const auditEntry = await trackUpdate(previousEquipment, updatedEquipment, reason);
    
    return {
      equipment: updatedEquipment,
      auditEntry
    };
  }, [trackUpdate]);

  const changeEquipmentStatusWithAudit = useCallback(async (
    equipment: MachineProps,
    newStatus: string,
    reason?: string
  ): Promise<{ equipment: MachineProps; auditEntry: EquipmentAuditEntry | null }> => {
    const oldStatus = equipment.status;
    const updatedEquipment = { ...equipment, status: newStatus as any };
    
    // In a real implementation, this would also call the API to update the status
    const auditEntry = await trackStatusChange(equipment, oldStatus, newStatus, reason);
    
    return {
      equipment: updatedEquipment,
      auditEntry
    };
  }, [trackStatusChange]);

  /**
   * Clear error state
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // State
    isTracking,
    error,
    
    // Basic tracking methods
    trackCreation,
    trackUpdate,
    trackStatusChange,
    trackFileOperation,
    
    // Enhanced operations with audit
    createEquipmentWithAudit,
    updateEquipmentWithAudit,
    changeEquipmentStatusWithAudit,
    
    // Utility methods
    clearError
  };
};

export default useEquipmentAudit;