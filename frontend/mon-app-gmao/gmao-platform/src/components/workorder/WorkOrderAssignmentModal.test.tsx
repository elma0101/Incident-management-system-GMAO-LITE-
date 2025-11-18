import React from 'react';
import { render, screen } from '@testing-library/react';
import { LanguageProvider } from '../../contexts/LanguageContext';
import WorkOrderAssignmentModal from './WorkOrderAssignmentModal';
import { EmployeeProps, TaskProps } from '../../types';

const mockEmployees: EmployeeProps[] = [
  {
    id: 'emp-1',
    name: 'John Doe',
    username: 'john.doe',
    role: 'technician' as any,
    position: 'Senior Technician',
    isActive: true,
    activeTasks: 3,
    completedTasks: 15,
    efficiency: 85
  }
];

const mockTasks: TaskProps[] = [
  {
    id: 'task-1',
    title: 'Test Task',
    description: 'Test Description',
    status: 'upcoming' as any,
    priority: 'standard' as any,
    type: 'maintenance' as any,
    assignee: 'emp-1',
    machine: 'MACHINE-001',
    location: 'Building A',
    scheduledDate: new Date(),
    estimatedDuration: 120,
    isUrgent: false,
    attachments: []
  }
];

const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <LanguageProvider>{children}</LanguageProvider>
);

describe('WorkOrderAssignmentModal', () => {
  it('renders without crashing', () => {
    const mockOnClose = jest.fn();
    const mockOnAssign = jest.fn();

    render(
      <TestWrapper>
        <WorkOrderAssignmentModal
          open={true}
          onClose={mockOnClose}
          onAssign={mockOnAssign}
          employees={mockEmployees}
          tasks={mockTasks}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Assign Work Order')).toBeInTheDocument();
  });

  it('renders with closed modal', () => {
    const mockOnClose = jest.fn();
    const mockOnAssign = jest.fn();

    render(
      <TestWrapper>
        <WorkOrderAssignmentModal
          open={false}
          onClose={mockOnClose}
          onAssign={mockOnAssign}
          employees={mockEmployees}
          tasks={mockTasks}
        />
      </TestWrapper>
    );

    // Modal should not be visible when closed
    expect(screen.queryByText('Assign Work Order')).not.toBeInTheDocument();
  });
});