import { useState, useEffect, useCallback } from 'react';
import { 
  EquipmentPerformanceService, 
  PerformanceMetrics, 
  PerformanceTrend, 
  PerformanceAlert 
} from '../services/equipmentPerformanceService';
import { MachineProps, MaintenanceRecord } from '../types';

export interface UseEquipmentPerformanceOptions {
  equipmentId: string;
  periodDays?: number;
  trendDays?: number;
  autoRefresh?: boolean;
  refreshInterval?: number; // in milliseconds
}

export interface UseEquipmentPerformanceReturn {
  currentMetrics: PerformanceMetrics | null;
  performanceTrend: PerformanceTrend[];
  performanceAlerts: PerformanceAlert[];
  loading: boolean;
  error: string | null;
  refreshMetrics: () => Promise<void>;
  calculateMetricsForPeriod: (startDate: Date, endDate: Date) => Promise<PerformanceMetrics | null>;
}

export const useEquipmentPerformance = (
  equipment: MachineProps | null,
  maintenanceRecords: MaintenanceRecord[],
  options: UseEquipmentPerformanceOptions
): UseEquipmentPerformanceReturn => {
  const {
    periodDays = 30,
    trendDays = 90,
    autoRefresh = false,
    refreshInterval = 300000 // 5 minutes
  } = options;

  const [currentMetrics, setCurrentMetrics] = useState<PerformanceMetrics | null>(null);
  const [performanceTrend, setPerformanceTrend] = useState<PerformanceTrend[]>([]);
  const [performanceAlerts, setPerformanceAlerts] = useState<PerformanceAlert[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const calculateMetrics = useCallback(async () => {
    if (!equipment || !maintenanceRecords.length) {
      setCurrentMetrics(null);
      setPerformanceTrend([]);
      setPerformanceAlerts([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const now = new Date();
      const periodStart = new Date(now.getTime() - periodDays * 24 * 60 * 60 * 1000);
      const trendStart = new Date(now.getTime() - trendDays * 24 * 60 * 60 * 1000);

      // Calculate current metrics
      const metrics = EquipmentPerformanceService.calculatePerformanceMetrics(
        equipment,
        maintenanceRecords,
        periodStart,
        now,
        periodDays * 24 // Convert days to hours
      );
      setCurrentMetrics(metrics);

      // Generate performance trend
      const trend = EquipmentPerformanceService.generatePerformanceTrend(
        equipment,
        maintenanceRecords,
        trendStart,
        now,
        7 // Weekly intervals
      );
      setPerformanceTrend(trend);

      // Check for performance alerts
      const alerts = EquipmentPerformanceService.checkPerformanceAlerts(
        equipment.id,
        metrics
      );
      setPerformanceAlerts(alerts);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to calculate performance metrics';
      setError(errorMessage);
      console.error('Error calculating performance metrics:', err);
    } finally {
      setLoading(false);
    }
  }, [equipment, maintenanceRecords, periodDays, trendDays]);

  const calculateMetricsForPeriod = useCallback(async (
    startDate: Date, 
    endDate: Date
  ): Promise<PerformanceMetrics | null> => {
    if (!equipment) return null;

    try {
      const totalHours = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60);
      return EquipmentPerformanceService.calculatePerformanceMetrics(
        equipment,
        maintenanceRecords,
        startDate,
        endDate,
        totalHours
      );
    } catch (err) {
      console.error('Error calculating metrics for period:', err);
      return null;
    }
  }, [equipment, maintenanceRecords]);

  const refreshMetrics = useCallback(async () => {
    await calculateMetrics();
  }, [calculateMetrics]);

  // Initial calculation
  useEffect(() => {
    calculateMetrics();
  }, [calculateMetrics]);

  // Auto-refresh setup
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      calculateMetrics();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, calculateMetrics]);

  return {
    currentMetrics,
    performanceTrend,
    performanceAlerts,
    loading,
    error,
    refreshMetrics,
    calculateMetricsForPeriod
  };
};

export default useEquipmentPerformance;