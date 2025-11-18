import {
  WorkOrder,
  TechnicianPerformance,
  WorkOrderMetrics,
  PerformanceReport,
  PerformanceSummary,
  QualityRating,
  CustomerSatisfaction,
  MaterialUsageAnalysis,
  PerformanceAlert,
  PerformanceTrend,
  DateRange,
  Priority,
  WorkOrderStatus,
  PerformanceFilters,
  PerformerInfo,
  ImprovementArea
} from '../types';

export class PerformanceTrackingService {
  /**
   * Calculate work order metrics for a completed work order
   */
  static calculateWorkOrderMetrics(workOrder: WorkOrder): WorkOrderMetrics {
    const completionTime = workOrder.actualDuration || 0;
    const estimatedTime = workOrder.estimatedDuration;
    const efficiency = estimatedTime > 0 ? (estimatedTime / completionTime) * 100 : 0;
    
    // Calculate material accuracy
    const materialAccuracy = this.calculateMaterialAccuracy(workOrder);
    const wastePercentage = this.calculateWastePercentage(workOrder);
    
    // Check if rework was required (based on notes or status changes)
    const reworkRequired = this.checkReworkRequired(workOrder);
    
    // Check if completed on time
    const completedOnTime = workOrder.completedAt ? 
      workOrder.completedAt <= workOrder.dueDate : false;

    return {
      workOrderId: workOrder.id,
      completionTime,
      estimatedTime,
      efficiency: Math.min(efficiency, 200), // Cap at 200% efficiency
      qualityRating: workOrder.qualityRating,
      customerSatisfaction: workOrder.customerSatisfaction,
      materialAccuracy,
      wastePercentage,
      reworkRequired,
      completedOnTime,
      delayReason: completedOnTime ? undefined : this.extractDelayReason(workOrder)
    };
  }

  /**
   * Calculate technician performance metrics for a given period
   */
  static calculateTechnicianPerformance(
    technicianId: string,
    technicianName: string,
    workOrders: WorkOrder[],
    period: DateRange
  ): TechnicianPerformance {
    const technicianOrders = workOrders.filter(wo => wo.technicianId === technicianId);
    
    // Filter by period
    const periodOrders = technicianOrders.filter(wo => 
      wo.assignedAt >= period.startDate && wo.assignedAt <= period.endDate
    );

    const completedOrders = periodOrders.filter(wo => 
      wo.status === WorkOrderStatus.COMPLETED || wo.status === WorkOrderStatus.VERIFIED
    );

    const inProgressOrders = periodOrders.filter(wo => 
      wo.status === WorkOrderStatus.IN_PROGRESS || wo.status === WorkOrderStatus.PAUSED
    );

    const overdueOrders = periodOrders.filter(wo => 
      wo.dueDate < new Date() && wo.status !== WorkOrderStatus.COMPLETED && wo.status !== WorkOrderStatus.VERIFIED
    );

    // Calculate time metrics
    const totalWorkingHours = this.calculateTotalWorkingHours(completedOrders);
    const averageCompletionTime = completedOrders.length > 0 ? 
      completedOrders.reduce((sum, wo) => sum + (wo.actualDuration || 0), 0) / completedOrders.length : 0;

    // Calculate efficiency (estimated vs actual time)
    const efficiency = this.calculateAverageEfficiency(completedOrders);

    // Calculate quality metrics
    const qualityRatings = completedOrders
      .map(wo => wo.qualityRating)
      .filter(rating => rating !== undefined) as number[];
    
    const averageQualityRating = qualityRatings.length > 0 ? 
      qualityRatings.reduce((sum, rating) => sum + rating, 0) / qualityRatings.length : 0;

    const customerSatisfactionScores = completedOrders
      .map(wo => wo.customerSatisfaction)
      .filter(score => score !== undefined) as number[];
    
    const customerSatisfactionScore = customerSatisfactionScores.length > 0 ? 
      customerSatisfactionScores.reduce((sum, score) => sum + score, 0) / customerSatisfactionScores.length : 0;

    // Calculate rework count
    const reworkCount = completedOrders.filter(wo => 
      this.checkReworkRequired(wo)
    ).length;

    // Calculate material metrics
    const materialAccuracy = this.calculateAverageMaterialAccuracy(completedOrders);
    const wastePercentage = this.calculateAverageWastePercentage(completedOrders);

    return {
      technicianId,
      technicianName,
      period,
      totalAssigned: periodOrders.length,
      totalCompleted: completedOrders.length,
      totalInProgress: inProgressOrders.length,
      totalOverdue: overdueOrders.length,
      averageCompletionTime,
      totalWorkingHours,
      efficiency,
      averageQualityRating,
      reworkCount,
      customerSatisfactionScore,
      materialAccuracy,
      wastePercentage
    };
  }

  /**
   * Generate performance report for multiple technicians
   */
  static generatePerformanceReport(
    workOrders: WorkOrder[],
    period: DateRange,
    reportType: 'technician' | 'team' | 'department' | 'overall' = 'technician',
    filters?: PerformanceFilters
  ): PerformanceReport {
    // Apply filters if provided
    let filteredOrders = workOrders;
    if (filters) {
      filteredOrders = this.applyFilters(workOrders, filters);
    }

    // Get unique technicians
    const technicianIds = [...new Set(filteredOrders.map(wo => wo.technicianId))];
    
    // Calculate performance for each technician
    const performanceData: TechnicianPerformance[] = technicianIds.map(technicianId => {
      const technicianOrders = filteredOrders.filter(wo => wo.technicianId === technicianId);
      const technicianName = technicianOrders[0]?.assignedBy || `Technician ${technicianId}`;
      
      return this.calculateTechnicianPerformance(technicianId, technicianName, filteredOrders, period);
    });

    // Generate summary
    const summary = this.generatePerformanceSummary(performanceData, filteredOrders);

    return {
      id: `report_${Date.now()}`,
      reportType,
      period,
      generatedAt: new Date(),
      generatedBy: 'system', // This should be the current user
      data: performanceData,
      summary,
      filters
    };
  }

  /**
   * Generate performance summary from technician performance data
   */
  private static generatePerformanceSummary(
    performanceData: TechnicianPerformance[],
    workOrders: WorkOrder[]
  ): PerformanceSummary {
    const totalWorkOrders = performanceData.reduce((sum, perf) => sum + perf.totalCompleted, 0);
    
    const averageEfficiency = performanceData.length > 0 ? 
      performanceData.reduce((sum, perf) => sum + perf.efficiency, 0) / performanceData.length : 0;

    const averageQualityRating = performanceData.length > 0 ? 
      performanceData.reduce((sum, perf) => sum + perf.averageQualityRating, 0) / performanceData.length : 0;

    const averageCustomerSatisfaction = performanceData.length > 0 ? 
      performanceData.reduce((sum, perf) => sum + perf.customerSatisfactionScore, 0) / performanceData.length : 0;

    const totalMaterialWaste = performanceData.reduce((sum, perf) => sum + perf.wastePercentage, 0);

    // Calculate on-time completion rate
    const completedOrders = workOrders.filter(wo => 
      wo.status === WorkOrderStatus.COMPLETED || wo.status === WorkOrderStatus.VERIFIED
    );
    const onTimeOrders = completedOrders.filter(wo => 
      wo.completedAt && wo.completedAt <= wo.dueDate
    );
    const onTimeCompletionRate = completedOrders.length > 0 ? 
      (onTimeOrders.length / completedOrders.length) * 100 : 0;

    // Calculate rework rate
    const reworkOrders = completedOrders.filter(wo => this.checkReworkRequired(wo));
    const reworkRate = completedOrders.length > 0 ? 
      (reworkOrders.length / completedOrders.length) * 100 : 0;

    // Identify top performers
    const topPerformers = this.identifyTopPerformers(performanceData);

    // Identify improvement areas
    const improvementAreas = this.identifyImprovementAreas(performanceData);

    return {
      totalWorkOrders,
      averageEfficiency,
      averageQualityRating,
      averageCustomerSatisfaction,
      totalMaterialWaste,
      onTimeCompletionRate,
      reworkRate,
      topPerformers,
      improvementAreas
    };
  }

  /**
   * Calculate material accuracy for a work order
   */
  private static calculateMaterialAccuracy(workOrder: WorkOrder): number {
    if (!workOrder.materialConsumption || workOrder.materialConsumption.length === 0) {
      return 100; // No materials used, assume 100% accuracy
    }

    // This would need to be enhanced with actual material requirements vs consumption
    // For now, we'll use a simplified calculation
    return 95; // Placeholder - would calculate based on estimated vs actual materials
  }

  /**
   * Calculate waste percentage for a work order
   */
  private static calculateWastePercentage(workOrder: WorkOrder): number {
    if (!workOrder.materialConsumption || workOrder.materialConsumption.length === 0) {
      return 0;
    }

    // This would calculate actual waste based on material consumption data
    // For now, we'll use a simplified calculation
    return 5; // Placeholder - would calculate based on actual waste tracking
  }

  /**
   * Check if rework was required for a work order
   */
  private static checkReworkRequired(workOrder: WorkOrder): boolean {
    // Check for rework indicators in notes or status history
    const reworkKeywords = ['rework', 'redo', 'fix', 'correction', 'issue', 'problem'];
    
    if (workOrder.notes) {
      return workOrder.notes.some(note => 
        reworkKeywords.some(keyword => 
          note.content.toLowerCase().includes(keyword)
        )
      );
    }

    return false;
  }

  /**
   * Extract delay reason from work order
   */
  private static extractDelayReason(workOrder: WorkOrder): string | undefined {
    // Look for delay reasons in notes or pause reasons
    if (workOrder.timeTracking) {
      const pauseReasons = workOrder.timeTracking
        .map(session => session.pauseReason)
        .filter(reason => reason !== undefined);
      
      if (pauseReasons.length > 0) {
        return pauseReasons.join(', ');
      }
    }

    return 'Unknown delay reason';
  }

  /**
   * Calculate total working hours for completed orders
   */
  private static calculateTotalWorkingHours(workOrders: WorkOrder[]): number {
    return workOrders.reduce((total, wo) => {
      if (wo.timeTracking && wo.timeTracking.length > 0) {
        const sessionHours = wo.timeTracking.reduce((sum, session) => 
          sum + (session.totalDuration / 60), 0 // Convert minutes to hours
        );
        return total + sessionHours;
      }
      return total + (wo.actualDuration || 0) / 60; // Convert minutes to hours
    }, 0);
  }

  /**
   * Calculate average efficiency for completed orders
   */
  private static calculateAverageEfficiency(workOrders: WorkOrder[]): number {
    if (workOrders.length === 0) return 0;

    const efficiencies = workOrders.map(wo => {
      const estimated = wo.estimatedDuration;
      const actual = wo.actualDuration || estimated;
      return estimated > 0 ? (estimated / actual) * 100 : 0;
    });

    return efficiencies.reduce((sum, eff) => sum + eff, 0) / efficiencies.length;
  }

  /**
   * Calculate average material accuracy for completed orders
   */
  private static calculateAverageMaterialAccuracy(workOrders: WorkOrder[]): number {
    if (workOrders.length === 0) return 100;

    const accuracies = workOrders.map(wo => this.calculateMaterialAccuracy(wo));
    return accuracies.reduce((sum, acc) => sum + acc, 0) / accuracies.length;
  }

  /**
   * Calculate average waste percentage for completed orders
   */
  private static calculateAverageWastePercentage(workOrders: WorkOrder[]): number {
    if (workOrders.length === 0) return 0;

    const wastePercentages = workOrders.map(wo => this.calculateWastePercentage(wo));
    return wastePercentages.reduce((sum, waste) => sum + waste, 0) / wastePercentages.length;
  }

  /**
   * Apply filters to work orders
   */
  private static applyFilters(workOrders: WorkOrder[], filters: PerformanceFilters): WorkOrder[] {
    return workOrders.filter(wo => {
      if (filters.technicianIds && !filters.technicianIds.includes(wo.technicianId)) {
        return false;
      }
      
      if (filters.priorities && !filters.priorities.includes(wo.priority)) {
        return false;
      }
      
      if (filters.workOrderStatuses && !filters.workOrderStatuses.includes(wo.status)) {
        return false;
      }
      
      // Add more filter conditions as needed
      
      return true;
    });
  }

  /**
   * Identify top performers based on various metrics
   */
  private static identifyTopPerformers(performanceData: TechnicianPerformance[]): PerformerInfo[] {
    const topPerformers: PerformerInfo[] = [];

    // Top by efficiency
    const sortedByEfficiency = [...performanceData].sort((a, b) => b.efficiency - a.efficiency);
    if (sortedByEfficiency.length > 0) {
      topPerformers.push({
        technicianId: sortedByEfficiency[0].technicianId,
        technicianName: sortedByEfficiency[0].technicianName,
        score: sortedByEfficiency[0].efficiency,
        metric: 'Efficiency'
      });
    }

    // Top by quality rating
    const sortedByQuality = [...performanceData].sort((a, b) => b.averageQualityRating - a.averageQualityRating);
    if (sortedByQuality.length > 0) {
      topPerformers.push({
        technicianId: sortedByQuality[0].technicianId,
        technicianName: sortedByQuality[0].technicianName,
        score: sortedByQuality[0].averageQualityRating,
        metric: 'Quality Rating'
      });
    }

    // Top by completion rate
    const sortedByCompletion = [...performanceData].sort((a, b) => b.totalCompleted - a.totalCompleted);
    if (sortedByCompletion.length > 0) {
      topPerformers.push({
        technicianId: sortedByCompletion[0].technicianId,
        technicianName: sortedByCompletion[0].technicianName,
        score: sortedByCompletion[0].totalCompleted,
        metric: 'Tasks Completed'
      });
    }

    return topPerformers;
  }

  /**
   * Identify areas needing improvement
   */
  private static identifyImprovementAreas(performanceData: TechnicianPerformance[]): ImprovementArea[] {
    const improvementAreas: ImprovementArea[] = [];

    // Check for low efficiency
    const lowEfficiencyCount = performanceData.filter(perf => perf.efficiency < 80).length;
    if (lowEfficiencyCount > 0) {
      improvementAreas.push({
        area: 'Time Management',
        description: `${lowEfficiencyCount} technicians have efficiency below 80%`,
        impact: 'high',
        recommendation: 'Provide time management training and review work processes'
      });
    }

    // Check for high material waste
    const highWasteCount = performanceData.filter(perf => perf.wastePercentage > 10).length;
    if (highWasteCount > 0) {
      improvementAreas.push({
        area: 'Material Management',
        description: `${highWasteCount} technicians have material waste above 10%`,
        impact: 'medium',
        recommendation: 'Implement better material planning and waste reduction training'
      });
    }

    // Check for high rework rates
    const highReworkCount = performanceData.filter(perf => perf.reworkCount > 2).length;
    if (highReworkCount > 0) {
      improvementAreas.push({
        area: 'Quality Control',
        description: `${highReworkCount} technicians have high rework rates`,
        impact: 'high',
        recommendation: 'Review quality procedures and provide additional training'
      });
    }

    return improvementAreas;
  }

  /**
   * Generate performance alerts based on thresholds
   */
  static generatePerformanceAlerts(
    performanceData: TechnicianPerformance[],
    workOrders: WorkOrder[]
  ): PerformanceAlert[] {
    const alerts: PerformanceAlert[] = [];

    performanceData.forEach(perf => {
      // Efficiency drop alert
      if (perf.efficiency < 70) {
        alerts.push({
          id: `alert_${Date.now()}_${perf.technicianId}_efficiency`,
          type: 'efficiency_drop',
          severity: perf.efficiency < 50 ? 'critical' : 'high',
          technicianId: perf.technicianId,
          message: `${perf.technicianName} efficiency dropped to ${perf.efficiency.toFixed(1)}%`,
          threshold: 70,
          actualValue: perf.efficiency,
          createdAt: new Date(),
          acknowledged: false
        });
      }

      // Material waste alert
      if (perf.wastePercentage > 15) {
        alerts.push({
          id: `alert_${Date.now()}_${perf.technicianId}_waste`,
          type: 'material_waste',
          severity: perf.wastePercentage > 25 ? 'high' : 'medium',
          technicianId: perf.technicianId,
          message: `${perf.technicianName} material waste is ${perf.wastePercentage.toFixed(1)}%`,
          threshold: 15,
          actualValue: perf.wastePercentage,
          createdAt: new Date(),
          acknowledged: false
        });
      }

      // Quality issue alert
      if (perf.averageQualityRating < 3.0 && perf.averageQualityRating > 0) {
        alerts.push({
          id: `alert_${Date.now()}_${perf.technicianId}_quality`,
          type: 'quality_issue',
          severity: perf.averageQualityRating < 2.0 ? 'critical' : 'high',
          technicianId: perf.technicianId,
          message: `${perf.technicianName} quality rating is ${perf.averageQualityRating.toFixed(1)}/5`,
          threshold: 3.0,
          actualValue: perf.averageQualityRating,
          createdAt: new Date(),
          acknowledged: false
        });
      }
    });

    return alerts;
  }

  /**
   * Calculate performance trends over multiple periods
   */
  static calculatePerformanceTrends(
    performanceHistory: TechnicianPerformance[][],
    periods: DateRange[]
  ): PerformanceTrend[] {
    const trends: PerformanceTrend[] = [];

    // Calculate efficiency trend
    const efficiencyValues = performanceHistory.map(periodData => {
      const avgEfficiency = periodData.length > 0 ? 
        periodData.reduce((sum, perf) => sum + perf.efficiency, 0) / periodData.length : 0;
      return avgEfficiency;
    });

    if (efficiencyValues.length >= 2) {
      const changePercentage = ((efficiencyValues[efficiencyValues.length - 1] - efficiencyValues[0]) / efficiencyValues[0]) * 100;
      trends.push({
        metric: 'Efficiency',
        periods,
        values: efficiencyValues,
        trend: changePercentage > 5 ? 'improving' : changePercentage < -5 ? 'declining' : 'stable',
        changePercentage
      });
    }

    // Calculate quality trend
    const qualityValues = performanceHistory.map(periodData => {
      const avgQuality = periodData.length > 0 ? 
        periodData.reduce((sum, perf) => sum + perf.averageQualityRating, 0) / periodData.length : 0;
      return avgQuality;
    });

    if (qualityValues.length >= 2) {
      const changePercentage = ((qualityValues[qualityValues.length - 1] - qualityValues[0]) / qualityValues[0]) * 100;
      trends.push({
        metric: 'Quality Rating',
        periods,
        values: qualityValues,
        trend: changePercentage > 5 ? 'improving' : changePercentage < -5 ? 'declining' : 'stable',
        changePercentage
      });
    }

    return trends;
  }
}