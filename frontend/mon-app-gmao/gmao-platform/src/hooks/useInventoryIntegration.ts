// Custom hooks for inventory integration
// Provides React hooks for material management operations

import { useState, useEffect, useCallback } from 'react';
import { inventoryService } from '../services/inventoryService';
import {
  MaterialAvailability,
  MaterialReservation,
  MaterialReturn,
  MaterialConsumption,
  MaterialRequirement,
  InventoryItem,
  InventoryAdjustment
} from '../types';

// Hook for checking material availability
export const useMaterialAvailability = (materialId: string, warehouseId: string) => {
  const [availability, setAvailability] = useState<MaterialAvailability | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkAvailability = useCallback(async (forceRefresh: boolean = false) => {
    if (!materialId || !warehouseId) return;

    setLoading(true);
    setError(null);

    try {
      const result = await inventoryService.checkMaterialAvailability(materialId, warehouseId, forceRefresh);
      setAvailability(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check availability');
    } finally {
      setLoading(false);
    }
  }, [materialId, warehouseId]);

  useEffect(() => {
    checkAvailability();
  }, [checkAvailability]);

  return {
    availability,
    loading,
    error,
    refetch: () => checkAvailability(true)
  };
};

// Hook for material reservations
export const useMaterialReservations = (workOrderId: string) => {
  const [reservations, setReservations] = useState<MaterialReservation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReservations = useCallback(async (forceRefresh: boolean = false) => {
    if (!workOrderId) return;

    setLoading(true);
    setError(null);

    try {
      const result = await inventoryService.getWorkOrderReservations(workOrderId, forceRefresh);
      setReservations(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch reservations');
    } finally {
      setLoading(false);
    }
  }, [workOrderId]);

  const reserveMaterials = useCallback(async (materials: MaterialRequirement[]) => {
    setLoading(true);
    setError(null);

    try {
      const result = await inventoryService.reserveMaterialsForWorkOrder(workOrderId, materials);
      setReservations(prev => [...prev, ...result]);
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reserve materials';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [workOrderId]);

  useEffect(() => {
    fetchReservations();
  }, [fetchReservations]);

  return {
    reservations,
    loading,
    error,
    reserveMaterials,
    refetch: () => fetchReservations(true)
  };
};

// Hook for material consumption
export const useMaterialConsumption = (workOrderId: string) => {
  const [consumption, setConsumption] = useState<MaterialConsumption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchConsumption = useCallback(async () => {
    if (!workOrderId) return;

    setLoading(true);
    setError(null);

    try {
      const result = await inventoryService.getWorkOrderConsumption(workOrderId);
      setConsumption(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch consumption');
    } finally {
      setLoading(false);
    }
  }, [workOrderId]);

  const consumeMaterial = useCallback(async (
    materialId: string,
    quantity: number,
    warehouseId: string,
    notes?: string
  ) => {
    if (!workOrderId) {
      throw new Error('Work order ID is required for material consumption');
    }

    try {
      setLoading(true);
      const result = await inventoryService.consumeMaterialInWorkOrder(
        workOrderId,
        {
          materialId,
          quantity,
          warehouseId,
          notes,
          consumedAt: new Date(),
        }
      );
      await fetchConsumption();
      return result;
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to consume material');
      throw error;
    } finally {
      setLoading(false);
    }
  }, [workOrderId, fetchConsumption]);

  const returnMaterial = useCallback(async (
    materialId: string,
    quantity: number,
    warehouseId: string,
    reason?: string
  ) => {
    if (!workOrderId) {
      throw new Error('Work order ID is required for material return');
    }

    try {
      setLoading(true);
      const result = await inventoryService.returnMaterialToInventory(
        workOrderId,
        materialId,
        quantity,
        warehouseId,
        reason
      );
      await fetchConsumption();
      return result;
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to return material');
      throw error;
    } finally {
      setLoading(false);
    }
  }, [workOrderId, fetchConsumption]);

  useEffect(() => {
    fetchConsumption();
  }, [fetchConsumption]);

  return {
    consumption,
    loading,
    error,
    consumeMaterial,
    returnMaterial,
    refetch: fetchConsumption
  };
};

// Hook for low stock alerts
export const useLowStockAlerts = () => {
  const [alerts, setAlerts] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await inventoryService.getLowStockAlerts();
      setAlerts(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch low stock alerts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAlerts();
    
    // Set up periodic refresh for low stock alerts
    const interval = setInterval(fetchAlerts, 5 * 60 * 1000); // 5 minutes
    
    return () => clearInterval(interval);
  }, [fetchAlerts]);

  return {
    alerts,
    loading,
    error,
    refetch: fetchAlerts
  };
};

// Hook for inventory adjustments
export const useInventoryAdjustments = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const adjustInventory = useCallback(async (
    materialId: string,
    warehouseId: string,
    adjustment: number,
    reason: string
  ) => {
    setLoading(true);
    setError(null);

    try {
      const result = await inventoryService.updateInventoryLevels(
        materialId,
        warehouseId,
        adjustment,
        reason
      );
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to adjust inventory';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    adjustInventory
  };
};

// Combined hook for complete material management
export const useMaterialManagement = (workOrderId: string) => {
  const reservations = useMaterialReservations(workOrderId);
  const consumption = useMaterialConsumption(workOrderId);
  const lowStock = useLowStockAlerts();
  const adjustments = useInventoryAdjustments();

  const checkMaterialAvailability = useCallback(async (materialId: string, warehouseId: string) => {
    return inventoryService.checkMaterialAvailability(materialId, warehouseId, true);
  }, []);

  const batchReserveMaterials = useCallback(async (materials: MaterialRequirement[]) => {
    return inventoryService.batchReserveMaterials(workOrderId, materials);
  }, [workOrderId]);

  return {
    // Reservations
    reservations: reservations.reservations,
    reservationsLoading: reservations.loading,
    reservationsError: reservations.error,
    reserveMaterials: reservations.reserveMaterials,
    batchReserveMaterials,
    
    // Consumption
    consumption: consumption.consumption,
    consumptionLoading: consumption.loading,
    consumptionError: consumption.error,
    consumeMaterial: consumption.consumeMaterial,
    returnMaterial: consumption.returnMaterial,
    
    // Low stock alerts
    lowStockAlerts: lowStock.alerts,
    lowStockLoading: lowStock.loading,
    lowStockError: lowStock.error,
    
    // Adjustments
    adjustmentsLoading: adjustments.loading,
    adjustmentsError: adjustments.error,
    adjustInventory: adjustments.adjustInventory,
    
    // Utilities
    checkMaterialAvailability,
    
    // Refresh functions
    refetchReservations: reservations.refetch,
    refetchConsumption: consumption.refetch,
    refetchLowStock: lowStock.refetch
  };
};