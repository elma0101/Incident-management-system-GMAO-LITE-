import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  LinearProgress,
  Alert,
  Tabs,
  Tab,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  TrendingFlat,
  Warning,
  CheckCircle,
  Error,
  Assessment,
  Download
} from '@mui/icons-material';
import {
  TechnicianPerformance,
  PerformanceReport,
  PerformanceAlert,
  PerformanceTrend,
  DateRange,
  WorkOrder,
  PerformanceFilters
} from '../../types';
import { PerformanceTrackingService } from '../../services/performanceTrackingService';
import KPICard from './KPICard';

interface PerformanceDashboardProps {
  workOrders: WorkOrder[];
  onExportReport?: (report: PerformanceReport) => void;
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

export const PerformanceDashboard: React.FC<PerformanceDashboardProps> = ({
  workOrders,
  onExportReport
}) => {
  const [tabValue, setTabValue] = useState(0);
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'quarter'>('month');
  const [performanceData, setPerformanceData] = useState<TechnicianPerformance[]>([]);
  const [performanceReport, setPerformanceReport] = useState<PerformanceReport | null>(null);
  const [alerts, setAlerts] = useState<PerformanceAlert[]>([]);
  const [trends, setTrends] = useState<PerformanceTrend[]>([]);
  const [loading, setLoading] = useState(false);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);

  // Calculate date range based on selected period
  const getDateRange = (): DateRange => {
    const endDate = new Date();
    const startDate = new Date();

    switch (selectedPeriod) {
      case 'week':
        startDate.setDate(endDate.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(endDate.getMonth() - 1);
        break;
      case 'quarter':
        startDate.setMonth(endDate.getMonth() - 3);
        break;
    }

    return { startDate, endDate };
  };

  // Load performance data
  useEffect(() => {
    const loadPerformanceData = async () => {
      setLoading(true);
      try {
        const dateRange = getDateRange();
        
        // Generate performance report
        const report = PerformanceTrackingService.generatePerformanceReport(
          workOrders,
          dateRange,
          'technician'
        );
        
        setPerformanceReport(report);
        setPerformanceData(report.data);

        // Generate alerts
        const generatedAlerts = PerformanceTrackingService.generatePerformanceAlerts(
          report.data,
          workOrders
        );
        setAlerts(generatedAlerts);

        // For trends, we would need historical data
        // This is a simplified example
        setTrends([]);
        
      } catch (error) {
        console.error('Error loading performance data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadPerformanceData();
  }, [workOrders, selectedPeriod]);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleExportReport = () => {
    if (performanceReport && onExportReport) {
      onExportReport(performanceReport);
    }
    setReportDialogOpen(false);
  };

  const getEfficiencyColor = (efficiency: number) => {
    if (efficiency >= 90) return 'success';
    if (efficiency >= 70) return 'warning';
    return 'error';
  };

  const getQualityColor = (rating: number) => {
    if (rating >= 4.0) return 'success';
    if (rating >= 3.0) return 'warning';
    return 'error';
  };

  const getTrendIcon = (trend: 'improving' | 'declining' | 'stable') => {
    switch (trend) {
      case 'improving':
        return <TrendingUp color="success" />;
      case 'declining':
        return <TrendingDown color="error" />;
      default:
        return <TrendingFlat color="action" />;
    }
  };

  const getAlertSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'error';
      case 'high':
        return 'error';
      case 'medium':
        return 'warning';
      default:
        return 'info';
    }
  };

  if (loading) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Loading Performance Data...
        </Typography>
        <LinearProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Performance Dashboard
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Period</InputLabel>
            <Select
              value={selectedPeriod}
              label="Period"
              onChange={(e) => setSelectedPeriod(e.target.value as 'week' | 'month' | 'quarter')}
            >
              <MenuItem value="week">Last Week</MenuItem>
              <MenuItem value="month">Last Month</MenuItem>
              <MenuItem value="quarter">Last Quarter</MenuItem>
            </Select>
          </FormControl>
          <Button
            variant="outlined"
            startIcon={<Download />}
            onClick={() => setReportDialogOpen(true)}
            disabled={!performanceReport}
          >
            Export Report
          </Button>
        </Box>
      </Box>

      {/* Performance Alerts */}
      {alerts.length > 0 && (
        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Performance Alerts
          </Typography>
          <Grid container spacing={2}>
            {alerts.slice(0, 3).map((alert) => (
              <Grid item xs={12} md={4} key={alert.id}>
                <Alert 
                  severity={getAlertSeverityColor(alert.severity) as any}
                  icon={<Warning />}
                >
                  <Typography variant="body2">
                    {alert.message}
                  </Typography>
                </Alert>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      {/* KPI Overview */}
      {performanceReport && (
        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Key Performance Indicators
          </Typography>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6} md={3}>
              <KPICard
                title="Average Efficiency"
                value={`${performanceReport.summary.averageEfficiency.toFixed(1)}%`}
                trend={{
                  value: performanceReport.summary.averageEfficiency,
                  isPositive: performanceReport.summary.averageEfficiency >= 80,
                  period: selectedPeriod === 'week' ? 'Last Week' : 
                         selectedPeriod === 'month' ? 'Last Month' : 
                         'Last Quarter'
                }}
                color={performanceReport.summary.averageEfficiency >= 80 ? 'success' : 'error'}
                icon={<TrendingUp />}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <KPICard
                title="Quality Rating"
                value={`${performanceReport.summary.averageQualityRating.toFixed(1)}/5`}
                trend={{
                  value: performanceReport.summary.averageQualityRating * 20, // Convert to percentage
                  isPositive: performanceReport.summary.averageQualityRating >= 4.0,
                  period: selectedPeriod === 'week' ? 'Last Week' : 
                         selectedPeriod === 'month' ? 'Last Month' : 
                         'Last Quarter'
                }}
                color={performanceReport.summary.averageQualityRating >= 4.0 ? 'success' : 'warning'}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <KPICard
                title="On-Time Completion"
                value={`${performanceReport.summary.onTimeCompletionRate.toFixed(1)}%`}
                trend={{
                  value: performanceReport.summary.onTimeCompletionRate,
                  isPositive: performanceReport.summary.onTimeCompletionRate >= 90,
                  period: selectedPeriod === 'week' ? 'Last Week' : 
                         selectedPeriod === 'month' ? 'Last Month' : 
                         'Last Quarter'
                }}
                color={performanceReport.summary.onTimeCompletionRate >= 90 ? 'success' : 'warning'}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <KPICard
                title="Material Waste"
                value={`${performanceReport.summary.totalMaterialWaste.toFixed(1)}%`}
                trend={{
                  value: performanceReport.summary.totalMaterialWaste,
                  isPositive: performanceReport.summary.totalMaterialWaste <= 10,
                  period: selectedPeriod === 'week' ? 'Last Week' : 
                         selectedPeriod === 'month' ? 'Last Month' : 
                         'Last Quarter'
                }}
                color={performanceReport.summary.totalMaterialWaste <= 10 ? 'success' : 'error'}
              />
            </Grid>
          </Grid>
        </Box>
      )}

      {/* Detailed Performance Data */}
      <Card>
        <CardContent>
          <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tabs value={tabValue} onChange={handleTabChange}>
              <Tab label="Technician Performance" />
              <Tab label="Top Performers" />
              <Tab label="Improvement Areas" />
              <Tab label="Trends" />
            </Tabs>
          </Box>

          <TabPanel value={tabValue} index={0}>
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Technician</TableCell>
                    <TableCell align="right">Completed</TableCell>
                    <TableCell align="right">Efficiency</TableCell>
                    <TableCell align="right">Quality Rating</TableCell>
                    <TableCell align="right">Customer Satisfaction</TableCell>
                    <TableCell align="right">Material Accuracy</TableCell>
                    <TableCell align="right">Rework Count</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {performanceData.map((perf) => (
                    <TableRow key={perf.technicianId}>
                      <TableCell component="th" scope="row">
                        {perf.technicianName}
                      </TableCell>
                      <TableCell align="right">{perf.totalCompleted}</TableCell>
                      <TableCell align="right">
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Chip
                            label={`${perf.efficiency.toFixed(1)}%`}
                            color={getEfficiencyColor(perf.efficiency)}
                            size="small"
                          />
                        </Box>
                      </TableCell>
                      <TableCell align="right">
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Chip
                            label={`${perf.averageQualityRating.toFixed(1)}/5`}
                            color={getQualityColor(perf.averageQualityRating)}
                            size="small"
                          />
                        </Box>
                      </TableCell>
                      <TableCell align="right">
                        {perf.customerSatisfactionScore.toFixed(1)}/5
                      </TableCell>
                      <TableCell align="right">
                        {perf.materialAccuracy.toFixed(1)}%
                      </TableCell>
                      <TableCell align="right">
                        <Chip
                          label={perf.reworkCount}
                          color={perf.reworkCount === 0 ? 'success' : 'warning'}
                          size="small"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </TabPanel>

          <TabPanel value={tabValue} index={1}>
            {performanceReport?.summary.topPerformers && (
              <Grid container spacing={3}>
                {performanceReport.summary.topPerformers.map((performer, index) => (
                  <Grid item xs={12} md={4} key={`${performer.technicianId}-${performer.metric}`}>
                    <Card variant="outlined">
                      <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <CheckCircle color="success" />
                          <Box>
                            <Typography variant="h6">
                              {performer.technicianName}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Top in {performer.metric}
                            </Typography>
                            <Typography variant="h4" color="success.main">
                              {performer.score.toFixed(1)}
                              {performer.metric.includes('Rating') ? '/5' : 
                               performer.metric.includes('Efficiency') ? '%' : ''}
                            </Typography>
                          </Box>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </TabPanel>

          <TabPanel value={tabValue} index={2}>
            {performanceReport?.summary.improvementAreas && (
              <Grid container spacing={3}>
                {performanceReport.summary.improvementAreas.map((area, index) => (
                  <Grid item xs={12} key={index}>
                    <Card variant="outlined">
                      <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                          <Error color={area.impact === 'high' ? 'error' : 'warning'} />
                          <Box sx={{ flex: 1 }}>
                            <Typography variant="h6">
                              {area.area}
                            </Typography>
                            <Typography variant="body1" sx={{ mb: 1 }}>
                              {area.description}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              <strong>Recommendation:</strong> {area.recommendation}
                            </Typography>
                            <Chip
                              label={`${area.impact.toUpperCase()} IMPACT`}
                              color={area.impact === 'high' ? 'error' : 'warning'}
                              size="small"
                              sx={{ mt: 1 }}
                            />
                          </Box>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </TabPanel>

          <TabPanel value={tabValue} index={3}>
            {trends.length > 0 ? (
              <Grid container spacing={3}>
                {trends.map((trend, index) => (
                  <Grid item xs={12} md={6} key={index}>
                    <Card variant="outlined">
                      <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                          {getTrendIcon(trend.trend)}
                          <Typography variant="h6">
                            {trend.metric} Trend
                          </Typography>
                        </Box>
                        <Typography variant="body1">
                          Change: {trend.changePercentage > 0 ? '+' : ''}{trend.changePercentage.toFixed(1)}%
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Status: {trend.trend.charAt(0).toUpperCase() + trend.trend.slice(1)}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Typography variant="body1" color="text.secondary">
                Trend analysis requires historical data. Continue using the system to build trend history.
              </Typography>
            )}
          </TabPanel>
        </CardContent>
      </Card>

      {/* Export Report Dialog */}
      <Dialog open={reportDialogOpen} onClose={() => setReportDialogOpen(false)}>
        <DialogTitle>Export Performance Report</DialogTitle>
        <DialogContent>
          <Typography variant="body1">
            Export the current performance report for the selected period?
          </Typography>
          {performanceReport && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body2" color="text.secondary">
                Report Period: {performanceReport.period.startDate.toLocaleDateString()} - {performanceReport.period.endDate.toLocaleDateString()}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Total Work Orders: {performanceReport.summary.totalWorkOrders}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Technicians: {performanceReport.data.length}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReportDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleExportReport} variant="contained">
            Export
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PerformanceDashboard;