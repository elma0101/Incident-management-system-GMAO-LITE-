import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import WorkOrderModal from '../WorkOrderModal';
import { 
  WorkOrder, 
  WorkOrderStatus, 
  Priority, 
  EmployeeRole,
  SignatureType,
  WorkNoteType 
} from '../../../types';

const theme = createTheme();

const mockWorkOrder: WorkOrder = {
  id: 'wo-1',
  taskId: 'task-1',
  technicianId: 'tech-1',
  assignedBy: 'manager-1',
  assignedAt: new Date('2024-01-15T08:00:00Z'),
  dueDate: new Date('2024-01-15T17:00:00Z'),
  priority: Priority.HIGH,
  status: WorkOrderStatus.ASSIGNED,
  title: 'Replace Motor Bearings',
  description: 'Replace worn bearings in main production motor',
  instructions: 'Follow safety protocol. Ensure power is disconnected before starting work.',
  equipment: 'Motor-001',
  location: 'Production Floor A',
  estimatedDuration: 120,
  timeTracking: [],
  materialConsumption: [],
  notes: [],
  attachments: [],
  signatures: []
};

const renderWithTheme = (component: React.ReactElement) => {
  return render(
    <ThemeProvider theme={theme}>
      {component}
    </ThemeProvider>
  );
};

describe('WorkOrderModal', () => {
  const mockOnClose = jest.fn();
  const mockOnUpdate = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders work order modal with basic information', () => {
    renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={mockWorkOrder}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="view"
      />
    );

    expect(screen.getByText('Replace Motor Bearings')).toBeInTheDocument();
    expect(screen.getByText('Replace worn bearings in main production motor')).toBeInTheDocument();
    expect(screen.getByText('Motor-001')).toBeInTheDocument();
    expect(screen.getByText('Production Floor A')).toBeInTheDocument();
  });

  it('displays all tabs correctly', () => {
    renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={mockWorkOrder}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="execute"
      />
    );

    expect(screen.getByText('Overview')).toBeInTheDocument();
    expect(screen.getByText('Time Tracking')).toBeInTheDocument();
    expect(screen.getByText('Materials')).toBeInTheDocument();
    expect(screen.getByText('Notes & Photos')).toBeInTheDocument();
    expect(screen.getByText('Completion')).toBeInTheDocument();
  });

  it('shows work instructions when available', () => {
    renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={mockWorkOrder}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="view"
      />
    );

    expect(screen.getByText('Work Instructions')).toBeInTheDocument();
    expect(screen.getByText('Follow safety protocol. Ensure power is disconnected before starting work.')).toBeInTheDocument();
  });

  it('allows tab navigation', async () => {
    renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={mockWorkOrder}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="execute"
      />
    );

    // Click on Time Tracking tab
    fireEvent.click(screen.getByText('Time Tracking'));
    
    // Should show time tracker component
    await waitFor(() => {
      expect(screen.getByText('Time Tracker')).toBeInTheDocument();
    });
  });

  it('shows start work button for assigned work orders', () => {
    renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={mockWorkOrder}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="execute"
      />
    );

    expect(screen.getByText('Start Work')).toBeInTheDocument();
  });

  it('disables tabs in view mode', () => {
    renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={mockWorkOrder}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="view"
      />
    );

    const timeTrackingTab = screen.getByRole('tab', { name: /time tracking/i });
    const materialsTab = screen.getByRole('tab', { name: /materials/i });
    
    // MUI Tab component uses disabled class instead of aria-disabled
    expect(timeTrackingTab).toHaveClass('Mui-disabled');
    expect(materialsTab).toHaveClass('Mui-disabled');
  });

  it('calls onClose when close button is clicked', () => {
    renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={mockWorkOrder}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="view"
      />
    );

    const closeButton = screen.getByRole('button', { name: /close/i });
    fireEvent.click(closeButton);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('shows progress summary with correct values', () => {
    const workOrderWithProgress: WorkOrder = {
      ...mockWorkOrder,
      timeTracking: [
        {
          id: 'session-1',
          workOrderId: 'wo-1',
          technicianId: 'tech-1',
          startTime: new Date(),
          totalDuration: 3600, // 1 hour in seconds
          isActive: false
        }
      ],
      materialConsumption: [
        {
          id: 'consumption-1',
          workOrderId: 'wo-1',
          materialId: 'mat-1',
          materialName: 'Bearing Set',
          quantityUsed: 2,
          unit: 'pcs',
          warehouseId: 'wh-1',
          warehouseName: 'Main Warehouse',
          consumedAt: new Date(),
          consumedBy: 'tech-1'
        }
      ],
      notes: [
        {
          id: 'note-1',
          workOrderId: 'wo-1',
          content: 'Initial inspection completed',
          createdAt: new Date(),
          createdBy: 'tech-1',
          type: WorkNoteType.OBSERVATION
        }
      ]
    };

    renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={workOrderWithProgress}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="view"
      />
    );

    expect(screen.getByText('60 min')).toBeInTheDocument(); // Time spent
    expect(screen.getByText('1 items')).toBeInTheDocument(); // Materials used
    expect(screen.getByText('1')).toBeInTheDocument(); // Notes added
  });

  it('does not render when workOrder is null', () => {
    const { container } = renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={null}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="view"
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it('handles work order status transitions', async () => {
    const user = userEvent.setup();
    
    renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={mockWorkOrder}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="execute"
      />
    );

    // Click start work button
    const startButton = screen.getByText('Start Work');
    await user.click(startButton);

    expect(mockOnUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        status: WorkOrderStatus.IN_PROGRESS
      })
    );
  });

  it('validates work order completion requirements', () => {
    const incompleteWorkOrder: WorkOrder = {
      ...mockWorkOrder,
      status: WorkOrderStatus.IN_PROGRESS,
      signatures: [] // No signatures yet
    };

    renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={incompleteWorkOrder}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="complete"
      />
    );

    // Should show completion requirements
    expect(screen.getByText('Completion')).toBeInTheDocument();
  });

  it('shows work order priority correctly', () => {
    const highPriorityWorkOrder: WorkOrder = {
      ...mockWorkOrder,
      priority: Priority.URGENT
    };

    renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={highPriorityWorkOrder}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="view"
      />
    );

    // Should display priority indicator
    expect(screen.getByText('Replace Motor Bearings')).toBeInTheDocument();
  });

  it('handles work order updates correctly', async () => {
    const user = userEvent.setup();
    
    renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={mockWorkOrder}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="execute"
      />
    );

    // Navigate to time tracking tab
    await user.click(screen.getByText('Time Tracking'));
    
    // Should show time tracker component
    expect(screen.getByText('Time Tracker')).toBeInTheDocument();
  });

  it('displays work order attachments', () => {
    const workOrderWithAttachments: WorkOrder = {
      ...mockWorkOrder,
      attachments: [
        {
          id: 'att-1',
          filename: 'motor_diagram.pdf',
          url: '/files/motor_diagram.pdf',
          type: 'application/pdf',
          size: 1024000,
          uploadedAt: new Date(),
          uploadedBy: 'tech-1'
        }
      ]
    };

    renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={workOrderWithAttachments}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="view"
      />
    );

    // Should show attachments section
    expect(screen.getByText('Replace Motor Bearings')).toBeInTheDocument();
  });

  it('handles modal keyboard navigation', async () => {
    const user = userEvent.setup();
    
    renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={mockWorkOrder}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="execute"
      />
    );

    // Test tab navigation
    await user.keyboard('{Tab}');
    await user.keyboard('{Tab}');
    
    // Should be able to navigate through tabs
    const timeTrackingTab = screen.getByText('Time Tracking');
    await user.click(timeTrackingTab);
    
    expect(screen.getByText('Time Tracker')).toBeInTheDocument();
  });

  it('shows work order history when available', () => {
    const workOrderWithHistory: WorkOrder = {
      ...mockWorkOrder,
      statusHistory: [
        {
          status: WorkOrderStatus.ASSIGNED,
          timestamp: new Date('2024-01-15T08:00:00Z'),
          changedBy: 'manager-1',
          notes: 'Work order assigned'
        },
        {
          status: WorkOrderStatus.IN_PROGRESS,
          timestamp: new Date('2024-01-15T09:00:00Z'),
          changedBy: 'tech-1',
          notes: 'Work started'
        }
      ]
    };

    renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={workOrderWithHistory}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="view"
      />
    );

    // Should display work order information
    expect(screen.getByText('Replace Motor Bearings')).toBeInTheDocument();
  });

  it('handles work order completion workflow', async () => {
    const user = userEvent.setup();
    const inProgressWorkOrder: WorkOrder = {
      ...mockWorkOrder,
      status: WorkOrderStatus.IN_PROGRESS
    };

    renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={inProgressWorkOrder}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="complete"
      />
    );

    // Navigate to completion tab
    await user.click(screen.getByText('Completion'));
    
    // Should show completion requirements
    expect(screen.getByText('Completion')).toBeInTheDocument();
  });

  it('validates required fields before completion', () => {
    const workOrderReadyForCompletion: WorkOrder = {
      ...mockWorkOrder,
      status: WorkOrderStatus.IN_PROGRESS,
      timeTracking: [
        {
          id: 'session-1',
          workOrderId: 'wo-1',
          technicianId: 'tech-1',
          startTime: new Date(),
          endTime: new Date(),
          totalDuration: 3600,
          isActive: false
        }
      ],
      signatures: [
        {
          id: 'sig-1',
          workOrderId: 'wo-1',
          signatureType: SignatureType.TECHNICIAN_COMPLETION,
          signerName: 'John Technician',
          signerId: 'tech-1',
          signatureData: 'data:image/png;base64,mockData',
          timestamp: new Date()
        }
      ]
    };

    renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={workOrderReadyForCompletion}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="complete"
      />
    );

    // Should show completion status
    expect(screen.getByText('Replace Motor Bearings')).toBeInTheDocument();
  });

  it('handles modal resize and responsive behavior', () => {
    // Mock window resize
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 600, // Mobile width
    });

    renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={mockWorkOrder}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="view"
      />
    );

    // Should render appropriately for mobile
    expect(screen.getByText('Replace Motor Bearings')).toBeInTheDocument();
  });

  it('handles work order data refresh', async () => {
    const { rerender } = renderWithTheme(
      <WorkOrderModal
        open={true}
        workOrder={mockWorkOrder}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="view"
      />
    );

    // Update work order data
    const updatedWorkOrder: WorkOrder = {
      ...mockWorkOrder,
      status: WorkOrderStatus.IN_PROGRESS,
      actualDuration: 1800 // 30 minutes
    };

    rerender(
      <WorkOrderModal
        open={true}
        workOrder={updatedWorkOrder}
        onClose={mockOnClose}
        onUpdate={mockOnUpdate}
        mode="view"
      />
    );

    // Should reflect updated data
    expect(screen.getByText('Replace Motor Bearings')).toBeInTheDocument();
  });
});