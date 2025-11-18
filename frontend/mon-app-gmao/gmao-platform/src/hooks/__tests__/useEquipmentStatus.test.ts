import { renderHook, act } from '@testing-library/react';
import { useEquipmentStatus, useEquipmentStatusStats } from '../useEquipmentStatus';
import { equipmentStatusManager } from '../../services/equipmentStatusManager';
import { EquipmentStatus, MachineProps } from '../../types';

// Mock the equipment status manager
jest.mock('../../services/equipmentStatusManager', () => ({
  equipmentStatusManager: {
    requestStatusChange: jest.fn(),
    validateStatusTransition: jest.fn(),
    checkEquipmentAvailability: jest.fn(),
    getStatusHistory: jest.fn(),
    getPendingApprovals: jest.fn(),
    approveStatusChange: jest.fn()
  }
}));

const mockEquipment: MachineProps = {
  id: 'eq-001',
  name: 'Test Equipment',
  code: 'TEST-001',
  type: 'Machine',
  location: 'Factory A',
  status: EquipmentStatus.OPERATIONAL,
  priority: 'medium',
  downtime: 0,
  maintenanceTasks: 0
};

describe('useEquipmentStatus', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('requestStatusChange', () => {
    it('should request status change successfully', async () => {
      const mockResult = { success: true, requiresApproval: false };
      (equipmentStatusManager.requestStatusChange as jest.Mock).mockResolvedValue(mockResult);

      const { result } = renderHook(() => useEquipmentStatus('user-001'));

      let response;
      await act(async () => {
        response = await result.current.requestStatusChange({
          equipmentId: 'eq-001',
          newStatus: EquipmentStatus.MAINTENANCE,
          reason: 'Scheduled maintenance'
        });
      });

      expect(response).toEqual(mockResult);
      expect(equipmentStatusManager.requestStatusChange).toHaveBeenCalledWith({
        equipmentId: 'eq-001',
        newStatus: EquipmentStatus.MAINTENANCE,
        reason: 'Scheduled maintenance',
        requestedBy: 'user-001'
      });
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBe(null);
    });

    it('should handle request status change error', async () => {
      const mockError = new Error('Network error');
      (equipmentStatusManager.requestStatusChange as jest.Mock).mockRejectedValue(mockError);

      const { result } = renderHook(() => useEquipmentStatus('user-001'));

      let response;
      await act(async () => {
        response = await result.current.requestStatusChange({
          equipmentId: 'eq-001',
          newStatus: EquipmentStatus.MAINTENANCE,
          reason: 'Scheduled maintenance'
        });
      });

      expect(response).toEqual({
        success: false,
        requiresApproval: false,
        errors: ['Network error']
      });
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBe('Network error');
    });

    it('should handle unauthenticated user', async () => {
      const { result } = renderHook(() => useEquipmentStatus());

      let response;
      await act(async () => {
        response = await result.current.requestStatusChange({
          equipmentId: 'eq-001',
          newStatus: EquipmentStatus.MAINTENANCE,
          reason: 'Scheduled maintenance'
        });
      });

      expect(response).toEqual({
        success: false,
        requiresApproval: false,
        errors: ['User not authenticated']
      });
      expect(equipmentStatusManager.requestStatusChange).not.toHaveBeenCalled();
    });
  });

  describe('validateStatusTransition', () => {
    it('should validate status transition', () => {
      const mockResult = { isValid: true, errors: [] };
      (equipmentStatusManager.validateStatusTransition as jest.Mock).mockReturnValue(mockResult);

      const { result } = renderHook(() => useEquipmentStatus('user-001'));

      const validation = result.current.validateStatusTransition(
        mockEquipment,
        EquipmentStatus.MAINTENANCE,
        'technician'
      );

      expect(validation).toEqual(mockResult);
      expect(equipmentStatusManager.validateStatusTransition).toHaveBeenCalledWith(
        mockEquipment,
        EquipmentStatus.MAINTENANCE,
        'technician'
      );
    });
  });

  describe('checkEquipmentAvailability', () => {
    it('should check equipment availability', () => {
      const mockAvailability = {
        equipmentId: 'eq-001',
        isAvailable: true
      };
      (equipmentStatusManager.checkEquipmentAvailability as jest.Mock).mockReturnValue(mockAvailability);

      const { result } = renderHook(() => useEquipmentStatus('user-001'));

      const availability = result.current.checkEquipmentAvailability(mockEquipment);

      expect(availability).toEqual(mockAvailability);
      expect(equipmentStatusManager.checkEquipmentAvailability).toHaveBeenCalledWith(mockEquipment);
    });
  });

  describe('getAvailableEquipment', () => {
    it('should filter available equipment', () => {
      const equipmentList = [
        { ...mockEquipment, id: 'eq-001', status: EquipmentStatus.OPERATIONAL },
        { ...mockEquipment, id: 'eq-002', status: EquipmentStatus.MAINTENANCE },
        { ...mockEquipment, id: 'eq-003', status: EquipmentStatus.BREAKDOWN }
      ];

      (equipmentStatusManager.checkEquipmentAvailability as jest.Mock)
        .mockReturnValueOnce({ equipmentId: 'eq-001', isAvailable: true })
        .mockReturnValueOnce({ equipmentId: 'eq-002', isAvailable: false })
        .mockReturnValueOnce({ equipmentId: 'eq-003', isAvailable: false });

      const { result } = renderHook(() => useEquipmentStatus('user-001'));

      const availableEquipment = result.current.getAvailableEquipment(equipmentList);

      expect(availableEquipment).toHaveLength(1);
      expect(availableEquipment[0].id).toBe('eq-001');
    });
  });

  describe('getStatusHistory', () => {
    it('should get status history', () => {
      const mockHistory = [
        {
          id: 'hist-001',
          equipmentId: 'eq-001',
          fromStatus: EquipmentStatus.OPERATIONAL,
          toStatus: EquipmentStatus.MAINTENANCE,
          changedBy: 'user-001',
          changedAt: new Date(),
          reason: 'Scheduled maintenance'
        }
      ];
      (equipmentStatusManager.getStatusHistory as jest.Mock).mockReturnValue(mockHistory);

      const { result } = renderHook(() => useEquipmentStatus('user-001'));

      const history = result.current.getStatusHistory('eq-001');

      expect(history).toEqual(mockHistory);
      expect(equipmentStatusManager.getStatusHistory).toHaveBeenCalledWith('eq-001');
    });
  });

  describe('getPendingApprovals', () => {
    it('should get pending approvals', () => {
      const mockApprovals = [
        {
          equipmentId: 'eq-001',
          newStatus: EquipmentStatus.DECOMMISSIONED,
          reason: 'End of life',
          requestedBy: 'user-001'
        }
      ];
      (equipmentStatusManager.getPendingApprovals as jest.Mock).mockReturnValue(mockApprovals);

      const { result } = renderHook(() => useEquipmentStatus('user-001'));

      const approvals = result.current.getPendingApprovals('eq-001');

      expect(approvals).toEqual(mockApprovals);
      expect(equipmentStatusManager.getPendingApprovals).toHaveBeenCalledWith('eq-001');
    });
  });

  describe('approveStatusChange', () => {
    it('should approve status change successfully', async () => {
      const mockResult = { success: true };
      (equipmentStatusManager.approveStatusChange as jest.Mock).mockResolvedValue(mockResult);

      const { result } = renderHook(() => useEquipmentStatus('user-001'));

      let response;
      await act(async () => {
        response = await result.current.approveStatusChange(
          'eq-001',
          'req-001',
          'manager-001',
          'Approved for maintenance'
        );
      });

      expect(response).toEqual(mockResult);
      expect(equipmentStatusManager.approveStatusChange).toHaveBeenCalledWith(
        'eq-001',
        'req-001',
        'manager-001',
        'Approved for maintenance'
      );
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBe(null);
    });

    it('should handle approval error', async () => {
      const mockError = new Error('Approval failed');
      (equipmentStatusManager.approveStatusChange as jest.Mock).mockRejectedValue(mockError);

      const { result } = renderHook(() => useEquipmentStatus('user-001'));

      let response;
      await act(async () => {
        response = await result.current.approveStatusChange(
          'eq-001',
          'req-001',
          'manager-001'
        );
      });

      expect(response).toEqual({
        success: false,
        errors: ['Approval failed']
      });
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBe('Approval failed');
    });
  });
});

describe('useEquipmentStatusStats', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should calculate equipment status statistics', () => {
    const equipmentList = [
      { ...mockEquipment, id: 'eq-001', status: EquipmentStatus.OPERATIONAL },
      { ...mockEquipment, id: 'eq-002', status: EquipmentStatus.OPERATIONAL },
      { ...mockEquipment, id: 'eq-003', status: EquipmentStatus.MAINTENANCE },
      { ...mockEquipment, id: 'eq-004', status: EquipmentStatus.BREAKDOWN },
      { ...mockEquipment, id: 'eq-005', status: EquipmentStatus.STANDBY },
      { ...mockEquipment, id: 'eq-006', status: EquipmentStatus.DECOMMISSIONED }
    ];

    // Mock availability checks
    (equipmentStatusManager.checkEquipmentAvailability as jest.Mock)
      .mockReturnValueOnce({ isAvailable: true })  // eq-001
      .mockReturnValueOnce({ isAvailable: true })  // eq-002
      .mockReturnValueOnce({ isAvailable: false }) // eq-003
      .mockReturnValueOnce({ isAvailable: false }) // eq-004
      .mockReturnValueOnce({ isAvailable: true })  // eq-005
      .mockReturnValueOnce({ isAvailable: false }); // eq-006

    const { result } = renderHook(() => useEquipmentStatusStats(equipmentList));

    expect(result.current).toEqual({
      operational: 2,
      maintenance: 1,
      breakdown: 1,
      standby: 1,
      testing: 0,
      decommissioned: 1,
      totalAvailable: 3,
      totalUnavailable: 3
    });
  });

  it('should handle empty equipment list', () => {
    const { result } = renderHook(() => useEquipmentStatusStats([]));

    expect(result.current).toEqual({
      operational: 0,
      maintenance: 0,
      breakdown: 0,
      standby: 0,
      testing: 0,
      decommissioned: 0,
      totalAvailable: 0,
      totalUnavailable: 0
    });
  });

  it('should update stats when equipment list changes', () => {
    const initialList = [
      { ...mockEquipment, id: 'eq-001', status: EquipmentStatus.OPERATIONAL }
    ];

    (equipmentStatusManager.checkEquipmentAvailability as jest.Mock)
      .mockReturnValue({ isAvailable: true });

    const { result, rerender } = renderHook(
      ({ equipmentList }) => useEquipmentStatusStats(equipmentList),
      { initialProps: { equipmentList: initialList } }
    );

    expect(result.current.operational).toBe(1);
    expect(result.current.totalAvailable).toBe(1);

    // Update equipment list
    const updatedList = [
      ...initialList,
      { ...mockEquipment, id: 'eq-002', status: EquipmentStatus.MAINTENANCE }
    ];

    (equipmentStatusManager.checkEquipmentAvailability as jest.Mock)
      .mockReturnValueOnce({ isAvailable: true })
      .mockReturnValueOnce({ isAvailable: false });

    rerender({ equipmentList: updatedList });

    expect(result.current.operational).toBe(1);
    expect(result.current.maintenance).toBe(1);
    expect(result.current.totalAvailable).toBe(1);
    expect(result.current.totalUnavailable).toBe(1);
  });
});