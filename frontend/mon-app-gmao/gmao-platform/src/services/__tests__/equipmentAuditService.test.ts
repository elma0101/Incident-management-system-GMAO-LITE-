import { equipmentAuditService } from '../equipmentAuditService';
import { MachineProps, EquipmentStatus, Priority, EquipmentCriticality } from '../../types';

describe('EquipmentAuditService', () => {
  const mockEquipment: MachineProps = {
    id: 'test-equipment-1',
    name: 'Test Machine',
    code: 'TM001',
    type: 'Pump',
    location: 'Building A',
    status: EquipmentStatus.OPERATIONAL,
    priority: Priority.STANDARD,
    manufacturer: 'Test Manufacturer',
    model: 'TM-100',
    serialNumber: 'SN123456',
    downtime: 0,
    maintenanceTasks: 0,
    criticality: EquipmentCriticality.MEDIUM,
    installationDate: new Date('2023-01-01'),
    warrantyExpiry: new Date('2025-01-01')
  };

  const mockUser = {
    userId: 'user123',
    userName: 'Test User',
    userRole: 'technician'
  };

  beforeEach(() => {
    // Clear audit data before each test
    equipmentAuditService.clearAuditData();
  });

  describe('trackEquipmentCreation', () => {
    it('should create audit entry for equipment creation', async () => {
      const auditEntry = await equipmentAuditService.trackEquipmentCreation(
        mockEquipment,
        mockUser.userId,
        mockUser.userName,
        mockUser.userRole,
        'Initial equipment setup'
      );

      expect(auditEntry).toBeDefined();
      expect(auditEntry.equipmentId).toBe(mockEquipment.id);
      expect(auditEntry.action).toBe('created');
      expect(auditEntry.userId).toBe(mockUser.userId);
      expect(auditEntry.userName).toBe(mockUser.userName);
      expect(auditEntry.reason).toBe('Initial equipment setup');
      expect(auditEntry.changes).toHaveLength(8); // All filled fields
      expect(auditEntry.currentVersion).toEqual(mockEquipment);
    });

    it('should create version history entry', async () => {
      await equipmentAuditService.trackEquipmentCreation(
        mockEquipment,
        mockUser.userId,
        mockUser.userName
      );

      const versionHistory = await equipmentAuditService.getVersionHistory(mockEquipment.id);
      
      expect(versionHistory.versions).toHaveLength(1);
      expect(versionHistory.currentVersion).toBe(1);
      expect(versionHistory.versions[0].data).toEqual({ ...mockEquipment, version: 1 });
    });
  });

  describe('trackEquipmentUpdate', () => {
    it('should create audit entry for equipment updates', async () => {
      // First create the equipment
      await equipmentAuditService.trackEquipmentCreation(
        mockEquipment,
        mockUser.userId,
        mockUser.userName
      );

      // Then update it
      const updatedEquipment = {
        ...mockEquipment,
        name: 'Updated Test Machine',
        status: EquipmentStatus.MAINTENANCE,
        criticality: EquipmentCriticality.HIGH
      };

      const auditEntry = await equipmentAuditService.trackEquipmentUpdate(
        mockEquipment,
        updatedEquipment,
        mockUser.userId,
        mockUser.userName,
        mockUser.userRole,
        'Routine update'
      );

      expect(auditEntry).toBeDefined();
      expect(auditEntry.action).toBe('updated');
      expect(auditEntry.changes).toHaveLength(3); // name, status, criticality changed
      expect(auditEntry.previousVersion).toEqual(mockEquipment);
      expect(auditEntry.currentVersion).toEqual(updatedEquipment);
      
      // Check specific changes
      const nameChange = auditEntry.changes.find(c => c.field === 'name');
      expect(nameChange).toBeDefined();
      expect(nameChange?.oldValue).toBe('Test Machine');
      expect(nameChange?.newValue).toBe('Updated Test Machine');
      expect(nameChange?.changeType).toBe('modified');
    });

    it('should throw error when no changes detected', async () => {
      await expect(
        equipmentAuditService.trackEquipmentUpdate(
          mockEquipment,
          mockEquipment, // Same equipment
          mockUser.userId,
          mockUser.userName
        )
      ).rejects.toThrow('No changes detected');
    });

    it('should create new version after update', async () => {
      // Create initial version
      await equipmentAuditService.trackEquipmentCreation(
        mockEquipment,
        mockUser.userId,
        mockUser.userName
      );

      // Update equipment
      const updatedEquipment = { ...mockEquipment, name: 'Updated Machine' };
      await equipmentAuditService.trackEquipmentUpdate(
        mockEquipment,
        updatedEquipment,
        mockUser.userId,
        mockUser.userName
      );

      const versionHistory = await equipmentAuditService.getVersionHistory(mockEquipment.id);
      
      expect(versionHistory.versions).toHaveLength(2);
      expect(versionHistory.currentVersion).toBe(2);
      expect(versionHistory.versions[0].version).toBe(2); // Latest version first
      expect(versionHistory.versions[1].version).toBe(1);
    });
  });

  describe('trackStatusChange', () => {
    it('should create audit entry for status changes', async () => {
      const auditEntry = await equipmentAuditService.trackStatusChange(
        mockEquipment,
        EquipmentStatus.OPERATIONAL,
        EquipmentStatus.MAINTENANCE,
        mockUser.userId,
        mockUser.userName,
        mockUser.userRole,
        'Scheduled maintenance'
      );

      expect(auditEntry).toBeDefined();
      expect(auditEntry.action).toBe('status_changed');
      expect(auditEntry.changes).toHaveLength(1);
      
      const statusChange = auditEntry.changes[0];
      expect(statusChange.field).toBe('status');
      expect(statusChange.oldValue).toBe(EquipmentStatus.OPERATIONAL);
      expect(statusChange.newValue).toBe(EquipmentStatus.MAINTENANCE);
      expect(statusChange.changeType).toBe('modified');
    });
  });

  describe('trackFileChange', () => {
    it('should track file additions', async () => {
      const auditEntry = await equipmentAuditService.trackFileChange(
        mockEquipment.id,
        'file_added',
        'manual.pdf',
        'application/pdf',
        mockUser.userId,
        mockUser.userName
      );

      expect(auditEntry).toBeDefined();
      expect(auditEntry.action).toBe('file_added');
      expect(auditEntry.changes).toHaveLength(1);
      
      const fileChange = auditEntry.changes[0];
      expect(fileChange.oldValue).toBeNull();
      expect(fileChange.newValue).toBe('manual.pdf');
      expect(fileChange.changeType).toBe('added');
    });

    it('should track file removals', async () => {
      const auditEntry = await equipmentAuditService.trackFileChange(
        mockEquipment.id,
        'file_removed',
        'old_manual.pdf',
        'application/pdf',
        mockUser.userId,
        mockUser.userName
      );

      expect(auditEntry).toBeDefined();
      expect(auditEntry.action).toBe('file_removed');
      expect(auditEntry.changes).toHaveLength(1);
      
      const fileChange = auditEntry.changes[0];
      expect(fileChange.oldValue).toBe('old_manual.pdf');
      expect(fileChange.newValue).toBeNull();
      expect(fileChange.changeType).toBe('removed');
    });
  });

  describe('getAuditTrail', () => {
    beforeEach(async () => {
      // Create some audit entries for testing with delays to ensure proper ordering
      await equipmentAuditService.trackEquipmentCreation(
        mockEquipment,
        mockUser.userId,
        mockUser.userName
      );

      // Delay to ensure different timestamps
      await new Promise(resolve => setTimeout(resolve, 10));

      const updatedEquipment = { ...mockEquipment, name: 'Updated Machine' };
      await equipmentAuditService.trackEquipmentUpdate(
        mockEquipment,
        updatedEquipment,
        mockUser.userId,
        mockUser.userName
      );

      // Delay to ensure different timestamps
      await new Promise(resolve => setTimeout(resolve, 10));

      await equipmentAuditService.trackStatusChange(
        updatedEquipment,
        EquipmentStatus.OPERATIONAL,
        EquipmentStatus.MAINTENANCE,
        mockUser.userId,
        mockUser.userName
      );
    });

    it('should return audit trail for equipment', async () => {
      const auditTrail = await equipmentAuditService.getAuditTrail(mockEquipment.id);

      expect(auditTrail.entries).toHaveLength(3);
      expect(auditTrail.total).toBe(3);
      expect(auditTrail.entries[0].action).toBe('status_changed'); // Most recent first
      expect(auditTrail.entries[1].action).toBe('updated');
      expect(auditTrail.entries[2].action).toBe('created');
    });

    it('should apply filters correctly', async () => {
      const auditTrail = await equipmentAuditService.getAuditTrail(mockEquipment.id, {
        action: 'updated',
        limit: 10
      });

      expect(auditTrail.entries).toHaveLength(1);
      expect(auditTrail.entries[0].action).toBe('updated');
    });

    it('should apply pagination', async () => {
      const auditTrail = await equipmentAuditService.getAuditTrail(mockEquipment.id, {
        limit: 2,
        offset: 0
      });

      expect(auditTrail.entries).toHaveLength(2);
      expect(auditTrail.page).toBe(1);
      expect(auditTrail.limit).toBe(2);
    });
  });

  describe('rollbackToVersion', () => {
    it('should rollback equipment to previous version', async () => {
      // Create initial version
      await equipmentAuditService.trackEquipmentCreation(
        mockEquipment,
        mockUser.userId,
        mockUser.userName
      );

      // Update equipment
      const updatedEquipment = { ...mockEquipment, name: 'Updated Machine' };
      await equipmentAuditService.trackEquipmentUpdate(
        mockEquipment,
        updatedEquipment,
        mockUser.userId,
        mockUser.userName
      );

      // Rollback to version 1
      const rolledBackEquipment = await equipmentAuditService.rollbackToVersion(
        mockEquipment.id,
        1,
        mockUser.userId,
        mockUser.userName,
        'Rollback due to issues'
      );

      expect(rolledBackEquipment.name).toBe('Test Machine'); // Original name
      
      // Check that rollback created new audit entry
      const auditTrail = await equipmentAuditService.getAuditTrail(mockEquipment.id);
      expect(auditTrail.entries.length).toBeGreaterThan(2); // Should have at least 3 entries now
      
      // Find the rollback entry
      const rollbackEntry = auditTrail.entries.find(e => e.reason?.includes('Rollback'));
      expect(rollbackEntry).toBeDefined();
      expect(rollbackEntry?.reason).toContain('Rollback to version 1');
    });

    it('should throw error for non-existent version', async () => {
      await expect(
        equipmentAuditService.rollbackToVersion(
          mockEquipment.id,
          999,
          mockUser.userId,
          mockUser.userName,
          'Test rollback'
        )
      ).rejects.toThrow('Version 999 not found');
    });
  });

  describe('getChangeSummary', () => {
    it('should provide change summary for time period', async () => {
      const now = new Date();
      const startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000); // 24 hours ago
      const endDate = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours from now

      // Create some changes
      await equipmentAuditService.trackEquipmentCreation(
        mockEquipment,
        mockUser.userId,
        mockUser.userName
      );

      const updatedEquipment = { ...mockEquipment, name: 'Updated Machine' };
      await equipmentAuditService.trackEquipmentUpdate(
        mockEquipment,
        updatedEquipment,
        'user2',
        'Another User'
      );

      const summary = await equipmentAuditService.getChangeSummary(
        mockEquipment.id,
        startDate,
        endDate
      );

      expect(summary.totalChanges).toBe(2);
      expect(summary.changesByAction.created).toBe(1);
      expect(summary.changesByAction.updated).toBe(1);
      expect(summary.changesByUser[mockUser.userName]).toBe(1);
      expect(summary.changesByUser['Another User']).toBe(1);
      expect(summary.mostChangedFields).toContainEqual(
        expect.objectContaining({ field: 'name' })
      );
    });
  });
});