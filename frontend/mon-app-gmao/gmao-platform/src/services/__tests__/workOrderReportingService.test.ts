import { workOrderReportingService, ReportType } from '../workOrderReportingService';

// Mock fetch globally
global.fetch = jest.fn();
const mockFetch = fetch as jest.MockedFunction<typeof fetch>;

describe('WorkOrderReportingService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateCompletionReport', () => {
    it('should generate completion report successfully', async () => {
      const mockReport = {
        totalWorkOrders: 100,
        completedWorkOrders: 85,
        pendingWorkOrders: 10,
        overdueWorkOrders: 5,
        completionRate: 85,
        averageCompletionTime: 4.2,
        completionTrend: [],
        statusBreakdown: [],
        priorityBreakdown: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockReport,
      } as Response);

      const dateRange = {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
      };

      const result = await workOrderReportingService.generateCompletionReport(dateRange);

      expect(mockFetch).toHaveBeenCalledWith('/api/v1/reports/completion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ dateRange, filters: undefined }),
      });

      expect(result).toEqual(mockReport);
    });

    it('should handle API errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
      } as Response);

      const dateRange = {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
      };

      await expect(
        workOrderReportingService.generateCompletionReport(dateRange)
      ).rejects.toThrow('Failed to generate completion report');
    });

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const dateRange = {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
      };

      await expect(
        workOrderReportingService.generateCompletionReport(dateRange)
      ).rejects.toThrow('Network error');
    });
  });

  describe('generateTechnicianPerformanceReport', () => {
    it('should generate technician performance report successfully', async () => {
      const mockReport = {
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

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockReport,
      } as Response);

      const dateRange = {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
      };

      const result = await workOrderReportingService.generateTechnicianPerformanceReport(dateRange);

      expect(mockFetch).toHaveBeenCalledWith('/api/v1/reports/technician-performance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ dateRange, filters: undefined }),
      });

      expect(result).toEqual(mockReport);
    });
  });

  describe('generateMaterialUsageReport', () => {
    it('should generate material usage report successfully', async () => {
      const mockReport = {
        totalMaterialCost: 15000,
        materialConsumption: [],
        costTrends: [],
        wasteAnalysis: [],
        inventoryImpact: [],
        topMaterials: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockReport,
      } as Response);

      const dateRange = {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
      };

      const result = await workOrderReportingService.generateMaterialUsageReport(dateRange);

      expect(result).toEqual(mockReport);
    });
  });

  describe('generateEfficiencyMetricsReport', () => {
    it('should generate efficiency metrics report successfully', async () => {
      const mockReport = {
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
        trendAnalysis: [],
        benchmarkComparison: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockReport,
      } as Response);

      const dateRange = {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
      };

      const result = await workOrderReportingService.generateEfficiencyMetricsReport(dateRange);

      expect(result).toEqual(mockReport);
    });
  });

  describe('generateKPIReport', () => {
    it('should generate KPI report successfully', async () => {
      const mockReport = {
        completionRate: { value: 85.5, target: 90, variance: -4.5, trend: 'down' as const, status: 'warning' as const },
        averageResponseTime: { value: 120, target: 90, variance: 33.3, trend: 'up' as const, status: 'critical' as const },
        customerSatisfaction: { value: 4.2, target: 4.5, variance: -6.7, trend: 'stable' as const, status: 'warning' as const },
        firstTimeFixRate: { value: 78, target: 85, variance: -8.2, trend: 'down' as const, status: 'warning' as const },
        materialAccuracy: { value: 92, target: 95, variance: -3.2, trend: 'stable' as const, status: 'good' as const },
        technicianUtilization: { value: 88, target: 85, variance: 3.5, trend: 'up' as const, status: 'good' as const },
        costPerWorkOrder: { value: 450, target: 400, variance: 12.5, trend: 'up' as const, status: 'warning' as const },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockReport,
      } as Response);

      const dateRange = {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
      };

      const result = await workOrderReportingService.generateKPIReport(dateRange);

      expect(result).toEqual(mockReport);
    });
  });

  describe('exportReport', () => {
    it('should export report as PDF successfully', async () => {
      const mockBlob = new Blob(['test pdf content'], { type: 'application/pdf' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        blob: async () => mockBlob,
      } as Response);

      const dateRange = {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
      };

      const result = await workOrderReportingService.exportReport(
        ReportType.COMPLETION_SUMMARY,
        dateRange,
        'pdf'
      );

      expect(mockFetch).toHaveBeenCalledWith('/api/v1/reports/export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reportType: ReportType.COMPLETION_SUMMARY,
          dateRange,
          format: 'pdf',
          filters: undefined,
        }),
      });

      expect(result).toEqual(mockBlob);
    });

    it('should export report as Excel successfully', async () => {
      const mockBlob = new Blob(['test excel content'], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        blob: async () => mockBlob,
      } as Response);

      const dateRange = {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
      };

      const result = await workOrderReportingService.exportReport(
        ReportType.TECHNICIAN_PERFORMANCE,
        dateRange,
        'excel'
      );

      expect(result).toEqual(mockBlob);
    });

    it('should handle export errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
      } as Response);

      const dateRange = {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
      };

      await expect(
        workOrderReportingService.exportReport(
          ReportType.COMPLETION_SUMMARY,
          dateRange,
          'pdf'
        )
      ).rejects.toThrow('Failed to export report');
    });
  });

  describe('getReportHistory', () => {
    it('should fetch report history successfully', async () => {
      const mockHistory = [
        {
          id: '1',
          title: 'Completion Report',
          type: ReportType.COMPLETION_SUMMARY,
          dateRange: {
            startDate: new Date('2024-01-01'),
            endDate: new Date('2024-01-31'),
          },
          generatedAt: new Date('2024-02-01'),
          generatedBy: 'user1',
          data: {},
          filters: {},
        },
      ];

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockHistory,
      } as Response);

      const result = await workOrderReportingService.getReportHistory();

      expect(mockFetch).toHaveBeenCalledWith('/api/v1/reports/history');
      expect(result).toEqual(mockHistory);
    });
  });

  describe('saveReport', () => {
    it('should save report successfully', async () => {
      const reportToSave = {
        title: 'Test Report',
        type: ReportType.COMPLETION_SUMMARY,
        dateRange: {
          startDate: new Date('2024-01-01'),
          endDate: new Date('2024-01-31'),
        },
        generatedBy: 'user1',
        data: {},
        filters: {},
      };

      const savedReport = {
        ...reportToSave,
        id: '1',
        generatedAt: new Date('2024-02-01'),
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => savedReport,
      } as Response);

      const result = await workOrderReportingService.saveReport(reportToSave);

      expect(mockFetch).toHaveBeenCalledWith('/api/v1/reports/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(reportToSave),
      });

      expect(result).toEqual(savedReport);
    });
  });

  describe('utility methods', () => {
    it('should calculate completion rate correctly', () => {
      expect(workOrderReportingService.calculateCompletionRate(85, 100)).toBe(85);
      expect(workOrderReportingService.calculateCompletionRate(0, 100)).toBe(0);
      expect(workOrderReportingService.calculateCompletionRate(50, 0)).toBe(0);
    });

    it('should calculate efficiency correctly', () => {
      expect(workOrderReportingService.calculateEfficiency(240, 260)).toBeCloseTo(92.31, 2);
      expect(workOrderReportingService.calculateEfficiency(100, 0)).toBe(0);
    });

    it('should calculate trend correctly', () => {
      expect(workOrderReportingService.calculateTrend(110, 100)).toBe('up');
      expect(workOrderReportingService.calculateTrend(90, 100)).toBe('down');
      expect(workOrderReportingService.calculateTrend(102, 100)).toBe('stable'); // Within 5% threshold
    });

    it('should format currency correctly', () => {
      expect(workOrderReportingService.formatCurrency(1234.56)).toBe('$1,234.56');
      expect(workOrderReportingService.formatCurrency(0)).toBe('$0.00');
    });

    it('should format percentage correctly', () => {
      expect(workOrderReportingService.formatPercentage(85.678)).toBe('85.7%');
      expect(workOrderReportingService.formatPercentage(0)).toBe('0.0%');
    });

    it('should format duration correctly', () => {
      expect(workOrderReportingService.formatDuration(125)).toBe('2h 5m');
      expect(workOrderReportingService.formatDuration(60)).toBe('1h 0m');
      expect(workOrderReportingService.formatDuration(45)).toBe('0h 45m');
    });
  });

  describe('error handling', () => {
    it('should handle network errors gracefully', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const dateRange = {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
      };

      await expect(
        workOrderReportingService.generateCompletionReport(dateRange)
      ).rejects.toThrow('Network error');
    });

    it('should handle invalid JSON responses', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => {
          throw new Error('Invalid JSON');
        },
      } as Response);

      const dateRange = {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
      };

      await expect(
        workOrderReportingService.generateCompletionReport(dateRange)
      ).rejects.toThrow('Invalid JSON');
    });
  });

  describe('filters', () => {
    it('should include filters in API calls', async () => {
      const mockReport = {
        totalWorkOrders: 50,
        completedWorkOrders: 40,
        pendingWorkOrders: 8,
        overdueWorkOrders: 2,
        completionRate: 80,
        averageCompletionTime: 4.5,
        completionTrend: [],
        statusBreakdown: [],
        priorityBreakdown: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockReport,
      } as Response);

      const dateRange = {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
      };

      const filters = {
        technicianIds: ['tech1', 'tech2'],
        priorities: ['high', 'medium'],
        statuses: ['completed'],
      };

      await workOrderReportingService.generateCompletionReport(dateRange, filters);

      expect(mockFetch).toHaveBeenCalledWith('/api/v1/reports/completion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ dateRange, filters }),
      });
    });
  });
});