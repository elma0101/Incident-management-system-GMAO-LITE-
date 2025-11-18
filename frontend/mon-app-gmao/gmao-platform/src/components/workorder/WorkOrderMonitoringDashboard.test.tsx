import React from 'react';
import { render, screen } from '@testing-library/react';
import { LanguageProvider } from '../../contexts/LanguageContext';
import WorkOrderMonitoringDashboard from './WorkOrderMonitoringDashboard';
import { WorkOrderMonitoring, Priority, WorkOrderStatus } from '../../types';

const mockMonitoring: WorkOrderMonitoring = {
  activeOrders: [
    {
      id: 'wo-1',
      taskId: 'task-1',
      technicianId: 'emp-1',
      assignedBy: 'manager-1',
      assignedAt: new Date(),
      dueDate: new Date(),
      priority: Priority.HIGH,
      status: WorkOrderStatus.IN_PROGRESS,
      title: 'Test Work Order',
      description: 'Test Description',
      equipment: 'MACHINE-001',
      location: 'Building A',
      estimatedDuration: 120,
      timeTracking: [],
      materialConsumption: [],
      notes: [],
      attachments: [],
      signatures: []
    }
  ],
  overdueOrders: [],
  completedToday: 5,
  averageCompletionTime: 180,
  technicianPerformance: [
    {
      technicianId: 'emp-1',
      technicianName: 'John Doe',
      period: {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31')
      },
      totalAssigned: 10,
      totalCompleted: 8,
      totalInProgress: 2,
      totalOverdue: 0,
      averageCompletionTime: 180,
      totalWorkingHours: 160,
      efficiency: 85,
      averageQualityRating: 4.2,
      reworkCount: 1,
      customerSatisfactionScore: 4.5,
      materialAccuracy: 95,
      wastePercentage: 2
    }
  ]
};

const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <LanguageProvider>{children}</LanguageProvider>
);

describe('WorkOrderMonitoringDashboard', () => {
  it('renders without crashing', () => {
    render(
      <TestWrapper>
        <WorkOrderMonitoringDashboard monitoring={mockMonitoring} />
      </TestWrapper>
    );

    expect(screen.getByText('Monitoring Dashboard')).toBeInTheDocument();
  });

  it('displays key metrics', () => {
    render(
      <TestWrapper>
        <WorkOrderMonitoringDashboard monitoring={mockMonitoring} />
      </TestWrapper>
    );

    expect(screen.getByText('1')).toBeInTheDocument(); // Active orders count
    expect(screen.getByText('5')).toBeInTheDocument(); // Completed today
  });

  it('displays technician performance', () => {
    render(
      <TestWrapper>
        <WorkOrderMonitoringDashboard monitoring={mockMonitoring} />
      </TestWrapper>
    );

    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });
});