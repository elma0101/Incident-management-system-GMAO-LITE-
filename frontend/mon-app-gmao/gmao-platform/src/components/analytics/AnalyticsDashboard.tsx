import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Stack,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Divider,
  CircularProgress,
  Alert
} from '@mui/material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';
import { LocationOn, PrecisionManufacturing as Precision, Category, CalendarMonth } from '@mui/icons-material';
import KPICard from './KPICard';
import PerformanceDashboard from './PerformanceDashboard';
import PerformanceAlerts from './PerformanceAlerts';
import { useAnalytics, useDashboardData } from '../../hooks/useGmaoApi';
import { useLanguage } from '../../contexts/LanguageContext';
import { usePerformanceTracking } from '../../hooks/usePerformanceTracking';

const AnalyticsDashboard: React.FC = () => {
  const { t } = useLanguage();
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days ago
    endDate: new Date().toISOString().split('T')[0] // today
  });

  // Fetch dashboard data
  const { health, tasks, equipment, employees, analytics, loading } = useDashboardData();
  const { data: analyticsData, loading: analyticsLoading, error: analyticsError } = useAnalytics(
    dateRange.startDate,
    dateRange.endDate
  );

  // Performance tracking (mock work orders for now)
  const mockWorkOrders = []; // This would come from actual work orders data
  const performanceTracking = usePerformanceTracking({
    workOrders: mockWorkOrders,
    autoRefresh: true
  });

  const [showPerformanceSection, setShowPerformanceSection] = useState(false);

  // Mock data for charts (fallback when no real data)
  const downtimeData = [
    { name: 'Washing BOILER XSLT - 1', value: 180 },
    { name: 'CCTV camera', value: 140 },
    { name: 'CNC ROUTER 01', value: 120 },
    { name: 'Fire Assembly GXRT', value: 100 },
    { name: 'CNC ROUTER 02', value: 80 },
    { name: 'CCTV Fisheye camera', value: 60 }
  ];

  const pieData = [
    { name: t('priority.urgent'), value: 30, color: '#C62828' },
    { name: t('calendar.oneOffTasks'), value: 25, color: '#F57C00' },
    { name: t('status.maintenance'), value: 25, color: '#2E7D32' },
    { name: t('analytics.stoppedByOperator'), value: 20, color: '#0288D1' }
  ];

  const taskStatusData = [
    { status: t('tasks.completed'), count: 0, color: '#2E7D32' },
    { status: t('analytics.delayed'), count: 0, color: '#C62828' },
    { status: t('analytics.forConfirmation'), count: 0, color: '#F57C00' },
    { status: t('tasks.inProgress'), count: 0, color: '#0288D1' },
    { status: t('analytics.onHold'), count: 0, color: '#9E9E9E' },
    { status: t('analytics.upcoming'), count: 4, color: '#1565C0' },
    { status: t('analytics.missed'), count: 0, color: '#C62828' },
    { status: t('tasks.cancelled'), count: 0, color: '#757575' }
  ];

  return (
    <Box>
      {/* Header */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" sx={{ fontWeight: 600 }}>
          {t('analytics.title')}
        </Typography>
        <Stack direction="row" spacing={2}>
          <TextField
            label={t('analytics.from')}
            type="date"
            defaultValue="2025-01-01"
            size="small"
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            label={t('analytics.to')}
            type="date"
            defaultValue="2025-01-31"
            size="small"
            InputLabelProps={{ shrink: true }}
          />
          <Button variant="outlined" startIcon={<LocationOn />}>
            {t('analytics.location')}
          </Button>
          <Button variant="outlined" startIcon={<Precision />}>
            {t('analytics.machines')}
          </Button>
          <Button variant="outlined" startIcon={<Category />}>
            {t('analytics.machineType')}
          </Button>
          <Button variant="outlined" startIcon={<CalendarMonth />}>
            {t('analytics.taskCategory')}
          </Button>
        </Stack>
      </Stack>

      {/* Loading State */}
      {(loading || analyticsLoading) && (
        <Box display="flex" justifyContent="center" p={4}>
          <CircularProgress />
        </Box>
      )}

      {/* Error State */}
      {analyticsError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {t('analytics.errorLoading')} {analyticsError}
        </Alert>
      )}

      {/* Summary Section */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            {t('analytics.summary')}
          </Typography>
          <Button variant="text" size="small">
            {t('analytics.expand')}
          </Button>
        </Stack>

        <Stack direction="row" spacing={3}>
          <KPICard
            title={`${Math.floor((analyticsData?.downtime_metrics?.total_downtime_hours || 0))}h ${Math.floor(((analyticsData?.downtime_metrics?.total_downtime_hours || 0) % 1) * 60)}m ${t('analytics.machineDowntime')}`}
            value={`${analyticsData?.downtime_metrics?.total_downtime_hours?.toFixed(1) || '0.0'}h`}
            subtitle={t('analytics.totalDowntimeTasks')}
            color="primary"
            trend={{ value: 100, isPositive: true, period: t('analytics.versusPrevious') }}
          />
          <KPICard
            title={`${tasks?.filter(t => t.isUrgent).length || 0} ${t('analytics.emergencyTasks')}`}
            value={`${((tasks?.filter(t => t.isUrgent).length || 0) / (tasks?.length || 1) * 100).toFixed(1)}%`}
            subtitle={t('analytics.percentageUrgent')}
            color="error"
            trend={{ value: 100, isPositive: true, period: t('analytics.versusPrevious') }}
          />
          <KPICard
            title={`${tasks?.filter(t => t.type === 'PREVENTIVE').length || 0} ${t('analytics.preventiveMaintenance')}`}
            value={`${analyticsData?.task_metrics?.completion_rate?.toFixed(1) || '0.0'}%`}
            subtitle={t('analytics.completionRate')}
            color="success"
            trend={{ value: 100, isPositive: true, period: t('analytics.versusPrevious') }}
          />
          <KPICard
            title={`${equipment?.length || 0} ${t('analytics.totalEquipment')}`}
            value={`${employees?.length || 0}`}
            subtitle={t('analytics.activeEmployees')}
            color="warning"
            trend={{ value: 100, isPositive: true, period: t('analytics.versusPrevious') }}
          />
        </Stack>
      </Paper>

      {/* Charts Section */}
      <Stack direction="row" spacing={3} mb={3}>
        {/* Total downtime chart */}
        <Paper sx={{ flex: 1, p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
            {t('analytics.totalDowntime')}
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            {t('analytics.downtimeGraphSubtitle')}
          </Typography>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={downtimeData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#1565C0" />
            </BarChart>
          </ResponsiveContainer>
        </Paper>

        {/* Percentage distribution */}
        <Paper sx={{ flex: 1, p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
            {t('analytics.distributionByReason')}
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            {t('analytics.distributionGraphSubtitle')}
          </Typography>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                outerRadius={80}
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Paper>
      </Stack>

      {/* Machine insights */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
          {t('analytics.machinesHighestDowntime')}
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={3}>
          {t('analytics.machinesHighestDowntimeSubtitle')}
        </Typography>
        
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <Typography color="text.secondary">{t('common.noItems')}</Typography>
        </Box>

        {/* Legend */}
        <Stack direction="row" spacing={3} mt={2}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <Box sx={{ width: 16, height: 16, backgroundColor: '#C62828', borderRadius: 1 }} />
            <Typography variant="body2">{t('priority.urgent')}</Typography>
          </Stack>
          <Stack direction="row" alignItems="center" spacing={1}>
            <Box sx={{ width: 16, height: 16, backgroundColor: '#F57C00', borderRadius: 1 }} />
            <Typography variant="body2">{t('calendar.oneOffTasks')}</Typography>
          </Stack>
          <Stack direction="row" alignItems="center" spacing={1}>
            <Box sx={{ width: 16, height: 16, backgroundColor: '#2E7D32', borderRadius: 1 }} />
            <Typography variant="body2">{t('status.maintenance')}</Typography>
          </Stack>
          <Stack direction="row" alignItems="center" spacing={1}>
            <Box sx={{ width: 16, height: 16, backgroundColor: '#0288D1', borderRadius: 1 }} />
            <Typography variant="body2">{t('analytics.stoppedByOperator')}</Typography>
          </Stack>
        </Stack>
      </Paper>

      {/* Bottom charts */}
      <Stack direction="row" spacing={3}>
        <Paper sx={{ flex: 1, p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
            {t('analytics.highestDowntimeUrgent')}
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            {t('analytics.highestDowntimeUrgentSubtitle')}
          </Typography>
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography color="text.secondary">{t('common.noItems')}</Typography>
          </Box>
        </Paper>

        <Paper sx={{ flex: 1, p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
            {t('analytics.highestStopsUrgent')}
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            {t('analytics.highestStopsUrgentSubtitle')}
          </Typography>
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography color="text.secondary">{t('common.noItems')}</Typography>
          </Box>
        </Paper>
      </Stack>

      {/* Performance Tracking Section */}
      <Box sx={{ mt: 4 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h5" component="h2">
            Performance Analytics
          </Typography>
          <Button
            variant="outlined"
            onClick={() => setShowPerformanceSection(!showPerformanceSection)}
          >
            {showPerformanceSection ? 'Hide Performance' : 'Show Performance'}
          </Button>
        </Stack>

        {showPerformanceSection && (
          <Stack spacing={3}>
            {/* Performance Alerts */}
            {performanceTracking.alerts.length > 0 && (
              <PerformanceAlerts
                alerts={performanceTracking.alerts}
                onAcknowledgeAlert={performanceTracking.acknowledgeAlert}
              />
            )}

            {/* Performance Dashboard */}
            <PerformanceDashboard
              workOrders={mockWorkOrders}
              onExportReport={(report) => {
                console.log('Exporting performance report:', report);
                // Handle report export
              }}
            />
          </Stack>
        )}
      </Box>
    </Box>
  );
};

export default AnalyticsDashboard;

