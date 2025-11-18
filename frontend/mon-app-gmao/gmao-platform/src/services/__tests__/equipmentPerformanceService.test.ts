import { EquipmentPerformanceService } from '../equipmentPerformanceService';
import { MaintenanceRecord, MachineProps } from '../../types';

describe('EquipmentPerformanceService', () => {
  const mockEquipment: MachineProps = {
    id: 'eq1',
    name: 'Test Equipment',
    type: 'Machine',
    status: 'operational',
    location: 'Factory A',
    efficiency: 85,
    availabilityRate: 90,
    mtbf: 168,
    mttr: 4
  };

  const mockMaintenanceRecords: MaintenanceRecord[] = [
    {
      id: '1',
      equipmentId: 'eq1',
      date: new Date('2024-01-01'),
      type: 'corrective',
      description: 'Repair failure',
      technician: 'Tech 1',
      technicianId: 'tech1',
      duration: 4,
      cost: 200,
      partsUsed: [],
      notes: 'Fixed issue',
      status: 'completed',
      completedAt: new Date('2024-01-01')
    },
    {
      id: '2',
      equipmentId: 'eq1',
      date: new Date('2024-01-15'),
      type: 'preventive',
      description: 'Routine maintenance',
      technician: 'Tech 2',
      technicianId: 'tech2',
      duration: 2,
      cost: 100,
      partsUsed: [],
      notes: 'Routine check',
      status: 'completed',
      completedAt: new Date('2024-01-15')
    },
    {
      id: '3',
      equipmentId: 'eq1',
      date: new Date('2024-02-01'),
      type: 'corrective',
      description: 'Another failure',
      technician: 'Tech 1',
      technicianId: 'tech1',
      duration: 6,
      cost: 300,
      partsUsed: [],
      notes: 'Major repair',
      status: 'completed',
      completedAt: new Date('2024-02-01')
    }
  ];

  describe('calculateMTBF', () => {
    it('should calculate MTBF correctly with failures', () => {
      const periodStart = new Date('2024-01-01');
      const periodEnd = new Date('2024-02-28');
      const totalOperatingHours = 1440; // 60 days * 24 hours

      const mtbf = EquipmentPerformanceService.calculateMTBF(
        mockMaintenanceRecords,
        totalOperatingHours,
        periodStart,
        periodEnd
      );

      // 2 corrective maintenance records (failures) in the period
      expect(mtbf).toBe(720); // 1440 / 2
    });

    it('should return total operating hours when no failures', () => {
      const periodStart = new Date('2024-03-01');
      const periodEnd = new Date('2024-03-31');
      const totalOperatingHours = 744; // 31 days * 24 hours

      const mtbf = EquipmentPerformanceService.calculateMTBF(
        mockMaintenanceRecords,
        totalOperatingHours,
        periodStart,
        periodEnd
      );

      expect(mtbf).toBe(744);
    });

    it('should only count corrective maintenance as failures', () => {
      const periodStart = new Date('2024-01-01');
      const periodEnd = new Date('2024-01-31');
      const totalOperatingHours = 744;

      const mtbf = EquipmentPerformanceService.calculateMTBF(
        mockMaintenanceRecords,
        totalOperatingHours,
        periodStart,
        periodEnd
      );

      // Only 1 corrective maintenance in January
      expect(mtbf).toBe(744);
    });
  });

  describe('calculateMTTR', () => {
    it('should calculate MTTR correctly', () => {
      const periodStart = new Date('2024-01-01');
      const periodEnd = new Date('2024-02-28');

      const mttr = EquipmentPerformanceService.calculateMTTR(
        mockMaintenanceRecords,
        periodStart,
        periodEnd
      );

      // 2 corrective repairs: 4h + 6h = 10h total, 10/2 = 5h average
      expect(mttr).toBe(5);
    });

    it('should return 0 when no repairs', () => {
      const periodStart = new Date('2024-03-01');
      const periodEnd = new Date('2024-03-31');

      const mttr = EquipmentPerformanceService.calculateMTTR(
        mockMaintenanceRecords,
        periodStart,
        periodEnd
      );

      expect(mttr).toBe(0);
    });

    it('should include emergency maintenance in MTTR calculation', () => {
      const emergencyRecord: MaintenanceRecord = {
        id: '4',
        equipmentId: 'eq1',
        date: new Date('2024-01-20'),
        type: 'emergency',
        description: 'Emergency repair',
        technician: 'Tech 3',
        technicianId: 'tech3',
        duration: 8,
        cost: 500,
        partsUsed: [],
        notes: 'Emergency fix',
        status: 'completed',
        completedAt: new Date('2024-01-20')
      };

      const recordsWithEmergency = [...mockMaintenanceRecords, emergencyRecord];
      const periodStart = new Date('2024-01-01');
      const periodEnd = new Date('2024-01-31');

      const mttr = EquipmentPerformanceService.calculateMTTR(
        recordsWithEmergency,
        periodStart,
        periodEnd
      );

      // 1 corrective (4h) + 1 emergency (8h) = 12h total, 12/2 = 6h average
      expect(mttr).toBe(6);
    });
  });

  describe('calculateAvailabilityRate', () => {
    it('should calculate availability rate correctly', () => {
      const totalHours = 720; // 30 days
      const downtimeHours = 72; // 10% downtime

      const availability = EquipmentPerformanceService.calculateAvailabilityRate(
        totalHours,
        downtimeHours
      );

      expect(availability).toBe(90); // 90% availability
    });

    it('should return 0 when total hours is 0', () => {
      const availability = EquipmentPerformanceService.calculateAvailabilityRate(0, 10);
      expect(availability).toBe(0);
    });

    it('should not return negative availability', () => {
      const availability = EquipmentPerformanceService.calculateAvailabilityRate(100, 150);
      expect(availability).toBe(0);
    });
  });

  describe('calculatePerformanceScore', () => {
    it('should calculate performance score with default targets', () => {
      const availabilityRate = 90;
      const mtbf = 720; // 30 days
      const mttr = 4;

      const score = EquipmentPerformanceService.calculatePerformanceScore(
        availabilityRate,
        mtbf,
        mttr
      );

      // Availability: 90% * 0.4 = 36
      // MTBF: (720/720) * 100 * 0.35 = 35
      // MTTR: (100 - (4/4) * 100) * 0.25 = 0
      // Total: 36 + 35 + 0 = 71
      expect(score).toBe(71);
    });

    it('should calculate performance score with custom targets', () => {
      const availabilityRate = 95;
      const mtbf = 1000;
      const mttr = 2;
      const targetMTBF = 500;
      const targetMTTR = 8;

      const score = EquipmentPerformanceService.calculatePerformanceScore(
        availabilityRate,
        mtbf,
        mttr,
        targetMTBF,
        targetMTTR
      );

      // Availability: 95% * 0.4 = 38
      // MTBF: min(100, (1000/500) * 100) * 0.35 = 100 * 0.35 = 35
      // MTTR: max(0, 100 - (2/8) * 100) * 0.25 = 75 * 0.25 = 18.75
      // Total: 38 + 35 + 18.75 = 91.75, rounded to 92
      expect(score).toBe(92);
    });

    it('should cap scores at 100%', () => {
      const score = EquipmentPerformanceService.calculatePerformanceScore(
        100, // 100% availability
        2000, // Very high MTBF
        0.5 // Very low MTTR
      );

      expect(score).toBeLessThanOrEqual(100);
    });
  });

  describe('calculatePerformanceMetrics', () => {
    it('should calculate comprehensive performance metrics', () => {
      const periodStart = new Date('2024-01-01');
      const periodEnd = new Date('2024-02-28');
      const totalOperatingHours = 1440;

      const metrics = EquipmentPerformanceService.calculatePerformanceMetrics(
        mockEquipment,
        mockMaintenanceRecords,
        periodStart,
        periodEnd,
        totalOperatingHours
      );

      expect(metrics).toMatchObject({
        mtbf: 720, // 1440 / 2 failures
        mttr: 5, // (4 + 6) / 2 repairs
        failureCount: 2,
        maintenanceCount: 3,
        totalDowntime: 12, // 4 + 2 + 6 hours
        efficiency: 85
      });

      expect(metrics.availabilityRate).toBeCloseTo(99.17, 1); // (1440 - 12) / 1440 * 100
      expect(metrics.performanceScore).toBeGreaterThan(0);
    });
  });

  describe('generatePerformanceTrend', () => {
    it('should generate performance trend data', () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-21');
      const intervalDays = 7;

      const trend = EquipmentPerformanceService.generatePerformanceTrend(
        mockEquipment,
        mockMaintenanceRecords,
        startDate,
        endDate,
        intervalDays
      );

      expect(trend).toHaveLength(3); // 3 weeks
      expect(trend[0]).toHaveProperty('date');
      expect(trend[0]).toHaveProperty('mtbf');
      expect(trend[0]).toHaveProperty('mttr');
      expect(trend[0]).toHaveProperty('availabilityRate');
      expect(trend[0]).toHaveProperty('performanceScore');
    });
  });

  describe('checkPerformanceAlerts', () => {
    it('should generate alerts for poor performance', () => {
      const poorMetrics = {
        mtbf: 50, // Below 168h threshold
        mttr: 12, // Above 8h threshold
        availabilityRate: 70, // Below 85% threshold
        performanceScore: 60, // Below 70% threshold
        efficiency: 50,
        totalDowntime: 100,
        failureCount: 10,
        maintenanceCount: 15
      };

      const alerts = EquipmentPerformanceService.checkPerformanceAlerts(
        'eq1',
        poorMetrics
      );

      expect(alerts).toHaveLength(4); // All thresholds exceeded
      expect(alerts.some(alert => alert.type === 'mtbf_degraded')).toBe(true);
      expect(alerts.some(alert => alert.type === 'mttr_increased')).toBe(true);
      expect(alerts.some(alert => alert.type === 'availability_low')).toBe(true);
      expect(alerts.some(alert => alert.type === 'performance_poor')).toBe(true);
    });

    it('should generate no alerts for good performance', () => {
      const goodMetrics = {
        mtbf: 500, // Above threshold
        mttr: 2, // Below threshold
        availabilityRate: 95, // Above threshold
        performanceScore: 90, // Above threshold
        efficiency: 90,
        totalDowntime: 10,
        failureCount: 1,
        maintenanceCount: 3
      };

      const alerts = EquipmentPerformanceService.checkPerformanceAlerts(
        'eq1',
        goodMetrics
      );

      expect(alerts).toHaveLength(0);
    });

    it('should set appropriate severity levels', () => {
      const criticalMetrics = {
        mtbf: 20, // Very low
        mttr: 20, // Very high
        availabilityRate: 60, // Very low
        performanceScore: 30, // Very low
        efficiency: 30,
        totalDowntime: 200,
        failureCount: 20,
        maintenanceCount: 25
      };

      const alerts = EquipmentPerformanceService.checkPerformanceAlerts(
        'eq1',
        criticalMetrics
      );

      const criticalAlerts = alerts.filter(alert => alert.severity === 'critical');
      expect(criticalAlerts.length).toBeGreaterThan(0);
    });
  });

  describe('calculateEfficiencyTrend', () => {
    it('should detect improving trend', () => {
      const trends = [
        { date: new Date(), mtbf: 100, mttr: 8, availabilityRate: 80, performanceScore: 70 },
        { date: new Date(), mtbf: 120, mttr: 7, availabilityRate: 82, performanceScore: 75 },
        { date: new Date(), mtbf: 140, mttr: 6, availabilityRate: 85, performanceScore: 80 },
        { date: new Date(), mtbf: 160, mttr: 5, availabilityRate: 87, performanceScore: 85 },
        { date: new Date(), mtbf: 180, mttr: 4, availabilityRate: 90, performanceScore: 90 }
      ];

      const result = EquipmentPerformanceService.calculateEfficiencyTrend(trends);
      
      expect(result.trend).toBe('improving');
      expect(result.changeRate).toBeGreaterThan(5);
    });

    it('should detect declining trend', () => {
      const trends = [
        { date: new Date(), mtbf: 180, mttr: 4, availabilityRate: 90, performanceScore: 90 },
        { date: new Date(), mtbf: 160, mttr: 5, availabilityRate: 87, performanceScore: 85 },
        { date: new Date(), mtbf: 140, mttr: 6, availabilityRate: 85, performanceScore: 80 },
        { date: new Date(), mtbf: 120, mttr: 7, availabilityRate: 82, performanceScore: 75 },
        { date: new Date(), mtbf: 100, mttr: 8, availabilityRate: 80, performanceScore: 70 }
      ];

      const result = EquipmentPerformanceService.calculateEfficiencyTrend(trends);
      
      expect(result.trend).toBe('declining');
      expect(result.changeRate).toBeGreaterThan(5);
    });

    it('should detect stable trend', () => {
      const trends = [
        { date: new Date(), mtbf: 150, mttr: 6, availabilityRate: 85, performanceScore: 80 },
        { date: new Date(), mtbf: 152, mttr: 6, availabilityRate: 86, performanceScore: 81 },
        { date: new Date(), mtbf: 148, mttr: 6, availabilityRate: 84, performanceScore: 79 },
        { date: new Date(), mtbf: 151, mttr: 6, availabilityRate: 85, performanceScore: 80 },
        { date: new Date(), mtbf: 149, mttr: 6, availabilityRate: 85, performanceScore: 80 }
      ];

      const result = EquipmentPerformanceService.calculateEfficiencyTrend(trends);
      
      expect(result.trend).toBe('stable');
      expect(Math.abs(result.changeRate)).toBeLessThan(5);
    });

    it('should handle insufficient data', () => {
      const trends = [
        { date: new Date(), mtbf: 150, mttr: 6, availabilityRate: 85, performanceScore: 80 }
      ];

      const result = EquipmentPerformanceService.calculateEfficiencyTrend(trends);
      
      expect(result.trend).toBe('stable');
      expect(result.changeRate).toBe(0);
    });
  });
});