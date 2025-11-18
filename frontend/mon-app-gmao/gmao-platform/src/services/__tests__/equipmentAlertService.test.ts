import { equipmentAlertService } from '../equipmentAlertService';
import { MachineProps, PerformanceMetric, EquipmentStatus, Priority } from '../../types';

describe('EquipmentAlertService', () => {
  const mockEquipment: MachineProps = {
    id: 'test-equipment-1',
    name: 'Test Equipment',
    code: 'TEST-001',
    type: 'Machine',
    location: 'Factory A',
    status: EquipmentStatus.OPERATIONAL,
    priority: Priority.STANDARD,
    downtime: 0,
    maintenanceTasks: 0,
    nextMaintenance: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
    warrantyExpiry: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
  };

  beforeEach(() => {
    // Clear any existing alerts and metrics
    jest.clearAllMocks();
  });

  describe('generateMaintenanceDueAlert', () => {
    it('should generate critical alert for overdue maintenance', () => {
      const overdueEquipment = {
        ...mockEquipment,
        nextMaintenance: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) // 5 days ago
      };

      const alert = equipmentAlertService.generateMaintenanceDueAlert(overdueEquipment);

      expect(alert).toBeTruthy();
      expect(alert?.severity).toBe('critical');
      expect(alert?.type).toBe('overdue_maintenance');
      expect(alert?.title).toBe('Maintenance Overdue');
      expect(alert?.message).toContain('5 days overdue');
    });

    it('should generate error alert for maintenance due today', () => {
      const todayEquipment = {
        ...mockEquipment,
        nextMaintenance: new Date() // Today
      };

      const alert = equipmentAlertService.generateMaintenanceDueAlert(todayEquipment);

      expect(alert).toBeTruthy();
      expect(alert?.severity).toBe('error');
      expect(alert?.type).toBe('maintenance_due');
      expect(alert?.title).toBe('Maintenance Due Today');
    });

    it('should generate warning alert for maintenance due soon', () => {
      const soonEquipment = {
        ...mockEquipment,
        nextMaintenance: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000) // 2 days from now
      };

      const alert = equipmentAlertService.generateMaintenanceDueAlert(soonEquipment);

      expect(alert).toBeTruthy();
      expect(alert?.severity).toBe('warning');
      expect(alert?.type).toBe('maintenance_due');
      expect(alert?.title).toBe('Maintenance Due Soon');
    });

    it('should return null for equipment without maintenance date', () => {
      const noMaintenanceEquipment = {
        ...mockEquipment,
        nextMaintenance: undefined
      };

      const alert = equipmentAlertService.generateMaintenanceDueAlert(noMaintenanceEquipment);

      expect(alert).toBeNull();
    });

    it('should return null for maintenance far in the future', () => {
      const futureEquipment = {
        ...mockEquipment,
        nextMaintenance: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
      };

      const alert = equipmentAlertService.generateMaintenanceDueAlert(futureEquipment);

      expect(alert).toBeNull();
    });
  });

  describe('generateWarrantyExpiringAlert', () => {
    it('should generate warning alert for expired warranty', () => {
      const expiredEquipment = {
        ...mockEquipment,
        warrantyExpiry: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000) // 10 days ago
      };

      const alert = equipmentAlertService.generateWarrantyExpiringAlert(expiredEquipment);

      expect(alert).toBeTruthy();
      expect(alert?.severity).toBe('warning');
      expect(alert?.type).toBe('warranty_expiring');
      expect(alert?.title).toBe('Warranty Expired');
      expect(alert?.message).toContain('10 days ago');
    });

    it('should generate warning alert for warranty expiring soon', () => {
      const expiringEquipment = {
        ...mockEquipment,
        warrantyExpiry: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000) // 15 days from now
      };

      const alert = equipmentAlertService.generateWarrantyExpiringAlert(expiringEquipment);

      expect(alert).toBeTruthy();
      expect(alert?.severity).toBe('warning');
      expect(alert?.type).toBe('warranty_expiring');
      expect(alert?.title).toBe('Warranty Expiring Soon');
    });

    it('should return null for equipment without warranty date', () => {
      const noWarrantyEquipment = {
        ...mockEquipment,
        warrantyExpiry: undefined
      };

      const alert = equipmentAlertService.generateWarrantyExpiringAlert(noWarrantyEquipment);

      expect(alert).toBeNull();
    });
  });

  describe('generatePerformanceDegradationAlert', () => {
    it('should generate critical alert for critical performance metric', () => {
      const criticalMetric: PerformanceMetric = {
        id: 'metric-1',
        equipmentId: mockEquipment.id,
        metricType: 'efficiency',
        value: 45,
        unit: '%',
        timestamp: new Date(),
        threshold: { min: 80, target: 90 },
        status: 'critical'
      };

      const alert = equipmentAlertService.generatePerformanceDegradationAlert(mockEquipment, criticalMetric);

      expect(alert).toBeTruthy();
      expect(alert?.severity).toBe('critical');
      expect(alert?.type).toBe('performance_degraded');
      expect(alert?.title).toBe('Critical Performance Issue');
    });

    it('should generate warning alert for warning performance metric', () => {
      const warningMetric: PerformanceMetric = {
        id: 'metric-2',
        equipmentId: mockEquipment.id,
        metricType: 'availability',
        value: 75,
        unit: '%',
        timestamp: new Date(),
        threshold: { min: 90, target: 95 },
        status: 'warning'
      };

      const alert = equipmentAlertService.generatePerformanceDegradationAlert(mockEquipment, warningMetric);

      expect(alert).toBeTruthy();
      expect(alert?.severity).toBe('warning');
      expect(alert?.type).toBe('performance_degraded');
      expect(alert?.title).toBe('Performance Warning');
    });

    it('should return null for normal performance metric', () => {
      const normalMetric: PerformanceMetric = {
        id: 'metric-3',
        equipmentId: mockEquipment.id,
        metricType: 'efficiency',
        value: 95,
        unit: '%',
        timestamp: new Date(),
        threshold: { min: 80, target: 90 },
        status: 'normal'
      };

      const alert = equipmentAlertService.generatePerformanceDegradationAlert(mockEquipment, normalMetric);

      expect(alert).toBeNull();
    });
  });

  describe('detectAnomalies', () => {
    it('should detect efficiency anomaly when efficiency is low', () => {
      const lowEfficiencyMetrics: PerformanceMetric[] = [
        {
          id: 'eff-1',
          equipmentId: mockEquipment.id,
          metricType: 'efficiency',
          value: 65,
          unit: '%',
          timestamp: new Date(),
          status: 'warning'
        },
        {
          id: 'eff-2',
          equipmentId: mockEquipment.id,
          metricType: 'efficiency',
          value: 68,
          unit: '%',
          timestamp: new Date(),
          status: 'warning'
        }
      ];

      const anomalies = equipmentAlertService.detectAnomalies(mockEquipment, lowEfficiencyMetrics);

      expect(anomalies).toHaveLength(1);
      expect(anomalies[0].type).toBe('efficiency');
      expect(anomalies[0].severity).toBe('medium');
      expect(anomalies[0].status).toBe('active');
    });

    it('should detect availability anomaly when availability is low', () => {
      const lowAvailabilityMetrics: PerformanceMetric[] = [
        {
          id: 'avail-1',
          equipmentId: mockEquipment.id,
          metricType: 'availability',
          value: 80,
          unit: '%',
          timestamp: new Date(),
          status: 'warning'
        }
      ];

      const anomalies = equipmentAlertService.detectAnomalies(mockEquipment, lowAvailabilityMetrics);

      expect(anomalies).toHaveLength(1);
      expect(anomalies[0].type).toBe('performance');
      expect(anomalies[0].severity).toBe('medium');
    });

    it('should return empty array for good performance metrics', () => {
      const goodMetrics: PerformanceMetric[] = [
        {
          id: 'good-1',
          equipmentId: mockEquipment.id,
          metricType: 'efficiency',
          value: 90,
          unit: '%',
          timestamp: new Date(),
          status: 'normal'
        }
      ];

      const anomalies = equipmentAlertService.detectAnomalies(mockEquipment, goodMetrics);

      expect(anomalies).toHaveLength(0);
    });
  });

  describe('acknowledgeAlert', () => {
    it('should acknowledge an alert successfully', () => {
      // First generate an alert
      const alert = equipmentAlertService.generateMaintenanceDueAlert({
        ...mockEquipment,
        nextMaintenance: new Date()
      });

      expect(alert).toBeTruthy();

      if (alert) {
        const acknowledgment = {
          alertId: alert.id,
          acknowledgedBy: 'test-user',
          acknowledgedAt: new Date(),
          notes: 'Test acknowledgment'
        };

        const success = equipmentAlertService.acknowledgeAlert(alert.id, acknowledgment);

        expect(success).toBe(true);

        const updatedAlert = equipmentAlertService.getEquipmentAlerts(mockEquipment.id)
          .find(a => a.id === alert.id);

        expect(updatedAlert?.acknowledged).toBe(true);
        expect(updatedAlert?.acknowledgedBy).toBe('test-user');
      }
    });

    it('should return false for non-existent alert', () => {
      const acknowledgment = {
        alertId: 'non-existent',
        acknowledgedBy: 'test-user',
        acknowledgedAt: new Date()
      };

      const success = equipmentAlertService.acknowledgeAlert('non-existent', acknowledgment);

      expect(success).toBe(false);
    });
  });

  describe('resolveAlert', () => {
    it('should resolve an alert successfully', () => {
      // First generate and acknowledge an alert
      const alert = equipmentAlertService.generateMaintenanceDueAlert({
        ...mockEquipment,
        nextMaintenance: new Date()
      });

      expect(alert).toBeTruthy();

      if (alert) {
        const resolution = {
          alertId: alert.id,
          resolvedBy: 'test-user',
          resolvedAt: new Date(),
          resolutionNotes: 'Maintenance completed',
          actionsTaken: ['Performed maintenance', 'Updated schedule']
        };

        const success = equipmentAlertService.resolveAlert(alert.id, resolution);

        expect(success).toBe(true);

        const updatedAlert = equipmentAlertService.getEquipmentAlerts(mockEquipment.id)
          .find(a => a.id === alert.id);

        expect(updatedAlert?.resolved).toBe(true);
        expect(updatedAlert?.resolvedBy).toBe('test-user');
        expect(updatedAlert?.resolutionNotes).toBe('Maintenance completed');
      }
    });
  });

  describe('getActiveAlerts', () => {
    it('should return only unresolved alerts', () => {
      // Generate some alerts
      equipmentAlertService.generateMaintenanceDueAlert({
        ...mockEquipment,
        nextMaintenance: new Date()
      });

      equipmentAlertService.generateWarrantyExpiringAlert({
        ...mockEquipment,
        warrantyExpiry: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000)
      });

      const activeAlerts = equipmentAlertService.getActiveAlerts(mockEquipment.id);

      expect(activeAlerts.length).toBeGreaterThan(0);
      activeAlerts.forEach(alert => {
        expect(alert.resolved).toBe(false);
      });
    });
  });

  describe('getCriticalAlerts', () => {
    it('should return only critical unresolved alerts', () => {
      // Generate a critical alert
      equipmentAlertService.generateMaintenanceDueAlert({
        ...mockEquipment,
        nextMaintenance: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) // Overdue
      });

      const criticalAlerts = equipmentAlertService.getCriticalAlerts();

      expect(criticalAlerts.length).toBeGreaterThan(0);
      criticalAlerts.forEach(alert => {
        expect(alert.severity).toBe('critical');
        expect(alert.resolved).toBe(false);
      });
    });
  });

  describe('getAlertStatistics', () => {
    it('should return correct statistics', () => {
      // Generate various alerts
      equipmentAlertService.generateMaintenanceDueAlert({
        ...mockEquipment,
        nextMaintenance: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) // Critical
      });

      equipmentAlertService.generateWarrantyExpiringAlert({
        ...mockEquipment,
        warrantyExpiry: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000) // Warning
      });

      const stats = equipmentAlertService.getAlertStatistics(mockEquipment.id);

      expect(stats.total).toBeGreaterThan(0);
      expect(stats.bySeverity).toBeDefined();
      expect(stats.byType).toBeDefined();
      expect(typeof stats.active).toBe('number');
      expect(typeof stats.resolved).toBe('number');
    });
  });

  describe('addPerformanceMetric', () => {
    it('should add performance metric successfully', () => {
      const metric: PerformanceMetric = {
        id: 'test-metric',
        equipmentId: mockEquipment.id,
        metricType: 'efficiency',
        value: 85,
        unit: '%',
        timestamp: new Date(),
        status: 'normal'
      };

      equipmentAlertService.addPerformanceMetric(metric);

      const metrics = equipmentAlertService.getPerformanceMetrics(mockEquipment.id, 'efficiency');

      expect(metrics).toContain(metric);
    });

    it('should limit metrics to 100 per equipment', () => {
      // Add 105 metrics
      for (let i = 0; i < 105; i++) {
        const metric: PerformanceMetric = {
          id: `metric-${i}`,
          equipmentId: mockEquipment.id,
          metricType: 'efficiency',
          value: 85,
          unit: '%',
          timestamp: new Date(),
          status: 'normal'
        };
        equipmentAlertService.addPerformanceMetric(metric);
      }

      const metrics = equipmentAlertService.getPerformanceMetrics(mockEquipment.id);

      expect(metrics.length).toBe(100);
    });
  });
});