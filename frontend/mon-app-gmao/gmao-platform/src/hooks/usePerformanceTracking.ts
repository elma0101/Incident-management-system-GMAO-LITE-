import { useState, useEffect, useCallback } from 'react';
import {
  TechnicianPerformance,
  WorkOrderMetrics,
  PerformanceReport,
  PerformanceAlert,
  QualityRating,
  CustomerSatisfaction,
  WorkOrder,
  DateRange,
  PerformanceFilters,
  PerformanceTrend
} from '../types';
import { PerformanceTrackingService } from '../services/performanceTrackingService';

interface UsePerformanceTrackingOptions {
  workOrders: WorkOrder[];
  autoRefresh?: boolean;
  refreshInterval?: number;
}

interface UsePerformanceTrackingReturn {
  // Data
  performanceData: TechnicianPerformance[];
  performanceReport: PerformanceReport | null;
  alerts: PerformanceAlert[];
  trends: PerformanceTrend[];
  
  // Loading states
  loading: boolean;
  error: string | null;
  
  // Actions
  generateReport: (period: DateRange, filters?: PerformanceFilters) => Promise<void>;
  calculateMetrics: (workOrder: WorkOrder) => WorkOrderMetrics;
  submitQualityRating: (rating: QualityRating) => Promise<void>;
  submitCustomerSatisfaction: (satisfaction: CustomerSatisfaction) => Promise<void>;
  acknowledgeAlert: (alertId: string) => Promise<void>;
  exportReport: (format: 'json' | 'csv' | 'pdf') => Promise<void>;
  
  // Utility functions
  getTopPerformers: (metric: string, limit?: number) => TechnicianPerformance[];
  getPerformanceByTechnician: (technicianId: string) => TechnicianPerformance | null;
  getAlertsForTechnician: (technicianId: string) => PerformanceAlert[];
}

export const usePerformanceTracking = ({
  workOrders,
  autoRefresh = false,
  refreshInterval = 300000 // 5 minutes
}: UsePerformanceTrackingOptions): UsePerformanceTrackingReturn => {
  const [performanceData, setPerformanceData] = useState<TechnicianPerformance[]>([]);
  const [performanceReport, setPerformanceReport] = useState<PerformanceReport | null>(null);
  const [alerts, setAlerts] = useState<PerformanceAlert[]>([]);
  const [trends, setTrends] = useState<PerformanceTrend[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Generate performance report
  const generateReport = useCallback(async (
    period: DateRange,
    filters?: PerformanceFilters
  ) => {
    setLoading(true);
    setError(null);
    
    try {
      const report = PerformanceTrackingService.generatePerformanceReport(
        workOrders,
        period,
        'technician',
        filters
      );
      
      setPerformanceReport(report);
      setPerformanceData(report.data);
      
      // Generate alerts
      const generatedAlerts = PerformanceTrackingService.generatePerformanceAlerts(
        report.data,
        workOrders
      );
      setAlerts(generatedAlerts);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate performance report');
    } finally {
      setLoading(false);
    }
  }, [workOrders]);

  // Calculate metrics for a single work order
  const calculateMetrics = useCallback((workOrder: WorkOrder): WorkOrderMetrics => {
    return PerformanceTrackingService.calculateWorkOrderMetrics(workOrder);
  }, []);

  // Submit quality rating
  const submitQualityRating = useCallback(async (rating: QualityRating) => {
    try {
      // In a real implementation, this would make an API call
      console.log('Submitting quality rating:', rating);
      
      // Update local state if needed
      // This would typically trigger a refresh of performance data
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit quality rating');
    }
  }, []);

  // Submit customer satisfaction
  const submitCustomerSatisfaction = useCallback(async (satisfaction: CustomerSatisfaction) => {
    try {
      // In a real implementation, this would make an API call
      console.log('Submitting customer satisfaction:', satisfaction);
      
      // Update local state if needed
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit customer satisfaction');
    }
  }, []);

  // Acknowledge alert
  const acknowledgeAlert = useCallback(async (alertId: string) => {
    try {
      setAlerts(prevAlerts => 
        prevAlerts.map(alert => 
          alert.id === alertId 
            ? { ...alert, acknowledged: true, acknowledgedAt: new Date() }
            : alert
        )
      );
      
      // In a real implementation, this would make an API call
      console.log('Acknowledging alert:', alertId);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to acknowledge alert');
    }
  }, []);

  // Export report
  const exportReport = useCallback(async (format: 'json' | 'csv' | 'pdf') => {
    if (!performanceReport) {
      setError('No performance report available to export');
      return;
    }

    try {
      switch (format) {
        case 'json':
          exportAsJSON(performanceReport);
          break;
        case 'csv':
          exportAsCSV(performanceReport);
          break;
        case 'pdf':
          exportAsPDF(performanceReport);
          break;
        default:
          throw new Error('Unsupported export format');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export report');
    }
  }, [performanceReport]);

  // Get top performers by metric
  const getTopPerformers = useCallback((
    metric: string,
    limit: number = 5
  ): TechnicianPerformance[] => {
    const sortedData = [...performanceData].sort((a, b) => {
      switch (metric) {
        case 'efficiency':
          return b.efficiency - a.efficiency;
        case 'quality':
          return b.averageQualityRating - a.averageQualityRating;
        case 'completion':
          return b.totalCompleted - a.totalCompleted;
        case 'satisfaction':
          return b.customerSatisfactionScore - a.customerSatisfactionScore;
        default:
          return 0;
      }
    });
    
    return sortedData.slice(0, limit);
  }, [performanceData]);

  // Get performance data for specific technician
  const getPerformanceByTechnician = useCallback((
    technicianId: string
  ): TechnicianPerformance | null => {
    return performanceData.find(perf => perf.technicianId === technicianId) || null;
  }, [performanceData]);

  // Get alerts for specific technician
  const getAlertsForTechnician = useCallback((
    technicianId: string
  ): PerformanceAlert[] => {
    return alerts.filter(alert => alert.technicianId === technicianId);
  }, [alerts]);

  // Auto-refresh functionality
  useEffect(() => {
    if (autoRefresh && refreshInterval > 0) {
      const interval = setInterval(() => {
        if (performanceReport) {
          generateReport(performanceReport.period, performanceReport.filters);
        }
      }, refreshInterval);

      return () => clearInterval(interval);
    }
  }, [autoRefresh, refreshInterval, performanceReport, generateReport]);

  // Initial load
  useEffect(() => {
    if (workOrders.length > 0) {
      const defaultPeriod: DateRange = {
        startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
        endDate: new Date()
      };
      generateReport(defaultPeriod);
    }
  }, [workOrders, generateReport]);

  return {
    // Data
    performanceData,
    performanceReport,
    alerts,
    trends,
    
    // Loading states
    loading,
    error,
    
    // Actions
    generateReport,
    calculateMetrics,
    submitQualityRating,
    submitCustomerSatisfaction,
    acknowledgeAlert,
    exportReport,
    
    // Utility functions
    getTopPerformers,
    getPerformanceByTechnician,
    getAlertsForTechnician
  };
};

// Helper functions for export functionality
function exportAsJSON(report: PerformanceReport) {
  const dataStr = JSON.stringify(report, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = `performance-report-${report.period.startDate.toISOString().split('T')[0]}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function exportAsCSV(report: PerformanceReport) {
  const headers = [
    'Technician ID',
    'Technician Name',
    'Total Assigned',
    'Total Completed',
    'Efficiency (%)',
    'Average Quality Rating',
    'Customer Satisfaction',
    'Material Accuracy (%)',
    'Waste Percentage (%)',
    'Rework Count'
  ];

  const rows = report.data.map(perf => [
    perf.technicianId,
    perf.technicianName,
    perf.totalAssigned.toString(),
    perf.totalCompleted.toString(),
    perf.efficiency.toFixed(2),
    perf.averageQualityRating.toFixed(2),
    perf.customerSatisfactionScore.toFixed(2),
    perf.materialAccuracy.toFixed(2),
    perf.wastePercentage.toFixed(2),
    perf.reworkCount.toString()
  ]);

  const csvContent = [headers, ...rows]
    .map(row => row.map(field => `"${field}"`).join(','))
    .join('\n');

  const dataBlob = new Blob([csvContent], { type: 'text/csv' });
  const url = URL.createObjectURL(dataBlob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = `performance-report-${report.period.startDate.toISOString().split('T')[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function exportAsPDF(report: PerformanceReport) {
  // This would require a PDF generation library like jsPDF
  // For now, we'll create a simple HTML version that can be printed to PDF
  const htmlContent = `
    <html>
      <head>
        <title>Performance Report</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          table { border-collapse: collapse; width: 100%; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; }
          .summary { background-color: #f9f9f9; padding: 15px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <h1>Performance Report</h1>
        <p>Period: ${report.period.startDate.toLocaleDateString()} - ${report.period.endDate.toLocaleDateString()}</p>
        
        <div class="summary">
          <h2>Summary</h2>
          <p>Total Work Orders: ${report.summary.totalWorkOrders}</p>
          <p>Average Efficiency: ${report.summary.averageEfficiency.toFixed(2)}%</p>
          <p>Average Quality Rating: ${report.summary.averageQualityRating.toFixed(2)}/5</p>
          <p>On-Time Completion Rate: ${report.summary.onTimeCompletionRate.toFixed(2)}%</p>
        </div>
        
        <h2>Technician Performance</h2>
        <table>
          <thead>
            <tr>
              <th>Technician</th>
              <th>Completed</th>
              <th>Efficiency</th>
              <th>Quality Rating</th>
              <th>Customer Satisfaction</th>
            </tr>
          </thead>
          <tbody>
            ${report.data.map(perf => `
              <tr>
                <td>${perf.technicianName}</td>
                <td>${perf.totalCompleted}</td>
                <td>${perf.efficiency.toFixed(2)}%</td>
                <td>${perf.averageQualityRating.toFixed(2)}/5</td>
                <td>${perf.customerSatisfactionScore.toFixed(2)}/5</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </body>
    </html>
  `;

  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.print();
  }
}

export default usePerformanceTracking;