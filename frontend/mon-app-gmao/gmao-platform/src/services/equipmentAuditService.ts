import { 
  EquipmentAuditEntry, 
  EquipmentFieldChange, 
  EquipmentVersion, 
  AuditLogFilter, 
  ChangeNotification,
  AuditTrailResponse,
  VersionHistoryResponse,
  MachineProps 
} from '../types';

/**
 * Equipment Audit Trail Service
 * Handles modification tracking, version history, and change notifications
 */
export class EquipmentAuditService {
  private static instance: EquipmentAuditService;
  private auditEntries: Map<string, EquipmentAuditEntry[]> = new Map();
  private versions: Map<string, EquipmentVersion[]> = new Map();
  private notifications: ChangeNotification[] = [];

  static getInstance(): EquipmentAuditService {
    if (!EquipmentAuditService.instance) {
      EquipmentAuditService.instance = new EquipmentAuditService();
    }
    return EquipmentAuditService.instance;
  }

  /**
   * Track equipment creation
   */
  async trackEquipmentCreation(
    equipment: MachineProps,
    userId: string,
    userName: string,
    userRole?: string,
    reason?: string
  ): Promise<EquipmentAuditEntry> {
    const auditEntry: EquipmentAuditEntry = {
      id: this.generateId(),
      equipmentId: equipment.id,
      action: 'created',
      timestamp: new Date(),
      userId,
      userName,
      userRole,
      changes: this.generateCreationChanges(equipment),
      currentVersion: equipment,
      reason,
      ipAddress: await this.getClientIP(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'test-agent'
    };

    await this.saveAuditEntry(auditEntry);
    await this.createVersion(equipment, userId, reason, auditEntry.id);
    await this.sendChangeNotifications(auditEntry);

    return auditEntry;
  }

  /**
   * Track equipment updates
   */
  async trackEquipmentUpdate(
    previousEquipment: MachineProps,
    updatedEquipment: MachineProps,
    userId: string,
    userName: string,
    userRole?: string,
    reason?: string
  ): Promise<EquipmentAuditEntry> {
    const changes = this.detectChanges(previousEquipment, updatedEquipment);
    
    if (changes.length === 0) {
      throw new Error('No changes detected');
    }

    const auditEntry: EquipmentAuditEntry = {
      id: this.generateId(),
      equipmentId: updatedEquipment.id,
      action: 'updated',
      timestamp: new Date(),
      userId,
      userName,
      userRole,
      changes,
      previousVersion: previousEquipment,
      currentVersion: updatedEquipment,
      reason,
      ipAddress: await this.getClientIP(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'test-agent'
    };

    await this.saveAuditEntry(auditEntry);
    await this.createVersion(updatedEquipment, userId, reason, auditEntry.id);
    await this.sendChangeNotifications(auditEntry);

    return auditEntry;
  }

  /**
   * Track equipment status changes
   */
  async trackStatusChange(
    equipment: MachineProps,
    oldStatus: string,
    newStatus: string,
    userId: string,
    userName: string,
    userRole?: string,
    reason?: string
  ): Promise<EquipmentAuditEntry> {
    const changes: EquipmentFieldChange[] = [{
      field: 'status',
      fieldLabel: 'Status',
      oldValue: oldStatus,
      newValue: newStatus,
      changeType: 'modified'
    }];

    const auditEntry: EquipmentAuditEntry = {
      id: this.generateId(),
      equipmentId: equipment.id,
      action: 'status_changed',
      timestamp: new Date(),
      userId,
      userName,
      userRole,
      changes,
      currentVersion: equipment,
      reason,
      ipAddress: await this.getClientIP(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'test-agent'
    };

    await this.saveAuditEntry(auditEntry);
    await this.sendChangeNotifications(auditEntry);

    return auditEntry;
  }

  /**
   * Track file additions/removals
   */
  async trackFileChange(
    equipmentId: string,
    action: 'file_added' | 'file_removed',
    fileName: string,
    fileType: string,
    userId: string,
    userName: string,
    userRole?: string
  ): Promise<EquipmentAuditEntry> {
    const changes: EquipmentFieldChange[] = [{
      field: action === 'file_added' ? 'files' : 'files',
      fieldLabel: action === 'file_added' ? 'Files Added' : 'Files Removed',
      oldValue: action === 'file_added' ? null : fileName,
      newValue: action === 'file_added' ? fileName : null,
      changeType: action === 'file_added' ? 'added' : 'removed'
    }];

    const auditEntry: EquipmentAuditEntry = {
      id: this.generateId(),
      equipmentId,
      action,
      timestamp: new Date(),
      userId,
      userName,
      userRole,
      changes,
      ipAddress: await this.getClientIP(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'test-agent'
    };

    await this.saveAuditEntry(auditEntry);
    return auditEntry;
  }

  /**
   * Get audit trail for equipment
   */
  async getAuditTrail(
    equipmentId: string,
    filter?: AuditLogFilter
  ): Promise<AuditTrailResponse> {
    let entries = [...(this.auditEntries.get(equipmentId) || [])];

    // Sort by timestamp (newest first) before filtering
    entries.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    // Apply filters
    if (filter) {
      entries = this.applyFilters(entries, filter);
    }

    // Apply pagination
    const limit = filter?.limit || 50;
    const offset = filter?.offset || 0;
    const paginatedEntries = entries.slice(offset, offset + limit);

    return {
      entries: paginatedEntries,
      total: entries.length,
      page: Math.floor(offset / limit) + 1,
      limit
    };
  }

  /**
   * Get version history for equipment
   */
  async getVersionHistory(equipmentId: string): Promise<VersionHistoryResponse> {
    const versions = this.versions.get(equipmentId) || [];
    const sortedVersions = versions.sort((a, b) => b.version - a.version);
    
    return {
      versions: sortedVersions,
      total: versions.length,
      currentVersion: sortedVersions[0]?.version || 1
    };
  }

  /**
   * Rollback equipment to previous version
   */
  async rollbackToVersion(
    equipmentId: string,
    targetVersion: number,
    userId: string,
    userName: string,
    reason: string
  ): Promise<MachineProps> {
    const versions = this.versions.get(equipmentId) || [];
    const targetVersionData = versions.find(v => v.version === targetVersion);

    if (!targetVersionData) {
      throw new Error(`Version ${targetVersion} not found for equipment ${equipmentId}`);
    }

    // Create rollback audit entry
    const auditEntry: EquipmentAuditEntry = {
      id: this.generateId(),
      equipmentId,
      action: 'updated',
      timestamp: new Date(),
      userId,
      userName,
      changes: [{
        field: 'rollback',
        fieldLabel: 'Rollback to Version',
        oldValue: versions[0]?.version || 'current',
        newValue: targetVersion,
        changeType: 'modified'
      }],
      currentVersion: targetVersionData.data,
      reason: `Rollback to version ${targetVersion}: ${reason}`,
      ipAddress: await this.getClientIP(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'test-agent'
    };

    await this.saveAuditEntry(auditEntry);
    await this.createVersion(targetVersionData.data, userId, reason, auditEntry.id);

    return targetVersionData.data;
  }

  /**
   * Get change summary for a time period
   */
  async getChangeSummary(
    equipmentId: string,
    dateFrom: Date,
    dateTo: Date
  ): Promise<{
    totalChanges: number;
    changesByAction: Record<string, number>;
    changesByUser: Record<string, number>;
    mostChangedFields: Array<{ field: string; count: number }>;
  }> {
    const entries = this.auditEntries.get(equipmentId) || [];
    const filteredEntries = entries.filter(
      entry => entry.timestamp.getTime() >= dateFrom.getTime() && 
               entry.timestamp.getTime() <= dateTo.getTime()
    );

    const changesByAction: Record<string, number> = {};
    const changesByUser: Record<string, number> = {};
    const fieldChanges: Record<string, number> = {};

    filteredEntries.forEach(entry => {
      // Count by action
      changesByAction[entry.action] = (changesByAction[entry.action] || 0) + 1;
      
      // Count by user
      changesByUser[entry.userName] = (changesByUser[entry.userName] || 0) + 1;
      
      // Count field changes
      entry.changes.forEach(change => {
        fieldChanges[change.field] = (fieldChanges[change.field] || 0) + 1;
      });
    });

    const mostChangedFields = Object.entries(fieldChanges)
      .map(([field, count]) => ({ field, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      totalChanges: filteredEntries.length,
      changesByAction,
      changesByUser,
      mostChangedFields
    };
  }

  /**
   * Private helper methods
   */
  private async saveAuditEntry(entry: EquipmentAuditEntry): Promise<void> {
    const entries = this.auditEntries.get(entry.equipmentId) || [];
    entries.push(entry);
    this.auditEntries.set(entry.equipmentId, entries);
  }

  private async createVersion(
    equipment: MachineProps,
    userId: string,
    reason?: string,
    auditEntryId?: string
  ): Promise<EquipmentVersion> {
    const versions = this.versions.get(equipment.id) || [];
    const nextVersion = Math.max(...versions.map(v => v.version), 0) + 1;

    const version: EquipmentVersion = {
      id: this.generateId(),
      equipmentId: equipment.id,
      version: nextVersion,
      data: { ...equipment, version: nextVersion },
      createdAt: new Date(),
      createdBy: userId,
      changeReason: reason,
      auditEntryId: auditEntryId || ''
    };

    versions.push(version);
    this.versions.set(equipment.id, versions);

    return version;
  }

  private detectChanges(
    previous: MachineProps,
    current: MachineProps
  ): EquipmentFieldChange[] {
    const changes: EquipmentFieldChange[] = [];
    const fieldLabels: Record<string, string> = {
      name: 'Name',
      code: 'Code',
      type: 'Type',
      location: 'Location',
      status: 'Status',
      manufacturer: 'Manufacturer',
      model: 'Model',
      serialNumber: 'Serial Number',
      installationDate: 'Installation Date',
      warrantyExpiry: 'Warranty Expiry',
      maintenanceInterval: 'Maintenance Interval',
      maintenanceIntervalUnit: 'Maintenance Interval Unit',
      criticality: 'Criticality',
      costCenter: 'Cost Center',
      assetValue: 'Asset Value',
      description: 'Description',
      notes: 'Notes'
    };

    // Compare all trackable fields
    Object.keys(fieldLabels).forEach(field => {
      const oldValue = (previous as any)[field];
      const newValue = (current as any)[field];

      if (this.hasValueChanged(oldValue, newValue)) {
        changes.push({
          field,
          fieldLabel: fieldLabels[field],
          oldValue,
          newValue,
          changeType: oldValue === undefined ? 'added' : 
                     newValue === undefined ? 'removed' : 'modified'
        });
      }
    });

    return changes;
  }

  private hasValueChanged(oldValue: any, newValue: any): boolean {
    // Handle dates
    if (oldValue instanceof Date && newValue instanceof Date) {
      return oldValue.getTime() !== newValue.getTime();
    }
    
    // Handle arrays
    if (Array.isArray(oldValue) && Array.isArray(newValue)) {
      return JSON.stringify(oldValue) !== JSON.stringify(newValue);
    }
    
    // Handle objects
    if (typeof oldValue === 'object' && typeof newValue === 'object') {
      return JSON.stringify(oldValue) !== JSON.stringify(newValue);
    }
    
    // Handle primitives
    return oldValue !== newValue;
  }

  private generateCreationChanges(equipment: MachineProps): EquipmentFieldChange[] {
    const changes: EquipmentFieldChange[] = [];
    const fieldLabels: Record<string, string> = {
      name: 'Name',
      code: 'Code',
      type: 'Type',
      location: 'Location',
      status: 'Status',
      manufacturer: 'Manufacturer',
      model: 'Model',
      serialNumber: 'Serial Number'
    };

    Object.keys(fieldLabels).forEach(field => {
      const value = (equipment as any)[field];
      if (value !== undefined && value !== null && value !== '') {
        changes.push({
          field,
          fieldLabel: fieldLabels[field],
          oldValue: null,
          newValue: value,
          changeType: 'added'
        });
      }
    });

    return changes;
  }

  private applyFilters(
    entries: EquipmentAuditEntry[],
    filter: AuditLogFilter
  ): EquipmentAuditEntry[] {
    return entries.filter(entry => {
      if (filter.userId && entry.userId !== filter.userId) return false;
      if (filter.action && entry.action !== filter.action) return false;
      if (filter.dateFrom && entry.timestamp < filter.dateFrom) return false;
      if (filter.dateTo && entry.timestamp > filter.dateTo) return false;
      return true;
    });
  }

  private async sendChangeNotifications(auditEntry: EquipmentAuditEntry): Promise<void> {
    // In a real implementation, this would integrate with notification service
    // For now, we'll just store the notification records
    const stakeholders = await this.getEquipmentStakeholders(auditEntry.equipmentId);
    
    for (const stakeholder of stakeholders) {
      const notification: ChangeNotification = {
        id: this.generateId(),
        equipmentId: auditEntry.equipmentId,
        equipmentName: auditEntry.currentVersion?.name || 'Unknown Equipment',
        auditEntryId: auditEntry.id,
        recipientId: stakeholder.id,
        recipientEmail: stakeholder.email,
        notificationType: 'email',
        status: 'pending'
      };

      this.notifications.push(notification);
    }
  }

  private async getEquipmentStakeholders(equipmentId: string): Promise<Array<{id: string, email: string}>> {
    // Mock implementation - in real app, this would query the database
    return [
      { id: 'manager1', email: 'manager@company.com' },
      { id: 'technician1', email: 'technician@company.com' }
    ];
  }

  private async getClientIP(): Promise<string> {
    // Mock implementation - in real app, this would get actual client IP
    return '192.168.1.100';
  }

  private generateId(): string {
    return `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Clear audit data (for testing purposes)
   */
  clearAuditData(): void {
    this.auditEntries.clear();
    this.versions.clear();
    this.notifications.length = 0;
  }
}

export const equipmentAuditService = EquipmentAuditService.getInstance();