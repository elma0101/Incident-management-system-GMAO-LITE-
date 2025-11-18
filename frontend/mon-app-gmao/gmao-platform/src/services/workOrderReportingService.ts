import { WorkOrder, TechnicianPerformance, MaterialConsumption, TimeSession } from '../types';

export interface WorkOrderReport {
  id: string;
  title: string;
  type: ReportType;
  dateRange: DateRange;
  generatedAt: Date;
  generatedBy: string;
  data: any;
  filters: ReportFilters;
}

export interface DateRange {
  startDate: Date;
  endDate: Date;
}

export interface ReportFilters {
  technicianIds?: string[];
  equipmentIds?: string[];
  priorities?: string[];
  statuses?: string[];
  locations?: string[];
}

export enum ReportType {
  COMPLETION_SUMMARY = 'completion_summary',
  TECHNICIAN_PERFORMANCE = 'technician_performance',
  MATERIAL_USAGE = 'material_usage',
  EFFICIENCY_METRICS = 'efficiency_metrics',
  KPI_DASHBOARD = 'kpi_dashboard',
  COST_ANALYSIS = 'cost_analysis'
}

export interface CompletionReport {
  totalWorkOrders: number;
  completedWorkOrders: number;
  pendingWorkOrders: number;
  overdueWorkOrders: number;
  completionRate: number;
  averageCompletionTime: number;
  completionTrend: TrendData[];
  statusBreakdown: StatusBreakdown[];
  priorityBreakdown: PriorityBreakdown[];
}

export interface TechnicianPerformanceReport {
  technicians: TechnicianPerformance[];
  topPerformers: TechnicianPerformance[];
  averageMetrics: TechnicianPerformance;
  performanceTrends: PerformanceTrend[];
  workloadDistribution: WorkloadData[];
}

export interface MaterialUsageReport {
  totalMaterialCost: number;
  materialConsumption: MaterialConsumptionSummary[];
  costTrends: CostTrendData[];
  wasteAnalysis: WasteAnalysis[];
  inventoryImpact: InventoryImpactData[];
  topMaterials: MaterialUsageSummary[];
}

export interface EfficiencyMetricsReport {
  overallEfficiency: number;
  timeEfficiency: TimeEfficiencyData;
  materialEfficiency: MaterialEfficiencyData;
  qualityMetrics: QualityMetricsData;
  trendAnalysis: EfficiencyTrendData[];
  benchmarkComparison: BenchmarkData[];
}

export interface KPIReport {
  completionRate: KPIMetric;
  averageResponseTime: KPIMetric;
  customerSatisfaction: KPIMetric;
  firstTimeFixRate: KPIMetric;
  materialAccuracy: KPIMetric;
  technicianUtilization: KPIMetric;
  costPerWorkOrder: KPIMetric;
}

// Supporting interfaces
interface TrendData {
  date: Date;
  value: number;
  label: string;
}

interface StatusBreakdown {
  status: string;
  count: number;
  percentage: number;
}

interface PriorityBreakdown {
  priority: string;
  count: number;
  averageCompletionTime: number;
}

interface PerformanceTrend {
  technicianId: string;
  technicianName: string;
  trends: TrendData[];
}

interface WorkloadData {
  technicianId: string;
  technicianName: string;
  assignedCount: number;
  completedCount: number;
  workloadPercentage: number;
}

interface MaterialConsumptionSummary {
  materialId: string;
  materialName: string;
  totalQuantity: number;
  totalCost: number;
  usageCount: number;
  averageCostPerUse: number;
}

interface CostTrendData {
  date: Date;
  totalCost: number;
  materialCost: number;
  laborCost: number;
}

interface WasteAnalysis {
  materialId: string;
  materialName: string;
  plannedQuantity: number;
  actualQuantity: number;
  wastePercentage: number;
  wasteCost: number;
}

interface InventoryImpactData {
  materialId: string;
  materialName: string;
  consumedQuantity: number;
  remainingStock: number;
  reorderPoint: number;
  needsReorder: boolean;
}

interface MaterialUsageSummary {
  materialId: string;
  materialName: string;
  frequency: number;
  totalCost: number;
  efficiency: number;
}

interface TimeEfficiencyData {
  averageEstimatedTime: number;
  averageActualTime: number;
  efficiencyRatio: number;
  onTimeCompletionRate: number;
}

interface MaterialEfficiencyData {
  averageEstimatedCost: number;
  averageActualCost: number;
  costEfficiencyRatio: number;
  materialAccuracyRate: number;
}

interface QualityMetricsData {
  averageQualityRating: number;
  firstTimeFixRate: number;
  reworkRate: number;
  customerSatisfactionScore: number;
}

interface EfficiencyTrendData {
  date: Date;
  timeEfficiency: number;
  materialEfficiency: number;
  qualityScore: number;
}

interface BenchmarkData {
  metric: string;
  currentValue: number;
  benchmarkValue: number;
  variance: number;
  status: 'above' | 'below' | 'on_target';
}

interface KPIMetric {
  value: number;
  target: number;
  variance: number;
  trend: 'up' | 'down' | 'stable';
  status: 'good' | 'warning' | 'critical';
}

class WorkOrderReportingService {
  private baseUrl = '/api/v1/reports';

  async generateCompletionReport(
    dateRange: DateRange,
    filters?: ReportFilters
  ): Promise<CompletionReport> {
    try {
      const response = await fetch(`${this.baseUrl}/completion`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ dateRange, filters }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate completion report');
      }

      return await response.json();
    } catch (error) {
      console.error('Error generating completion report:', error);
      throw error;
    }
  }

  async generateTechnicianPerformanceReport(
    dateRange: DateRange,
    filters?: ReportFilters
  ): Promise<TechnicianPerformanceReport> {
    try {
      const response = await fetch(`${this.baseUrl}/technician-performance`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ dateRange, filters }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate technician performance report');
      }

      return await response.json();
    } catch (error) {
      console.error('Error generating technician performance report:', error);
      throw error;
    }
  }

  async generateMaterialUsageReport(
    dateRange: DateRange,
    filters?: ReportFilters
  ): Promise<MaterialUsageReport> {
    try {
      const response = await fetch(`${this.baseUrl}/material-usage`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ dateRange, filters }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate material usage report');
      }

      return await response.json();
    } catch (error) {
      console.error('Error generating material usage report:', error);
      throw error;
    }
  }

  async generateEfficiencyMetricsReport(
    dateRange: DateRange,
    filters?: ReportFilters
  ): Promise<EfficiencyMetricsReport> {
    try {
      const response = await fetch(`${this.baseUrl}/efficiency-metrics`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ dateRange, filters }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate efficiency metrics report');
      }

      return await response.json();
    } catch (error) {
      console.error('Error generating efficiency metrics report:', error);
      throw error;
    }
  }

  async generateKPIReport(
    dateRange: DateRange,
    filters?: ReportFilters
  ): Promise<KPIReport> {
    try {
      const response = await fetch(`${this.baseUrl}/kpi`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ dateRange, filters }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate KPI report');
      }

      return await response.json();
    } catch (error) {
      console.error('Error generating KPI report:', error);
      throw error;
    }
  }

  async exportReport(
    reportType: ReportType,
    dateRange: DateRange,
    format: 'pdf' | 'excel' | 'csv',
    filters?: ReportFilters
  ): Promise<Blob> {
    try {
      const response = await fetch(`${this.baseUrl}/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reportType,
          dateRange,
          format,
          filters,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to export report');
      }

      return await response.blob();
    } catch (error) {
      console.error('Error exporting report:', error);
      throw error;
    }
  }

  async getReportHistory(): Promise<WorkOrderReport[]> {
    try {
      const response = await fetch(`${this.baseUrl}/history`);

      if (!response.ok) {
        throw new Error('Failed to fetch report history');
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching report history:', error);
      throw error;
    }
  }

  async saveReport(report: Omit<WorkOrderReport, 'id' | 'generatedAt'>): Promise<WorkOrderReport> {
    try {
      const response = await fetch(`${this.baseUrl}/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(report),
      });

      if (!response.ok) {
        throw new Error('Failed to save report');
      }

      return await response.json();
    } catch (error) {
      console.error('Error saving report:', error);
      throw error;
    }
  }

  // Utility methods for data processing
  calculateCompletionRate(completed: number, total: number): number {
    return total > 0 ? (completed / total) * 100 : 0;
  }

  calculateEfficiency(estimated: number, actual: number): number {
    return actual > 0 ? (estimated / actual) * 100 : 0;
  }

  calculateTrend(currentValue: number, previousValue: number): 'up' | 'down' | 'stable' {
    const threshold = 0.05; // 5% threshold for stability
    const change = (currentValue - previousValue) / previousValue;
    
    if (Math.abs(change) < threshold) return 'stable';
    return change > 0 ? 'up' : 'down';
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  }

  formatPercentage(value: number): string {
    return `${value.toFixed(1)}%`;
  }

  formatDuration(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  }
}

export const workOrderReportingService = new WorkOrderReportingService();