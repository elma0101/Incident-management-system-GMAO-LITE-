// Inventory Service for Material Management
// Handles inventory operations, reservations, and real-time updates

import { gmaoApi } from '../api/gmaoApi';
import {
  InventoryItem,
  MaterialAvailability,
  MaterialReservation,
  MaterialReturn,
  MaterialConsumption,
  MaterialRequirement,
  InventoryAdjustment
} from '../types';

export class InventoryService {
  private static instance: InventoryService;
  private inventoryCache: Map<string, InventoryItem> = new Map();
  private availabilityCache: Map<string, MaterialAvailability> = new Map();
  private reservationCache: Map<string, MaterialReservation[]> = new Map();
  private cacheExpiry: Map<string, number> = new Map();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  private constructor() {}

  public static getInstance(): InventoryService {
    if (!InventoryService.instance) {
      InventoryService.instance = new InventoryService();
    }
    return InventoryService.instance;
  }

  // Cache management
  private isCacheValid(key: string): boolean {
    const expiry = this.cacheExpiry.get(key);
    return expiry ? Date.now() < expiry : false;
  }

  private setCacheExpiry(key: string): void {
    this.cacheExpiry.set(key, Date.now() + this.CACHE_DURATION);
  }

  private clearCache(key?: string): void {
    if (key) {
      this.inventoryCache.delete(key);
      this.availabilityCache.delete(key);
      this.reservationCache.delete(key);
      this.cacheExpiry.delete(key);
    } else {
      this.inventoryCache.clear();
      this.availabilityCache.clear();
      this.reservationCache.clear();
      this.cacheExpiry.clear();
    }
  }

  // Real-time inventory level checking
  async checkMaterialAvailability(
    materialId: string, 
    warehouseId: string, 
    forceRefresh: boolean = false
  ): Promise<MaterialAvailability> {
    const cacheKey = `${materialId}-${warehouseId}`;
    
    if (!forceRefresh && this.isCacheValid(cacheKey)) {
      const cached = this.availabilityCache.get(cacheKey);
      if (cached) return cached;
    }

    try {
      const availability = await gmaoApi.checkMaterialAvailability(materialId, warehouseId);
      
      const materialAvailability: MaterialAvailability = {
        materialId,
        warehouseId,
        available: availability.available,
        currentQuantity: availability.currentQuantity,
        reservedQuantity: availability.reservedQuantity,
        availableQuantity: availability.availableQuantity,
        minimumQuantity: availability.minimumQuantity,
        unit: availability.unit,
        lastChecked: new Date()
      };

      this.availabilityCache.set(cacheKey, materialAvailability);
      this.setCacheExpiry(cacheKey);

      return materialAvailability;
    } catch (error) {
      console.error('Failed to check material availability:', error);
      throw new Error(`Unable to check availability for material ${materialId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Material reservation during work order assignment
  async reserveMaterialsForWorkOrder(
    workOrderId: string,
    materials: MaterialRequirement[]
  ): Promise<MaterialReservation[]> {
    const reservations: MaterialReservation[] = [];
    const errors: string[] = [];

    for (const material of materials) {
      try {
        // Check availability first
        const availability = await this.checkMaterialAvailability(
          material.materialId, 
          '', // Will need to determine warehouse from material or work order
          true
        );

        if (!availability.available || availability.availableQuantity < material.requiredQuantity) {
          if (!material.isOptional) {
            errors.push(`Insufficient ${material.materialName}: required ${material.requiredQuantity}, available ${availability.availableQuantity}`);
            continue;
          }
        }

        // Create reservation
        const reservation = await gmaoApi.reserveMaterial(
          material.materialId,
          material.requiredQuantity,
          availability.warehouseId,
          workOrderId
        );

        const materialReservation: MaterialReservation = {
          id: reservation.reservationId,
          materialId: material.materialId,
          materialName: material.materialName,
          quantity: material.requiredQuantity,
          unit: material.unit,
          warehouseId: availability.warehouseId,
          warehouseName: '', // Will be populated from warehouse data
          workOrderId,
          reservedBy: 'current_user', // Should come from auth context
          reservedAt: new Date(reservation.reservedAt),
          expiresAt: new Date(reservation.expiresAt),
          status: 'active'
        };

        reservations.push(materialReservation);

        // Update cache
        this.clearCache(`${material.materialId}-${availability.warehouseId}`);
      } catch (error) {
        console.error(`Failed to reserve material ${material.materialName}:`, error);
        errors.push(`Failed to reserve ${material.materialName}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    if (errors.length > 0 && reservations.length === 0) {
      throw new Error(`Material reservation failed: ${errors.join(', ')}`);
    }

    // Cache reservations for work order
    this.reservationCache.set(workOrderId, reservations);
    this.setCacheExpiry(workOrderId);

    return reservations;
  }

  // Automatic inventory deduction on material consumption
  async consumeMaterial(
    materialId: string,
    quantity: number,
    warehouseId: string,
    workOrderId: string,
    consumedBy: string,
    notes?: string
  ): Promise<MaterialConsumption> {
    try {
      // Check availability before consumption
      const availability = await this.checkMaterialAvailability(materialId, warehouseId, true);
      
      if (quantity > availability.availableQuantity) {
        throw new Error(`Insufficient material available. Requested: ${quantity}, Available: ${availability.availableQuantity}`);
      }

      // Consume material via API
      const consumption = await gmaoApi.consumeMaterialInWorkOrder(
        materialId,
        quantity,
        warehouseId,
        workOrderId,
        consumedBy,
        notes
      );

      const materialConsumption: MaterialConsumption = {
        id: consumption.consumptionId,
        workOrderId,
        materialId,
        materialName: '', // Will need to be populated from inventory data
        quantityUsed: quantity,
        unit: availability.unit,
        warehouseId,
        warehouseName: '', // Will need to be populated from warehouse data
        consumedAt: new Date(consumption.consumedAt),
        consumedBy,
        cost: consumption.cost,
        notes
      };

      // Clear cache to force refresh
      this.clearCache(`${materialId}-${warehouseId}`);

      // Release any existing reservation for this material
      await this.releaseReservationForMaterial(workOrderId, materialId, quantity);

      return materialConsumption;
    } catch (error) {
      console.error('Failed to consume material:', error);
      throw new Error(`Material consumption failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Material return functionality for unused items
  async returnMaterial(
    materialId: string,
    quantity: number,
    warehouseId: string,
    workOrderId: string,
    returnedBy: string,
    reason?: string,
    condition: 'good' | 'damaged' | 'expired' = 'good'
  ): Promise<MaterialReturn> {
    try {
      const returnData = await gmaoApi.returnMaterialToInventory(
        materialId,
        quantity,
        warehouseId,
        workOrderId,
        returnedBy,
        reason
      );

      const materialReturn: MaterialReturn = {
        id: returnData.returnId,
        materialId,
        materialName: '', // Will need to be populated from inventory data
        quantity,
        unit: '', // Will need to be populated from inventory data
        warehouseId,
        warehouseName: '', // Will need to be populated from warehouse data
        workOrderId,
        returnedBy,
        returnedAt: new Date(returnData.returnedAt),
        reason,
        condition,
        notes: reason
      };

      // Clear cache to force refresh
      this.clearCache(`${materialId}-${warehouseId}`);

      return materialReturn;
    } catch (error) {
      console.error('Failed to return material:', error);
      throw new Error(`Material return failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Release reservation for consumed material
  private async releaseReservationForMaterial(
    workOrderId: string,
    materialId: string,
    consumedQuantity: number
  ): Promise<void> {
    try {
      const reservations = await this.getWorkOrderReservations(workOrderId);
      const materialReservations = reservations.filter(r => 
        r.materialId === materialId && r.status === 'active'
      );

      let remainingToRelease = consumedQuantity;
      
      for (const reservation of materialReservations) {
        if (remainingToRelease <= 0) break;

        const releaseQuantity = Math.min(reservation.quantity, remainingToRelease);
        
        if (releaseQuantity === reservation.quantity) {
          // Release entire reservation
          await gmaoApi.releaseReservation(reservation.id);
        } else {
          // Partial release - would need API support for partial releases
          console.warn(`Partial reservation release not implemented for reservation ${reservation.id}`);
        }

        remainingToRelease -= releaseQuantity;
      }

      // Clear reservation cache
      this.reservationCache.delete(workOrderId);
    } catch (error) {
      console.error('Failed to release material reservation:', error);
      // Don't throw error as this is a cleanup operation
    }
  }

  // Get work order reservations
  async getWorkOrderReservations(workOrderId: string, forceRefresh: boolean = false): Promise<MaterialReservation[]> {
    if (!forceRefresh && this.isCacheValid(workOrderId)) {
      const cached = this.reservationCache.get(workOrderId);
      if (cached) return cached;
    }

    try {
      const reservations = await gmaoApi.getWorkOrderMaterialReservations(workOrderId);
      
      const materialReservations: MaterialReservation[] = reservations.map(r => ({
        id: r.id,
        materialId: r.material_id,
        materialName: r.material_name,
        quantity: r.quantity,
        unit: r.unit,
        warehouseId: r.warehouse_id,
        warehouseName: r.warehouse_name,
        workOrderId: r.work_order_id,
        reservedBy: r.reserved_by,
        reservedAt: new Date(r.reserved_at),
        expiresAt: new Date(r.expires_at),
        status: r.status,
        notes: r.notes
      }));

      this.reservationCache.set(workOrderId, materialReservations);
      this.setCacheExpiry(workOrderId);

      return materialReservations;
    } catch (error) {
      console.error('Failed to get work order reservations:', error);
      return [];
    }
  }

  // Get work order material consumption
  async getWorkOrderConsumption(workOrderId: string): Promise<MaterialConsumption[]> {
    try {
      const consumption = await gmaoApi.getWorkOrderMaterialConsumption(workOrderId);
      
      return consumption.map(c => ({
        id: c.id,
        workOrderId: c.work_order_id,
        materialId: c.material_id,
        materialName: c.material_name,
        quantityUsed: c.quantity_used,
        unit: c.unit,
        warehouseId: c.warehouse_id,
        warehouseName: c.warehouse_name,
        consumedAt: new Date(c.consumed_at),
        consumedBy: c.consumed_by,
        cost: c.cost,
        notes: c.notes
      }));
    } catch (error) {
      console.error('Failed to get work order consumption:', error);
      return [];
    }
  }

  // Batch operations for multiple materials
  async batchReserveMaterials(
    workOrderId: string,
    materials: MaterialRequirement[]
  ): Promise<{ successful: MaterialReservation[], failed: { material: MaterialRequirement, error: string }[] }> {
    const successful: MaterialReservation[] = [];
    const failed: { material: MaterialRequirement, error: string }[] = [];

    for (const material of materials) {
      try {
        const reservations = await this.reserveMaterialsForWorkOrder(workOrderId, [material]);
        successful.push(...reservations);
      } catch (error) {
        failed.push({
          material,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    return { successful, failed };
  }

  // Real-time inventory updates
  async updateInventoryLevels(
    materialId: string,
    warehouseId: string,
    adjustment: number,
    reason: string
  ): Promise<InventoryAdjustment> {
    try {
      const result = await gmaoApi.updateInventoryLevels(materialId, warehouseId, adjustment, reason);
      
      const inventoryAdjustment: InventoryAdjustment = {
        id: `adj_${Date.now()}`,
        materialId: result.materialId,
        materialName: '', // Will need to be populated
        warehouseId: result.warehouseId,
        warehouseName: '', // Will need to be populated
        previousQuantity: result.previousQuantity,
        newQuantity: result.newQuantity,
        adjustment: result.adjustment,
        reason: result.reason,
        adjustmentType: 'manual',
        updatedBy: result.updatedBy,
        updatedAt: new Date(result.updatedAt)
      };

      // Clear cache to force refresh
      this.clearCache(`${materialId}-${warehouseId}`);

      return inventoryAdjustment;
    } catch (error) {
      console.error('Failed to update inventory levels:', error);
      throw new Error(`Inventory update failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Cleanup expired reservations
  async cleanupExpiredReservations(): Promise<void> {
    try {
      // This would typically be handled by a background job
      // For now, we'll just clear the cache to force refresh
      this.clearCache();
    } catch (error) {
      console.error('Failed to cleanup expired reservations:', error);
    }
  }

  // Get low stock alerts
  async getLowStockAlerts(): Promise<InventoryItem[]> {
    try {
      const inventory = await gmaoApi.getInventory();
      
      return inventory
        .filter(item => item.availableQuantity <= item.minimumQuantity)
        .map(item => ({
          id: item.id,
          title: item.title,
          code: item.code,
          description: item.description,
          availableQuantity: item.availableQuantity,
          reservedQuantity: item.reservedQuantity || 0,
          minimumQuantity: item.minimumQuantity,
          warehouse: item.warehouse,
          warehouseId: item.warehouse_id || item.warehouse.toLowerCase().replace(/\s+/g, '-'),
          area: item.area,
          type: item.type,
          unit: item.unit,
          cost: item.cost,
          supplier: item.supplier,
          lastUpdated: new Date(item.last_updated || Date.now()),
          isActive: item.is_active !== false
        }));
    } catch (error) {
      console.error('Failed to get low stock alerts:', error);
      return [];
    }
  }

  async consumeMaterialInWorkOrder(
    workOrderId: string,
    consumption: Omit<MaterialConsumption, 'id' | 'consumedAt' | 'consumedBy'>
  ): Promise<MaterialConsumption> {
    try {
      return await gmaoApi.consumeMaterialInWorkOrder(workOrderId, consumption);
    } catch (error) {
      console.error('Failed to consume material:', error);
      throw error;
    }
  }

  async returnMaterialToInventory(
    workOrderId: string, 
    materialId: string, 
    quantity: number, 
    warehouseId: string, 
    notes?: string
  ): Promise<MaterialConsumption> {
    try {
      return await gmaoApi.returnMaterialToInventory(workOrderId, materialId, quantity, warehouseId, notes);
    } catch (error) {
      console.error('Failed to return material:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const inventoryService = InventoryService.getInstance();