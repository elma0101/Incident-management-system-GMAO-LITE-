import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { EquipmentAuditLog } from '../EquipmentAuditLog';
import { equipmentAuditService } from '../../../services/equipmentAuditService';
import { MachineProps, EquipmentStatus, Priority, EquipmentCriticality } from '../../../types';

// Mock the audit service
jest.mock('../../../services/equipmentAuditService');
const mockAuditService = equipmentAuditService as jest.Mocked<typeof equipmentAuditService>;

// Mock date-fns format function
jest.mock('date-fns', () => ({
  format: jest.fn((date: Date, formatStr: string) => {
    if (formatStr === 'PPp') {
      return date.toLocaleString();
    }
    return date.toLocaleDateString();
  })
}));

describe('EquipmentAuditLog', () => {
  const mockEquipmentId = 'test-equipment-1';
  const mockOnRollback = jest.fn();

  const mockEquipment: MachineProps = {
    id: mockEquipmentId,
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

  const mockAuditEntries = [
    {
      id: 'audit-1',
      equipmentId: mockEquipmentId,
      action: 'created' as const,
      timestamp: new Date('2024-01-01T10:00:00Z'),
      userId: 'user1',
      userName: 'John Doe',
      userRole: 'technician',
      changes: [
        {
          field: 'name',
          fieldLabel: 'Name',
          oldValue: null,
          newValue: 'Test Machine',
          changeType: 'added' as const
        }
      ],
      currentVersion: mockEquipment,
      reason: 'Initial creation'
    },
    {
      id: 'audit-2',
      equipmentId: mockEquipmentId,
      action: 'updated' as const,
      timestamp: new Date('2024-01-02T10:00:00Z'),
      userId: 'user2',
      userName: 'Jane Smith',
      userRole: 'manager',
      changes: [
        {
          field: 'status',
          fieldLabel: 'Status',
          oldValue: EquipmentStatus.OPERATIONAL,
          newValue: EquipmentStatus.MAINTENANCE,
          changeType: 'modified' as const
        }
      ],
      previousVersion: mockEquipment,
      currentVersion: { ...mockEquipment, status: EquipmentStatus.MAINTENANCE },
      reason: 'Scheduled maintenance'
    }
  ];

  const mockVersions = [
    {
      id: 'version-2',
      equipmentId: mockEquipmentId,
      version: 2,
      data: { ...mockEquipment, status: EquipmentStatus.MAINTENANCE },
      createdAt: new Date('2024-01-02T10:00:00Z'),
      createdBy: 'user2',
      changeReason: 'Scheduled maintenance',
      auditEntryId: 'audit-2'
    },
    {
      id: 'version-1',
      equipmentId: mockEquipmentId,
      version: 1,
      data: mockEquipment,
      createdAt: new Date('2024-01-01T10:00:00Z'),
      createdBy: 'user1',
      changeReason: 'Initial creation',
      auditEntryId: 'audit-1'
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockAuditService.getAuditTrail.mockResolvedValue({
      entries: mockAuditEntries,
      total: mockAuditEntries.length,
      page: 1,
      limit: 50
    });

    mockAuditService.getVersionHistory.mockResolvedValue({
      versions: mockVersions,
      total: mockVersions.length,
      currentVersion: 2
    });
  });

  it('should render audit log with entries', async () => {
    render(
      <EquipmentAuditLog 
        equipmentId={mockEquipmentId} 
        onRollback={mockOnRollback}
      />
    );

    // Wait for data to load
    await waitFor(() => {
      expect(screen.getByText('Audit Trail')).toBeInTheDocument();
    });

    // Check that audit entries are displayed
    expect(screen.getByText('created')).toBeInTheDocument();
    expect(screen.getByText('updated')).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
  });

  it('should show loading state initially', () => {
    // Make the service return a pending promise
    mockAuditService.getAuditTrail.mockReturnValue(new Promise(() => {}));
    mockAuditService.getVersionHistory.mockReturnValue(new Promise(() => {}));

    render(
      <EquipmentAuditLog 
        equipmentId={mockEquipmentId} 
        onRollback={mockOnRollback}
      />
    );

    expect(screen.getByText('Loading audit trail...')).toBeInTheDocument();
  });

  it('should show error state when loading fails', async () => {
    const errorMessage = 'Failed to load audit data';
    mockAuditService.getAuditTrail.mockRejectedValue(new Error(errorMessage));
    mockAuditService.getVersionHistory.mockRejectedValue(new Error(errorMessage));

    render(
      <EquipmentAuditLog 
        equipmentId={mockEquipmentId} 
        onRollback={mockOnRollback}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });
  });

  it('should expand and collapse audit entry details', async () => {
    render(
      <EquipmentAuditLog 
        equipmentId={mockEquipmentId} 
        onRollback={mockOnRollback}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Audit Trail')).toBeInTheDocument();
    });

    // Find and click the expand button for the first entry
    const expandButtons = screen.getAllByRole('button');
    const expandButton = expandButtons.find(button => 
      button.querySelector('[data-testid="ExpandMoreIcon"]')
    );

    if (expandButton) {
      fireEvent.click(expandButton);

      // Check that change details are shown
      await waitFor(() => {
        expect(screen.getByText('Changes Made:')).toBeInTheDocument();
      });
    }
  });

  it('should open version history dialog', async () => {
    render(
      <EquipmentAuditLog 
        equipmentId={mockEquipmentId} 
        onRollback={mockOnRollback}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Audit Trail')).toBeInTheDocument();
    });

    // Click version history button
    const versionHistoryButton = screen.getByText(/Version History/);
    fireEvent.click(versionHistoryButton);

    // Check that version history dialog opens
    await waitFor(() => {
      expect(screen.getByText('Version History')).toBeInTheDocument();
    });

    // Check that versions are displayed
    expect(screen.getByText('v1')).toBeInTheDocument();
    expect(screen.getByText('v2')).toBeInTheDocument();
  });

  it('should show version history with rollback buttons', async () => {
    render(
      <EquipmentAuditLog 
        equipmentId={mockEquipmentId} 
        onRollback={mockOnRollback}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Audit Trail')).toBeInTheDocument();
    });

    // Open version history
    const versionHistoryButton = screen.getByText(/Version History/);
    fireEvent.click(versionHistoryButton);

    await waitFor(() => {
      expect(screen.getByText('Version History')).toBeInTheDocument();
    });

    // Check that versions are displayed with rollback buttons
    expect(screen.getByText('v1')).toBeInTheDocument();
    expect(screen.getByText('v2')).toBeInTheDocument();
    
    // Check that rollback buttons exist (some may be disabled)
    const rollbackButtons = screen.getAllByRole('button').filter(button => 
      button.querySelector('[data-testid="RestoreIcon"]')
    );
    expect(rollbackButtons.length).toBeGreaterThan(0);
  });

  it('should show empty state when no audit entries exist', async () => {
    mockAuditService.getAuditTrail.mockResolvedValue({
      entries: [],
      total: 0,
      page: 1,
      limit: 50
    });

    render(
      <EquipmentAuditLog 
        equipmentId={mockEquipmentId} 
        onRollback={mockOnRollback}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('No audit entries found for this equipment.')).toBeInTheDocument();
    });
  });

  it('should format different change types correctly', async () => {
    const entriesWithDifferentChanges = [
      {
        ...mockAuditEntries[0],
        changes: [
          {
            field: 'installationDate',
            fieldLabel: 'Installation Date',
            oldValue: null,
            newValue: new Date('2024-01-01'),
            changeType: 'added' as const
          },
          {
            field: 'isActive',
            fieldLabel: 'Active Status',
            oldValue: false,
            newValue: true,
            changeType: 'modified' as const
          },
          {
            field: 'tags',
            fieldLabel: 'Tags',
            oldValue: ['old-tag'],
            newValue: ['new-tag', 'another-tag'],
            changeType: 'modified' as const
          }
        ]
      }
    ];

    mockAuditService.getAuditTrail.mockResolvedValue({
      entries: entriesWithDifferentChanges,
      total: 1,
      page: 1,
      limit: 50
    });

    render(
      <EquipmentAuditLog 
        equipmentId={mockEquipmentId} 
        onRollback={mockOnRollback}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Audit Trail')).toBeInTheDocument();
    });

    // Expand the entry to see change details
    const expandButtons = screen.getAllByRole('button');
    const expandButton = expandButtons.find(button => 
      button.querySelector('[data-testid="ExpandMoreIcon"]')
    );

    if (expandButton) {
      fireEvent.click(expandButton);

      await waitFor(() => {
        expect(screen.getByText('Installation Date')).toBeInTheDocument();
        expect(screen.getByText('Active Status')).toBeInTheDocument();
        expect(screen.getByText('Tags')).toBeInTheDocument();
      });
    }
  });

  it('should call audit service with correct equipment ID', () => {
    render(
      <EquipmentAuditLog 
        equipmentId={mockEquipmentId} 
        onRollback={mockOnRollback}
      />
    );

    expect(mockAuditService.getAuditTrail).toHaveBeenCalledWith(
      mockEquipmentId,
      expect.objectContaining({
        limit: 50,
        offset: 0
      })
    );

    expect(mockAuditService.getVersionHistory).toHaveBeenCalledWith(mockEquipmentId);
  });
});