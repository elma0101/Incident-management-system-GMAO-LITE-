import { equipmentStatusManager, StatusChangeRequest } from '../equipmentStatusManager';
import { EquipmentStatus, MachineProps } from '../../types';

// Mock the notification service
jest.mock('../notificationService', () => ({
  notificationService: {
    createNotification: jest.fn().mockResolvedValue(undefined)
  }
}));

describe('EquipmentStatusManager', () => {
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

  beforeEach(() => {
    // Clear any existing state
    jest.clearAllMocks();
  });

  describe('validateStatusTransition', () => {
    it('should allow valid transitions for authorized roles', () => {
      const result = equipmentStatusManager.validateStatusTransition(
        mockEquipment,
        EquipmentStatus.MAINTENANCE,
        'technician'
      );

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject transitions for unauthorized roles', () => {
      const result = equipmentStatusManager.validateStatusTransition(
        mockEquipment,
        EquipmentStatus.DECOMMISSIONED,
        'technician'
      );

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain("User role 'technician' is not authorized for this status change");
    });

    it('should reject invalid status transitions', () => {
      const result = equipmentStatusManager.validateStatusTransition(
        { ...mockEquipment, status: EquipmentStatus.DECOMMISSIONED },
        EquipmentStatus.OPERATIONAL,
        'manager'
      );

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Transition from decommissioned to operational is not allowed');
    });

    it('should run custom validation rules', () => {
      const criticalEquipment: MachineProps = {
        ...mockEquipment,
        priority: 'critical'
      };

      const result = equipmentStatusManager.validateStatusTransition(
        criticalEquipment,
        EquipmentStatus.MAINTENANCE,
        'technician'
      );

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Critical equipment requires scheduled maintenance date');
    });
  });

  describe('checkEquipmentAvailability', () => {
    it('should return available for operational equipment', () => {
      const availability = equipmentStatusManager.checkEquipmentAvailability(mockEquipment);

      expect(availability.isAvailable).toBe(true);
      expect(availability.equipmentId).toBe(mockEquipment.id);
      expect(availability.reason).toBeUndefined();
    });

    it('should return unavailable for equipment under maintenance', () => {
      const maintenanceEquipment = {
        ...mockEquipment,
        status: EquipmentStatus.MAINTENANCE,
        nextMaintenance: new Date('2024-12-31')
      };

      const availability = equipmentStatusManager.checkEquipmentAvailability(maintenanceEquipment);

      expect(availability.isAvailable).toBe(false);
      expect(availability.reason).toBe('Equipment is currently under maintenance');
      expect(availability.availableFrom).toEqual(maintenanceEquipment.nextMaintenance);
      expect(availability.restrictions).toContain('No new tasks can be assigned');
    });

    it('should return unavailable for broken down equipment', () => {
      const brokenEquipment = {
        ...mockEquipment,
        status: EquipmentStatus.BREAKDOWN
      };

      const availability = equipmentStatusManager.checkEquipmentAvailability(brokenEquipment);

      expect(availability.isAvailable).toBe(false);
      expect(availability.reason).toBe('Equipment is broken down and requires repair');
      expect(availability.restrictions).toContain('Emergency repair tasks only');
    });

    it('should return limited availability for standby equipment', () => {
      const standbyEquipment = {
        ...mockEquipment,
        status: EquipmentStatus.STANDBY
      };

      const availability = equipmentStatusManager.checkEquipmentAvailability(standbyEquipment);

      expect(availability.isAvailable).toBe(true);
      expect(availability.reason).toBe('Equipment is on standby - limited availability');
      expect(availability.restrictions).toContain('Low priority tasks only');
      expect(availability.restrictions).toContain('Requires supervisor approval');
    });

    it('should return unavailable for decommissioned equipment', () => {
      const decommissionedEquipment = {
        ...mockEquipment,
        status: EquipmentStatus.DECOMMISSIONED
      };

      const availability = equipmentStatusManager.checkEquipmentAvailability(decommissionedEquipment);

      expect(availability.isAvailable).toBe(false);
      expect(availability.reason).toBe('Equipment has been decommissioned');
      expect(availability.restrictions).toContain('No tasks allowed');
    });
  });

  describe('requestStatusChange', () => {
    const mockRequest: StatusChangeRequest = {
      equipmentId: 'eq-001',
      newStatus: EquipmentStatus.MAINTENANCE,
      reason: 'Scheduled maintenance',
      requestedBy: 'user-001'
    };

    it('should handle immediate status changes for non-approval transitions', async () => {
      // Mock the private methods
      const getEquipmentSpy = jest.spyOn(equipmentStatusManager as any, 'getEquipmentById')
        .mockResolvedValue(mockEquipment);
      const updateEquipmentSpy = jest.spyOn(equipmentStatusManager as any, 'updateEquipmentStatus')
        .mockResolvedValue(undefined);

      const result = await equipmentStatusManager.requestStatusChange(mockRequest);

      expect(result.success).toBe(true);
      expect(result.requiresApproval).toBe(false);
      expect(getEquipmentSpy).toHaveBeenCalledWith('eq-001');
      expect(updateEquipmentSpy).toHaveBeenCalled();
    });

    it('should handle approval-required status changes', async () => {
      const approvalRequest: StatusChangeRequest = {
        ...mockRequest,
        newStatus: EquipmentStatus.DECOMMISSIONED
      };

      const getEquipmentSpy = jest.spyOn(equipmentStatusManager as any, 'getEquipmentById')
        .mockResolvedValue(mockEquipment);
      const notifyApproversSpy = jest.spyOn(equipmentStatusManager as any, 'notifyApprovers')
        .mockResolvedValue(undefined);

      const result = await equipmentStatusManager.requestStatusChange(approvalRequest);

      expect(result.success).toBe(true);
      expect(result.requiresApproval).toBe(true);
      expect(getEquipmentSpy).toHaveBeenCalledWith('eq-001');
      expect(notifyApproversSpy).toHaveBeenCalled();
    });

    it('should handle equipment not found', async () => {
      const getEquipmentSpy = jest.spyOn(equipmentStatusManager as any, 'getEquipmentById')
        .mockResolvedValue(null);

      const result = await equipmentStatusManager.requestStatusChange(mockRequest);

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Equipment not found');
      expect(getEquipmentSpy).toHaveBeenCalledWith('eq-001');
    });

    it('should handle invalid transitions', async () => {
      const invalidRequest: StatusChangeRequest = {
        ...mockRequest,
        newStatus: EquipmentStatus.OPERATIONAL // Same as current status
      };

      const getEquipmentSpy = jest.spyOn(equipmentStatusManager as any, 'getEquipmentById')
        .mockResolvedValue(mockEquipment);

      const result = await equipmentStatusManager.requestStatusChange(invalidRequest);

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Invalid status transition from operational to operational');
    });
  });

  describe('approveStatusChange', () => {
    beforeEach(() => {
      // Set up a pending approval
      const pendingRequest: StatusChangeRequest = {
        equipmentId: 'eq-001',
        newStatus: EquipmentStatus.DECOMMISSIONED,
        reason: 'End of life',
        requestedBy: 'user-001'
      };

      // Mock the pending approvals map
      const pendingApprovals = new Map();
      pendingApprovals.set('eq-001', [pendingRequest]);
      (equipmentStatusManager as any).pendingApprovals = pendingApprovals;
    });

    it('should approve pending status change requests', async () => {
      const getEquipmentSpy = jest.spyOn(equipmentStatusManager as any, 'getEquipmentById')
        .mockResolvedValue(mockEquipment);
      const executeStatusChangeSpy = jest.spyOn(equipmentStatusManager as any, 'executeStatusChange')
        .mockResolvedValue({ success: true, requiresApproval: false });

      const result = await equipmentStatusManager.approveStatusChange(
        'eq-001',
        'eq-001',
        'manager-001',
        'Approved for decommissioning'
      );

      expect(result.success).toBe(true);
      expect(getEquipmentSpy).toHaveBeenCalledWith('eq-001');
      expect(executeStatusChangeSpy).toHaveBeenCalled();
    });

    it('should handle pending request not found', async () => {
      const result = await equipmentStatusManager.approveStatusChange(
        'eq-002',
        'eq-002',
        'manager-001'
      );

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Pending request not found');
    });
  });

  describe('getStatusHistory', () => {
    it('should return empty array for equipment with no history', () => {
      const history = equipmentStatusManager.getStatusHistory('eq-999');
      expect(history).toEqual([]);
    });

    it('should return status history when available', () => {
      // Mock some history data
      const mockHistory = [{
        id: 'hist-001',
        equipmentId: 'eq-001',
        fromStatus: EquipmentStatus.OPERATIONAL,
        toStatus: EquipmentStatus.MAINTENANCE,
        changedBy: 'user-001',
        changedAt: new Date(),
        reason: 'Scheduled maintenance'
      }];

      (equipmentStatusManager as any).statusHistory.set('eq-001', mockHistory);

      const history = equipmentStatusManager.getStatusHistory('eq-001');
      expect(history).toEqual(mockHistory);
    });
  });

  describe('getPendingApprovals', () => {
    beforeEach(() => {
      const pendingRequest1: StatusChangeRequest = {
        equipmentId: 'eq-001',
        newStatus: EquipmentStatus.DECOMMISSIONED,
        reason: 'End of life',
        requestedBy: 'user-001'
      };

      const pendingRequest2: StatusChangeRequest = {
        equipmentId: 'eq-002',
        newStatus: EquipmentStatus.STANDBY,
        reason: 'Temporary shutdown',
        requestedBy: 'user-002'
      };

      const pendingApprovals = new Map();
      pendingApprovals.set('eq-001', [pendingRequest1]);
      pendingApprovals.set('eq-002', [pendingRequest2]);
      (equipmentStatusManager as any).pendingApprovals = pendingApprovals;
    });

    it('should return pending approvals for specific equipment', () => {
      const approvals = equipmentStatusManager.getPendingApprovals('eq-001');
      expect(approvals).toHaveLength(1);
      expect(approvals[0].equipmentId).toBe('eq-001');
    });

    it('should return all pending approvals when no equipment ID specified', () => {
      const approvals = equipmentStatusManager.getPendingApprovals();
      expect(approvals).toHaveLength(2);
    });

    it('should return empty array for equipment with no pending approvals', () => {
      const approvals = equipmentStatusManager.getPendingApprovals('eq-999');
      expect(approvals).toEqual([]);
    });
  });
});