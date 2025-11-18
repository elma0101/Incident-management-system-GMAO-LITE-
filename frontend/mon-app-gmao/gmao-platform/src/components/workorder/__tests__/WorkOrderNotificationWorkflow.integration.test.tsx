import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { LanguageProvider } from '../../../contexts/LanguageContext';
import { NotificationProvider } from '../../../contexts/NotificationContext';

// Import components for testing notification workflows
import WorkOrderNotifications from '../WorkOrderNotifications';
import { NotificationBell } from '../../common/NotificationBell';
import { NotificationPanel } from '../../common/NotificationPanel';

// Import types and test utilities
import { 
  WorkOrder, 
  WorkOrderStatus, 
  Priority,
  NotificationState
} from '../../../types';
import { generateTestWorkOrder, WorkOrderTestState } from '../../../utils/workOrderTestUtils';
import mockData from '../../../data/workOrderMockData';

const theme = createTheme();

const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ThemeProvider theme={theme}>
    <LanguageProvider>
      <NotificationProvider>
        {children}
      </NotificationProvider>
    </LanguageProvider>
  </ThemeProvider>
);

// Mock WebSocket for real-time notifications
class MockWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;

  readyState = MockWebSocket.CONNECTING;
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;

  constructor(public url: string) {
    setTimeout(() => {
      this.readyState = MockWebSocket.OPEN;
      if (this.onopen) {
        this.onopen(new Event('open'));
      }
    }, 100);
  }

  send(data: string) {
    // Mock sending data
  }

  close() {
    this.readyState = MockWebSocket.CLOSED;
    if (this.onclose) {
      this.onclose(new CloseEvent('close'));
    }
  }

  // Helper method to simulate receiving messages
  simulateMessage(data: any) {
    if (this.onmessage && this.readyState === MockWebSocket.OPEN) {
      this.onmessage(new MessageEvent('message', { data: JSON.stringify(data) }));
    }
  }
}

// Mock external dependencies
jest.mock('../../../hooks/useWorkOrderNotifications', () => ({
  useWorkOrderNotifications: jest.fn()
}));

jest.mock('../../../services/notificationService', () => ({
  notificationService: {
    subscribe: jest.fn(),
    unsubscribe: jest.fn(),
    sendNotification: jest.fn(),
    markAsRead: jest.fn(),
    getUnreadCount: jest.fn(),
    connect: jest.fn(),
    disconnect: jest.fn()
  }
}));

const mockUseWorkOrderNotifications = require('../../../hooks/useWorkOrderNotifications').useWorkOrderNotifications;
const mockNotificationService = require('../../../services/notificationService').notificationService;

// Mock WebSocket globally
(global as any).WebSocket = MockWebSocket;

describe('Work Order Notification Workflow Integration Tests', () => {
  let testState: WorkOrderTestState;
  let mockWebSocket: MockWebSocket;

  beforeEach(() => {
    jest.clearAllMocks();
    testState = new WorkOrderTestState();
    
    // Setup default mock implementations
    mockUseWorkOrderNotifications.mockReturnValue({
      notifications: mockData.notifications,
      unreadCount: mockData.notifications.filter(n => !n.isRead).length,
      markAsRead: jest.fn(),
      subscribe: jest.fn(),
      unsubscribe: jest.fn(),
      sendNotification: jest.fn(),
      connect: jest.fn(),
      disconnect: jest.fn()
    });

    mockNotificationService.subscribe.mockImplementation((callback) => {
      // Store callback for later use
      mockNotificationService._callback = callback;
      return () => {}; // Unsubscribe function
    });

    mockNotificationService.getUnreadCount.mockReturnValue(
      mockData.notifications.filter(n => !n.isRead).length
    );
  });

  afterEach(() => {
    testState.reset();
    if (mockWebSocket) {
      mockWebSocket.close();
    }
  });

  describe('Real-time Notification System', () => {
    it('should establish WebSocket connection and receive notifications', async () => {
      const user = userEvent.setup();
      
      let connectionCallbacks: any = {};
      
      mockUseWorkOrderNotifications.mockReturnValue({
        notifications: [],
        unreadCount: 0,
        markAsRead: jest.fn(),
        subscribe: jest.fn(),
        unsubscribe: jest.fn(),
        sendNotification: jest.fn(),
        connect: jest.fn((callbacks) => {
          connectionCallbacks = callbacks;
          return Promise.resolve();
        }),
        disconnect: jest.fn()
      });

      render(
        <TestWrapper>
          <WorkOrderNotifications
            userId="tech-001"
            workOrderId="wo-001"
            autoConnect={true}
          />
        </TestWrapper>
      );

      // Verify connection was established
      await waitFor(() => {
        expect(mockUseWorkOrderNotifications().connect).toHaveBeenCalled();
      });

      // Simulate receiving a notification
      const newNotification = {
        id: 'notif-new',
        type: 'work_order_assigned',
        title: 'New Work Order Assigned',
        message: 'You have been assigned a new work order',
        workOrderId: 'wo-002',
        recipientId: 'tech-001',
        timestamp: new Date(),
        isRead: false
      };

      if (connectionCallbacks.onNotification) {
        connectionCallbacks.onNotification(newNotification);
      }

      // Verify notification appears in UI
      await waitFor(() => {
        expect(screen.getByText('New Work Order Assigned')).toBeInTheDocument();
        expect(screen.getByText('You have been assigned a new work order')).toBeInTheDocument();
      });
    });

    it('should handle connection failures and reconnection', async () => {
      let connectionCallbacks: any = {};
      let connectionAttempts = 0;
      
      mockUseWorkOrderNotifications.mockReturnValue({
        notifications: [],
        unreadCount: 0,
        markAsRead: jest.fn(),
        subscribe: jest.fn(),
        unsubscribe: jest.fn(),
        sendNotification: jest.fn(),
        connect: jest.fn((callbacks) => {
          connectionCallbacks = callbacks;
          connectionAttempts++;
          
          if (connectionAttempts === 1) {
            // First attempt fails
            return Promise.reject(new Error('Connection failed'));
          } else {
            // Second attempt succeeds
            return Promise.resolve();
          }
        }),
        disconnect: jest.fn(),
        connectionStatus: connectionAttempts === 1 ? 'disconnected' : 'connected'
      });

      render(
        <TestWrapper>
          <WorkOrderNotifications
            userId="tech-001"
            workOrderId="wo-001"
            autoConnect={true}
            reconnectInterval={1000}
          />
        </TestWrapper>
      );

      // Verify initial connection attempt
      await waitFor(() => {
        expect(mockUseWorkOrderNotifications().connect).toHaveBeenCalledTimes(1);
      });

      // Verify connection status shows disconnected
      expect(screen.getByText(/disconnected/i)).toBeInTheDocument();

      // Wait for reconnection attempt
      await waitFor(() => {
        expect(mockUseWorkOrderNotifications().connect).toHaveBeenCalledTimes(2);
      }, { timeout: 2000 });

      // Verify connection status shows connected
      await waitFor(() => {
        expect(screen.getByText(/connected/i)).toBeInTheDocument();
      });
    });

    it('should handle offline/online state transitions', async () => {
      let connectionCallbacks: any = {};
      
      mockUseWorkOrderNotifications.mockReturnValue({
        notifications: [],
        unreadCount: 0,
        markAsRead: jest.fn(),
        subscribe: jest.fn(),
        unsubscribe: jest.fn(),
        sendNotification: jest.fn(),
        connect: jest.fn((callbacks) => {
          connectionCallbacks = callbacks;
          return Promise.resolve();
        }),
        disconnect: jest.fn(),
        connectionStatus: 'connected'
      });

      render(
        <TestWrapper>
          <WorkOrderNotifications
            userId="tech-001"
            workOrderId="wo-001"
            autoConnect={true}
          />
        </TestWrapper>
      );

      // Simulate going offline
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: false
      });

      fireEvent(window, new Event('offline'));

      // Verify offline status
      await waitFor(() => {
        expect(screen.getByText(/offline/i)).toBeInTheDocument();
      });

      // Simulate going back online
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: true
      });

      fireEvent(window, new Event('online'));

      // Verify reconnection attempt
      await waitFor(() => {
        expect(mockUseWorkOrderNotifications().connect).toHaveBeenCalledTimes(2);
      });

      // Verify online status
      expect(screen.getByText(/connected/i)).toBeInTheDocument();
    });
  });

  describe('Notification Bell and Panel Integration', () => {
    it('should display unread notification count in bell', async () => {
      const unreadNotifications = mockData.notifications.filter(n => !n.isRead);
      
      render(
        <TestWrapper>
          <NotificationBell
            unreadCount={unreadNotifications.length}
            onClick={jest.fn()}
          />
        </TestWrapper>
      );

      // Verify unread count badge
      expect(screen.getByText(unreadNotifications.length.toString())).toBeInTheDocument();
      
      // Verify bell icon
      expect(screen.getByTestId('notification-bell')).toBeInTheDocument();
    });

    it('should open notification panel when bell is clicked', async () => {
      const user = userEvent.setup();
      const mockOnClick = jest.fn();
      
      render(
        <TestWrapper>
          <NotificationBell
            unreadCount={3}
            onClick={mockOnClick}
          />
        </TestWrapper>
      );

      const bellButton = screen.getByTestId('notification-bell');
      await user.click(bellButton);

      expect(mockOnClick).toHaveBeenCalled();
    });

    it('should display notifications in panel with proper formatting', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <NotificationPanel
            notifications={mockData.notifications}
            onMarkAsRead={jest.fn()}
            onMarkAllAsRead={jest.fn()}
            onNotificationClick={jest.fn()}
          />
        </TestWrapper>
      );

      // Verify notifications are displayed
      mockData.notifications.forEach(notification => {
        expect(screen.getByText(notification.title)).toBeInTheDocument();
        expect(screen.getByText(notification.message)).toBeInTheDocument();
      });

      // Verify unread notifications are highlighted
      const unreadNotifications = mockData.notifications.filter(n => !n.isRead);
      unreadNotifications.forEach(notification => {
        const notificationElement = screen.getByText(notification.title).closest('[data-testid="notification-item"]');
        expect(notificationElement).toHaveClass('unread');
      });
    });

    it('should mark notifications as read when clicked', async () => {
      const user = userEvent.setup();
      const mockOnMarkAsRead = jest.fn();
      
      render(
        <TestWrapper>
          <NotificationPanel
            notifications={mockData.notifications}
            onMarkAsRead={mockOnMarkAsRead}
            onMarkAllAsRead={jest.fn()}
            onNotificationClick={jest.fn()}
          />
        </TestWrapper>
      );

      // Click on an unread notification
      const unreadNotification = mockData.notifications.find(n => !n.isRead);
      if (unreadNotification) {
        const notificationElement = screen.getByText(unreadNotification.title);
        await user.click(notificationElement);

        expect(mockOnMarkAsRead).toHaveBeenCalledWith(unreadNotification.id);
      }
    });

    it('should mark all notifications as read', async () => {
      const user = userEvent.setup();
      const mockOnMarkAllAsRead = jest.fn();
      
      render(
        <TestWrapper>
          <NotificationPanel
            notifications={mockData.notifications}
            onMarkAsRead={jest.fn()}
            onMarkAllAsRead={mockOnMarkAllAsRead}
            onNotificationClick={jest.fn()}
          />
        </TestWrapper>
      );

      const markAllButton = screen.getByText('Mark All as Read');
      await user.click(markAllButton);

      expect(mockOnMarkAllAsRead).toHaveBeenCalled();
    });
  });

  describe('Work Order Status Change Notifications', () => {
    it('should send notification when work order status changes', async () => {
      const user = userEvent.setup();
      
      const mockSendNotification = jest.fn();
      
      mockUseWorkOrderNotifications.mockReturnValue({
        notifications: [],
        unreadCount: 0,
        markAsRead: jest.fn(),
        subscribe: jest.fn(),
        unsubscribe: jest.fn(),
        sendNotification: mockSendNotification,
        connect: jest.fn(),
        disconnect: jest.fn()
      });

      const workOrder = generateTestWorkOrder({
        status: WorkOrderStatus.ASSIGNED,
        technicianId: 'tech-001',
        assignedBy: 'manager-001'
      });

      render(
        <TestWrapper>
          <WorkOrderNotifications
            userId="tech-001"
            workOrderId={workOrder.id}
            autoConnect={true}
          />
        </TestWrapper>
      );

      // Simulate status change from assigned to in_progress
      const statusChangeEvent = {
        type: 'work_order_status_changed',
        workOrderId: workOrder.id,
        oldStatus: WorkOrderStatus.ASSIGNED,
        newStatus: WorkOrderStatus.IN_PROGRESS,
        changedBy: 'tech-001',
        timestamp: new Date()
      };

      // Trigger status change notification
      if (mockNotificationService._callback) {
        mockNotificationService._callback(statusChangeEvent);
      }

      // Verify notification was sent to manager
      await waitFor(() => {
        expect(mockSendNotification).toHaveBeenCalledWith({
          type: 'work_order_status_changed',
          title: 'Work Order Status Updated',
          message: expect.stringContaining('started work'),
          recipientId: 'manager-001',
          workOrderId: workOrder.id,
          priority: 'normal'
        });
      });
    });

    it('should send urgent notification for overdue work orders', async () => {
      const mockSendNotification = jest.fn();
      
      mockUseWorkOrderNotifications.mockReturnValue({
        notifications: [],
        unreadCount: 0,
        markAsRead: jest.fn(),
        subscribe: jest.fn(),
        unsubscribe: jest.fn(),
        sendNotification: mockSendNotification,
        connect: jest.fn(),
        disconnect: jest.fn()
      });

      const overdueWorkOrder = generateTestWorkOrder({
        status: WorkOrderStatus.IN_PROGRESS,
        dueDate: new Date(Date.now() - 24 * 60 * 60 * 1000), // Yesterday
        priority: Priority.HIGH,
        technicianId: 'tech-001',
        assignedBy: 'manager-001'
      });

      render(
        <TestWrapper>
          <WorkOrderNotifications
            userId="manager-001"
            workOrderId={overdueWorkOrder.id}
            autoConnect={true}
            checkOverdue={true}
          />
        </TestWrapper>
      );

      // Simulate overdue check
      const overdueEvent = {
        type: 'work_order_overdue',
        workOrderId: overdueWorkOrder.id,
        dueDate: overdueWorkOrder.dueDate,
        currentStatus: overdueWorkOrder.status,
        technicianId: overdueWorkOrder.technicianId,
        timestamp: new Date()
      };

      if (mockNotificationService._callback) {
        mockNotificationService._callback(overdueEvent);
      }

      // Verify urgent notification was sent
      await waitFor(() => {
        expect(mockSendNotification).toHaveBeenCalledWith({
          type: 'work_order_overdue',
          title: 'Work Order Overdue',
          message: expect.stringContaining('overdue'),
          recipientId: 'manager-001',
          workOrderId: overdueWorkOrder.id,
          priority: 'urgent'
        });
      });
    });

    it('should send completion notification with performance metrics', async () => {
      const mockSendNotification = jest.fn();
      
      mockUseWorkOrderNotifications.mockReturnValue({
        notifications: [],
        unreadCount: 0,
        markAsRead: jest.fn(),
        subscribe: jest.fn(),
        unsubscribe: jest.fn(),
        sendNotification: mockSendNotification,
        connect: jest.fn(),
        disconnect: jest.fn()
      });

      const completedWorkOrder = generateTestWorkOrder({
        status: WorkOrderStatus.COMPLETED,
        estimatedDuration: 240, // 4 hours
        actualDuration: 210, // 3.5 hours
        efficiency: 114, // 14% faster
        qualityRating: 5,
        technicianId: 'tech-001',
        assignedBy: 'manager-001'
      });

      render(
        <TestWrapper>
          <WorkOrderNotifications
            userId="manager-001"
            workOrderId={completedWorkOrder.id}
            autoConnect={true}
          />
        </TestWrapper>
      );

      // Simulate completion event
      const completionEvent = {
        type: 'work_order_completed',
        workOrderId: completedWorkOrder.id,
        technicianId: completedWorkOrder.technicianId,
        completedAt: new Date(),
        actualDuration: completedWorkOrder.actualDuration,
        efficiency: completedWorkOrder.efficiency,
        qualityRating: completedWorkOrder.qualityRating,
        timestamp: new Date()
      };

      if (mockNotificationService._callback) {
        mockNotificationService._callback(completionEvent);
      }

      // Verify completion notification includes performance metrics
      await waitFor(() => {
        expect(mockSendNotification).toHaveBeenCalledWith({
          type: 'work_order_completed',
          title: 'Work Order Completed',
          message: expect.stringContaining('114% efficiency'),
          recipientId: 'manager-001',
          workOrderId: completedWorkOrder.id,
          priority: 'normal',
          metadata: {
            efficiency: 114,
            qualityRating: 5,
            actualDuration: 210
          }
        });
      });
    });
  });

  describe('Material and Inventory Notifications', () => {
    it('should send low stock alert notifications', async () => {
      const mockSendNotification = jest.fn();
      
      mockUseWorkOrderNotifications.mockReturnValue({
        notifications: [],
        unreadCount: 0,
        markAsRead: jest.fn(),
        subscribe: jest.fn(),
        unsubscribe: jest.fn(),
        sendNotification: mockSendNotification,
        connect: jest.fn(),
        disconnect: jest.fn()
      });

      render(
        <TestWrapper>
          <WorkOrderNotifications
            userId="manager-001"
            workOrderId="wo-001"
            autoConnect={true}
            monitorInventory={true}
          />
        </TestWrapper>
      );

      // Simulate low stock event
      const lowStockEvent = {
        type: 'inventory_low_stock',
        materialId: 'mat-001',
        materialName: 'Electrical Cable 12AWG',
        currentStock: 8,
        minimumStock: 10,
        warehouseId: 'wh-001',
        warehouseName: 'Main Warehouse',
        timestamp: new Date()
      };

      if (mockNotificationService._callback) {
        mockNotificationService._callback(lowStockEvent);
      }

      // Verify low stock notification
      await waitFor(() => {
        expect(mockSendNotification).toHaveBeenCalledWith({
          type: 'inventory_low_stock',
          title: 'Low Stock Alert',
          message: expect.stringContaining('Electrical Cable 12AWG'),
          recipientId: 'manager-001',
          priority: 'high',
          metadata: {
            materialId: 'mat-001',
            currentStock: 8,
            minimumStock: 10
          }
        });
      });
    });

    it('should send material consumption notifications', async () => {
      const mockSendNotification = jest.fn();
      
      mockUseWorkOrderNotifications.mockReturnValue({
        notifications: [],
        unreadCount: 0,
        markAsRead: jest.fn(),
        subscribe: jest.fn(),
        unsubscribe: jest.fn(),
        sendNotification: mockSendNotification,
        connect: jest.fn(),
        disconnect: jest.fn()
      });

      render(
        <TestWrapper>
          <WorkOrderNotifications
            userId="manager-001"
            workOrderId="wo-001"
            autoConnect={true}
            trackMaterialUsage={true}
          />
        </TestWrapper>
      );

      // Simulate material consumption event
      const consumptionEvent = {
        type: 'material_consumed',
        workOrderId: 'wo-001',
        materialId: 'mat-001',
        materialName: 'Electrical Cable 12AWG',
        quantityConsumed: 25,
        unit: 'feet',
        consumedBy: 'tech-001',
        cost: 37.50,
        timestamp: new Date()
      };

      if (mockNotificationService._callback) {
        mockNotificationService._callback(consumptionEvent);
      }

      // Verify material consumption notification
      await waitFor(() => {
        expect(mockSendNotification).toHaveBeenCalledWith({
          type: 'material_consumed',
          title: 'Material Consumed',
          message: expect.stringContaining('25 feet of Electrical Cable'),
          recipientId: 'manager-001',
          workOrderId: 'wo-001',
          priority: 'normal',
          metadata: {
            materialId: 'mat-001',
            quantity: 25,
            cost: 37.50
          }
        });
      });
    });
  });

  describe('Notification Filtering and Preferences', () => {
    it('should filter notifications based on user preferences', async () => {
      const userPreferences = {
        workOrderStatusChanges: true,
        materialAlerts: false,
        overdueAlerts: true,
        completionNotifications: true,
        quietHours: {
          enabled: true,
          start: '22:00',
          end: '06:00'
        }
      };

      mockUseWorkOrderNotifications.mockReturnValue({
        notifications: [],
        unreadCount: 0,
        markAsRead: jest.fn(),
        subscribe: jest.fn(),
        unsubscribe: jest.fn(),
        sendNotification: jest.fn(),
        connect: jest.fn(),
        disconnect: jest.fn(),
        preferences: userPreferences
      });

      render(
        <TestWrapper>
          <WorkOrderNotifications
            userId="tech-001"
            workOrderId="wo-001"
            autoConnect={true}
            preferences={userPreferences}
          />
        </TestWrapper>
      );

      // Simulate material alert (should be filtered out)
      const materialAlert = {
        type: 'inventory_low_stock',
        materialId: 'mat-001',
        materialName: 'Test Material',
        timestamp: new Date()
      };

      if (mockNotificationService._callback) {
        mockNotificationService._callback(materialAlert);
      }

      // Verify material alert was filtered out
      await waitFor(() => {
        expect(screen.queryByText(/low stock/i)).not.toBeInTheDocument();
      });

      // Simulate status change (should be shown)
      const statusChange = {
        type: 'work_order_status_changed',
        workOrderId: 'wo-001',
        newStatus: WorkOrderStatus.COMPLETED,
        timestamp: new Date()
      };

      if (mockNotificationService._callback) {
        mockNotificationService._callback(statusChange);
      }

      // Verify status change notification is shown
      await waitFor(() => {
        expect(screen.getByText(/status.*completed/i)).toBeInTheDocument();
      });
    });

    it('should respect quiet hours settings', async () => {
      // Mock current time as during quiet hours (11 PM)
      const mockDate = new Date('2024-01-15T23:00:00');
      jest.spyOn(global, 'Date').mockImplementation(() => mockDate);

      const userPreferences = {
        quietHours: {
          enabled: true,
          start: '22:00',
          end: '06:00'
        }
      };

      const mockSendNotification = jest.fn();

      mockUseWorkOrderNotifications.mockReturnValue({
        notifications: [],
        unreadCount: 0,
        markAsRead: jest.fn(),
        subscribe: jest.fn(),
        unsubscribe: jest.fn(),
        sendNotification: mockSendNotification,
        connect: jest.fn(),
        disconnect: jest.fn(),
        preferences: userPreferences
      });

      render(
        <TestWrapper>
          <WorkOrderNotifications
            userId="tech-001"
            workOrderId="wo-001"
            autoConnect={true}
            preferences={userPreferences}
          />
        </TestWrapper>
      );

      // Simulate non-urgent notification during quiet hours
      const normalNotification = {
        type: 'work_order_assigned',
        workOrderId: 'wo-002',
        priority: 'normal',
        timestamp: new Date()
      };

      if (mockNotificationService._callback) {
        mockNotificationService._callback(normalNotification);
      }

      // Verify notification was queued but not immediately shown
      expect(screen.queryByText(/assigned/i)).not.toBeInTheDocument();

      // Simulate urgent notification during quiet hours
      const urgentNotification = {
        type: 'work_order_overdue',
        workOrderId: 'wo-003',
        priority: 'urgent',
        timestamp: new Date()
      };

      if (mockNotificationService._callback) {
        mockNotificationService._callback(urgentNotification);
      }

      // Verify urgent notification bypasses quiet hours
      await waitFor(() => {
        expect(screen.getByText(/overdue/i)).toBeInTheDocument();
      });

      // Restore original Date
      jest.restoreAllMocks();
    });
  });

  describe('Notification Persistence and Sync', () => {
    it('should persist notifications across browser sessions', async () => {
      const localStorageMock = {
        getItem: jest.fn().mockReturnValue(JSON.stringify([
          {
            id: 'notif-persisted',
            type: 'work_order_assigned',
            title: 'Persisted Notification',
            message: 'This notification was persisted',
            timestamp: new Date().toISOString(),
            isRead: false
          }
        ])),
        setItem: jest.fn(),
        removeItem: jest.fn()
      };
      Object.defineProperty(window, 'localStorage', { value: localStorageMock });

      render(
        <TestWrapper>
          <WorkOrderNotifications
            userId="tech-001"
            workOrderId="wo-001"
            autoConnect={true}
            persistNotifications={true}
          />
        </TestWrapper>
      );

      // Verify persisted notification is loaded
      expect(localStorageMock.getItem).toHaveBeenCalledWith('workorder_notifications_tech-001');
      expect(screen.getByText('Persisted Notification')).toBeInTheDocument();
    });

    it('should sync notifications when coming back online', async () => {
      let connectionCallbacks: any = {};
      const mockSyncNotifications = jest.fn();

      mockUseWorkOrderNotifications.mockReturnValue({
        notifications: [],
        unreadCount: 0,
        markAsRead: jest.fn(),
        subscribe: jest.fn(),
        unsubscribe: jest.fn(),
        sendNotification: jest.fn(),
        connect: jest.fn((callbacks) => {
          connectionCallbacks = callbacks;
          return Promise.resolve();
        }),
        disconnect: jest.fn(),
        syncNotifications: mockSyncNotifications
      });

      render(
        <TestWrapper>
          <WorkOrderNotifications
            userId="tech-001"
            workOrderId="wo-001"
            autoConnect={true}
          />
        </TestWrapper>
      );

      // Simulate going offline
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: false
      });

      fireEvent(window, new Event('offline'));

      // Simulate coming back online
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: true
      });

      fireEvent(window, new Event('online'));

      // Verify sync was triggered
      await waitFor(() => {
        expect(mockSyncNotifications).toHaveBeenCalled();
      });
    });
  });
});