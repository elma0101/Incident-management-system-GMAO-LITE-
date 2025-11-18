import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { LanguageProvider } from '../../../contexts/LanguageContext';
import { NotificationProvider } from '../../../contexts/NotificationContext';

// Import components for testing work order assignment workflow
import WorkOrderAssignmentModal from '../WorkOrderAssignmentModal';
import WorkOrderMonitoringDashboard from '../WorkOrderMonitoringDashboard';

// Import types and test utilities
import { 
  WorkOrder, 
  WorkOrderStatus, 
  Priority, 
  EmployeeRole,
  WorkOrderAssignment,
  TechnicianPerformance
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

// Mock external dependencies
jest.mock('../../../hooks/useGmaoApi', () => ({
  useWorkOrders: jest.fn(),
  useTechnicians: jest.fn(),
  useTasks: jest.fn()
}));

jest.mock('../../../hooks/useWorkOrderNotifications', () => ({
  useWorkOrderNotifications: jest.fn()
}));

jest.mock('../../../hooks/usePerformanceTracking', () => ({
  usePerformanceTracking: jest.fn()
}));

const mockUseWorkOrders = require('../../../hooks/useGmaoApi').useWorkOrders;
const mockUseTechnicians = require('../../../hooks/useGmaoApi').useTechnicians;
const mockUseTasks = require('../../../hooks/useGmaoApi').useTasks;
const mockUseWorkOrderNotifications = require('../../../hooks/useWorkOrderNotifications').useWorkOrderNotifications;
const mockUsePerformanceTracking = require('../../../hooks/usePerformanceTracking').usePerformanceTracking;

describe('Work Order Assignment Workflow Integration Tests', () => {
  let testState: WorkOrderTestState;

  beforeEach(() => {
    jest.clearAllMocks();
    testState = new WorkOrderTestState();
    
    // Setup default mock implementations
    mockUseWorkOrders.mockReturnValue({
      data: testState.getWorkOrders(),
      loading: false,
      error: null,
      createWorkOrder: jest.fn(),
      updateWorkOrder: jest.fn(),
      deleteWorkOrder: jest.fn(),
      refetch: jest.fn()
    });

    mockUseTechnicians.mockReturnValue({
      data: mockData.technicians,
      loading: false,
      error: null
    });

    mockUseTasks.mockReturnValue({
      data: [
        {
          id: 'task-001',
          title: 'HVAC Maintenance',
          description: 'Regular HVAC system maintenance',
          equipment: 'HVAC-001',
          location: 'Building A',
          estimatedDuration: 240,
          priority: Priority.STANDARD,
          requiredSkills: ['HVAC', 'Electrical']
        },
        {
          id: 'task-002',
          title: 'Electrical Repair',
          description: 'Fix electrical panel issues',
          equipment: 'EP-001',
          location: 'Building B',
          estimatedDuration: 180,
          priority: Priority.HIGH,
          requiredSkills: ['Electrical']
        }
      ],
      loading: false,
      error: null
    });

    mockUseWorkOrderNotifications.mockReturnValue({
      notifications: [],
      unreadCount: 0,
      markAsRead: jest.fn(),
      subscribe: jest.fn(),
      unsubscribe: jest.fn(),
      sendNotification: jest.fn()
    });

    mockUsePerformanceTracking.mockReturnValue({
      metrics: mockData.technicianPerformance,
      loading: false,
      error: null,
      trackEvent: jest.fn(),
      calculateEfficiency: jest.fn()
    });
  });

  afterEach(() => {
    testState.reset();
  });

  describe('Work Order Assignment Process', () => {
    it('should handle complete work order assignment workflow', async () => {
      const user = userEvent.setup();
      
      const mockOnAssign = jest.fn();
      const mockOnClose = jest.fn();

      render(
        <TestWrapper>
          <WorkOrderAssignmentModal
            open={true}
            onClose={mockOnClose}
            onAssign={mockOnAssign}
            availableTasks={[
              {
                id: 'task-001',
                title: 'HVAC Maintenance',
                description: 'Regular HVAC system maintenance',
                equipment: 'HVAC-001',
                location: 'Building A',
                estimatedDuration: 240,
                priority: Priority.STANDARD,
                requiredSkills: ['HVAC', 'Electrical']
              }
            ]}
            availableTechnicians={mockData.technicians}
          />
        </TestWrapper>
      );

      // Step 1: Select task
      const taskSelect = screen.getByLabelText('Task');
      await user.click(taskSelect);
      await user.click(screen.getByText('HVAC Maintenance'));

      // Step 2: Select technician
      const technicianSelect = screen.getByLabelText('Technician');
      await user.click(technicianSelect);
      
      // Should show technician with skills and workload info
      const technicianOption = screen.getByText('Sarah Johnson');
      expect(technicianOption).toBeInTheDocument();
      
      // Verify technician details are shown
      expect(screen.getByText(/HVAC.*Electrical/)).toBeInTheDocument(); // Skills
      expect(screen.getByText(/4\/6/)).toBeInTheDocument(); // Workload
      
      await user.click(technicianOption);

      // Step 3: Set priority and due date
      const prioritySelect = screen.getByLabelText('Priority');
      await user.click(prioritySelect);
      await user.click(screen.getByText('High'));

      const dueDateInput = screen.getByLabelText('Due Date');
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      await user.type(dueDateInput, tomorrow.toISOString().split('T')[0]);

      // Step 4: Add instructions
      const instructionsInput = screen.getByLabelText('Work Instructions');
      await user.type(instructionsInput, 'Check all HVAC filters and replace if necessary');

      // Step 5: Submit assignment
      const assignButton = screen.getByText('Assign Work Order');
      await user.click(assignButton);

      // Verify assignment was created
      await waitFor(() => {
        expect(mockOnAssign).toHaveBeenCalledWith(
          expect.objectContaining({
            taskId: 'task-001',
            technicianId: 'tech-002', // Sarah Johnson
            priority: Priority.HIGH,
            instructions: 'Check all HVAC filters and replace if necessary'
          })
        );
      });

      expect(mockOnClose).toHaveBeenCalled();
    });

    it('should warn about technician overload', async () => {
      const user = userEvent.setup();
      
      // Mock overloaded technician
      const overloadedTechnicians = mockData.technicians.map(tech => 
        tech.id === 'tech-003' ? { ...tech, currentWorkload: 6, maxWorkload: 5 } : tech
      );

      render(
        <TestWrapper>
          <WorkOrderAssignmentModal
            open={true}
            onClose={jest.fn()}
            onAssign={jest.fn()}
            availableTasks={[
              {
                id: 'task-001',
                title: 'Test Task',
                description: 'Test description',
                equipment: 'TEST-001',
                location: 'Test Location',
                estimatedDuration: 120,
                priority: Priority.STANDARD,
                requiredSkills: ['HVAC']
              }
            ]}
            availableTechnicians={overloadedTechnicians}
          />
        </TestWrapper>
      );

      // Select task
      const taskSelect = screen.getByLabelText('Task');
      await user.click(taskSelect);
      await user.click(screen.getByText('Test Task'));

      // Select overloaded technician
      const technicianSelect = screen.getByLabelText('Technician');
      await user.click(technicianSelect);
      await user.click(screen.getByText('Mike Chen'));

      // Verify overload warning is shown
      expect(screen.getByText(/overloaded.*6\/5/i)).toBeInTheDocument();
      expect(screen.getByText(/warning/i)).toBeInTheDocument();

      // Assignment should still be possible with manager override
      const assignButton = screen.getByText('Assign Work Order');
      expect(assignButton).not.toBeDisabled();
    });

    it('should suggest best technician based on skills and availability', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <WorkOrderAssignmentModal
            open={true}
            onClose={jest.fn()}
            onAssign={jest.fn()}
            availableTasks={[
              {
                id: 'task-electrical',
                title: 'Electrical Repair',
                description: 'Fix electrical panel',
                equipment: 'EP-001',
                location: 'Building B',
                estimatedDuration: 180,
                priority: Priority.HIGH,
                requiredSkills: ['Electrical', 'Controls']
              }
            ]}
            availableTechnicians={mockData.technicians}
          />
        </TestWrapper>
      );

      // Select electrical task
      const taskSelect = screen.getByLabelText('Task');
      await user.click(taskSelect);
      await user.click(screen.getByText('Electrical Repair'));

      // Open technician selection
      const technicianSelect = screen.getByLabelText('Technician');
      await user.click(technicianSelect);

      // Verify Lisa Rodriguez is suggested (has Electrical and Controls skills)
      const lisaOption = screen.getByText('Lisa Rodriguez');
      expect(lisaOption.closest('li')).toHaveClass('suggested'); // Assuming CSS class for suggested
      
      // Verify skill match indicator
      expect(screen.getByText(/100% skill match/i)).toBeInTheDocument();
    });

    it('should handle bulk assignment of multiple work orders', async () => {
      const user = userEvent.setup();
      
      const mockOnBulkAssign = jest.fn();
      
      const multipleTasks = [
        {
          id: 'task-001',
          title: 'HVAC Maintenance 1',
          description: 'HVAC maintenance for unit 1',
          equipment: 'HVAC-001',
          location: 'Building A',
          estimatedDuration: 120,
          priority: Priority.STANDARD,
          requiredSkills: ['HVAC']
        },
        {
          id: 'task-002',
          title: 'HVAC Maintenance 2',
          description: 'HVAC maintenance for unit 2',
          equipment: 'HVAC-002',
          location: 'Building A',
          estimatedDuration: 120,
          priority: Priority.STANDARD,
          requiredSkills: ['HVAC']
        }
      ];

      render(
        <TestWrapper>
          <WorkOrderAssignmentModal
            open={true}
            onClose={jest.fn()}
            onAssign={jest.fn()}
            onBulkAssign={mockOnBulkAssign}
            availableTasks={multipleTasks}
            availableTechnicians={mockData.technicians}
            bulkMode={true}
          />
        </TestWrapper>
      );

      // Select multiple tasks
      const task1Checkbox = screen.getByLabelText('HVAC Maintenance 1');
      const task2Checkbox = screen.getByLabelText('HVAC Maintenance 2');
      
      await user.click(task1Checkbox);
      await user.click(task2Checkbox);

      // Select technician for bulk assignment
      const technicianSelect = screen.getByLabelText('Technician');
      await user.click(technicianSelect);
      await user.click(screen.getByText('Mike Chen')); // HVAC specialist

      // Set common due date
      const dueDateInput = screen.getByLabelText('Due Date');
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);
      await user.type(dueDateInput, nextWeek.toISOString().split('T')[0]);

      // Submit bulk assignment
      const bulkAssignButton = screen.getByText('Assign Selected Tasks');
      await user.click(bulkAssignButton);

      // Verify bulk assignment
      await waitFor(() => {
        expect(mockOnBulkAssign).toHaveBeenCalledWith(
          expect.arrayContaining([
            expect.objectContaining({ taskId: 'task-001', technicianId: 'tech-003' }),
            expect.objectContaining({ taskId: 'task-002', technicianId: 'tech-003' })
          ])
        );
      });
    });
  });

  describe('Work Order Monitoring Dashboard', () => {
    it('should display real-time work order status overview', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <WorkOrderMonitoringDashboard
            workOrders={testState.getWorkOrders()}
            technicians={mockData.technicians}
            performanceMetrics={mockData.technicianPerformance}
            onAssignWorkOrder={jest.fn()}
            onUpdateWorkOrder={jest.fn()}
          />
        </TestWrapper>
      );

      // Verify dashboard sections
      expect(screen.getByText('Active Work Orders')).toBeInTheDocument();
      expect(screen.getByText('Technician Performance')).toBeInTheDocument();
      expect(screen.getByText('Overdue Orders')).toBeInTheDocument();

      // Verify work order counts
      const activeOrders = testState.getWorkOrders().filter(wo => 
        wo.status === WorkOrderStatus.IN_PROGRESS || wo.status === WorkOrderStatus.ASSIGNED
      );
      expect(screen.getByText(activeOrders.length.toString())).toBeInTheDocument();

      // Verify overdue orders are highlighted
      const overdueOrders = testState.getWorkOrders().filter(wo => 
        wo.dueDate < new Date() && wo.status !== WorkOrderStatus.COMPLETED
      );
      if (overdueOrders.length > 0) {
        expect(screen.getByText(/overdue/i)).toBeInTheDocument();
      }
    });

    it('should handle work order filtering and sorting', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <WorkOrderMonitoringDashboard
            workOrders={testState.getWorkOrders()}
            technicians={mockData.technicians}
            performanceMetrics={mockData.technicianPerformance}
            onAssignWorkOrder={jest.fn()}
            onUpdateWorkOrder={jest.fn()}
          />
        </TestWrapper>
      );

      // Test status filter
      const statusFilter = screen.getByLabelText('Status Filter');
      await user.click(statusFilter);
      await user.click(screen.getByText('In Progress'));

      // Verify only in-progress orders are shown
      const inProgressOrders = testState.getWorkOrders().filter(wo => 
        wo.status === WorkOrderStatus.IN_PROGRESS
      );
      
      await waitFor(() => {
        inProgressOrders.forEach(order => {
          expect(screen.getByText(order.title)).toBeInTheDocument();
        });
      });

      // Test priority sorting
      const sortSelect = screen.getByLabelText('Sort By');
      await user.click(sortSelect);
      await user.click(screen.getByText('Priority'));

      // Verify orders are sorted by priority
      const workOrderElements = screen.getAllByTestId('work-order-card');
      expect(workOrderElements.length).toBeGreaterThan(0);
    });

    it('should display technician workload and performance metrics', async () => {
      render(
        <TestWrapper>
          <WorkOrderMonitoringDashboard
            workOrders={testState.getWorkOrders()}
            technicians={mockData.technicians}
            performanceMetrics={mockData.technicianPerformance}
            onAssignWorkOrder={jest.fn()}
            onUpdateWorkOrder={jest.fn()}
          />
        </TestWrapper>
      );

      // Verify technician performance section
      expect(screen.getByText('Technician Performance')).toBeInTheDocument();

      // Check for performance metrics
      mockData.technicianPerformance.forEach(perf => {
        expect(screen.getByText(perf.technicianName)).toBeInTheDocument();
        expect(screen.getByText(`${perf.efficiency}%`)).toBeInTheDocument();
        expect(screen.getByText(perf.averageQualityRating.toString())).toBeInTheDocument();
      });

      // Verify workload indicators
      mockData.technicians.forEach(tech => {
        const workloadText = `${tech.currentWorkload}/${tech.maxWorkload}`;
        expect(screen.getByText(workloadText)).toBeInTheDocument();
      });
    });

    it('should handle real-time updates and notifications', async () => {
      const user = userEvent.setup();
      
      let notificationCallbacks: any = {};
      
      mockUseWorkOrderNotifications.mockReturnValue({
        notifications: [
          {
            id: 'notif-001',
            type: 'work_order_completed',
            title: 'Work Order Completed',
            message: 'WO-001 has been completed',
            workOrderId: 'wo-001',
            timestamp: new Date(),
            isRead: false
          }
        ],
        unreadCount: 1,
        markAsRead: jest.fn(),
        subscribe: jest.fn((callback) => {
          notificationCallbacks.newNotification = callback;
        }),
        unsubscribe: jest.fn(),
        sendNotification: jest.fn()
      });

      render(
        <TestWrapper>
          <WorkOrderMonitoringDashboard
            workOrders={testState.getWorkOrders()}
            technicians={mockData.technicians}
            performanceMetrics={mockData.technicianPerformance}
            onAssignWorkOrder={jest.fn()}
            onUpdateWorkOrder={jest.fn()}
          />
        </TestWrapper>
      );

      // Verify notification indicator
      expect(screen.getByText('1')).toBeInTheDocument(); // Unread count

      // Simulate new notification
      const newNotification = {
        id: 'notif-002',
        type: 'work_order_overdue',
        title: 'Work Order Overdue',
        message: 'WO-002 is now overdue',
        workOrderId: 'wo-002',
        timestamp: new Date(),
        isRead: false
      };

      if (notificationCallbacks.newNotification) {
        notificationCallbacks.newNotification(newNotification);
      }

      // Verify dashboard updates with new notification
      await waitFor(() => {
        expect(screen.getByText('2')).toBeInTheDocument(); // Updated unread count
      });
    });

    it('should handle emergency work order assignment', async () => {
      const user = userEvent.setup();
      
      const mockOnAssignWorkOrder = jest.fn();
      
      render(
        <TestWrapper>
          <WorkOrderMonitoringDashboard
            workOrders={testState.getWorkOrders()}
            technicians={mockData.technicians}
            performanceMetrics={mockData.technicianPerformance}
            onAssignWorkOrder={mockOnAssignWorkOrder}
            onUpdateWorkOrder={jest.fn()}
          />
        </TestWrapper>
      );

      // Click emergency assignment button
      const emergencyButton = screen.getByText('Emergency Assignment');
      await user.click(emergencyButton);

      // Verify emergency assignment modal opens
      expect(screen.getByText('Emergency Work Order Assignment')).toBeInTheDocument();

      // Fill emergency details
      const descriptionInput = screen.getByLabelText('Emergency Description');
      await user.type(descriptionInput, 'Power outage in Building C');

      const locationInput = screen.getByLabelText('Location');
      await user.type(locationInput, 'Building C - Main Electrical Room');

      // Select available technician
      const technicianSelect = screen.getByLabelText('Available Technician');
      await user.click(technicianSelect);
      
      // Should show only available technicians
      const availableTechnicians = mockData.technicians.filter(tech => tech.isAvailable);
      expect(screen.getByText(availableTechnicians[0].name)).toBeInTheDocument();
      
      await user.click(screen.getByText(availableTechnicians[0].name));

      // Submit emergency assignment
      const assignButton = screen.getByText('Assign Emergency Work Order');
      await user.click(assignButton);

      // Verify emergency assignment
      await waitFor(() => {
        expect(mockOnAssignWorkOrder).toHaveBeenCalledWith(
          expect.objectContaining({
            priority: Priority.URGENT,
            description: 'Power outage in Building C',
            location: 'Building C - Main Electrical Room',
            technicianId: availableTechnicians[0].id
          })
        );
      });
    });
  });

  describe('Assignment Validation and Business Rules', () => {
    it('should validate technician skill requirements', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <WorkOrderAssignmentModal
            open={true}
            onClose={jest.fn()}
            onAssign={jest.fn()}
            availableTasks={[
              {
                id: 'task-specialized',
                title: 'Specialized Electrical Work',
                description: 'High voltage electrical work',
                equipment: 'HV-001',
                location: 'Substation',
                estimatedDuration: 360,
                priority: Priority.HIGH,
                requiredSkills: ['Electrical', 'High Voltage', 'Safety Certified']
              }
            ]}
            availableTechnicians={mockData.technicians}
          />
        </TestWrapper>
      );

      // Select specialized task
      const taskSelect = screen.getByLabelText('Task');
      await user.click(taskSelect);
      await user.click(screen.getByText('Specialized Electrical Work'));

      // Open technician selection
      const technicianSelect = screen.getByLabelText('Technician');
      await user.click(technicianSelect);

      // Verify skill matching indicators
      mockData.technicians.forEach(tech => {
        const techOption = screen.getByText(tech.name);
        const hasElectrical = tech.skills.includes('Electrical');
        
        if (hasElectrical) {
          // Should show partial match
          expect(screen.getByText(/partial skill match/i)).toBeInTheDocument();
        } else {
          // Should show no match warning
          expect(screen.getByText(/missing required skills/i)).toBeInTheDocument();
        }
      });
    });

    it('should enforce business hours and availability rules', async () => {
      const user = userEvent.setup();
      
      // Mock current time as outside business hours
      const mockDate = new Date('2024-01-15T22:00:00'); // 10 PM
      jest.spyOn(global, 'Date').mockImplementation(() => mockDate);

      render(
        <TestWrapper>
          <WorkOrderAssignmentModal
            open={true}
            onClose={jest.fn()}
            onAssign={jest.fn()}
            availableTasks={[
              {
                id: 'task-001',
                title: 'Regular Maintenance',
                description: 'Standard maintenance task',
                equipment: 'EQ-001',
                location: 'Building A',
                estimatedDuration: 120,
                priority: Priority.STANDARD,
                requiredSkills: []
              }
            ]}
            availableTechnicians={mockData.technicians}
          />
        </TestWrapper>
      );

      // Select task
      const taskSelect = screen.getByLabelText('Task');
      await user.click(taskSelect);
      await user.click(screen.getByText('Regular Maintenance'));

      // Verify after-hours warning
      expect(screen.getByText(/outside business hours/i)).toBeInTheDocument();
      expect(screen.getByText(/overtime rates may apply/i)).toBeInTheDocument();

      // Restore original Date
      jest.restoreAllMocks();
    });

    it('should handle conflicting assignments and scheduling', async () => {
      const user = userEvent.setup();
      
      // Mock technician with existing assignment at the same time
      const conflictingTechnicians = mockData.technicians.map(tech => ({
        ...tech,
        currentAssignments: tech.id === 'tech-001' ? [
          {
            workOrderId: 'wo-existing',
            startTime: new Date('2024-01-16T09:00:00'),
            endTime: new Date('2024-01-16T12:00:00'),
            location: 'Building B'
          }
        ] : []
      }));

      render(
        <TestWrapper>
          <WorkOrderAssignmentModal
            open={true}
            onClose={jest.fn()}
            onAssign={jest.fn()}
            availableTasks={[
              {
                id: 'task-conflict',
                title: 'Conflicting Task',
                description: 'Task that conflicts with existing assignment',
                equipment: 'EQ-002',
                location: 'Building A',
                estimatedDuration: 180,
                priority: Priority.STANDARD,
                requiredSkills: []
              }
            ]}
            availableTechnicians={conflictingTechnicians}
          />
        </TestWrapper>
      );

      // Select task
      const taskSelect = screen.getByLabelText('Task');
      await user.click(taskSelect);
      await user.click(screen.getByText('Conflicting Task'));

      // Set conflicting due date/time
      const dueDateInput = screen.getByLabelText('Due Date');
      await user.type(dueDateInput, '2024-01-16');

      const timeInput = screen.getByLabelText('Due Time');
      await user.type(timeInput, '10:00');

      // Select technician with conflict
      const technicianSelect = screen.getByLabelText('Technician');
      await user.click(technicianSelect);
      await user.click(screen.getByText('John Adams'));

      // Verify conflict warning
      expect(screen.getByText(/scheduling conflict/i)).toBeInTheDocument();
      expect(screen.getByText(/already assigned.*09:00.*12:00/i)).toBeInTheDocument();

      // Assignment should be blocked or require override
      const assignButton = screen.getByText('Assign Work Order');
      expect(assignButton).toBeDisabled();
    });
  });
});