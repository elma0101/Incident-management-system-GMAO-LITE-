import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EquipmentStatusManager } from '../EquipmentStatusManager';
import { EquipmentStatus, MachineProps } from '../../../types';
import { equipmentStatusManager } from '../../../services/equipmentStatusManager';

// Mock the equipment status manager
jest.mock('../../../services/equipmentStatusManager', () => ({
  equipmentStatusManager: {
    getStatusHistory: jest.fn(),
    checkEquipmentAvailability: jest.fn(),
    validateStatusTransition: jest.fn(),
    requestStatusChange: jest.fn()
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

const defaultProps = {
  equipment: mockEquipment,
  open: true,
  onClose: jest.fn(),
  onStatusChanged: jest.fn(),
  currentUserRole: 'technician'
};

describe('EquipmentStatusManager', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup default mocks
    (equipmentStatusManager.getStatusHistory as jest.Mock).mockReturnValue([]);
    (equipmentStatusManager.checkEquipmentAvailability as jest.Mock).mockReturnValue({
      equipmentId: 'eq-001',
      isAvailable: true
    });
    (equipmentStatusManager.validateStatusTransition as jest.Mock).mockReturnValue({
      isValid: true,
      errors: []
    });
    (equipmentStatusManager.requestStatusChange as jest.Mock).mockResolvedValue({
      success: true,
      requiresApproval: false
    });
  });

  it('renders equipment status manager dialog', () => {
    render(<EquipmentStatusManager {...defaultProps} />);
    
    expect(screen.getByText('Equipment Status Management - Test Equipment')).toBeInTheDocument();
    expect(screen.getByText('Current Status')).toBeInTheDocument();
    expect(screen.getByText('Change Status')).toBeInTheDocument();
    expect(screen.getByText('Status History')).toBeInTheDocument();
  });

  it('displays current equipment status and availability', () => {
    (equipmentStatusManager.checkEquipmentAvailability as jest.Mock).mockReturnValue({
      equipmentId: 'eq-001',
      isAvailable: true
    });

    render(<EquipmentStatusManager {...defaultProps} />);
    
    expect(screen.getByText('operational')).toBeInTheDocument();
    expect(screen.getByText('Available')).toBeInTheDocument();
  });

  it('displays equipment unavailability with restrictions', () => {
    (equipmentStatusManager.checkEquipmentAvailability as jest.Mock).mockReturnValue({
      equipmentId: 'eq-001',
      isAvailable: false,
      reason: 'Equipment is under maintenance',
      restrictions: ['No new tasks can be assigned', 'Emergency repairs only']
    });

    render(<EquipmentStatusManager {...defaultProps} />);
    
    expect(screen.getByText('Not Available - Equipment is under maintenance')).toBeInTheDocument();
    expect(screen.getByText('No new tasks can be assigned')).toBeInTheDocument();
    expect(screen.getByText('Emergency repairs only')).toBeInTheDocument();
  });

  it('allows status selection and validates transitions', async () => {
    const user = userEvent.setup();
    render(<EquipmentStatusManager {...defaultProps} />);
    
    const statusSelect = screen.getByRole('combobox', { name: /new status/i });
    await user.click(statusSelect);
    
    const maintenanceOption = screen.getByRole('option', { name: /maintenance/i });
    await user.click(maintenanceOption);
    
    expect(equipmentStatusManager.validateStatusTransition).toHaveBeenCalledWith(
      mockEquipment,
      EquipmentStatus.MAINTENANCE,
      'technician'
    );
  });

  it('shows validation errors for invalid transitions', () => {
    (equipmentStatusManager.validateStatusTransition as jest.Mock).mockReturnValue({
      isValid: false,
      errors: ['User role not authorized', 'Invalid transition']
    });

    render(<EquipmentStatusManager {...defaultProps} />);
    
    // Change status to trigger validation
    const statusSelect = screen.getByDisplayValue('operational');
    fireEvent.change(statusSelect, { target: { value: EquipmentStatus.DECOMMISSIONED } });
    
    expect(screen.getByText('Status change not allowed:')).toBeInTheDocument();
    expect(screen.getByText('User role not authorized')).toBeInTheDocument();
    expect(screen.getByText('Invalid transition')).toBeInTheDocument();
  });

  it('requires reason for status change', async () => {
    const user = userEvent.setup();
    render(<EquipmentStatusManager {...defaultProps} />);
    
    // Select new status
    const statusSelect = screen.getByRole('combobox', { name: /new status/i });
    await user.click(statusSelect);
    await user.click(screen.getByRole('option', { name: /maintenance/i }));
    
    // Try to submit without reason
    const changeButton = screen.getByRole('button', { name: /change status/i });
    await user.click(changeButton);
    
    expect(screen.getByText('Reason is required for status change')).toBeInTheDocument();
    expect(equipmentStatusManager.requestStatusChange).not.toHaveBeenCalled();
  });

  it('submits status change request with reason', async () => {
    const user = userEvent.setup();
    render(<EquipmentStatusManager {...defaultProps} />);
    
    // Select new status
    const statusSelect = screen.getByRole('combobox', { name: /new status/i });
    await user.click(statusSelect);
    await user.click(screen.getByRole('option', { name: /maintenance/i }));
    
    // Enter reason
    const reasonField = screen.getByLabelText('Reason for Change');
    await user.type(reasonField, 'Scheduled maintenance required');
    
    // Submit
    const changeButton = screen.getByRole('button', { name: /change status/i });
    await user.click(changeButton);
    
    await waitFor(() => {
      expect(equipmentStatusManager.requestStatusChange).toHaveBeenCalledWith({
        equipmentId: 'eq-001',
        newStatus: EquipmentStatus.MAINTENANCE,
        reason: 'Scheduled maintenance required',
        requestedBy: 'current-user',
        notes: undefined
      });
    });
  });

  it('handles status change requiring approval', async () => {
    const user = userEvent.setup();
    (equipmentStatusManager.requestStatusChange as jest.Mock).mockResolvedValue({
      success: true,
      requiresApproval: true
    });

    // Mock window.alert
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});

    render(<EquipmentStatusManager {...defaultProps} />);
    
    // Select status and reason
    const statusSelect = screen.getByRole('combobox', { name: /new status/i });
    await user.click(statusSelect);
    await user.click(screen.getByRole('option', { name: /decommissioned/i }));
    
    const reasonField = screen.getByLabelText('Reason for Change');
    await user.type(reasonField, 'End of life');
    
    // Submit
    const changeButton = screen.getByRole('button', { name: /change status/i });
    await user.click(changeButton);
    
    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Status change request submitted for approval');
      expect(defaultProps.onClose).toHaveBeenCalled();
    });

    alertSpy.mockRestore();
  });

  it('handles immediate status change', async () => {
    const user = userEvent.setup();
    render(<EquipmentStatusManager {...defaultProps} />);
    
    // Select status and reason
    const statusSelect = screen.getByRole('combobox', { name: /new status/i });
    await user.click(statusSelect);
    await user.click(screen.getByRole('option', { name: /maintenance/i }));
    
    const reasonField = screen.getByLabelText('Reason for Change');
    await user.type(reasonField, 'Scheduled maintenance');
    
    // Submit
    const changeButton = screen.getByRole('button', { name: /change status/i });
    await user.click(changeButton);
    
    await waitFor(() => {
      expect(defaultProps.onStatusChanged).toHaveBeenCalledWith({
        ...mockEquipment,
        status: EquipmentStatus.MAINTENANCE,
        updatedAt: expect.any(Date)
      });
      expect(defaultProps.onClose).toHaveBeenCalled();
    });
  });

  it('displays status history when available', () => {
    const mockHistory = [
      {
        id: 'hist-001',
        equipmentId: 'eq-001',
        fromStatus: EquipmentStatus.OPERATIONAL,
        toStatus: EquipmentStatus.MAINTENANCE,
        changedBy: 'user-001',
        changedAt: new Date('2024-01-15T10:00:00Z'),
        reason: 'Scheduled maintenance',
        duration: 120
      }
    ];

    (equipmentStatusManager.getStatusHistory as jest.Mock).mockReturnValue(mockHistory);

    render(<EquipmentStatusManager {...defaultProps} />);
    
    expect(screen.getByText('operational → maintenance')).toBeInTheDocument();
    expect(screen.getByText('Scheduled maintenance')).toBeInTheDocument();
    expect(screen.getByText(/Changed by user-001/)).toBeInTheDocument();
    expect(screen.getByText('2h')).toBeInTheDocument(); // Duration chip
  });

  it('shows empty state when no status history', () => {
    render(<EquipmentStatusManager {...defaultProps} />);
    
    expect(screen.getByText('No status history available')).toBeInTheDocument();
  });

  it('disables change button for invalid transitions', async () => {
    const user = userEvent.setup();
    (equipmentStatusManager.validateStatusTransition as jest.Mock).mockReturnValue({
      isValid: false,
      errors: ['Invalid transition']
    });

    render(<EquipmentStatusManager {...defaultProps} />);
    
    // Change to invalid status
    const statusSelect = screen.getByRole('combobox', { name: /new status/i });
    await user.click(statusSelect);
    await user.click(screen.getByRole('option', { name: /decommissioned/i }));
    
    const changeButton = screen.getByRole('button', { name: /change status/i });
    expect(changeButton).toBeDisabled();
  });

  it('closes dialog when cancel is clicked', async () => {
    const user = userEvent.setup();
    render(<EquipmentStatusManager {...defaultProps} />);
    
    const cancelButton = screen.getByText('Cancel');
    await user.click(cancelButton);
    
    expect(defaultProps.onClose).toHaveBeenCalled();
  });

  it('handles status change errors', async () => {
    const user = userEvent.setup();
    (equipmentStatusManager.requestStatusChange as jest.Mock).mockResolvedValue({
      success: false,
      requiresApproval: false,
      errors: ['Equipment not found', 'Invalid status']
    });

    render(<EquipmentStatusManager {...defaultProps} />);
    
    // Select status and reason
    const statusSelect = screen.getByRole('combobox', { name: /new status/i });
    await user.click(statusSelect);
    await user.click(screen.getByRole('option', { name: /maintenance/i }));
    
    const reasonField = screen.getByLabelText('Reason for Change');
    await user.type(reasonField, 'Test reason');
    
    // Submit
    const changeButton = screen.getByRole('button', { name: /change status/i });
    await user.click(changeButton);
    
    await waitFor(() => {
      expect(screen.getByText('Equipment not found')).toBeInTheDocument();
      expect(screen.getByText('Invalid status')).toBeInTheDocument();
    });
  });
});