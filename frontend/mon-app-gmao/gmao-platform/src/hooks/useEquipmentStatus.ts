import { useState, useEffect, useCallback } from 'react';
import { EquipmentStatus, MachineProps } from '../types';
import { 
  equipmentStatusManager, 
  StatusChangeRequest, 
  StatusHistoryEntry,
  EquipmentAvailability 
} from '../services/equipmentStatusManager';

export interface UseEquipmentStatusReturn {
  // Status management
  requestStatusChange: (request: Omit<StatusChangeRequest, 'requestedBy'>) => Promise<{
    success: boolean;
    requiresApproval: boolean;
    errors?: string[];
  }>;
  validateStatusTransition: (
    equipment: MachineProps,
    newStatus: EquipmentStatus,
    userRole: string
  ) => { isValid: boolean; errors: string[] };
  
  // Availability checking
  checkEquipmentAvailability: (equipment: MachineProps) => EquipmentAvailability;
  getAvailableEquipment: (equipmentList: MachineProps[]) => MachineProps[];
  
  // History and approvals
  getStatusHistory: (equipmentId: string) => StatusHistoryEntry[];
  getPendingApprovals: (equipmentId?: string) => StatusChangeRequest[];
  approveStatusChange: (
    equipmentId: string,
    requestId: string,
    approvedBy: string,
    notes?: string
  ) => Promise<{ success: boolean; errors?: string[] }>;
  
  // State
  loading: boolean;
  error: string | null;
}

export const useEquipmentStatus = (currentUserId?: string): UseEquipmentStatusReturn => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestStatusChange = useCallback(async (
    request: Omit<StatusChangeRequest, 'requestedBy'>
  ) => {
    if (!currentUserId) {
      return { success: false, requiresApproval: false, errors: ['User not authenticated'] };
    }

    setLoading(true);
    setError(null);

    try {
      const fullRequest: StatusChangeRequest = {
        ...request,
        requestedBy: currentUserId
      };

      const result = await equipmentStatusManager.requestStatusChange(fullRequest);
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      return { success: false, requiresApproval: false, errors: [errorMessage] };
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  const validateStatusTransition = useCallback((
    equipment: MachineProps,
    newStatus: EquipmentStatus,
    userRole: string
  ) => {
    return equipmentStatusManager.validateStatusTransition(equipment, newStatus, userRole);
  }, []);

  const checkEquipmentAvailability = useCallback((equipment: MachineProps) => {
    return equipmentStatusManager.checkEquipmentAvailability(equipment);
  }, []);

  const getAvailableEquipment = useCallback((equipmentList: MachineProps[]) => {
    return equipmentList.filter(equipment => {
      const availability = equipmentStatusManager.checkEquipmentAvailability(equipment);
      return availability.isAvailable;
    });
  }, []);

  const getStatusHistory = useCallback((equipmentId: string) => {
    return equipmentStatusManager.getStatusHistory(equipmentId);
  }, []);

  const getPendingApprovals = useCallback((equipmentId?: string) => {
    return equipmentStatusManager.getPendingApprovals(equipmentId);
  }, []);

  const approveStatusChange = useCallback(async (
    equipmentId: string,
    requestId: string,
    approvedBy: string,
    notes?: string
  ) => {
    setLoading(true);
    setError(null);

    try {
      const result = await equipmentStatusManager.approveStatusChange(
        equipmentId,
        requestId,
        approvedBy,
        notes
      );
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      return { success: false, errors: [errorMessage] };
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    requestStatusChange,
    validateStatusTransition,
    checkEquipmentAvailability,
    getAvailableEquipment,
    getStatusHistory,
    getPendingApprovals,
    approveStatusChange,
    loading,
    error
  };
};

// Hook for monitoring equipment status changes
export const useEquipmentStatusMonitor = (equipmentIds: string[]) => {
  const [statusUpdates, setStatusUpdates] = useState<Map<string, EquipmentStatus>>(new Map());
  const [availabilityUpdates, setAvailabilityUpdates] = useState<Map<string, EquipmentAvailability>>(new Map());

  useEffect(() => {
    // This would typically set up real-time listeners for status changes
    // For now, we'll simulate periodic checks
    const interval = setInterval(() => {
      // Check for status updates
      equipmentIds.forEach(id => {
        // In a real implementation, this would check for actual updates
        // For now, we'll just maintain the current state
      });
    }, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, [equipmentIds]);

  const refreshStatus = useCallback((equipmentId: string, equipment: MachineProps) => {
    const status = equipment.status as EquipmentStatus;
    const availability = equipmentStatusManager.checkEquipmentAvailability(equipment);
    
    setStatusUpdates(prev => new Map(prev).set(equipmentId, status));
    setAvailabilityUpdates(prev => new Map(prev).set(equipmentId, availability));
  }, []);

  return {
    statusUpdates,
    availabilityUpdates,
    refreshStatus
  };
};

// Hook for equipment status statistics
export const useEquipmentStatusStats = (equipmentList: MachineProps[]) => {
  const [stats, setStats] = useState({
    operational: 0,
    maintenance: 0,
    breakdown: 0,
    standby: 0,
    testing: 0,
    decommissioned: 0,
    totalAvailable: 0,
    totalUnavailable: 0
  });

  useEffect(() => {
    const newStats = {
      operational: 0,
      maintenance: 0,
      breakdown: 0,
      standby: 0,
      testing: 0,
      decommissioned: 0,
      totalAvailable: 0,
      totalUnavailable: 0
    };

    equipmentList.forEach(equipment => {
      const status = equipment.status as EquipmentStatus;
      const availability = equipmentStatusManager.checkEquipmentAvailability(equipment);

      // Count by status
      switch (status) {
        case EquipmentStatus.OPERATIONAL:
          newStats.operational++;
          break;
        case EquipmentStatus.MAINTENANCE:
          newStats.maintenance++;
          break;
        case EquipmentStatus.BREAKDOWN:
          newStats.breakdown++;
          break;
        case EquipmentStatus.STANDBY:
          newStats.standby++;
          break;
        case EquipmentStatus.TESTING:
          newStats.testing++;
          break;
        case EquipmentStatus.DECOMMISSIONED:
          newStats.decommissioned++;
          break;
      }

      // Count by availability
      if (availability.isAvailable) {
        newStats.totalAvailable++;
      } else {
        newStats.totalUnavailable++;
      }
    });

    setStats(newStats);
  }, [equipmentList]);

  return stats;
};