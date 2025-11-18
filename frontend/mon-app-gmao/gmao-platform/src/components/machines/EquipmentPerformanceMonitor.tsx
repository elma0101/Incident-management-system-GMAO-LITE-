import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  LinearProgress,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Alert,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  TrendingFlat as TrendingFlatIcon,
  Speed as SpeedIcon,
  Timer as TimerIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  Refresh as RefreshIcon,
  Timeline as TimelineIcon
} from '@mui/icons-material';
import { PerformanceMetric, MachineProps, EquipmentAlert } from '../../types';
import { equipmentAlertService } from '../../services/equipmentAlertService';

interface EquipmentPerformanceMonitorProps {
  equipment: MachineProps;
  onPerformanceAlert?: (alert: EquipmentAlert) => void;
}

interface PerformanceData {
  efficiency: number;
  availability: number;
  mtbf: number;
  mttr: number;
  oee: number;
  energyConsumption: number;
}

const EquipmentPerformanceMonitor: React.FC<EquipmentPerformanceMonitorProps> = ({
  equipment,
  onPerformanceAlert
}) => {
  const [performanceData, setPerformanceData] = useState<PerformanceData>({
    efficiency: equipment.efficiency || 85,
    availability: equipment.availabilityRate || 92,
    mtbf: equipment.mtbf || 168,
    mttr: equipment.mttr || 4.5,
    oee: 0,
    energyConsumption: 100
  });
  
  const [metrics, setMetrics] = useState<PerformanceMetric[]>([]);
  const [alerts, setAlerts] = useState<EquipmentAlert[]>([]);
  const [detailsDialog, setDetailsDialog] = useState(false);
  const [isMonitoring, setIsMonitoring] = useState(false);

  useEffect(() => {
    // Calculate OEE (Overall Equipment Effectiveness)
    const oee = (performanceData.availability * performanceData.efficiency) / 100;
    setPerformanceData(prev => ({ ...prev, oee }));
    
    // Load existing metrics
    loadPerformanceMetrics();
    
    // Start monitoring if equipment is operational
    if (equipment.status === 'operational') {
      startMonitoring();
    }

    return () => {
      stopMonitoring();
    };
  }, [equipment.id, equipment.status]);

  const loadPerformanceMetrics = () => {
    const equipmentMetrics = equipmentAlertService.getPerformanceMetrics(equipment.id);
    setMetrics(equipmentMetrics.slice(-20)); // Last 20 metrics
  };

  const startMonitoring = () => {
    if (isMonitoring) return;
    
    setIsMonitoring(true);
    
    // Simulate real-time performance monitoring
    const interval = setInterval(() => {
      updatePerformanceMetrics();
    }, 30000); // Update every 30 seconds

    // Store interval ID for cleanup
    (window as any).performanceMonitorInterval = interval;
  };

  const stopMonitoring = () => {
    setIsMonitoring(false);
    
    if ((window as any).performanceMonitorInterval) {
      clearInterval((window as any).performanceMonitorInterval);
      delete (window as any).performanceMonitorInterval;
    }
  };

  const updatePerformanceMetrics = () => {
    const now = new Date();
    
    // Simulate performance variations
    const variations = {
      efficiency: (Math.random() - 0.5) * 10, // ±5%
      availability: (Math.random() - 0.5) * 8, // ±4%
      energyConsumption: (Math.random() - 0.5) * 20 // ±10%
    };

    const newPerformanceData = {
      efficiency: Math.max(0, Math.min(100, performanceData.efficiency + variations.efficiency)),
      availability: Math.max(0, Math.min(100, performanceData.availability + variations.availability)),
      mtbf: performanceData.mtbf + (Math.random() - 0.5) * 20,
      mttr: Math.max(0.5, performanceData.mttr + (Math.random() - 0.5) * 2),
      oee: 0, // Will be calculated
      energyConsumption: Math.max(50, performanceData.energyConsumption + variations.energyConsumption)
    };

    // Calculate OEE
    newPerformanceData.oee = (newPerformanceData.availability * newPerformanceData.efficiency) / 100;

    setPerformanceData(newPerformanceData);

    // Create performance metrics
    const newMetrics: PerformanceMetric[] = [
      {
        id: `eff_${now.getTime()}`,
        equipmentId: equipment.id,
        metricType: 'efficiency',
        value: newPerformanceData.efficiency,
        unit: '%',
        timestamp: now,
        threshold: { min: 80, target: 90 },
        status: newPerformanceData.efficiency >= 80 ? 'normal' : newPerformanceData.efficiency >= 70 ? 'warning' : 'critical'
      },
      {
        id: `avail_${now.getTime()}`,
        equipmentId: equipment.id,
        metricType: 'availability',
        value: newPerformanceData.availability,
        unit: '%',
        timestamp: now,
        threshold: { min: 90, target: 95 },
        status: newPerformanceData.availability >= 90 ? 'normal' : newPerformanceData.availability >= 85 ? 'warning' : 'critical'
      },
      {
        id: `oee_${now.getTime()}`,
        equipmentId: equipment.id,
        metricType: 'oee',
        value: newPerformanceData.oee,
        unit: '%',
        timestamp: now,
        threshold: { min: 75, target: 85 },
        status: newPerformanceData.oee >= 75 ? 'normal' : newPerformanceData.oee >= 65 ? 'warning' : 'critical'
      }
    ];

    // Add metrics to service
    newMetrics.forEach(metric => {
      equipmentAlertService.addPerformanceMetric(metric);
      
      // Generate alerts for degraded performance
      if (metric.status !== 'normal') {
        const alert = equipmentAlertService.generatePerformanceDegradationAlert(equipment, metric);
        if (alert && onPerformanceAlert) {
          onPerformanceAlert(alert);
        }
      }
    });

    // Reload metrics
    loadPerformanceMetrics();
  };

  const getPerformanceStatus = (value: number, thresholds: { good: number; warning: number }) => {
    if (value >= thresholds.good) return { status: 'good', color: 'success' as const };
    if (value >= thresholds.warning) return { status: 'warning', color: 'warning' as const };
    return { status: 'critical', color: 'error' as const };
  };

  const getPerformanceIcon = (current: number, previous: number) => {
    if (current > previous) return <TrendingUpIcon color="success" />;
    if (current < previous) return <TrendingDownIcon color="error" />;
    return <TrendingFlatIcon color="action" />;
  };

  const formatDuration = (hours: number) => {
    if (hours < 1) return `${Math.round(hours * 60)} min`;
    if (hours < 24) return `${hours.toFixed(1)} hrs`;
    return `${Math.round(hours / 24)} days`;
  };

  const efficiencyStatus = getPerformanceStatus(performanceData.efficiency, { good: 85, warning: 75 });
  const availabilityStatus = getPerformanceStatus(performanceData.availability, { good: 90, warning: 85 });
  const oeeStatus = getPerformanceStatus(performanceData.oee, { good: 75, warning: 65 });

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6">Performance Monitoring</Typography>
        <Box display="flex" gap={1}>
          <Tooltip title="View Details">
            <IconButton onClick={() => setDetailsDialog(true)}>
              <TimelineIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Refresh Data">
            <IconButton onClick={updatePerformanceMetrics}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
          <Chip
            label={isMonitoring ? 'Monitoring' : 'Stopped'}
            color={isMonitoring ? 'success' : 'default'}
            size="small"
            icon={isMonitoring ? <CheckCircleIcon /> : undefined}
          />
        </Box>
      </Box>

      <Grid container spacing={2}>
        {/* Efficiency */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="subtitle2">Efficiency</Typography>
                <Chip
                  label={efficiencyStatus.status}
                  color={efficiencyStatus.color}
                  size="small"
                />
              </Box>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <Typography variant="h4">
                  {performanceData.efficiency.toFixed(1)}%
                </Typography>
                <SpeedIcon color="action" />
              </Box>
              <LinearProgress
                variant="determinate"
                value={performanceData.efficiency}
                color={efficiencyStatus.color}
                sx={{ mb: 1 }}
              />
              <Typography variant="caption" color="text.secondary">
                Target: 90% | Minimum: 80%
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Availability */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="subtitle2">Availability</Typography>
                <Chip
                  label={availabilityStatus.status}
                  color={availabilityStatus.color}
                  size="small"
                />
              </Box>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <Typography variant="h4">
                  {performanceData.availability.toFixed(1)}%
                </Typography>
                <CheckCircleIcon color="action" />
              </Box>
              <LinearProgress
                variant="determinate"
                value={performanceData.availability}
                color={availabilityStatus.color}
                sx={{ mb: 1 }}
              />
              <Typography variant="caption" color="text.secondary">
                Target: 95% | Minimum: 90%
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* OEE (Overall Equipment Effectiveness) */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="subtitle2">OEE</Typography>
                <Chip
                  label={oeeStatus.status}
                  color={oeeStatus.color}
                  size="small"
                />
              </Box>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <Typography variant="h4">
                  {performanceData.oee.toFixed(1)}%
                </Typography>
                <TimerIcon color="action" />
              </Box>
              <LinearProgress
                variant="determinate"
                value={performanceData.oee}
                color={oeeStatus.color}
                sx={{ mb: 1 }}
              />
              <Typography variant="caption" color="text.secondary">
                Target: 85% | Minimum: 75%
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* MTBF & MTTR */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="subtitle2" gutterBottom>
                Reliability Metrics
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Box textAlign="center">
                    <Typography variant="h5" color="primary">
                      {formatDuration(performanceData.mtbf)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      MTBF
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={6}>
                  <Box textAlign="center">
                    <Typography variant="h5" color="secondary">
                      {formatDuration(performanceData.mttr)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      MTTR
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Performance Alerts */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="subtitle2" gutterBottom>
                Performance Status
              </Typography>
              
              {performanceData.efficiency < 75 && (
                <Alert severity="error" sx={{ mb: 1 }}>
                  <Typography variant="body2">
                    Critical: Equipment efficiency is below 75%. Immediate attention required.
                  </Typography>
                </Alert>
              )}
              
              {performanceData.availability < 85 && (
                <Alert severity="warning" sx={{ mb: 1 }}>
                  <Typography variant="body2">
                    Warning: Equipment availability is below 85%. Check for recurring issues.
                  </Typography>
                </Alert>
              )}
              
              {performanceData.oee < 65 && (
                <Alert severity="error" sx={{ mb: 1 }}>
                  <Typography variant="body2">
                    Critical: Overall Equipment Effectiveness is below 65%. Review maintenance strategy.
                  </Typography>
                </Alert>
              )}

              {performanceData.efficiency >= 85 && performanceData.availability >= 90 && performanceData.oee >= 75 && (
                <Alert severity="success">
                  <Typography variant="body2">
                    Excellent: All performance metrics are within target ranges.
                  </Typography>
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Performance Details Dialog */}
      <Dialog
        open={detailsDialog}
        onClose={() => setDetailsDialog(false)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle>Performance Details - {equipment.name}</DialogTitle>
        <DialogContent>
          <Box mb={3}>
            <Typography variant="h6" gutterBottom>
              Recent Performance Metrics
            </Typography>
            
            {metrics.length > 0 ? (
              <TableContainer component={Paper}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Timestamp</TableCell>
                      <TableCell>Metric</TableCell>
                      <TableCell align="right">Value</TableCell>
                      <TableCell align="right">Unit</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell align="right">Threshold</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {metrics.slice(-10).reverse().map((metric) => (
                      <TableRow key={metric.id}>
                        <TableCell>
                          {new Intl.DateTimeFormat('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          }).format(metric.timestamp)}
                        </TableCell>
                        <TableCell>{metric.metricType}</TableCell>
                        <TableCell align="right">{metric.value.toFixed(1)}</TableCell>
                        <TableCell align="right">{metric.unit}</TableCell>
                        <TableCell>
                          <Chip
                            label={metric.status}
                            size="small"
                            color={
                              metric.status === 'normal' ? 'success' :
                              metric.status === 'warning' ? 'warning' : 'error'
                            }
                          />
                        </TableCell>
                        <TableCell align="right">
                          {metric.threshold?.min && `Min: ${metric.threshold.min}${metric.unit}`}
                          {metric.threshold?.target && ` | Target: ${metric.threshold.target}${metric.unit}`}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Typography variant="body2" color="text.secondary">
                No performance metrics available yet.
              </Typography>
            )}
          </Box>

          <Box>
            <Typography variant="h6" gutterBottom>
              Performance Thresholds
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={4}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="subtitle2" gutterBottom>
                      Efficiency
                    </Typography>
                    <Typography variant="body2">
                      • Target: ≥90%<br/>
                      • Good: ≥85%<br/>
                      • Warning: 75-84%<br/>
                      • Critical: &lt;75%
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={4}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="subtitle2" gutterBottom>
                      Availability
                    </Typography>
                    <Typography variant="body2">
                      • Target: ≥95%<br/>
                      • Good: ≥90%<br/>
                      • Warning: 85-89%<br/>
                      • Critical: &lt;85%
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={4}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="subtitle2" gutterBottom>
                      OEE
                    </Typography>
                    <Typography variant="body2">
                      • Target: ≥85%<br/>
                      • Good: ≥75%<br/>
                      • Warning: 65-74%<br/>
                      • Critical: &lt;65%
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsDialog(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default EquipmentPerformanceMonitor;