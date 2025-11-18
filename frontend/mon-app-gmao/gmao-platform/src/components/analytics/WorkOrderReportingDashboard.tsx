import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Chip,
  IconButton,
  Tooltip,
  CircularProgress,
  Alert,
  Tabs,
  Tab,
  Paper,
} from '@mui/material';
import {
  Download as DownloadIcon,
  Refresh as RefreshIcon,
  DateRange as DateRangeIcon,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Remove as StableIcon,
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import {
  workOrderReportingService,
  ReportType,
  DateRange,
  ReportFilters,
  CompletionReport,
  TechnicianPerformanceReport,
  MaterialUsageReport,
  EfficiencyMetricsReport,
  KPIReport,
} from '../../services/workOrderReportingService';
import { CompletionReportView } from './reports/CompletionReportView';
import { TechnicianPerformanceView } from './reports/TechnicianPerformanceView';
import { MaterialUsageReportView } from './reports/MaterialUsageReportView';
import { EfficiencyMetricsView } from './reports/EfficiencyMetricsView';
import { KPIReportView } from './reports/KPIReportView';

interface WorkOrderReportingDashboardProps {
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
      id={`report-tabpanel-${index}`}
      aria-labelledby={`report-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

export const WorkOrderReportingDashboard: React.FC<WorkOrderReportingDashboardProps> = ({
  className,
}) => {
  const [activeTab, setActiveTab] = useState(0);
  const [dateRange, setDateRange] = useState<DateRange>({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
    endDate: new Date(),
  });
  const [filters, setFilters] = useState<ReportFilters>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Report data states
  const [completionReport, setCompletionReport] = useState<CompletionReport | null>(null);
  const [performanceReport, setPerformanceReport] = useState<TechnicianPerformanceReport | null>(null);
  const [materialReport, setMaterialReport] = useState<MaterialUsageReport | null>(null);
  const [efficiencyReport, setEfficiencyReport] = useState<EfficiencyMetricsReport | null>(null);
  const [kpiReport, setKpiReport] = useState<KPIReport | null>(null);

  const reportTabs = [
    { label: 'Overview', type: ReportType.KPI_DASHBOARD },
    { label: 'Completion', type: ReportType.COMPLETION_SUMMARY },
    { label: 'Performance', type: ReportType.TECHNICIAN_PERFORMANCE },
    { label: 'Materials', type: ReportType.MATERIAL_USAGE },
    { label: 'Efficiency', type: ReportType.EFFICIENCY_METRICS },
  ];

  useEffect(() => {
    loadReports();
  }, [dateRange, filters]);

  const loadReports = async () => {
    setLoading(true);
    setError(null);

    try {
      const [kpi, completion, performance, material, efficiency] = await Promise.all([
        workOrderReportingService.generateKPIReport(dateRange, filters),
        workOrderReportingService.generateCompletionReport(dateRange, filters),
        workOrderReportingService.generateTechnicianPerformanceReport(dateRange, filters),
        workOrderReportingService.generateMaterialUsageReport(dateRange, filters),
        workOrderReportingService.generateEfficiencyMetricsReport(dateRange, filters),
      ]);

      setKpiReport(kpi);
      setCompletionReport(completion);
      setPerformanceReport(performance);
      setMaterialReport(material);
      setEfficiencyReport(efficiency);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const handleDateRangeChange = (field: 'startDate' | 'endDate', value: Date | null) => {
    if (value) {
      setDateRange(prev => ({
        ...prev,
        [field]: value,
      }));
    }
  };

  const handleFilterChange = (field: keyof ReportFilters, value: string[]) => {
    setFilters(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleExportReport = async (format: 'pdf' | 'excel' | 'csv') => {
    try {
      setLoading(true);
      const reportType = reportTabs[activeTab].type;
      const blob = await workOrderReportingService.exportReport(
        reportType,
        dateRange,
        format,
        filters
      );

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `work-order-report-${reportType}-${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export report');
    } finally {
      setLoading(false);
    }
  };

  const renderKPICard = (title: string, value: string, trend: 'up' | 'down' | 'stable', status: 'good' | 'warning' | 'critical') => {
    const getTrendIcon = () => {
      switch (trend) {
        case 'up':
          return <TrendingUpIcon color={status === 'good' ? 'success' : 'error'} />;
        case 'down':
          return <TrendingDownIcon color={status === 'good' ? 'success' : 'error'} />;
        default:
          return <StableIcon color="action" />;
      }
    };

    const getStatusColor = () => {
      switch (status) {
        case 'good':
          return 'success.main';
        case 'warning':
          return 'warning.main';
        case 'critical':
          return 'error.main';
        default:
          return 'text.primary';
      }
    };

    return (
      <Card>
        <CardContent>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="body2" color="text.secondary">
                {title}
              </Typography>
              <Typography variant="h4" sx={{ color: getStatusColor() }}>
                {value}
              </Typography>
            </Box>
            <Box>
              {getTrendIcon()}
            </Box>
          </Box>
        </CardContent>
      </Card>
    );
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box className={className}>
        {/* Header */}
        <Box mb={3}>
          <Typography variant="h4" gutterBottom>
            Work Order Reports & Analytics
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Comprehensive reporting and analytics for work order management
          </Typography>
        </Box>

        {/* Controls */}
        <Paper sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={3}>
              <DatePicker
                label="Start Date"
                value={dateRange.startDate}
                onChange={(value) => handleDateRangeChange('startDate', value)}
                renderInput={(params) => <TextField {...params} fullWidth size="small" />}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <DatePicker
                label="End Date"
                value={dateRange.endDate}
                onChange={(value) => handleDateRangeChange('endDate', value)}
                renderInput={(params) => <TextField {...params} fullWidth size="small" />}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <Box display="flex" gap={1}>
                <Tooltip title="Refresh Reports">
                  <IconButton onClick={loadReports} disabled={loading}>
                    <RefreshIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Export as PDF">
                  <IconButton onClick={() => handleExportReport('pdf')} disabled={loading}>
                    <DownloadIcon />
                  </IconButton>
                </Tooltip>
              </Box>
            </Grid>
          </Grid>
        </Paper>

        {/* Error Alert */}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {/* Loading Indicator */}
        {loading && (
          <Box display="flex" justifyContent="center" my={4}>
            <CircularProgress />
          </Box>
        )}

        {/* KPI Overview Cards */}
        {kpiReport && !loading && (
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={3}>
              {renderKPICard(
                'Completion Rate',
                workOrderReportingService.formatPercentage(kpiReport.completionRate.value),
                kpiReport.completionRate.trend,
                kpiReport.completionRate.status
              )}
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              {renderKPICard(
                'Avg Response Time',
                workOrderReportingService.formatDuration(kpiReport.averageResponseTime.value),
                kpiReport.averageResponseTime.trend,
                kpiReport.averageResponseTime.status
              )}
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              {renderKPICard(
                'Customer Satisfaction',
                `${kpiReport.customerSatisfaction.value.toFixed(1)}/5`,
                kpiReport.customerSatisfaction.trend,
                kpiReport.customerSatisfaction.status
              )}
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              {renderKPICard(
                'Cost per Work Order',
                workOrderReportingService.formatCurrency(kpiReport.costPerWorkOrder.value),
                kpiReport.costPerWorkOrder.trend,
                kpiReport.costPerWorkOrder.status
              )}
            </Grid>
          </Grid>
        )}

        {/* Report Tabs */}
        <Paper>
          <Tabs
            value={activeTab}
            onChange={handleTabChange}
            variant="scrollable"
            scrollButtons="auto"
          >
            {reportTabs.map((tab, index) => (
              <Tab key={index} label={tab.label} />
            ))}
          </Tabs>

          <TabPanel value={activeTab} index={0}>
            {kpiReport && <KPIReportView report={kpiReport} />}
          </TabPanel>

          <TabPanel value={activeTab} index={1}>
            {completionReport && <CompletionReportView report={completionReport} />}
          </TabPanel>

          <TabPanel value={activeTab} index={2}>
            {performanceReport && <TechnicianPerformanceView report={performanceReport} />}
          </TabPanel>

          <TabPanel value={activeTab} index={3}>
            {materialReport && <MaterialUsageReportView report={materialReport} />}
          </TabPanel>

          <TabPanel value={activeTab} index={4}>
            {efficiencyReport && <EfficiencyMetricsView report={efficiencyReport} />}
          </TabPanel>
        </Paper>
      </Box>
    </LocalizationProvider>
  );
};