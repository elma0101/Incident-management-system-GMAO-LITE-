import { MaintenanceRecord, EquipmentAlert, MachineProps } from '../types';

export interface PerformanceMetrics {
  mtbf: number; // Mean Time Between Failures (hours)
  mttr: number; // Mean Time To Repair (hours)
  availabilityRate: number; // Percentage (0-100)
  performanceScore: number; // Overall score (0-100)
  efficiency: number; // Equipment efficiency (0-100)
  totalDowntime: number; // Total downtime in hours
  failureCount: number; // Number of failures in period
  maintenanceCount: number; // Number of maintenance activities
}

export interface PerformanceTrend {
  date: Date;
  mtbf: number;
  mttr: number;
  availabilityRate: number;
  performanceScore: number;
}

export interface PerformanceAlert {
  id: string;
  equipmentId: string;
  type: 'mtbf_degraded' | 'mttr_increased' | 'availability_low' | 'performance_poor';
  severity: 'warning' | 'critical';
  message: string;
  threshold: number;
  currentValue: number;
  createdAt: Date;
}

export class EquipmentPerformanceService {
  /**
   * Calculate MTBF (Mean Time Between Failures)
   * MTBF = Total Operating Time / Number of Failures
   */
  static calculateMTBF(
    maintenanceRecords: MaintenanceRecord[],
    totalOperatingHours: number,
    periodStart: Date,
    periodEnd: Date
  ): number {
    const failures = maintenanceRecords.filter(
      record => 
        record.type === 'corrective' && 
        record.date >= periodStart && 
        record.date <= periodEnd
    );

    if (failures.length === 0) {
      return totalOperatingHours; // No failures in period
    }

    return totalOperatingHours / failures.length;
  }

  /**
   * Calculate MTTR (Mean Time To Repair)
   * MTTR = Total Repair Time / Number of Repairs
   */
  static calculateMTTR(
    maintenanceRecords: MaintenanceRecord[],
    periodStart: Date,
    periodEnd: Date
  ): number {
    const repairs = maintenanceRecords.filter(
      record => 
        (record.type === 'corrective' || record.type === 'emergency') &&
        record.date >= periodStart && 
        record.date <= periodEnd
    );

    if (repairs.length === 0) {
      return 0;
    }

    const totalRepairTime = repairs.reduce((sum, repair) => sum + repair.duration, 0);
    return totalRepairTime / repairs.length;
  }

  /**
   * Calculate Availability Rate
   * Availability = (Total Time - Downtime) / Total Time * 100
   */
  static calculateAvailabilityRate(
    totalHours: number,
    downtimeHours: number
  ): number {
    if (totalHours === 0) return 0;
    return Math.max(0, ((totalHours - downtimeHours) / totalHours) * 100);
  }

  /**
   * Calculate overall performance score based on multiple factors
   */
  static calculatePerformanceScore(
    availabilityRate: number,
    mtbf: number,
    mttr: number,
    targetMTBF: number = 720, // 30 days default
    targetMTTR: number = 4 // 4 hours default
  ): number {
    // Availability weight: 40%
    const availabilityScore = Math.min(100, availabilityRate);
    
    // MTBF weight: 35% (higher is better)
    const mtbfScore = Math.min(100, (mtbf / targetMTBF) * 100);
    
    // MTTR weight: 25% (lower is better)
    const mttrScore = Math.max(0, 100 - ((mttr / targetMTTR) * 100));
    
    return Math.round(
      (availabilityScore * 0.4) + 
      (mtbfScore * 0.35) + 
      (mttrScore * 0.25)
    );
  }

  /**
   * Calculate comprehensive performance metrics for equipment
   */
  static calculatePerformanceMetrics(
    equipment: MachineProps,
    maintenanceRecords: MaintenanceRecord[],
    periodStart: Date,
    periodEnd: Date,
    totalOperatingHours: number = 720 // Default 30 days
  ): PerformanceMetrics {
    const periodRecords = maintenanceRecords.filter(
      record => record.date >= periodStart && record.date <= periodEnd
    );

    const failures = periodRecords.filter(record => record.type === 'corrective');
    const repairs = periodRecords.filter(
      record => record.type === 'corrective' || record.type === 'emergency'
    );

    const totalDowntime = periodRecords.reduce((sum, record) => sum + record.duration, 0);
    
    const mtbf = this.calculateMTBF(maintenanceRecords, totalOperatingHours, periodStart, periodEnd);
    const mttr = this.calculateMTTR(maintenanceRecords, periodStart, periodEnd);
    const availabilityRate = this.calculateAvailabilityRate(totalOperatingHours, totalDowntime);
    const performanceScore = this.calculatePerformanceScore(availabilityRate, mtbf, mttr);

    return {
      mtbf,
      mttr,
      availabilityRate,
      performanceScore,
      efficiency: equipment.efficiency || 0,
      totalDowntime,
      failureCount: failures.length,
      maintenanceCount: periodRecords.length
    };
  }

  /**
   * Generate performance trend data over time
   */
  static generatePerformanceTrend(
    equipment: MachineProps,
    maintenanceRecords: MaintenanceRecord[],
    startDate: Date,
    endDate: Date,
    intervalDays: number = 7
  ): PerformanceTrend[] {
    const trends: PerformanceTrend[] = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      const periodEnd = new Date(currentDate);
      periodEnd.setDate(periodEnd.getDate() + intervalDays);
      
      const metrics = this.calculatePerformanceMetrics(
        equipment,
        maintenanceRecords,
        new Date(currentDate),
        periodEnd,
        intervalDays * 24 // Convert days to hours
      );

      trends.push({
        date: new Date(currentDate),
        mtbf: metrics.mtbf,
        mttr: metrics.mttr,
        availabilityRate: metrics.availabilityRate,
        performanceScore: metrics.performanceScore
      });

      currentDate.setDate(currentDate.getDate() + intervalDays);
    }

    return trends;
  }

  /**
   * Check for performance degradation and generate alerts
   */
  static checkPerformanceAlerts(
    equipmentId: string,
    currentMetrics: PerformanceMetrics,
    previousMetrics?: PerformanceMetrics,
    thresholds: {
      minAvailability: number;
      minMTBF: number;
      maxMTTR: number;
      minPerformanceScore: number;
    } = {
      minAvailability: 85,
      minMTBF: 168, // 1 week
      maxMTTR: 8, // 8 hours
      minPerformanceScore: 70
    }
  ): PerformanceAlert[] {
    const alerts: PerformanceAlert[] = [];

    // Check availability rate
    if (currentMetrics.availabilityRate < thresholds.minAvailability) {
      alerts.push({
        id: `${equipmentId}-availability-${Date.now()}`,
        equipmentId,
        type: 'availability_low',
        severity: currentMetrics.availabilityRate < 70 ? 'critical' : 'warning',
        message: `Equipment availability is ${currentMetrics.availabilityRate.toFixed(1)}%, below threshold of ${thresholds.minAvailability}%`,
        threshold: thresholds.minAvailability,
        currentValue: currentMetrics.availabilityRate,
        createdAt: new Date()
      });
    }

    // Check MTBF degradation
    if (currentMetrics.mtbf < thresholds.minMTBF) {
      alerts.push({
        id: `${equipmentId}-mtbf-${Date.now()}`,
        equipmentId,
        type: 'mtbf_degraded',
        severity: currentMetrics.mtbf < thresholds.minMTBF * 0.5 ? 'critical' : 'warning',
        message: `MTBF is ${currentMetrics.mtbf.toFixed(1)} hours, below threshold of ${thresholds.minMTBF} hours`,
        threshold: thresholds.minMTBF,
        currentValue: currentMetrics.mtbf,
        createdAt: new Date()
      });
    }

    // Check MTTR increase
    if (currentMetrics.mttr > thresholds.maxMTTR) {
      alerts.push({
        id: `${equipmentId}-mttr-${Date.now()}`,
        equipmentId,
        type: 'mttr_increased',
        severity: currentMetrics.mttr > thresholds.maxMTTR * 2 ? 'critical' : 'warning',
        message: `MTTR is ${currentMetrics.mttr.toFixed(1)} hours, above threshold of ${thresholds.maxMTTR} hours`,
        threshold: thresholds.maxMTTR,
        currentValue: currentMetrics.mttr,
        createdAt: new Date()
      });
    }

    // Check overall performance score
    if (currentMetrics.performanceScore < thresholds.minPerformanceScore) {
      alerts.push({
        id: `${equipmentId}-performance-${Date.now()}`,
        equipmentId,
        type: 'performance_poor',
        severity: currentMetrics.performanceScore < 50 ? 'critical' : 'warning',
        message: `Performance score is ${currentMetrics.performanceScore}%, below threshold of ${thresholds.minPerformanceScore}%`,
        threshold: thresholds.minPerformanceScore,
        currentValue: currentMetrics.performanceScore,
        createdAt: new Date()
      });
    }

    return alerts;
  }

  /**
   * Calculate efficiency trend based on performance metrics
   */
  static calculateEfficiencyTrend(
    performanceTrends: PerformanceTrend[]
  ): { trend: 'improving' | 'declining' | 'stable'; changeRate: number } {
    if (performanceTrends.length < 2) {
      return { trend: 'stable', changeRate: 0 };
    }

    const recent = performanceTrends.slice(-3); // Last 3 periods
    const older = performanceTrends.slice(0, 3); // First 3 periods

    const recentAvg = recent.reduce((sum, t) => sum + t.performanceScore, 0) / recent.length;
    const olderAvg = older.reduce((sum, t) => sum + t.performanceScore, 0) / older.length;

    const changeRate = ((recentAvg - olderAvg) / olderAvg) * 100;

    if (Math.abs(changeRate) < 5) {
      return { trend: 'stable', changeRate };
    }

    return {
      trend: changeRate > 0 ? 'improving' : 'declining',
      changeRate: Math.abs(changeRate)
    };
  }
}