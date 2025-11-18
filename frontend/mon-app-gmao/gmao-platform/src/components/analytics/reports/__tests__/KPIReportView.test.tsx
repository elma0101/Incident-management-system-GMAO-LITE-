import React from 'react';
import { render, screen } from '@testing-library/react';
import { KPIReportView } from '../KPIReportView';
import { KPIReport } from '../../../../services/workOrderReportingService';

// Mock recharts components
jest.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: any) => <div data-testid="responsive-container">{children}</div>,
  BarChart: ({ children }: any) => <div data-testid="bar-chart">{children}</div>,
  PieChart: ({ children }: any) => <div data-testid="pie-chart">{children}</div>,
  Bar: () => <div data-testid="bar" />,
  Pie: () => <div data-testid="pie" />,
  XAxis: () => <div data-testid="x-axis" />,
  YAxis: () => <div data-testid="y-axis" />,
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
  Tooltip: () => <div data-testid="tooltip" />,
  Legend: () => <div data-testid="legend" />,
  Cell: () => <div data-testid="cell" />,
}));

const mockKPIReport: KPIReport = {
  completionRate: {
    value: 85.5,
    target: 90,
    variance: -4.5,
    trend: 'down',
    status: 'warning',
  },
  averageResponseTime: {
    value: 120,
    target: 90,
    variance: 33.3,
    trend: 'up',
    status: 'critical',
  },
  customerSatisfaction: {
    value: 4.2,
    target: 4.5,
    variance: -6.7,
    trend: 'stable',
    status: 'warning',
  },
  firstTimeFixRate: {
    value: 78,
    target: 85,
    variance: -8.2,
    trend: 'down',
    status: 'warning',
  },
  materialAccuracy: {
    value: 92,
    target: 95,
    variance: -3.2,
    trend: 'stable',
    status: 'good',
  },
  technicianUtilization: {
    value: 88,
    target: 85,
    variance: 3.5,
    trend: 'up',
    status: 'good',
  },
  costPerWorkOrder: {
    value: 450,
    target: 400,
    variance: 12.5,
    trend: 'up',
    status: 'warning',
  },
};

const mockKPIReportCritical: KPIReport = {
  ...mockKPIReport,
  completionRate: {
    ...mockKPIReport.completionRate,
    status: 'critical',
  },
  averageResponseTime: {
    ...mockKPIReport.averageResponseTime,
    status: 'critical',
  },
};

describe('KPIReportView', () => {
  it('renders KPI summary cards with correct values', () => {
    render(<KPIReportView report={mockKPIReport} />);

    // Check completion rate
    expect(screen.getByText('Completion Rate')).toBeInTheDocument();
    expect(screen.getByText('85.5%')).toBeInTheDocument();
    expect(screen.getByText('Target: 90.0%')).toBeInTheDocument();

    // Check response time
    expect(screen.getByText('Avg Response Time')).toBeInTheDocument();
    expect(screen.getByText('2h 0m')).toBeInTheDocument();
    expect(screen.getByText('Target: 1h 30m')).toBeInTheDocument();

    // Check customer satisfaction
    expect(screen.getByText('Customer Satisfaction')).toBeInTheDocument();
    expect(screen.getByText('4.2/5')).toBeInTheDocument();
    expect(screen.getByText('Target: 4.5/5')).toBeInTheDocument();

    // Check cost per work order
    expect(screen.getByText('Cost per Work Order')).toBeInTheDocument();
    expect(screen.getByText('$450.00')).toBeInTheDocument();
    expect(screen.getByText('Target: $400.00')).toBeInTheDocument();
  });

  it('displays warning alert for KPIs requiring attention', () => {
    render(<KPIReportView report={mockKPIReport} />);

    expect(screen.getByText('KPIs Requiring Attention')).toBeInTheDocument();
    expect(screen.getByText(/4 KPI\(s\) are below target and may need improvement/)).toBeInTheDocument();
  });

  it('displays critical alert for critical KPIs', () => {
    render(<KPIReportView report={mockKPIReportCritical} />);

    expect(screen.getByText('Critical KPIs Detected')).toBeInTheDocument();
    expect(screen.getByText(/2 KPI\(s\) are below critical thresholds and require immediate attention/)).toBeInTheDocument();
  });

  it('renders trend icons correctly', () => {
    render(<KPIReportView report={mockKPIReport} />);

    // Should have trend icons for each KPI card
    const trendIcons = screen.getAllByTestId(/trending|remove/);
    expect(trendIcons.length).toBeGreaterThan(0);
  });

  it('renders status icons correctly', () => {
    render(<KPIReportView report={mockKPIReport} />);

    // Should have status icons for each KPI card
    const statusIcons = screen.getAllByTestId(/check-circle|warning|error/);
    expect(statusIcons.length).toBeGreaterThan(0);
  });

  it('renders charts correctly', () => {
    render(<KPIReportView report={mockKPIReport} />);

    // Should have responsive containers for charts
    expect(screen.getAllByTestId('responsive-container')).toHaveLength(2);
    
    // Should have bar chart for KPI performance
    expect(screen.getByTestId('bar-chart')).toBeInTheDocument();
    
    // Should have pie chart for status distribution
    expect(screen.getByTestId('pie-chart')).toBeInTheDocument();
  });

  it('renders detailed KPI table with correct data', () => {
    render(<KPIReportView report={mockKPIReport} />);

    expect(screen.getByText('Detailed KPI Analysis')).toBeInTheDocument();

    // Check table headers
    expect(screen.getByText('KPI')).toBeInTheDocument();
    expect(screen.getByText('Current Value')).toBeInTheDocument();
    expect(screen.getByText('Target')).toBeInTheDocument();
    expect(screen.getByText('Variance')).toBeInTheDocument();
    expect(screen.getByText('Trend')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();

    // Check some table data
    expect(screen.getByText('-4.5%')).toBeInTheDocument(); // Completion rate variance
    expect(screen.getByText('+33.3%')).toBeInTheDocument(); // Response time variance
    expect(screen.getByText('-6.7%')).toBeInTheDocument(); // Customer satisfaction variance
  });

  it('displays progress bars for KPI cards', () => {
    render(<KPIReportView report={mockKPIReport} />);

    // Should have progress bars (LinearProgress components)
    const progressBars = screen.getAllByRole('progressbar');
    expect(progressBars.length).toBeGreaterThan(0);
  });

  it('handles KPIs with different status colors', () => {
    render(<KPIReportView report={mockKPIReport} />);

    // Should have chips with different colors based on status
    const statusChips = screen.getAllByText(/good|warning|critical/);
    expect(statusChips.length).toBeGreaterThan(0);
  });

  it('formats currency values correctly', () => {
    render(<KPIReportView report={mockKPIReport} />);

    expect(screen.getByText('$450.00')).toBeInTheDocument();
    expect(screen.getByText('$400.00')).toBeInTheDocument();
  });

  it('formats percentage values correctly', () => {
    render(<KPIReportView report={mockKPIReport} />);

    expect(screen.getByText('85.5%')).toBeInTheDocument();
    expect(screen.getByText('90.0%')).toBeInTheDocument();
    expect(screen.getByText('78.0%')).toBeInTheDocument();
    expect(screen.getByText('92.0%')).toBeInTheDocument();
  });

  it('formats duration values correctly', () => {
    render(<KPIReportView report={mockKPIReport} />);

    expect(screen.getByText('2h 0m')).toBeInTheDocument(); // 120 minutes
    expect(screen.getByText('1h 30m')).toBeInTheDocument(); // 90 minutes
  });

  it('shows variance with correct sign and color', () => {
    render(<KPIReportView report={mockKPIReport} />);

    // Negative variances should have minus sign
    expect(screen.getByText('-4.5%')).toBeInTheDocument();
    expect(screen.getByText('-6.7%')).toBeInTheDocument();

    // Positive variances should have plus sign
    expect(screen.getByText('+33.3%')).toBeInTheDocument();
    expect(screen.getByText('+3.5%')).toBeInTheDocument();
  });

  it('renders without alerts when all KPIs are good', () => {
    const goodKPIReport: KPIReport = {
      ...mockKPIReport,
      completionRate: { ...mockKPIReport.completionRate, status: 'good' },
      averageResponseTime: { ...mockKPIReport.averageResponseTime, status: 'good' },
      customerSatisfaction: { ...mockKPIReport.customerSatisfaction, status: 'good' },
      firstTimeFixRate: { ...mockKPIReport.firstTimeFixRate, status: 'good' },
      costPerWorkOrder: { ...mockKPIReport.costPerWorkOrder, status: 'good' },
    };

    render(<KPIReportView report={goodKPIReport} />);

    expect(screen.queryByText('Critical KPIs Detected')).not.toBeInTheDocument();
    expect(screen.queryByText('KPIs Requiring Attention')).not.toBeInTheDocument();
  });
});