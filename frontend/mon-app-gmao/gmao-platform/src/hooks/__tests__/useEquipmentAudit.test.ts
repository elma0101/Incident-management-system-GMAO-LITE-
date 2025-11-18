import { renderHook, act } from '@testing-library/react';
import { useEquipmentAudit } from '../useEquipmentAudit';
import { equipmentAuditService } from '../../services/equipmentAuditService';
import { MachineProps, EquipmentStatus, Priority, EquipmentCriticality } from '../../types';

// Mock the audit service
jest.mock('../../services/equipmentAuditService');
const mockAuditService = equipmentAuditService as jest.Mocked<typeof equipmentAuditService>;

describe('useEquipmentAudit', () => {
  const mockEquipment: MachineProps = {
    id: 'test-equipment-1',
    name: 'Test Machine',
    code: 'TM001',
    type: 'Pump',
    location: 'Building A',
    status: EquipmentStatus.OPERATIONAL,
    priority: Priority.STANDARD,
    downtime: 0,
    maintenanceTasks: 0,
    criticality: EquipmentCriticality.MEDIUM
  };

  const mockAuditEntry = {
    id: 'audit-1',
    equipmentId: 'test-equipment-1',
    action: 'created' as const,
    timestamp: new Date(),
    userId: 'user123',
    userName: 'Test User',
    changes: [],
    currentVersion: mockEquipment
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('initialization', () => {
    it('should initialize with default options', () => {
      const { result } = renderHook(() => useEquipmentAudit());

      expect(result.current.isTracking).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('should initialize with custom options', () => {
      const options = {
        userId: 'custom-user',
        userName: 'Custom User',
        userRole: 'manager'
      };

      const { result } = renderHook(() => useEquipmentAudit(options));

      expect(result.current.isTracking).toBe(false);
      expect(result.current.error).toBeNull();
    });
  });

  describe('trackCreation', () => {
    it('should track equipment creation successfully', async () => {
      mockAuditService.trackEquipmentCreation.mockResolvedValue(mockAuditEntry);

      const { result } = renderHook(() => useEquipmentAudit({
        userId: 'user123',
        userName: 'Test User',
        userRole: 'technician'
      }));

      let auditEntry: any;
      await act(async () => {
        auditEntry = await result.current.trackCreation(mockEquipment, 'Test creation');
      });

      expect(mockAuditService.trackEquipmentCreation).toHaveBeenCalledWith(
        mockEquipment,
        'user123',
        'Test User',
        'technician',
        'Test creation'
      );
      expect(auditEntry).toEqual(mockAuditEntry);
      expect(result.current.isTracking).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('should handle creation errors', async () => {
      const error = new Error('Creation failed');
      mockAuditService.trackEquipmentCreation.mockRejectedValue(error);

      const { result } = renderHook(() => useEquipmentAudit());

      let auditEntry: any;
      await act(async () => {
        auditEntry = await result.current.trackCreation(mockEquipment);
      });

      expect(auditEntry).toBeNull();
      expect(result.current.error).toBe('Creation failed');
      expect(result.current.isTracking).toBe(false);
    });

    it('should set tracking state during operation', async () => {
      let resolvePromise: (value: any) => void;
      const promise = new Promise(resolve => {
        resolvePromise = resolve;
      });
      mockAuditService.trackEquipmentCreation.mockReturnValue(promise);

      const { result } = renderHook(() => useEquipmentAudit());

      act(() => {
        result.current.trackCreation(mockEquipment);
      });

      expect(result.current.isTracking).toBe(true);

      await act(async () => {
        resolvePromise!(mockAuditEntry);
        await promise;
      });

      expect(result.current.isTracking).toBe(false);
    });
  });

  describe('trackUpdate', () => {
    it('should track equipment updates successfully', async () => {
      const updatedEquipment = { ...mockEquipment, name: 'Updated Machine' };
      const updateAuditEntry = { ...mockAuditEntry, action: 'updated' as const };
      
      mockAuditService.trackEquipmentUpdate.mockResolvedValue(updateAuditEntry);

      const { result } = renderHook(() => useEquipmentAudit({
        userId: 'user123',
        userName: 'Test User'
      }));

      let auditEntry: any;
      await act(async () => {
        auditEntry = await result.current.trackUpdate(
          mockEquipment,
          updatedEquipment,
          'Test update'
        );
      });

      expect(mockAuditService.trackEquipmentUpdate).toHaveBeenCalledWith(
        mockEquipment,
        updatedEquipment,
        'user123',
        'Test User',
        'technician',
        'Test update'
      );
      expect(auditEntry).toEqual(updateAuditEntry);
    });

    it('should handle update errors', async () => {
      const error = new Error('Update failed');
      mockAuditService.trackEquipmentUpdate.mockRejectedValue(error);

      const { result } = renderHook(() => useEquipmentAudit());

      let auditEntry: any;
      await act(async () => {
        auditEntry = await result.current.trackUpdate(mockEquipment, mockEquipment);
      });

      expect(auditEntry).toBeNull();
      expect(result.current.error).toBe('Update failed');
    });
  });

  describe('trackStatusChange', () => {
    it('should track status changes successfully', async () => {
      const statusAuditEntry = { ...mockAuditEntry, action: 'status_changed' as const };
      mockAuditService.trackStatusChange.mockResolvedValue(statusAuditEntry);

      const { result } = renderHook(() => useEquipmentAudit());

      let auditEntry: any;
      await act(async () => {
        auditEntry = await result.current.trackStatusChange(
          mockEquipment,
          EquipmentStatus.OPERATIONAL,
          EquipmentStatus.MAINTENANCE,
          'Scheduled maintenance'
        );
      });

      expect(mockAuditService.trackStatusChange).toHaveBeenCalledWith(
        mockEquipment,
        EquipmentStatus.OPERATIONAL,
        EquipmentStatus.MAINTENANCE,
        'current_user',
        'Current User',
        'technician',
        'Scheduled maintenance'
      );
      expect(auditEntry).toEqual(statusAuditEntry);
    });
  });

  describe('trackFileOperation', () => {
    it('should track file additions', async () => {
      const fileAuditEntry = { ...mockAuditEntry, action: 'file_added' as const };
      mockAuditService.trackFileChange.mockResolvedValue(fileAuditEntry);

      const { result } = renderHook(() => useEquipmentAudit());

      let auditEntry: any;
      await act(async () => {
        auditEntry = await result.current.trackFileOperation(
          'equipment-1',
          'file_added',
          'manual.pdf',
          'application/pdf'
        );
      });

      expect(mockAuditService.trackFileChange).toHaveBeenCalledWith(
        'equipment-1',
        'file_added',
        'manual.pdf',
        'application/pdf',
        'current_user',
        'Current User',
        'technician'
      );
      expect(auditEntry).toEqual(fileAuditEntry);
    });

    it('should track file removals', async () => {
      const fileAuditEntry = { ...mockAuditEntry, action: 'file_removed' as const };
      mockAuditService.trackFileChange.mockResolvedValue(fileAuditEntry);

      const { result } = renderHook(() => useEquipmentAudit());

      let auditEntry: any;
      await act(async () => {
        auditEntry = await result.current.trackFileOperation(
          'equipment-1',
          'file_removed',
          'old_manual.pdf',
          'application/pdf'
        );
      });

      expect(auditEntry).toEqual(fileAuditEntry);
    });
  });

  describe('enhanced operations', () => {
    it('should create equipment with audit tracking', async () => {
      mockAuditService.trackEquipmentCreation.mockResolvedValue(mockAuditEntry);

      const { result } = renderHook(() => useEquipmentAudit());

      let response: any;
      await act(async () => {
        response = await result.current.createEquipmentWithAudit(
          mockEquipment,
          'Test creation'
        );
      });

      expect(response.equipment).toEqual(mockEquipment);
      expect(response.auditEntry).toEqual(mockAuditEntry);
    });

    it('should update equipment with audit tracking', async () => {
      const updatedEquipment = { ...mockEquipment, name: 'Updated Machine' };
      const updateAuditEntry = { ...mockAuditEntry, action: 'updated' as const };
      
      mockAuditService.trackEquipmentUpdate.mockResolvedValue(updateAuditEntry);

      const { result } = renderHook(() => useEquipmentAudit());

      let response: any;
      await act(async () => {
        response = await result.current.updateEquipmentWithAudit(
          mockEquipment,
          updatedEquipment,
          'Test update'
        );
      });

      expect(response.equipment).toEqual(updatedEquipment);
      expect(response.auditEntry).toEqual(updateAuditEntry);
    });

    it('should change status with audit tracking', async () => {
      const statusAuditEntry = { ...mockAuditEntry, action: 'status_changed' as const };
      mockAuditService.trackStatusChange.mockResolvedValue(statusAuditEntry);

      const { result } = renderHook(() => useEquipmentAudit());

      let response: any;
      await act(async () => {
        response = await result.current.changeEquipmentStatusWithAudit(
          mockEquipment,
          EquipmentStatus.MAINTENANCE,
          'Scheduled maintenance'
        );
      });

      expect(response.equipment.status).toBe(EquipmentStatus.MAINTENANCE);
      expect(response.auditEntry).toEqual(statusAuditEntry);
    });
  });

  describe('error handling', () => {
    it('should clear errors', async () => {
      const error = new Error('Test error');
      mockAuditService.trackEquipmentCreation.mockRejectedValue(error);

      const { result } = renderHook(() => useEquipmentAudit());

      // Trigger an error
      await act(async () => {
        await result.current.trackCreation(mockEquipment);
      });

      expect(result.current.error).toBe('Test error');

      // Clear the error
      act(() => {
        result.current.clearError();
      });

      expect(result.current.error).toBeNull();
    });

    it('should handle non-Error objects', async () => {
      mockAuditService.trackEquipmentCreation.mockRejectedValue('String error');

      const { result } = renderHook(() => useEquipmentAudit());

      await act(async () => {
        await result.current.trackCreation(mockEquipment);
      });

      expect(result.current.error).toBe('Failed to track equipment creation');
    });
  });
});