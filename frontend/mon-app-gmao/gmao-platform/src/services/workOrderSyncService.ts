import { WorkOrder, WorkOrderStatus, TimeSession, MaterialConsumption, DigitalSignature } from '../types';

interface WorkOrderUpdate {
  id: string;
  workOrderId: string;
  type: 'status' | 'time_session' | 'material_consumption' | 'signature' | 'notes';
  data: any;
  timestamp: Date;
  retryCount: number;
}

interface SyncResult {
  success: boolean;
  error?: string;
  conflictResolution?: 'server_wins' | 'client_wins' | 'merged';
}

class WorkOrderSyncService {
  private readonly STORAGE_KEY = 'workorder_offline_data';
  private readonly SYNC_QUEUE_KEY = 'workorder_sync_queue';
  private readonly LAST_SYNC_KEY = 'workorder_last_sync';

  // Offline Storage Management
  saveToOfflineStorage(workOrders: Record<string, WorkOrder>): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(workOrders));
    } catch (error) {
      console.error('Failed to save work orders to offline storage:', error);
    }
  }

  loadFromOfflineStorage(): Record<string, WorkOrder> {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch (error) {
      console.error('Failed to load work orders from offline storage:', error);
      return {};
    }
  }

  // Sync Queue Management
  saveSyncQueue(queue: WorkOrderUpdate[]): void {
    try {
      localStorage.setItem(this.SYNC_QUEUE_KEY, JSON.stringify(queue));
    } catch (error) {
      console.error('Failed to save sync queue:', error);
    }
  }

  loadSyncQueue(): WorkOrderUpdate[] {
    try {
      const stored = localStorage.getItem(this.SYNC_QUEUE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Failed to load sync queue:', error);
      return [];
    }
  }

  clearSyncQueue(): void {
    localStorage.removeItem(this.SYNC_QUEUE_KEY);
  }

  // Last Sync Timestamp
  setLastSyncTime(timestamp: Date): void {
    localStorage.setItem(this.LAST_SYNC_KEY, timestamp.toISOString());
  }

  getLastSyncTime(): Date | null {
    const stored = localStorage.getItem(this.LAST_SYNC_KEY);
    return stored ? new Date(stored) : null;
  }

  // API Integration Methods
  async fetchWorkOrders(technicianId?: string): Promise<WorkOrder[]> {
    try {
      const url = technicianId 
        ? `/api/v1/work-orders?technician=${technicianId}`
        : '/api/v1/work-orders';
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Failed to fetch work orders:', error);
      throw error;
    }
  }

  async syncWorkOrderUpdate(update: WorkOrderUpdate): Promise<SyncResult> {
    try {
      const endpoint = this.getUpdateEndpoint(update);
      const response = await fetch(endpoint.url, {
        method: endpoint.method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(update.data)
      });

      if (!response.ok) {
        if (response.status === 409) {
          // Conflict detected
          const serverData = await response.json();
          return {
            success: false,
            error: 'Conflict detected',
            conflictResolution: 'server_wins' // Default strategy
          };
        }
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return { success: true };
    } catch (error) {
      console.error('Failed to sync work order update:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private getUpdateEndpoint(update: WorkOrderUpdate): { url: string; method: string } {
    const baseUrl = `/api/v1/work-orders/${update.workOrderId}`;
    
    switch (update.type) {
      case 'status':
        return {
          url: `${baseUrl}/status`,
          method: 'PUT'
        };
      case 'time_session':
        return {
          url: `${baseUrl}/time-sessions`,
          method: 'POST'
        };
      case 'material_consumption':
        return {
          url: `${baseUrl}/material-consumption`,
          method: 'POST'
        };
      case 'signature':
        return {
          url: `${baseUrl}/signatures`,
          method: 'POST'
        };
      case 'notes':
        return {
          url: `${baseUrl}/notes`,
          method: 'POST'
        };
      default:
        throw new Error(`Unknown update type: ${update.type}`);
    }
  }

  // Conflict Resolution
  resolveConflict(
    localWorkOrder: WorkOrder,
    serverWorkOrder: WorkOrder,
    strategy: 'server_wins' | 'client_wins' | 'merge' = 'merge'
  ): WorkOrder {
    switch (strategy) {
      case 'server_wins':
        return serverWorkOrder;
      
      case 'client_wins':
        return localWorkOrder;
      
      case 'merge':
      default:
        return this.mergeWorkOrders(localWorkOrder, serverWorkOrder);
    }
  }

  private mergeWorkOrders(local: WorkOrder, server: WorkOrder): WorkOrder {
    // Merge strategy: server wins for basic fields, merge arrays
    const merged: WorkOrder = {
      ...server, // Server data takes precedence for basic fields
      
      // Merge time tracking sessions
      timeTracking: this.mergeArrays(
        local.timeTracking,
        server.timeTracking,
        'id'
      ),
      
      // Merge material consumption
      materialConsumption: this.mergeArrays(
        local.materialConsumption,
        server.materialConsumption,
        'id'
      ),
      
      // Merge signatures
      signatures: this.mergeArrays(
        local.signatures,
        server.signatures,
        'id'
      ),
      
      // Merge notes if they exist
      notes: this.mergeArrays(
        local.notes || [],
        server.notes || [],
        'id'
      ),
      
      // Use the most recent timestamp for certain fields
      actualDuration: Math.max(local.actualDuration || 0, server.actualDuration || 0),
      completedAt: this.getMostRecent(local.completedAt, server.completedAt)
    };

    return merged;
  }

  private mergeArrays<T extends { id: string }>(
    localArray: T[],
    serverArray: T[],
    idField: keyof T
  ): T[] {
    const merged = [...serverArray];
    
    // Add local items that don't exist on server
    for (const localItem of localArray) {
      const existsOnServer = serverArray.some(
        serverItem => serverItem[idField] === localItem[idField]
      );
      
      if (!existsOnServer) {
        merged.push(localItem);
      }
    }
    
    return merged;
  }

  private getMostRecent(date1?: Date, date2?: Date): Date | undefined {
    if (!date1) return date2;
    if (!date2) return date1;
    return date1 > date2 ? date1 : date2;
  }

  // Batch Sync Operations
  async syncBatch(updates: WorkOrderUpdate[]): Promise<{ successful: string[]; failed: WorkOrderUpdate[] }> {
    const successful: string[] = [];
    const failed: WorkOrderUpdate[] = [];

    for (const update of updates) {
      try {
        const result = await this.syncWorkOrderUpdate(update);
        if (result.success) {
          successful.push(update.id);
        } else {
          failed.push(update);
        }
      } catch (error) {
        failed.push(update);
      }
    }

    return { successful, failed };
  }

  // Network Status Detection
  isOnline(): boolean {
    return navigator.onLine;
  }

  // Retry Logic with Exponential Backoff
  async retryWithBackoff<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        
        if (attempt === maxRetries) {
          throw lastError;
        }

        // Exponential backoff with jitter
        const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw lastError!;
  }

  // Data Validation
  validateWorkOrderUpdate(update: WorkOrderUpdate): boolean {
    if (!update.id || !update.workOrderId || !update.type || !update.timestamp) {
      return false;
    }

    switch (update.type) {
      case 'status':
        return this.isValidStatus(update.data?.status);
      
      case 'time_session':
        return this.isValidTimeSession(update.data);
      
      case 'material_consumption':
        return this.isValidMaterialConsumption(update.data);
      
      case 'signature':
        return this.isValidSignature(update.data);
      
      default:
        return false;
    }
  }

  private isValidStatus(status: any): boolean {
    return Object.values(WorkOrderStatus).includes(status);
  }

  private isValidTimeSession(session: any): boolean {
    return session && 
           typeof session.id === 'string' &&
           session.startTime &&
           typeof session.totalDuration === 'number';
  }

  private isValidMaterialConsumption(consumption: any): boolean {
    return consumption &&
           typeof consumption.id === 'string' &&
           typeof consumption.materialId === 'string' &&
           typeof consumption.quantityUsed === 'number' &&
           consumption.quantityUsed > 0;
  }

  private isValidSignature(signature: any): boolean {
    return signature &&
           typeof signature.id === 'string' &&
           typeof signature.signatureData === 'string' &&
           signature.timestamp;
  }

  // Cleanup old data
  cleanupOldData(maxAge: number = 30 * 24 * 60 * 60 * 1000): void { // 30 days default
    try {
      const cutoffDate = new Date(Date.now() - maxAge);
      
      // Clean up old work orders
      const workOrders = this.loadFromOfflineStorage();
      const filteredWorkOrders: Record<string, WorkOrder> = {};
      
      Object.entries(workOrders).forEach(([id, workOrder]) => {
        if (workOrder.assignedAt && new Date(workOrder.assignedAt) > cutoffDate) {
          filteredWorkOrders[id] = workOrder;
        }
      });
      
      this.saveToOfflineStorage(filteredWorkOrders);
      
      // Clean up old sync queue items
      const syncQueue = this.loadSyncQueue();
      const filteredQueue = syncQueue.filter(
        update => new Date(update.timestamp) > cutoffDate
      );
      
      this.saveSyncQueue(filteredQueue);
      
    } catch (error) {
      console.error('Failed to cleanup old data:', error);
    }
  }
}

export const workOrderSyncService = new WorkOrderSyncService();