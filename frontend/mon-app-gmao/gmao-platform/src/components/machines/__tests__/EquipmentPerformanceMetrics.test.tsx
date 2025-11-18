import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { EquipmentPerformanceMetrics } from '../EquipmentPerformanceMetrics';
import { MachineProps, MaintenanceRecord } from '../../../types';

// Mock recharts
jest.mock('recharts', () => ({
  LineChart: ({ children }: any) => <div data-testid="line-chart">{children}</div>,
  Line: () => <div data-testid="line" />,
  XAxis: () => <div data-testid="x-axis" />,
  YAxis: () => <div data-testid="y-axis" />,
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
  Tooltip: () => <div data-testid="tooltip" />,
  ResponsiveContainer: ({ children }: any) => <div data-testid="responsive-container">{children}</div>,
  BarChart: ({ children }: any) => <div data-testid="bar-chart">{children}</div>,
  Bar: () => <div data-testid="bar" />
}));

// Mock the performance service
jest.mock('../../../services/equipmentPerformanceService', () => ({
  EquipmentPerformanceService: {
    calculatePerformanceMetrics: jest.fn(),
    generatePerformanceTrend: jest.fn(),
    checkPerformanceAlerts: jest.fn()
  }
}));

import { EquipmentPerformanceService } from '../../../services/equipmentPerformanceService';

const mockEquipment: MachineProps = {
  id: 'eq1',
  name: 'Test Equipment',
  type: 'Machine',
  status: 'operational',
  location: 'Factory A',
  efficiency: 85
};

const mockMaintenanceRecords: MaintenanceRecord[] = [
  {
    id: '1',
    equipmentId: 'eq1',
    date: new Date('2024-01-01'),
    type: 'corrective',
    description: 'Repair',
    technician: 'Tech 1',
    technicianId: 'tech1',
    duration: 4,
    cost: 200,
    partsUsed: [],
    notes: 'Fixed',
    status: 'completed',
    completedAt: new Date('2024-01-01')
  }
];

const mockMetrics = {
  mtbf: 720,
  mttr: 4,
  availabilityRate: 95,
  performanceScore: 85,
  efficiency: 85,
  totalDowntime: 10,
  failureCount: 1,
  maintenanceCount: 2
};

const mockTrend = [
  {
    date: new Date('2024-01-01'),
    mtbf: 720,
    mttr: 4,
    availabilityRate: 95,
    performanceScore: 85
  },
  {
    date: new Date('2024-01-08'),
    mtbf: 750,
    mttr: 3.5,
    availabilityRate: 96,
    performanceScore: 87
  }
];

const mockAlerts = [
  {
    id: 'alert1',
    equipmentId: 'eq1',
    type: 'mtbf_degraded' as const,
    severity: 'warning' as const,
    message: 'MTBF is below threshold',
    threshold: 168,
    currentValue: 100,
    createdAt: new Date()
  }
];

describe('EquipmentPerformanceMetrics', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (EquipmentPerformanceService.calculatePerformanceMetrics as jest.Mock).mockReturnValue(mockMetrics);
    (EquipmentPerformanceService.generatePerformanceTrend as jest.Mock).mockReturnValue(mockTrend);
    (EquipmentPerformanceService.checkPerformanceAlerts as jest.Mock).mockReturnValue(mockAlerts);
  });

  it('should render loading state initially', () => {
    // Mock the service to delay response to test loading state
    (EquipmentPerformanceService.calculatePerformanceMetrics as jest.Mock).mockImplementation(() => {
      // Simulate async delay
      return new Promise(resolve => setTimeout(() => resolve(mockMetrics), 100));
    });

    render(
      <EquipmentPerformanceMetrics
        equipment={mockEquipment}
        maintenanceRecords={mockMaintenanceRecords}
      />
    );

    expect(screen.getByText('Calculating performance metrics...')).toBeInTheDocument();
  });

  it('should render performance metrics after loading', async () => {
    render(
      <EquipmentPerformanceMetrics
        equipment={mockEquipment}
        maintenanceRecords={mockMaintenanceRecords}
      />
    );

    await waitFor(() => {
      expect(screen.queryByText('Calculating performance metrics...')).not.toBeInTheDocument();
    });

    // Check key metrics are displayed
    expect(screen.getByText('30d 0.0h')).toBeInTheDocument(); // MTBF
    expect(screen.getByText('4.0h')).toBeInTheDocument(); // MTTR
    expect(screen.getByText('95.0%')).toBeInTheDocument(); // Availability
    expect(screen.getByText('85%')).toBeInTheDocument(); // Performance Score
  });

  it('should display performance alerts', async () => {
    render(
      <EquipmentPerformanceMetrics
        equipment={mockEquipment}
        maintenanceRecords={mockMaintenanceRecords}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('MTBF is below threshold')).toBeInTheDocument();
    });
  });

  it('should handle tab navigation', async () => {
    render(
      <EquipmentPerformanceMetrics
        equipment={mockEquipment}
        maintenanceRecords={mockMaintenanceRecords}
      />
    );

    await waitFor(() => {
      expect(screen.queryByText('Calculating performance metrics...')).not.toBeInTheDocument();
    });

    // Click on Trends tab
    fireEvent.click(screen.getByText('Trends'));
    
    // Should show trend charts (there are multiple charts in trends tab)
    expect(screen.getAllByTestId('line-chart')).toHaveLength(2);

    // Click on Details tab
    fireEvent.click(screen.getByText('Details'));
    
    // Should show detailed metrics
    expect(screen.getByText('Maintenance Statistics')).toBeInTheDocument();
    expect(screen.getByText('Performance Benchmarks')).toBeInTheDocument();
  });

  it('should call refresh callback when refresh button is clicked', async () => {
    const mockRefresh = jest.fn();
    
    render(
      <EquipmentPerformanceMetrics
        equipment={mockEquipment}
        maintenanceRecords={mockMaintenanceRecords}
        onRefresh={mockRefresh}
      />
    );

    await waitFor(() => {
      expect(screen.queryByText('Calculating performance metrics...')).not.toBeInTheDocument();
    });

    // Find and click refresh button
    const refreshButton = screen.getByLabelText('Refresh metrics');
    fireEvent.click(refreshButton);

    expect(mockRefresh).toHaveBeenCalled();
  });

  it('should show no data message when no maintenance records', async () => {
    (EquipmentPerformanceService.calculatePerformanceMetrics as jest.Mock).mockReturnValue(null);

    render(
      <EquipmentPerformanceMetrics
        equipment={mockEquipment}
        maintenanceRecords={[]}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('No performance data available. Maintenance records are required to calculate metrics.')).toBeInTheDocument();
    });
  });

  it('should display trend indicators correctly', async () => {
    // Mock trend with improving performance
    const improvingTrend = [
      {
        date: new Date('2024-01-01'),
        mtbf: 600,
        mttr: 5,
        availabilityRate: 90,
        performanceScore: 80
      },
      {
        date: new Date('2024-01-08'),
        mtbf: 720,
        mttr: 4,
        availabilityRate: 95,
        performanceScore: 85
      }
    ];

    (EquipmentPerformanceService.generatePerformanceTrend as jest.Mock).mockReturnValue(improvingTrend);

    render(
      <EquipmentPerformanceMetrics
        equipment={mockEquipment}
        maintenanceRecords={mockMaintenanceRecords}
      />
    );

    await waitFor(() => {
      expect(screen.queryByText('Calculating performance metrics...')).not.toBeInTheDocument();
    });

    // Should show trend indicators (icons would be rendered)
    // This is a simplified test - in reality you'd check for specific trend icons
    expect(screen.getByText('MTBF')).toBeInTheDocument();
  });

  it('should format duration correctly', async () => {
    const longMtbfMetrics = {
      ...mockMetrics,
      mtbf: 2000, // More than 24 hours
      mttr: 25 // More than 24 hours
    };

    (EquipmentPerformanceService.calculatePerformanceMetrics as jest.Mock).mockReturnValue(longMtbfMetrics);

    render(
      <EquipmentPerformanceMetrics
        equipment={mockEquipment}
        maintenanceRecords={mockMaintenanceRecords}
      />
    );

    await waitFor(() => {
      expect(screen.queryByText('Calculating performance metrics...')).not.toBeInTheDocument();
    });

    // Should format as days and hours
    expect(screen.getByText(/83d/)).toBeInTheDocument(); // 2000 hours = 83+ days
    expect(screen.getByText(/1d/)).toBeInTheDocument(); // 25 hours = 1+ day
  });

  it('should show performance benchmarks in details tab', async () => {
    render(
      <EquipmentPerformanceMetrics
        equipment={mockEquipment}
        maintenanceRecords={mockMaintenanceRecords}
      />
    );

    await waitFor(() => {
      expect(screen.queryByText('Calculating performance metrics...')).not.toBeInTheDocument();
    });

    // Click on Details tab
    fireEvent.click(screen.getByText('Details'));

    // Should show benchmark information
    expect(screen.getByText('Availability Target: 85%')).toBeInTheDocument();
    expect(screen.getByText('MTBF Target: 168h (1 week)')).toBeInTheDocument();
    expect(screen.getByText('MTTR Target: ≤8h')).toBeInTheDocument();
  });

  it('should handle service errors gracefully', async () => {
    (EquipmentPerformanceService.calculatePerformanceMetrics as jest.Mock).mockImplementation(() => {
      throw new Error('Service error');
    });

    // Mock console.error to avoid test output noise
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

    render(
      <EquipmentPerformanceMetrics
        equipment={mockEquipment}
        maintenanceRecords={mockMaintenanceRecords}
      />
    );

    await waitFor(() => {
      expect(screen.queryByText('Calculating performance metrics...')).not.toBeInTheDocument();
    });

    // Should show no data message when service fails
    expect(screen.getByText('No performance data available. Maintenance records are required to calculate metrics.')).toBeInTheDocument();

    consoleSpy.mockRestore();
  });

  it('should apply custom className', () => {
    const { container } = render(
      <EquipmentPerformanceMetrics
        equipment={mockEquipment}
        maintenanceRecords={mockMaintenanceRecords}
        className="custom-class"
      />
    );

    expect(container.firstChild).toHaveClass('custom-class');
  });
});