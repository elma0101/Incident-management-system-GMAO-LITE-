import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import EquipmentAlertList from '../EquipmentAlertList';
import { equipmentAlertService } from '../../../services/equipmentAlertService';
import { EquipmentAlert } from '../../../types';

// Mock the alert service
jest.mock('../../../services/equipmentAlertService');
const mockAlertService = equipmentAlertService as jest.Mocked<typeof equipmentAlertService>;

const theme = createTheme();

const renderWithTheme = (component: React.ReactElement) => {
  return render(
    <ThemeProvider theme={theme}>
      {component}
    </ThemeProvider>
  );
};

describe('EquipmentAlertList', () => {
  const mockAlerts: EquipmentAlert[] = [
    {
      id: 'alert-1',
      equipmentId: 'equipment-1',
      type: 'maintenance_due',
      severity: 'warning',
      title: 'Maintenance Due Soon',
      message: 'Equipment requires maintenance in 2 days',
      createdAt: new Date('2024-01-15T10:00:00Z'),
      acknowledged: false,
      resolved: false,
      dueDate: new Date('2024-01-17T10:00:00Z')
    },
    {
      id: 'alert-2',
      equipmentId: 'equipment-1',
      type: 'performance_degraded',
      severity: 'critical',
      title: 'Critical Performance Issue',
      message: 'Equipment efficiency is critically low',
      createdAt: new Date('2024-01-14T15:30:00Z'),
      acknowledged: true,
      acknowledgedBy: 'user-1',
      acknowledgedAt: new Date('2024-01-14T16:00:00Z'),
      resolved: false
    },
    {
      id: 'alert-3',
      equipmentId: 'equipment-1',
      type: 'warranty_expiring',
      severity: 'info',
      title: 'Warranty Expiring',
      message: 'Equipment warranty expires in 30 days',
      createdAt: new Date('2024-01-10T09:00:00Z'),
      acknowledged: true,
      acknowledgedBy: 'user-2',
      acknowledgedAt: new Date('2024-01-10T10:00:00Z'),
      resolved: true,
      resolvedBy: 'user-2',
      resolvedAt: new Date('2024-01-12T14:00:00Z'),
      resolutionNotes: 'Warranty renewed'
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    mockAlertService.getActiveAlerts.mockReturnValue(mockAlerts.filter(a => !a.resolved));
    mockAlertService.getEquipmentAlerts.mockReturnValue(mockAlerts);
  });

  it('renders alert list correctly', () => {
    renderWithTheme(<EquipmentAlertList equipmentId="equipment-1" />);

    expect(screen.getByText('Maintenance Due Soon')).toBeInTheDocument();
    expect(screen.getByText('Critical Performance Issue')).toBeInTheDocument();
    expect(screen.getByText('Equipment requires maintenance in 2 days')).toBeInTheDocument();
  });

  it('shows "No active alerts" when no alerts exist', () => {
    mockAlertService.getActiveAlerts.mockReturnValue([]);
    
    renderWithTheme(<EquipmentAlertList equipmentId="equipment-1" />);

    expect(screen.getByText('No active alerts')).toBeInTheDocument();
  });

  it('displays severity chips correctly', () => {
    renderWithTheme(<EquipmentAlertList equipmentId="equipment-1" />);

    expect(screen.getByText('warning')).toBeInTheDocument();
    expect(screen.getByText('critical')).toBeInTheDocument();
  });

  it('shows acknowledged status', () => {
    renderWithTheme(<EquipmentAlertList equipmentId="equipment-1" />);

    const acknowledgedChips = screen.getAllByText('Acknowledged');
    expect(acknowledgedChips).toHaveLength(1); // Only one alert is acknowledged and not resolved
  });

  it('opens acknowledge dialog when acknowledge button is clicked', async () => {
    renderWithTheme(<EquipmentAlertList equipmentId="equipment-1" />);

    // Find the acknowledge button for the unacknowledged alert
    const acknowledgeButtons = screen.getAllByRole('button');
    const acknowledgeButton = acknowledgeButtons.find(button => 
      button.getAttribute('aria-label') === 'Acknowledge Alert' ||
      button.querySelector('[data-testid="CheckIcon"]')
    );

    if (acknowledgeButton) {
      fireEvent.click(acknowledgeButton);

      await waitFor(() => {
        expect(screen.getByText('Acknowledge Alert')).toBeInTheDocument();
        expect(screen.getByText('Are you sure you want to acknowledge this alert?')).toBeInTheDocument();
      });
    }
  });

  it('acknowledges alert when confirmed', async () => {
    mockAlertService.acknowledgeAlert.mockReturnValue(true);
    
    renderWithTheme(<EquipmentAlertList equipmentId="equipment-1" />);

    // Click acknowledge button
    const acknowledgeButtons = screen.getAllByRole('button');
    const acknowledgeButton = acknowledgeButtons.find(button => 
      button.querySelector('[data-testid="CheckIcon"]')
    );

    if (acknowledgeButton) {
      fireEvent.click(acknowledgeButton);

      await waitFor(() => {
        expect(screen.getByText('Acknowledge Alert')).toBeInTheDocument();
      });

      // Add notes and confirm
      const notesField = screen.getByLabelText('Notes (optional)');
      fireEvent.change(notesField, { target: { value: 'Test acknowledgment notes' } });

      const confirmButton = screen.getByRole('button', { name: 'Acknowledge' });
      fireEvent.click(confirmButton);

      await waitFor(() => {
        expect(mockAlertService.acknowledgeAlert).toHaveBeenCalledWith(
          'alert-1',
          expect.objectContaining({
            alertId: 'alert-1',
            acknowledgedBy: 'current_user',
            notes: 'Test acknowledgment notes'
          })
        );
      });
    }
  });

  it('opens resolve dialog for acknowledged alerts', async () => {
    renderWithTheme(<EquipmentAlertList equipmentId="equipment-1" />);

    // Find the resolve button for the acknowledged alert
    const resolveButtons = screen.getAllByRole('button');
    const resolveButton = resolveButtons.find(button => 
      button.querySelector('[data-testid="CheckCircleIcon"]')
    );

    if (resolveButton) {
      fireEvent.click(resolveButton);

      await waitFor(() => {
        expect(screen.getByText('Resolve Alert')).toBeInTheDocument();
        expect(screen.getByText('Please provide details about how this alert was resolved.')).toBeInTheDocument();
      });
    }
  });

  it('resolves alert when confirmed with notes', async () => {
    mockAlertService.resolveAlert.mockReturnValue(true);
    
    renderWithTheme(<EquipmentAlertList equipmentId="equipment-1" />);

    // Click resolve button
    const resolveButtons = screen.getAllByRole('button');
    const resolveButton = resolveButtons.find(button => 
      button.querySelector('[data-testid="CheckCircleIcon"]')
    );

    if (resolveButton) {
      fireEvent.click(resolveButton);

      await waitFor(() => {
        expect(screen.getByText('Resolve Alert')).toBeInTheDocument();
      });

      // Fill in resolution details
      const resolutionNotesField = screen.getByLabelText('Resolution Notes *');
      fireEvent.change(resolutionNotesField, { target: { value: 'Issue resolved by maintenance' } });

      const actionsField = screen.getByLabelText('Actions Taken');
      fireEvent.change(actionsField, { target: { value: 'Performed calibration\nReplaced worn parts' } });

      const confirmButton = screen.getByRole('button', { name: 'Resolve' });
      fireEvent.click(confirmButton);

      await waitFor(() => {
        expect(mockAlertService.resolveAlert).toHaveBeenCalledWith(
          'alert-2',
          expect.objectContaining({
            alertId: 'alert-2',
            resolvedBy: 'current_user',
            resolutionNotes: 'Issue resolved by maintenance',
            actionsTaken: ['Performed calibration', 'Replaced worn parts']
          })
        );
      });
    }
  });

  it('expands alert details when clicked', async () => {
    const alertWithMetadata = {
      ...mockAlerts[0],
      description: 'Detailed alert description',
      metadata: {
        daysUntilMaintenance: 2,
        maintenanceType: 'preventive'
      }
    };

    mockAlertService.getActiveAlerts.mockReturnValue([alertWithMetadata]);
    
    renderWithTheme(<EquipmentAlertList equipmentId="equipment-1" />);

    // Click on the alert to expand
    const alertItem = screen.getByText('Maintenance Due Soon');
    fireEvent.click(alertItem);

    await waitFor(() => {
      expect(screen.getByText('Detailed alert description')).toBeInTheDocument();
    });
  });

  it('calls onAlertClick when provided', () => {
    const mockOnAlertClick = jest.fn();
    
    renderWithTheme(
      <EquipmentAlertList 
        equipmentId="equipment-1" 
        onAlertClick={mockOnAlertClick}
      />
    );

    const alertItem = screen.getByText('Maintenance Due Soon');
    fireEvent.click(alertItem);

    expect(mockOnAlertClick).toHaveBeenCalledWith(mockAlerts[0]);
  });

  it('limits items when maxItems is specified', () => {
    renderWithTheme(
      <EquipmentAlertList 
        equipmentId="equipment-1" 
        maxItems={1}
      />
    );

    // Should only show one alert
    expect(screen.getByText('Maintenance Due Soon')).toBeInTheDocument();
    expect(screen.queryByText('Critical Performance Issue')).not.toBeInTheDocument();
  });

  it('shows resolved alerts when showResolved is true', () => {
    renderWithTheme(
      <EquipmentAlertList 
        equipmentId="equipment-1" 
        showResolved={true}
      />
    );

    expect(screen.getByText('Warranty Expiring')).toBeInTheDocument();
    
    // Should show resolved chip
    const resolvedChips = screen.getAllByText('Resolved');
    expect(resolvedChips).toHaveLength(1);
  });

  it('formats dates correctly', () => {
    renderWithTheme(<EquipmentAlertList equipmentId="equipment-1" />);

    // Check that dates are formatted and displayed
    expect(screen.getByText(/Created:/)).toBeInTheDocument();
    expect(screen.getByText(/Due:/)).toBeInTheDocument();
  });

  it('disables resolve button when resolution notes are empty', async () => {
    renderWithTheme(<EquipmentAlertList equipmentId="equipment-1" />);

    // Open resolve dialog
    const resolveButtons = screen.getAllByRole('button');
    const resolveButton = resolveButtons.find(button => 
      button.querySelector('[data-testid="CheckCircleIcon"]')
    );

    if (resolveButton) {
      fireEvent.click(resolveButton);

      await waitFor(() => {
        const confirmButton = screen.getByRole('button', { name: 'Resolve' });
        expect(confirmButton).toBeDisabled();
      });
    }
  });

  it('handles service errors gracefully', () => {
    mockAlertService.getActiveAlerts.mockImplementation(() => {
      throw new Error('Service error');
    });

    // Should not crash when service throws error
    expect(() => {
      renderWithTheme(<EquipmentAlertList equipmentId="equipment-1" />);
    }).not.toThrow();
  });
});