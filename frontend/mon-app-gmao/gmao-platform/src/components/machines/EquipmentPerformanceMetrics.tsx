import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Grid,
  Typography,
  Box,
  Chip,
  Alert,
  LinearProgress,
  Tabs,
  Tab,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  TrendingFlat,
  Warning,
  Error,
  Info,
  Refresh,
  Timeline
} from '@mui/icons-material';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { 
  EquipmentPerformanceService, 
  PerformanceMetrics, 
  PerformanceTrend, 
  PerformanceAlert 
} from '../../services/equipmentPerformanceService';
import { MachineProps, MaintenanceRecord } from '../../types';

interface EquipmentPerformanceMetricsProps {
  equipment: MachineProps;
  maintenanceRecords: MaintenanceRecord[];
  onRefresh?: () => void;
  className?: string;
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`performance-tabpanel-${index}`}
      aria-labelledby={`performance-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

export const EquipmentPerformanceMetrics: React.FC<EquipmentPerformanceMetricsProps> = ({
  equipment,
  maintenanceRecords,
  onRefresh,
  className
}) => {
  const [currentMetrics, setCurrentMetrics] = useState<PerformanceMetrics | null>(null);
  const [performanceTrend, setPerformanceTrend] = useState<PerformanceTrend[]>([]);
  const [performanceAlerts, setPerformanceAlerts] = useState<PerformanceAlert[]>([]);
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    calculateMetrics();
  }, [equipment, maintenanceRecords]);

  const calculateMetrics = () => {
    setLoading(true);
    
    try {
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

      // Calculate current metrics (last 30 days)
      const metrics = EquipmentPerformanceService.calculatePerformanceMetrics(
        equipment,
        maintenanceRecords,
        thirtyDaysAgo,
        now,
        720 // 30 days * 24 hours
      );
      setCurrentMetrics(metrics);

      // Generate performance trend (last 90 days, weekly intervals)
      const trend = EquipmentPerformanceService.generatePerformanceTrend(
        equipment,
        maintenanceRecords,
        ninetyDaysAgo,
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

    } catch (error) {
      console.error('Error calculating performance metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    calculateMetrics();
    onRefresh?.();
  };

  const getPerformanceColor = (value: number, type: 'percentage' | 'score') => {
    if (type === 'percentage' || type === 'score') {
      if (value >= 85) return 'success';
      if (value >= 70) return 'warning';
      return 'error';
    }
    return 'primary';
  };

  const getTrendIcon = (current: number, previous: number) => {
    const diff = current - previous;
    if (Math.abs(diff) < 2) return <TrendingFlat color="action" />;
    return diff > 0 ? <TrendingUp color="success" /> : <TrendingDown color="error" />;
  };

  const formatDuration = (hours: number) => {
    if (hours < 24) return `${hours.toFixed(1)}h`;
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    return `${days}d ${remainingHours.toFixed(1)}h`;
  };

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader title="Performance Metrics" />
        <CardContent>
          <LinearProgress />
          <Typography variant="body2" sx={{ mt: 2 }}>
            Calculating performance metrics...
          </Typography>
        </CardContent>
      </Card>
    );
  }

  if (!currentMetrics) {
    return (
      <Card className={className}>
        <CardHeader title="Performance Metrics" />
        <CardContent>
          <Alert severity="info">
            No performance data available. Maintenance records are required to calculate metrics.
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader
        title="Performance Metrics"
        action={
          <Tooltip title="Refresh metrics">
            <IconButton onClick={handleRefresh} size="small">
              <Refresh />
            </IconButton>
          </Tooltip>
        }
      />
      <CardContent>
        {/* Performance Alerts */}
        {performanceAlerts.length > 0 && (
          <Box sx={{ mb: 3 }}>
            {performanceAlerts.map((alert) => (
              <Alert
                key={alert.id}
                severity={alert.severity}
                icon={alert.severity === 'critical' ? <Error /> : <Warning />}
                sx={{ mb: 1 }}
              >
                <Typography variant="body2">{alert.message}</Typography>
              </Alert>
            ))}
          </Box>
        )}

        <Tabs value={tabValue} onChange={(_, newValue) => setTabValue(newValue)}>
          <Tab label="Overview" />
          <Tab label="Trends" />
          <Tab label="Details" />
        </Tabs>

        <TabPanel value={tabValue} index={0}>
          {/* Key Performance Indicators */}
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6} md={3}>
              <Card variant="outlined">
                <CardContent>
                  <Box display="flex" alignItems="center" justifyContent="space-between">
                    <Box>
                      <Typography color="textSecondary" gutterBottom variant="body2">
                        MTBF
                      </Typography>
                      <Typography variant="h6">
                        {formatDuration(currentMetrics.mtbf)}
                      </Typography>
                    </Box>
                    {performanceTrend.length > 1 && getTrendIcon(
                      currentMetrics.mtbf,
                      performanceTrend[performanceTrend.length - 2]?.mtbf || 0
                    )}
                  </Box>
                  <Typography variant="body2" color="textSecondary">
                    Mean Time Between Failures
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card variant="outlined">
                <CardContent>
                  <Box display="flex" alignItems="center" justifyContent="space-between">
                    <Box>
                      <Typography color="textSecondary" gutterBottom variant="body2">
                        MTTR
                      </Typography>
                      <Typography variant="h6">
                        {formatDuration(currentMetrics.mttr)}
                      </Typography>
                    </Box>
                    {performanceTrend.length > 1 && getTrendIcon(
                      performanceTrend[performanceTrend.length - 2]?.mttr || 0,
                      currentMetrics.mttr // Inverted for MTTR (lower is better)
                    )}
                  </Box>
                  <Typography variant="body2" color="textSecondary">
                    Mean Time To Repair
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card variant="outlined">
                <CardContent>
                  <Box display="flex" alignItems="center" justifyContent="space-between">
                    <Box>
                      <Typography color="textSecondary" gutterBottom variant="body2">
                        Availability
                      </Typography>
                      <Typography variant="h6">
                        {currentMetrics.availabilityRate.toFixed(1)}%
                      </Typography>
                    </Box>
                    <Chip
                      size="small"
                      color={getPerformanceColor(currentMetrics.availabilityRate, 'percentage')}
                      label={getPerformanceColor(currentMetrics.availabilityRate, 'percentage')}
                    />
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={currentMetrics.availabilityRate}
                    color={getPerformanceColor(currentMetrics.availabilityRate, 'percentage')}
                    sx={{ mt: 1 }}
                  />
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card variant="outlined">
                <CardContent>
                  <Box display="flex" alignItems="center" justifyContent="space-between">
                    <Box>
                      <Typography color="textSecondary" gutterBottom variant="body2">
                        Performance Score
                      </Typography>
                      <Typography variant="h6">
                        {currentMetrics.performanceScore}%
                      </Typography>
                    </Box>
                    <Chip
                      size="small"
                      color={getPerformanceColor(currentMetrics.performanceScore, 'score')}
                      label={getPerformanceColor(currentMetrics.performanceScore, 'score')}
                    />
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={currentMetrics.performanceScore}
                    color={getPerformanceColor(currentMetrics.performanceScore, 'score')}
                    sx={{ mt: 1 }}
                  />
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          {/* Performance Trends */}
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Card variant="outlined">
                <CardHeader title="Availability & Performance Trend" />
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={performanceTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(date) => new Date(date).toLocaleDateString()}
                      />
                      <YAxis domain={[0, 100]} />
                      <RechartsTooltip 
                        labelFormatter={(date) => new Date(date).toLocaleDateString()}
                        formatter={(value: number, name: string) => [
                          `${value.toFixed(1)}%`,
                          name === 'availabilityRate' ? 'Availability' : 'Performance Score'
                        ]}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="availabilityRate" 
                        stroke="#2196f3" 
                        strokeWidth={2}
                        name="Availability"
                      />
                      <Line 
                        type="monotone" 
                        dataKey="performanceScore" 
                        stroke="#4caf50" 
                        strokeWidth={2}
                        name="Performance Score"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card variant="outlined">
                <CardHeader title="MTBF & MTTR Trend" />
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={performanceTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(date) => new Date(date).toLocaleDateString()}
                      />
                      <YAxis />
                      <RechartsTooltip 
                        labelFormatter={(date) => new Date(date).toLocaleDateString()}
                        formatter={(value: number, name: string) => [
                          `${value.toFixed(1)}h`,
                          name === 'mtbf' ? 'MTBF' : 'MTTR'
                        ]}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="mtbf" 
                        stroke="#ff9800" 
                        strokeWidth={2}
                        name="MTBF"
                      />
                      <Line 
                        type="monotone" 
                        dataKey="mttr" 
                        stroke="#f44336" 
                        strokeWidth={2}
                        name="MTTR"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          {/* Detailed Metrics */}
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Card variant="outlined">
                <CardHeader title="Maintenance Statistics" />
                <CardContent>
                  <Box display="flex" justifyContent="space-between" mb={2}>
                    <Typography variant="body2">Total Downtime:</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {formatDuration(currentMetrics.totalDowntime)}
                    </Typography>
                  </Box>
                  <Box display="flex" justifyContent="space-between" mb={2}>
                    <Typography variant="body2">Failure Count:</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {currentMetrics.failureCount}
                    </Typography>
                  </Box>
                  <Box display="flex" justifyContent="space-between" mb={2}>
                    <Typography variant="body2">Maintenance Activities:</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {currentMetrics.maintenanceCount}
                    </Typography>
                  </Box>
                  <Box display="flex" justifyContent="space-between">
                    <Typography variant="body2">Equipment Efficiency:</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {currentMetrics.efficiency.toFixed(1)}%
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card variant="outlined">
                <CardHeader title="Performance Benchmarks" />
                <CardContent>
                  <Box mb={2}>
                    <Typography variant="body2" gutterBottom>
                      Availability Target: 85%
                    </Typography>
                    <LinearProgress
                      variant="determinate"
                      value={Math.min(100, (currentMetrics.availabilityRate / 85) * 100)}
                      color={currentMetrics.availabilityRate >= 85 ? 'success' : 'error'}
                    />
                  </Box>
                  <Box mb={2}>
                    <Typography variant="body2" gutterBottom>
                      MTBF Target: 168h (1 week)
                    </Typography>
                    <LinearProgress
                      variant="determinate"
                      value={Math.min(100, (currentMetrics.mtbf / 168) * 100)}
                      color={currentMetrics.mtbf >= 168 ? 'success' : 'error'}
                    />
                  </Box>
                  <Box>
                    <Typography variant="body2" gutterBottom>
                      MTTR Target: ≤8h
                    </Typography>
                    <LinearProgress
                      variant="determinate"
                      value={Math.min(100, Math.max(0, (8 - currentMetrics.mttr) / 8 * 100))}
                      color={currentMetrics.mttr <= 8 ? 'success' : 'error'}
                    />
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>
      </CardContent>
    </Card>
  );
};

export default EquipmentPerformanceMetrics;