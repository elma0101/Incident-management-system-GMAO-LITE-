import { 
  EquipmentAlert, 
  EquipmentAnomaly, 
  MachineProps, 
  PerformanceMetric,
  AlertAcknowledgment,
  AlertResolution,
  MaintenanceRecord
} from '../types';

export class EquipmentAlertService {
  private static instance: EquipmentAlertService;
  private alerts: Map<string, EquipmentAlert> = new Map();
  private anomalies: Map<string, EquipmentAnomaly> = new Map();
  private performanceMetrics: Map<string, PerformanceMetric[]> = new Map();

  static getInstance(): EquipmentAlertService {
    if (!EquipmentAlertService.instance) {
      EquipmentAlertService.instance = new EquipmentAlertService();
    }
    return EquipmentAlertService.instance;
  }

  // Alert Generation Methods
  generateMaintenanceDueAlert(equipment: MachineProps): EquipmentAlert | null {
    if (!equipment.nextMaintenance) return null;

    const now = new Date();
    const maintenanceDate = new Date(equipment.nextMaintenance);
    const daysUntilMaintenance = Math.ceil((maintenanceDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    let severity: 'info' | 'warning' | 'error' | 'critical' = 'info';
    let title = '';
    let message = '';

    if (daysUntilMaintenance < 0) {
      severity = 'critical';
      title = 'Maintenance Overdue';
      message = `Equipment ${equipment.name} has overdue maintenance (${Math.abs(daysUntilMaintenance)} days overdue)`;
    } else if (daysUntilMaintenance <= 1) {
      severity = 'error';
      title = 'Maintenance Due Today';
      message = `Equipment ${equipment.name} requires maintenance today`;
    } else if (daysUntilMaintenance <= 3) {
      severity = 'warning';
      title = 'Maintenance Due Soon';
      message = `Equipment ${equipment.name} requires maintenance in ${daysUntilMaintenance} days`;
    } else if (daysUntilMaintenance <= 7) {
      severity = 'info';
      title = 'Upcoming Maintenance';
      message = `Equipment ${equipment.name} has maintenance scheduled in ${daysUntilMaintenance} days`;
    } else {
      return null; // No alert needed
    }

    const alert: EquipmentAlert = {
      id: `maint_${equipment.id}_${Date.now()}`,
      equipmentId: equipment.id,
      type: daysUntilMaintenance < 0 ? 'overdue_maintenance' : 'maintenance_due',
      severity,
      title,
      message,
      description: `Next maintenance scheduled for ${maintenanceDate.toLocaleDateString()}`,
      createdAt: now,
      acknowledged: false,
      resolved: false,
      dueDate: maintenanceDate,
      metadata: {
        daysUntilMaintenance,
        maintenanceType: equipment.maintenanceType || 'preventive'
      }
    };

    this.alerts.set(alert.id, alert);
    return alert;
  }

  generateWarrantyExpiringAlert(equipment: MachineProps): EquipmentAlert | null {
    if (!equipment.warrantyExpiry) return null;

    const now = new Date();
    const warrantyDate = new Date(equipment.warrantyExpiry);
    const daysUntilExpiry = Math.ceil((warrantyDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    let severity: 'info' | 'warning' | 'error' | 'critical' = 'info';
    let title = '';
    let message = '';

    if (daysUntilExpiry < 0) {
      severity = 'warning';
      title = 'Warranty Expired';
      message = `Equipment ${equipment.name} warranty expired ${Math.abs(daysUntilExpiry)} days ago`;
    } else if (daysUntilExpiry <= 30) {
      severity = 'warning';
      title = 'Warranty Expiring Soon';
      message = `Equipment ${equipment.name} warranty expires in ${daysUntilExpiry} days`;
    } else if (daysUntilExpiry <= 90) {
      severity = 'info';
      title = 'Warranty Expiring';
      message = `Equipment ${equipment.name} warranty expires in ${daysUntilExpiry} days`;
    } else {
      return null; // No alert needed
    }

    const alert: EquipmentAlert = {
      id: `warranty_${equipment.id}_${Date.now()}`,
      equipmentId: equipment.id,
      type: 'warranty_expiring',
      severity,
      title,
      message,
      description: `Warranty expires on ${warrantyDate.toLocaleDateString()}`,
      createdAt: now,
      acknowledged: false,
      resolved: false,
      dueDate: warrantyDate,
      metadata: {
        daysUntilExpiry,
        warrantyExpiry: warrantyDate.toISOString()
      }
    };

    this.alerts.set(alert.id, alert);
    return alert;
  }

  generatePerformanceDegradationAlert(
    equipment: MachineProps, 
    metric: PerformanceMetric
  ): EquipmentAlert | null {
    if (!metric.threshold || metric.status === 'normal') return null;

    let severity: 'info' | 'warning' | 'error' | 'critical' = 'warning';
    let title = '';
    let message = '';

    switch (metric.status) {
      case 'warning':
        severity = 'warning';
        title = 'Performance Warning';
        message = `Equipment ${equipment.name} ${metric.metricType} is below optimal levels`;
        break;
      case 'critical':
        severity = 'critical';
        title = 'Critical Performance Issue';
        message = `Equipment ${equipment.name} ${metric.metricType} is critically low`;
        break;
    }

    const alert: EquipmentAlert = {
      id: `perf_${equipment.id}_${metric.metricType}_${Date.now()}`,
      equipmentId: equipment.id,
      type: 'performance_degraded',
      severity,
      title,
      message,
      description: `${metric.metricType}: ${metric.value}${metric.unit} (Threshold: ${metric.threshold.min || metric.threshold.max}${metric.unit})`,
      createdAt: new Date(),
      acknowledged: false,
      resolved: false,
      metadata: {
        metricType: metric.metricType,
        currentValue: metric.value,
        threshold: metric.threshold,
        unit: metric.unit
      }
    };

    this.alerts.set(alert.id, alert);
    return alert;
  }

  // Anomaly Detection Methods
  detectAnomalies(equipment: MachineProps, recentMetrics: PerformanceMetric[]): EquipmentAnomaly[] {
    const anomalies: EquipmentAnomaly[] = [];

    // Detect efficiency anomalies
    const efficiencyMetrics = recentMetrics.filter(m => m.metricType === 'efficiency');
    if (efficiencyMetrics.length > 0) {
      const avgEfficiency = efficiencyMetrics.reduce((sum, m) => sum + m.value, 0) / efficiencyMetrics.length;
      if (avgEfficiency < 70) {
        anomalies.push(this.createEfficiencyAnomaly(equipment, avgEfficiency));
      }
    }

    // Detect availability anomalies
    const availabilityMetrics = recentMetrics.filter(m => m.metricType === 'availability');
    if (availabilityMetrics.length > 0) {
      const avgAvailability = availabilityMetrics.reduce((sum, m) => sum + m.value, 0) / availabilityMetrics.length;
      if (avgAvailability < 85) {
        anomalies.push(this.createAvailabilityAnomaly(equipment, avgAvailability));
      }
    }

    // Store detected anomalies
    anomalies.forEach(anomaly => {
      this.anomalies.set(anomaly.id, anomaly);
    });

    return anomalies;
  }

  private createEfficiencyAnomaly(equipment: MachineProps, efficiency: number): EquipmentAnomaly {
    let severity: 'low' | 'medium' | 'high' | 'critical' = 'medium';
    if (efficiency < 50) severity = 'critical';
    else if (efficiency < 60) severity = 'high';
    else if (efficiency < 70) severity = 'medium';

    return {
      id: `eff_anomaly_${equipment.id}_${Date.now()}`,
      equipmentId: equipment.id,
      type: 'efficiency',
      severity,
      description: `Equipment efficiency has dropped to ${efficiency.toFixed(1)}%`,
      detectedAt: new Date(),
      symptoms: [
        'Reduced output quality',
        'Increased cycle times',
        'Higher energy consumption'
      ],
      possibleCauses: [
        'Worn components',
        'Calibration drift',
        'Lubrication issues',
        'Environmental factors'
      ],
      recommendedActions: [
        'Inspect mechanical components',
        'Check calibration settings',
        'Verify lubrication levels',
        'Review maintenance schedule'
      ],
      status: 'active'
    };
  }

  private createAvailabilityAnomaly(equipment: MachineProps, availability: number): EquipmentAnomaly {
    let severity: 'low' | 'medium' | 'high' | 'critical' = 'medium';
    if (availability < 70) severity = 'critical';
    else if (availability < 80) severity = 'high';
    else if (availability < 85) severity = 'medium';

    return {
      id: `avail_anomaly_${equipment.id}_${Date.now()}`,
      equipmentId: equipment.id,
      type: 'performance',
      severity,
      description: `Equipment availability has dropped to ${availability.toFixed(1)}%`,
      detectedAt: new Date(),
      symptoms: [
        'Frequent unplanned stops',
        'Extended downtime periods',
        'Recurring faults'
      ],
      possibleCauses: [
        'Component failures',
        'Inadequate maintenance',
        'Operator errors',
        'Process issues'
      ],
      recommendedActions: [
        'Analyze failure patterns',
        'Review maintenance procedures',
        'Provide operator training',
        'Implement condition monitoring'
      ],
      status: 'active'
    };
  }

  // Alert Management Methods
  acknowledgeAlert(alertId: string, acknowledgment: AlertAcknowledgment): boolean {
    const alert = this.alerts.get(alertId);
    if (!alert) return false;

    alert.acknowledged = true;
    alert.acknowledgedBy = acknowledgment.acknowledgedBy;
    alert.acknowledgedAt = acknowledgment.acknowledgedAt;
    alert.updatedAt = new Date();

    if (acknowledgment.notes) {
      alert.metadata = { ...alert.metadata, acknowledgmentNotes: acknowledgment.notes };
    }

    this.alerts.set(alertId, alert);
    return true;
  }

  resolveAlert(alertId: string, resolution: AlertResolution): boolean {
    const alert = this.alerts.get(alertId);
    if (!alert) return false;

    alert.resolved = true;
    alert.resolvedBy = resolution.resolvedBy;
    alert.resolvedAt = resolution.resolvedAt;
    alert.resolutionNotes = resolution.resolutionNotes;
    alert.updatedAt = new Date();

    alert.metadata = { 
      ...alert.metadata, 
      actionsTaken: resolution.actionsTaken,
      preventiveMeasures: resolution.preventiveMeasures
    };

    this.alerts.set(alertId, alert);
    return true;
  }

  // Query Methods
  getEquipmentAlerts(equipmentId: string): EquipmentAlert[] {
    return Array.from(this.alerts.values())
      .filter(alert => alert.equipmentId === equipmentId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  getActiveAlerts(equipmentId?: string): EquipmentAlert[] {
    let alerts = Array.from(this.alerts.values())
      .filter(alert => !alert.resolved);

    if (equipmentId) {
      alerts = alerts.filter(alert => alert.equipmentId === equipmentId);
    }

    return alerts.sort((a, b) => {
      // Sort by severity first, then by creation date
      const severityOrder = { critical: 4, error: 3, warning: 2, info: 1 };
      const severityDiff = severityOrder[b.severity] - severityOrder[a.severity];
      if (severityDiff !== 0) return severityDiff;
      return b.createdAt.getTime() - a.createdAt.getTime();
    });
  }

  getCriticalAlerts(): EquipmentAlert[] {
    return Array.from(this.alerts.values())
      .filter(alert => alert.severity === 'critical' && !alert.resolved)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  getEquipmentAnomalies(equipmentId: string): EquipmentAnomaly[] {
    return Array.from(this.anomalies.values())
      .filter(anomaly => anomaly.equipmentId === equipmentId)
      .sort((a, b) => b.detectedAt.getTime() - a.detectedAt.getTime());
  }

  getActiveAnomalies(equipmentId?: string): EquipmentAnomaly[] {
    let anomalies = Array.from(this.anomalies.values())
      .filter(anomaly => anomaly.status === 'active');

    if (equipmentId) {
      anomalies = anomalies.filter(anomaly => anomaly.equipmentId === equipmentId);
    }

    return anomalies.sort((a, b) => {
      const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      const severityDiff = severityOrder[b.severity] - severityOrder[a.severity];
      if (severityDiff !== 0) return severityDiff;
      return b.detectedAt.getTime() - a.detectedAt.getTime();
    });
  }

  // Performance Monitoring Methods
  addPerformanceMetric(metric: PerformanceMetric): void {
    const equipmentMetrics = this.performanceMetrics.get(metric.equipmentId) || [];
    equipmentMetrics.push(metric);
    
    // Keep only last 100 metrics per equipment
    if (equipmentMetrics.length > 100) {
      equipmentMetrics.splice(0, equipmentMetrics.length - 100);
    }
    
    this.performanceMetrics.set(metric.equipmentId, equipmentMetrics);
  }

  getPerformanceMetrics(equipmentId: string, metricType?: string): PerformanceMetric[] {
    const metrics = this.performanceMetrics.get(equipmentId) || [];
    
    if (metricType) {
      return metrics.filter(m => m.metricType === metricType);
    }
    
    return metrics;
  }

  // Batch Operations
  generateAllAlerts(equipment: MachineProps[]): EquipmentAlert[] {
    const allAlerts: EquipmentAlert[] = [];

    equipment.forEach(eq => {
      const maintenanceAlert = this.generateMaintenanceDueAlert(eq);
      if (maintenanceAlert) allAlerts.push(maintenanceAlert);

      const warrantyAlert = this.generateWarrantyExpiringAlert(eq);
      if (warrantyAlert) allAlerts.push(warrantyAlert);

      // Check for performance degradation
      const recentMetrics = this.getPerformanceMetrics(eq.id);
      recentMetrics.forEach(metric => {
        const perfAlert = this.generatePerformanceDegradationAlert(eq, metric);
        if (perfAlert) allAlerts.push(perfAlert);
      });
    });

    return allAlerts;
  }

  // Cleanup Methods
  cleanupResolvedAlerts(olderThanDays: number = 30): number {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    let removedCount = 0;
    for (const [id, alert] of this.alerts.entries()) {
      if (alert.resolved && alert.resolvedAt && alert.resolvedAt < cutoffDate) {
        this.alerts.delete(id);
        removedCount++;
      }
    }

    return removedCount;
  }

  // Statistics Methods
  getAlertStatistics(equipmentId?: string): {
    total: number;
    active: number;
    resolved: number;
    bySeverity: Record<string, number>;
    byType: Record<string, number>;
  } {
    let alerts = Array.from(this.alerts.values());
    
    if (equipmentId) {
      alerts = alerts.filter(alert => alert.equipmentId === equipmentId);
    }

    const stats = {
      total: alerts.length,
      active: alerts.filter(a => !a.resolved).length,
      resolved: alerts.filter(a => a.resolved).length,
      bySeverity: {} as Record<string, number>,
      byType: {} as Record<string, number>
    };

    alerts.forEach(alert => {
      stats.bySeverity[alert.severity] = (stats.bySeverity[alert.severity] || 0) + 1;
      stats.byType[alert.type] = (stats.byType[alert.type] || 0) + 1;
    });

    return stats;
  }
}

export const equipmentAlertService = EquipmentAlertService.getInstance();