import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { WorkOrderReportingDashboard } from '../WorkOrderReportingDashboard';
import { workOrderReportingService } from '../../../services/workOrderReportingService';

// Mock the reporting service
jest.mock('../../../services/workOrderReportingService');
const mockReportingService = workOrderReportingService as jest.Mocked<typeof workOrderReportingService>;

// Mock recharts components
jest.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: any) => <div data-testid="responsive-container">{children}</div>,
  LineChart: ({ children }: any) => <div data-testid="line-chart">{children}</div>,
  BarChart: ({ children }: any) => <div data-testid="bar-chart">{children}</div>,
  PieChart: ({ children }: any) => <div data-testid="pie-chart">{children}</div>,
  AreaChart: ({ children }: any) => <div data-testid="area-chart">{children}</div>,
  Line: () => <div data-testid="line" />,
  Bar: () => <div data-testid="bar" />,
  Pie: () => <div data-testid="pie" />,
  Area: () => <div data-testid="area" />,
  XAxis: () => <div data-testid="x-axis" />,
  YAxis: () => <div data-testid="y-axis" />,
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
  Tooltip: () => <div data-testid="tooltip" />,
  Legend: () => <div data-testid="legend" />,
  Cell: () => <div data-testid="cell" />,
}));

const mockKPIReport = {
  completionRate: { value: 85.5, target: 90, variance: -4.5, trend: 'down' as const, status: 'warning' as const },
  averageResponseTime: { value: 120, target: 90, variance: 33.3, trend: 'up' as const, status: 'critical' as const },
  customerSatisfaction: { value: 4.2, target: 4.5, variance: -6.7, trend: 'stable' as const, status: 'warning' as const },
  firstTimeFixRate: { value: 78, target: 85, variance: -8.2, trend: 'down' as const, status: 'warning' as const },
  materialAccuracy: { value: 92, target: 95, variance: -3.2, trend: 'stable' as const, status: 'good' as const },
  technicianUtilization: { value: 88, target: 85, variance: 3.5, trend: 'up' as const, status: 'good' as const },
  costPerWorkOrder: { value: 450, target: 400, variance: 12.5, trend: 'up' as const, status: 'warning' as const },
};

const mockCompletionReport = {
  totalWorkOrders: 150,
  completedWorkOrders: 128,
  pendingWorkOrders: 15,
  overdueWorkOrders: 7,
  completionRate: 85.3,
  averageCompletionTime: 4.2,
  completionTrend: [
    { date: new Date('2024-01-01'), value: 25, label: 'Jan 1' },
    { date: new Date('2024-01-02'), value: 30, label: 'Jan 2' },
  ],
  statusBreakdown: [
    { status: 'completed', count: 128, percentage: 85.3 },
    { status: 'pending', count: 15, percentage: 10.0 },
    { status: 'overdue', count: 7, percentage: 4.7 },
  ],
  priorityBreakdown: [
    { priority: 'high', count: 45, averageCompletionTime: 3.2 },
    { priority: 'medium', count: 75, averageCompletionTime: 4.5 },
    { priority: 'low', count: 30, averageCompletionTime: 5.8 },
  ],
};

const mockPerformanceReport = {
  technicians: [
    {
      technicianId: '1',
      technicianName: 'John Doe',
      totalAssigned: 25,
      totalCompleted: 22,
      totalInProgress: 2,
      totalOverdue: 1,
      averageCompletionTime: 4.2,
      totalWorkingHours: 38.5,
      efficiency: 92.5,
      averageQualityRating: 4.3,
      reworkCount: 1,
      customerSatisfactionScore: 88.5,
      materialAccuracy: 94.2,
      wastePercentage: 3.1,
    },
  ],
  topPerformers: [],
  averageMetrics: {
    technicianId: 'avg',
    technicianName: 'Average',
    totalAssigned: 20,
    totalCompleted: 18,
    totalInProgress: 1.5,
    totalOverdue: 0.5,
    averageCompletionTime: 4.5,
    totalWorkingHours: 35,
    efficiency: 88,
    averageQualityRating: 4.1,
    reworkCount: 1.2,
    customerSatisfactionScore: 85,
    materialAccuracy: 91,
    wastePercentage: 4.2,
  },
  performanceTrends: [],
  workloadDistribution: [],
};

const mockMaterialReport = {
  totalMaterialCost: 15000,
  materialConsumption: [
    {
      materialId: '1',
      materialName: 'Steel Pipe',
      totalQuantity: 100,
      totalCost: 5000,
      usageCount: 25,
      averageCostPerUse: 200,
    },
  ],
  costTrends: [
    {
      date: new Date('2024-01-01'),
      totalCost: 1000,
      materialCost: 800,
      laborCost: 200,
    },
  ],
  wasteAnalysis: [
    {
      materialId: '1',
      materialName: 'Steel Pipe',
      plannedQuantity: 100,
      actualQuantity: 105,
      wastePercentage: 5,
      wasteCost: 250,
    },
  ],
  inventoryImpact: [
    {
      materialId: '1',
      materialName: 'Steel Pipe',
      consumedQuantity: 100,
      remainingStock: 50,
      reorderPoint: 25,
      needsReorder: false,
    },
  ],
  topMaterials: [
    {
      materialId: '1',
      materialName: 'Steel Pipe',
      frequency: 25,
      totalCost: 5000,
      efficiency: 95,
    },
  ],
};

const mockEfficiencyReport = {
  overallEfficiency: 88.5,
  timeEfficiency: {
    averageEstimatedTime: 240,
    averageActualTime: 260,
    efficiencyRatio: 92.3,
    onTimeCompletionRate: 85.2,
  },
  materialEfficiency: {
    averageEstimatedCost: 400,
    averageActualCost: 420,
    costEfficiencyRatio: 95.2,
    materialAccuracyRate: 91.8,
  },
  qualityMetrics: {
    averageQualityRating: 4.2,
    firstTimeFixRate: 78.5,
    reworkRate: 8.2,
    customerSatisfactionScore: 87.3,
  },
  trendAnalysis: [
    {
      date: new Date('2024-01-01'),
      timeEfficiency: 90,
      materialEfficiency: 92,
      qualityScore: 85,
    },
  ],
  benchmarkComparison: [
    {
      metric: 'Time Efficiency',
      currentValue: 92.3,
      benchmarkValue: 90,
      variance: 2.3,
      status: 'above' as const,
    },
  ],
};

const renderWithProviders = (component: React.ReactElement) => {
  return render(
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      {component}
    </LocalizationProvider>
  );
};

describe('WorkOrderReportingDashboard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockReportingService.generateKPIReport.mockResolvedValue(mockKPIReport);
    mockReportingService.generateCompletionReport.mockResolvedValue(mockCompletionReport);
    mockReportingService.generateTechnicianPerformanceReport.mockResolvedValue(mockPerformanceReport);
    mockReportingService.generateMaterialUsageReport.mockResolvedValue(mockMaterialReport);
    mockReportingService.generateEfficiencyMetricsReport.mockResolvedValue(mockEfficiencyReport);
    mockReportingService.formatPercentage.mockImplementation((value) => `${value.toFixed(1)}%`);
    mockReportingService.formatDuration.mockImplementation((minutes) => {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return `${hours}h ${mins}m`;
    });
    mockReportingService.formatCurrency.mockImplementation((amount) => `$${amount.toFixed(2)}`);
  });

  it('renders dashboard title and description', async () => {
    renderWithProviders(<WorkOrderReportingDashboard />);

    expect(screen.getByText('Work Order Reports & Analytics')).toBeInTheDocument();
    expect(screen.getByText('Comprehensive reporting and analytics for work order management')).toBeInTheDocument();
  });

  it('displays KPI overview cards when data is loaded', async () => {
    renderWithProviders(<WorkOrderReportingDashboard />);

    await waitFor(() => {
      expect(screen.getByText('85.5%')).toBeInTheDocument(); // Completion Rate
      expect(screen.getByText('2h 0m')).toBeInTheDocument(); // Response Time
      expect(screen.getByText('4.2/5')).toBeInTheDocument(); // Customer Satisfaction
      expect(screen.getByText('$450.00')).toBeInTheDocument(); // Cost per Work Order
    });
  });

  it('shows loading indicator while fetching data', () => {
    mockReportingService.generateKPIReport.mockImplementation(() => new Promise(() => {}));
    
    renderWithProviders(<WorkOrderReportingDashboard />);

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('displays error message when data loading fails', async () => {
    const errorMessage = 'Failed to load reports';
    mockReportingService.generateKPIReport.mockRejectedValue(new Error(errorMessage));

    renderWithProviders(<WorkOrderReportingDashboard />);

    await waitFor(() => {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });
  });

  it('allows switching between report tabs', async () => {
    renderWithProviders(<WorkOrderReportingDashboard />);

    await waitFor(() => {
      expect(screen.getByText('Overview')).toBeInTheDocument();
    });

    // Click on Completion tab
    fireEvent.click(screen.getByText('Completion'));
    
    await waitFor(() => {
      expect(screen.getByText('Total Work Orders')).toBeInTheDocument();
      expect(screen.getByText('150')).toBeInTheDocument();
    });

    // Click on Performance tab
    fireEvent.click(screen.getByText('Performance'));
    
    await waitFor(() => {
      expect(screen.getByText('Total Technicians')).toBeInTheDocument();
      expect(screen.getByText('1')).toBeInTheDocument();
    });
  });

  it('handles date range changes', async () => {
    renderWithProviders(<WorkOrderReportingDashboard />);

    await waitFor(() => {
      expect(mockReportingService.generateKPIReport).toHaveBeenCalled();
    });

    // Change start date
    const startDateInput = screen.getByLabelText('Start Date');
    fireEvent.change(startDateInput, { target: { value: '01/01/2024' } });

    await waitFor(() => {
      expect(mockReportingService.generateKPIReport).toHaveBeenCalledTimes(2);
    });
  });

  it('handles refresh button click', async () => {
    renderWithProviders(<WorkOrderReportingDashboard />);

    await waitFor(() => {
      expect(mockReportingService.generateKPIReport).toHaveBeenCalledTimes(1);
    });

    const refreshButton = screen.getByLabelText('Refresh Reports');
    fireEvent.click(refreshButton);

    await waitFor(() => {
      expect(mockReportingService.generateKPIReport).toHaveBeenCalledTimes(2);
    });
  });

  it('handles export functionality', async () => {
    const mockBlob = new Blob(['test'], { type: 'application/pdf' });
    mockReportingService.exportReport.mockResolvedValue(mockBlob);

    // Mock URL.createObjectURL and related methods
    const mockCreateObjectURL = jest.fn(() => 'mock-url');
    const mockRevokeObjectURL = jest.fn();
    Object.defineProperty(window.URL, 'createObjectURL', { value: mockCreateObjectURL });
    Object.defineProperty(window.URL, 'revokeObjectURL', { value: mockRevokeObjectURL });

    // Mock document.createElement and appendChild/removeChild
    const mockLink = {
      href: '',
      download: '',
      click: jest.fn(),
    };
    const mockCreateElement = jest.fn(() => mockLink);
    const mockAppendChild = jest.fn();
    const mockRemoveChild = jest.fn();
    Object.defineProperty(document, 'createElement', { value: mockCreateElement });
    Object.defineProperty(document.body, 'appendChild', { value: mockAppendChild });
    Object.defineProperty(document.body, 'removeChild', { value: mockRemoveChild });

    renderWithProviders(<WorkOrderReportingDashboard />);

    await waitFor(() => {
      expect(screen.getByLabelText('Export as PDF')).toBeInTheDocument();
    });

    const exportButton = screen.getByLabelText('Export as PDF');
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(mockReportingService.exportReport).toHaveBeenCalledWith(
        'kpi_dashboard',
        expect.any(Object),
        'pdf',
        {}
      );
      expect(mockCreateObjectURL).toHaveBeenCalledWith(mockBlob);
      expect(mockLink.click).toHaveBeenCalled();
      expect(mockRevokeObjectURL).toHaveBeenCalledWith('mock-url');
    });
  });

  it('displays charts in report tabs', async () => {
    renderWithProviders(<WorkOrderReportingDashboard />);

    await waitFor(() => {
      expect(screen.getAllByTestId('responsive-container')).toHaveLength(2); // KPI overview charts
    });

    // Switch to Completion tab to see more charts
    fireEvent.click(screen.getByText('Completion'));

    await waitFor(() => {
      expect(screen.getAllByTestId('line-chart')).toHaveLength(1);
      expect(screen.getAllByTestId('pie-chart')).toHaveLength(1);
      expect(screen.getAllByTestId('bar-chart')).toHaveLength(2);
    });
  });

  it('handles error dismissal', async () => {
    const errorMessage = 'Test error';
    mockReportingService.generateKPIReport.mockRejectedValue(new Error(errorMessage));

    renderWithProviders(<WorkOrderReportingDashboard />);

    await waitFor(() => {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });

    // Find and click the close button on the alert
    const closeButton = screen.getByRole('button', { name: /close/i });
    fireEvent.click(closeButton);

    await waitFor(() => {
      expect(screen.queryByText(errorMessage)).not.toBeInTheDocument();
    });
  });

  it('renders all report tabs correctly', async () => {
    renderWithProviders(<WorkOrderReportingDashboard />);

    await waitFor(() => {
      expect(screen.getByText('Overview')).toBeInTheDocument();
      expect(screen.getByText('Completion')).toBeInTheDocument();
      expect(screen.getByText('Performance')).toBeInTheDocument();
      expect(screen.getByText('Materials')).toBeInTheDocument();
      expect(screen.getByText('Efficiency')).toBeInTheDocument();
    });
  });
});