import NotificationService from '../notificationService';
import { WorkOrder, WorkOrderStatus, Priority, MaterialConsumption, DigitalSignature, SignatureType } from '../../types';

// Mock fetch
global.fetch = jest.fn();

const mockWorkOrder: WorkOrder = {
  id: 'WO-001',
  taskId: 'TASK-001',
  technicianId: 'TECH-001',
  assignedBy: 'MANAGER-001',
  assignedAt: new Date(),
  dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
  priority: Priority.HIGH,
  status: WorkOrderStatus.ASSIGNED,
  title: 'Repair Equipment A',
  description: 'Fix the hydraulic system',
  equipment: 'Equipment A',
  location: 'Factory Floor 1',
  estimatedDuration: 120,
  timeTracking: [],
  materialConsumption: [],
  notes: [],
  attachments: [],
  signatures: []
};

const mockMaterialConsumption: MaterialConsumption = {
  id: 'MAT-001',
  workOrderId: 'WO-001',
  materialId: 'MATERIAL-001',
  materialName: 'Hydraulic Oil',
  quantityUsed: 5,
  unit: 'liters',
  warehouseId: 'WH-001',
  warehouseName: 'Main Warehouse',
  consumedAt: new Date(),
  consumedBy: 'TECH-001',
  cost: 50.00
};

const mockSignature: DigitalSignature = {
  id: 'SIG-001',
  workOrderId: 'WO-001',
  signatureType: SignatureType.TECHNICIAN_COMPLETION,
  signerName: 'John Doe',
  signerId: 'TECH-001',
  signatureData: 'base64-signature-data',
  timestamp: new Date()
};

describe('NotificationService', () => {
  let notificationService: NotificationService;

  beforeEach(() => {
    notificationService = NotificationService.getInstance();
    (fetch as jest.Mock).mockClear();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  describe('getInstance', () => {
    it('returns singleton instance', () => {
      const instance1 = NotificationService.getInstance();
      const instance2 = NotificationService.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('sendWorkOrderAssignedNotification', () => {
    it('sends work order assigned notification', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true })
      });

      await notificationService.sendWorkOrderAssignedNotification(mockWorkOrder);

      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:8000/api/v1/notifications',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: expect.stringContaining('work_order.assigned')
        })
      );
    });

    it('includes correct notification data', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true })
      });

      await notificationService.sendWorkOrderAssignedNotification(mockWorkOrder);

      const callArgs = (fetch as jest.Mock).mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody).toMatchObject({
        event: 'work_order.assigned',
        category: 'work_order',
        priority: 'high',
        title: 'New Work Order Assigned',
        userId: 'TECH-001',
        workOrderId: 'WO-001',
        taskId: 'TASK-001'
      });
    });
  });

  describe('sendWorkOrderStartedNotification', () => {
    it('sends work order started notification to managers', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true })
      });

      await notificationService.sendWorkOrderStartedNotification(mockWorkOrder, 'John Doe');

      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:8000/api/v1/notifications/broadcast',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: expect.stringContaining('work_order.started')
        })
      );
    });
  });

  describe('sendWorkOrderCompletedNotification', () => {
    it('sends work order completed notification with efficiency calculation', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true })
      });

      const actualDuration = 100; // Less than estimated 120 minutes
      await notificationService.sendWorkOrderCompletedNotification(
        mockWorkOrder, 
        'John Doe', 
        actualDuration
      );

      const callArgs = (fetch as jest.Mock).mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody.data.efficiency).toBe(120); // (120/100) * 100 = 120%
      expect(requestBody.data.actualDuration).toBe(100);
    });
  });

  describe('sendWorkOrderOverdueNotification', () => {
    it('sends overdue notification with correct overdue days calculation', async () => {
      (fetch as jest.Mock)
        .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) })
        .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) });

      const overdueWorkOrder = {
        ...mockWorkOrder,
        dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) // 2 days ago
      };

      await notificationService.sendWorkOrderOverdueNotification(overdueWorkOrder);

      const callArgs = (fetch as jest.Mock).mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody.data.overdueDays).toBe(2);
      expect(requestBody.priority).toBe('urgent');
    });
  });

  describe('sendMaterialConsumedNotification', () => {
    it('sends material consumption notification to inventory managers', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true })
      });

      await notificationService.sendMaterialConsumedNotification(
        mockWorkOrder,
        mockMaterialConsumption,
        'John Doe'
      );

      const callArgs = (fetch as jest.Mock).mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody).toMatchObject({
        event: 'work_order.material_consumed',
        targetRoles: ['manager', 'inventory_manager']
      });
      expect(requestBody.data.materialName).toBe('Hydraulic Oil');
      expect(requestBody.data.quantity).toBe(5);
    });
  });

  describe('sendSignatureRequiredNotification', () => {
    it('sends signature required notification to specific role', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true })
      });

      await notificationService.sendSignatureRequiredNotification(
        mockWorkOrder,
        'supervisor_approval',
        'supervisor'
      );

      const callArgs = (fetch as jest.Mock).mock.calls[0];
      const requestBody = JSON.parse(callArgs[1].body);

      expect(requestBody).toMatchObject({
        event: 'work_order.signature_required',
        priority: 'high',
        targetRoles: ['supervisor']
      });
      expect(requestBody.data.signatureType).toBe('supervisor_approval');
    });
  });

  describe('sendSignatureCompletedNotification', () => {
    it('sends signature completed notification to technician and managers', async () => {
      (fetch as jest.Mock)
        .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) })
        .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) });

      await notificationService.sendSignatureCompletedNotification(mockWorkOrder, mockSignature);

      expect(fetch).toHaveBeenCalledTimes(2);
      
      // First call should be to specific user
      const firstCall = (fetch as jest.Mock).mock.calls[0];
      const firstRequestBody = JSON.parse(firstCall[1].body);
      expect(firstRequestBody.userId).toBe('TECH-001');

      // Second call should be broadcast to roles
      const secondCall = (fetch as jest.Mock).mock.calls[1];
      const secondRequestBody = JSON.parse(secondCall[1].body);
      expect(secondRequestBody.targetRoles).toEqual(['manager', 'supervisor']);
    });
  });

  describe('checkAndNotifyOverdueWorkOrders', () => {
    it('fetches overdue work orders and sends notifications', async () => {
      const overdueWorkOrders = [mockWorkOrder];
      
      (fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => overdueWorkOrders
        })
        .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) })
        .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) });

      await notificationService.checkAndNotifyOverdueWorkOrders();

      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/v1/work-orders/overdue');
      expect(fetch).toHaveBeenCalledTimes(3); // 1 fetch + 2 notifications (user + broadcast)
    });
  });

  describe('error handling', () => {
    it('handles fetch errors gracefully', async () => {
      (fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      // Should not throw
      await expect(
        notificationService.sendWorkOrderAssignedNotification(mockWorkOrder)
      ).resolves.toBeUndefined();
    });

    it('handles non-ok responses gracefully', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        statusText: 'Internal Server Error'
      });

      // Should not throw
      await expect(
        notificationService.sendWorkOrderAssignedNotification(mockWorkOrder)
      ).resolves.toBeUndefined();
    });
  });
});