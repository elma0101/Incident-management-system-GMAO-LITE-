import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  LinearProgress,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Alert,
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Remove as StableIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
} from '@mui/icons-material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { KPIReport } from '../../../services/workOrderReportingService';

interface KPIReportViewProps {
  report: KPIReport;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

export const KPIReportView: React.FC<KPIReportViewProps> = ({ report }) => {
  const formatPercentage = (value: number) => `${value.toFixed(1)}%`;
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };
  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up':
        return <TrendingUpIcon color="success" />;
      case 'down':
        return <TrendingDownIcon color="error" />;
      default:
        return <StableIcon color="action" />;
    }
  };

  const getStatusIcon = (status: 'good' | 'warning' | 'critical') => {
    switch (status) {
      case 'good':
        return <CheckCircleIcon color="success" />;
      case 'warning':
        return <WarningIcon color="warning" />;
      case 'critical':
        return <ErrorIcon color="error" />;
      default:
        return <CheckCircleIcon color="success" />;
    }
  };

  const getStatusColor = (status: 'good' | 'warning' | 'critical') => {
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

  const kpiData = [
    {
      name: 'Completion Rate',
      value: report.completionRate.value,
      target: report.completionRate.target,
      status: report.completionRate.status,
    },
    {
      name: 'Response Time',
      value: report.averageResponseTime.value,
      target: report.averageResponseTime.target,
      status: report.averageResponseTime.status,
    },
    {
      name: 'Customer Satisfaction',
      value: report.customerSatisfaction.value,
      target: report.customerSatisfaction.target,
      status: report.customerSatisfaction.status,
    },
    {
      name: 'First Time Fix',
      value: report.firstTimeFixRate.value,
      target: report.firstTimeFixRate.target,
      status: report.firstTimeFixRate.status,
    },
    {
      name: 'Material Accuracy',
      value: report.materialAccuracy.value,
      target: report.materialAccuracy.target,
      status: report.materialAccuracy.status,
    },
    {
      name: 'Technician Utilization',
      value: report.technicianUtilization.value,
      target: report.technicianUtilization.target,
      status: report.technicianUtilization.status,
    },
  ];

  const criticalKPIs = kpiData.filter(kpi => kpi.status === 'critical');
  const warningKPIs = kpiData.filter(kpi => kpi.status === 'warning');

  return (
    <Box>
      {/* Alerts for Critical KPIs */}
      {criticalKPIs.length > 0 && (
        <Alert severity="error" sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom>
            Critical KPIs Detected
          </Typography>
          <Typography variant="body2">
            {criticalKPIs.length} KPI(s) are below critical thresholds and require immediate attention.
          </Typography>
        </Alert>
      )}

      {warningKPIs.length > 0 && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom>
            KPIs Requiring Attention
          </Typography>
          <Typography variant="body2">
            {warningKPIs.length} KPI(s) are below target and may need improvement.
          </Typography>
        </Alert>
      )}

      {/* KPI Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={4}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6" color="text.secondary">
                  Completion Rate
                </Typography>
                {getTrendIcon(report.completionRate.trend)}
              </Box>
              <Typography variant="h3" sx={{ color: getStatusColor(report.completionRate.status) }}>
                {formatPercentage(report.completionRate.value)}
              </Typography>
              <Box display="flex" alignItems="center" mt={1}>
                {getStatusIcon(report.completionRate.status)}
                <Typography variant="body2" color="text.secondary" ml={1}>
                  Target: {formatPercentage(report.completionRate.target)}
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={(report.completionRate.value / report.completionRate.target) * 100}
                color={report.completionRate.status === 'good' ? 'success' : 
                       report.completionRate.status === 'warning' ? 'warning' : 'error'}
                sx={{ mt: 1 }}
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6" color="text.secondary">
                  Avg Response Time
                </Typography>
                {getTrendIcon(report.averageResponseTime.trend)}
              </Box>
              <Typography variant="h3" sx={{ color: getStatusColor(report.averageResponseTime.status) }}>
                {formatDuration(report.averageResponseTime.value)}
              </Typography>
              <Box display="flex" alignItems="center" mt={1}>
                {getStatusIcon(report.averageResponseTime.status)}
                <Typography variant="body2" color="text.secondary" ml={1}>
                  Target: {formatDuration(report.averageResponseTime.target)}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6" color="text.secondary">
                  Customer Satisfaction
                </Typography>
                {getTrendIcon(report.customerSatisfaction.trend)}
              </Box>
              <Typography variant="h3" sx={{ color: getStatusColor(report.customerSatisfaction.status) }}>
                {report.customerSatisfaction.value.toFixed(1)}/5
              </Typography>
              <Box display="flex" alignItems="center" mt={1}>
                {getStatusIcon(report.customerSatisfaction.status)}
                <Typography variant="body2" color="text.secondary" ml={1}>
                  Target: {report.customerSatisfaction.target.toFixed(1)}/5
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6" color="text.secondary">
                  First Time Fix Rate
                </Typography>
                {getTrendIcon(report.firstTimeFixRate.trend)}
              </Box>
              <Typography variant="h3" sx={{ color: getStatusColor(report.firstTimeFixRate.status) }}>
                {formatPercentage(report.firstTimeFixRate.value)}
              </Typography>
              <Box display="flex" alignItems="center" mt={1}>
                {getStatusIcon(report.firstTimeFixRate.status)}
                <Typography variant="body2" color="text.secondary" ml={1}>
                  Target: {formatPercentage(report.firstTimeFixRate.target)}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6" color="text.secondary">
                  Material Accuracy
                </Typography>
                {getTrendIcon(report.materialAccuracy.trend)}
              </Box>
              <Typography variant="h3" sx={{ color: getStatusColor(report.materialAccuracy.status) }}>
                {formatPercentage(report.materialAccuracy.value)}
              </Typography>
              <Box display="flex" alignItems="center" mt={1}>
                {getStatusIcon(report.materialAccuracy.status)}
                <Typography variant="body2" color="text.secondary" ml={1}>
                  Target: {formatPercentage(report.materialAccuracy.target)}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6" color="text.secondary">
                  Cost per Work Order
                </Typography>
                {getTrendIcon(report.costPerWorkOrder.trend)}
              </Box>
              <Typography variant="h3" sx={{ color: getStatusColor(report.costPerWorkOrder.status) }}>
                {formatCurrency(report.costPerWorkOrder.value)}
              </Typography>
              <Box display="flex" alignItems="center" mt={1}>
                {getStatusIcon(report.costPerWorkOrder.status)}
                <Typography variant="body2" color="text.secondary" ml={1}>
                  Target: {formatCurrency(report.costPerWorkOrder.target)}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Charts */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {/* KPI Performance Chart */}
        <Grid item xs={12} lg={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                KPI Performance vs Targets
              </Typography>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={kpiData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="value" fill="#8884d8" name="Current Value" />
                  <Bar dataKey="target" fill="#82ca9d" name="Target" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* KPI Status Distribution */}
        <Grid item xs={12} lg={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                KPI Status Distribution
              </Typography>
              <ResponsiveContainer width="100%" height={400}>
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Good', value: kpiData.filter(k => k.status === 'good').length, color: '#4caf50' },
                      { name: 'Warning', value: kpiData.filter(k => k.status === 'warning').length, color: '#ff9800' },
                      { name: 'Critical', value: kpiData.filter(k => k.status === 'critical').length, color: '#f44336' },
                    ]}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={120}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {[
                      { name: 'Good', value: kpiData.filter(k => k.status === 'good').length, color: '#4caf50' },
                      { name: 'Warning', value: kpiData.filter(k => k.status === 'warning').length, color: '#ff9800' },
                      { name: 'Critical', value: kpiData.filter(k => k.status === 'critical').length, color: '#f44336' },
                    ].map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Detailed KPI Table */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Detailed KPI Analysis
          </Typography>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>KPI</TableCell>
                  <TableCell align="right">Current Value</TableCell>
                  <TableCell align="right">Target</TableCell>
                  <TableCell align="right">Variance</TableCell>
                  <TableCell align="center">Trend</TableCell>
                  <TableCell align="center">Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                <TableRow>
                  <TableCell>Completion Rate</TableCell>
                  <TableCell align="right">{formatPercentage(report.completionRate.value)}</TableCell>
                  <TableCell align="right">{formatPercentage(report.completionRate.target)}</TableCell>
                  <TableCell align="right">
                    <Typography
                      color={report.completionRate.variance >= 0 ? 'success.main' : 'error.main'}
                    >
                      {report.completionRate.variance >= 0 ? '+' : ''}{report.completionRate.variance.toFixed(1)}%
                    </Typography>
                  </TableCell>
                  <TableCell align="center">{getTrendIcon(report.completionRate.trend)}</TableCell>
                  <TableCell align="center">
                    <Chip
                      label={report.completionRate.status}
                      color={
                        report.completionRate.status === 'good' ? 'success' :
                        report.completionRate.status === 'warning' ? 'warning' : 'error'
                      }
                      size="small"
                    />
                  </TableCell>
                </TableRow>

                <TableRow>
                  <TableCell>Average Response Time</TableCell>
                  <TableCell align="right">{formatDuration(report.averageResponseTime.value)}</TableCell>
                  <TableCell align="right">{formatDuration(report.averageResponseTime.target)}</TableCell>
                  <TableCell align="right">
                    <Typography
                      color={report.averageResponseTime.variance <= 0 ? 'success.main' : 'error.main'}
                    >
                      {report.averageResponseTime.variance >= 0 ? '+' : ''}{report.averageResponseTime.variance.toFixed(1)}%
                    </Typography>
                  </TableCell>
                  <TableCell align="center">{getTrendIcon(report.averageResponseTime.trend)}</TableCell>
                  <TableCell align="center">
                    <Chip
                      label={report.averageResponseTime.status}
                      color={
                        report.averageResponseTime.status === 'good' ? 'success' :
                        report.averageResponseTime.status === 'warning' ? 'warning' : 'error'
                      }
                      size="small"
                    />
                  </TableCell>
                </TableRow>

                <TableRow>
                  <TableCell>Customer Satisfaction</TableCell>
                  <TableCell align="right">{report.customerSatisfaction.value.toFixed(1)}/5</TableCell>
                  <TableCell align="right">{report.customerSatisfaction.target.toFixed(1)}/5</TableCell>
                  <TableCell align="right">
                    <Typography
                      color={report.customerSatisfaction.variance >= 0 ? 'success.main' : 'error.main'}
                    >
                      {report.customerSatisfaction.variance >= 0 ? '+' : ''}{report.customerSatisfaction.variance.toFixed(1)}%
                    </Typography>
                  </TableCell>
                  <TableCell align="center">{getTrendIcon(report.customerSatisfaction.trend)}</TableCell>
                  <TableCell align="center">
                    <Chip
                      label={report.customerSatisfaction.status}
                      color={
                        report.customerSatisfaction.status === 'good' ? 'success' :
                        report.customerSatisfaction.status === 'warning' ? 'warning' : 'error'
                      }
                      size="small"
                    />
                  </TableCell>
                </TableRow>

                <TableRow>
                  <TableCell>First Time Fix Rate</TableCell>
                  <TableCell align="right">{formatPercentage(report.firstTimeFixRate.value)}</TableCell>
                  <TableCell align="right">{formatPercentage(report.firstTimeFixRate.target)}</TableCell>
                  <TableCell align="right">
                    <Typography
                      color={report.firstTimeFixRate.variance >= 0 ? 'success.main' : 'error.main'}
                    >
                      {report.firstTimeFixRate.variance >= 0 ? '+' : ''}{report.firstTimeFixRate.variance.toFixed(1)}%
                    </Typography>
                  </TableCell>
                  <TableCell align="center">{getTrendIcon(report.firstTimeFixRate.trend)}</TableCell>
                  <TableCell align="center">
                    <Chip
                      label={report.firstTimeFixRate.status}
                      color={
                        report.firstTimeFixRate.status === 'good' ? 'success' :
                        report.firstTimeFixRate.status === 'warning' ? 'warning' : 'error'
                      }
                      size="small"
                    />
                  </TableCell>
                </TableRow>

                <TableRow>
                  <TableCell>Material Accuracy</TableCell>
                  <TableCell align="right">{formatPercentage(report.materialAccuracy.value)}</TableCell>
                  <TableCell align="right">{formatPercentage(report.materialAccuracy.target)}</TableCell>
                  <TableCell align="right">
                    <Typography
                      color={report.materialAccuracy.variance >= 0 ? 'success.main' : 'error.main'}
                    >
                      {report.materialAccuracy.variance >= 0 ? '+' : ''}{report.materialAccuracy.variance.toFixed(1)}%
                    </Typography>
                  </TableCell>
                  <TableCell align="center">{getTrendIcon(report.materialAccuracy.trend)}</TableCell>
                  <TableCell align="center">
                    <Chip
                      label={report.materialAccuracy.status}
                      color={
                        report.materialAccuracy.status === 'good' ? 'success' :
                        report.materialAccuracy.status === 'warning' ? 'warning' : 'error'
                      }
                      size="small"
                    />
                  </TableCell>
                </TableRow>

                <TableRow>
                  <TableCell>Technician Utilization</TableCell>
                  <TableCell align="right">{formatPercentage(report.technicianUtilization.value)}</TableCell>
                  <TableCell align="right">{formatPercentage(report.technicianUtilization.target)}</TableCell>
                  <TableCell align="right">
                    <Typography
                      color={report.technicianUtilization.variance >= 0 ? 'success.main' : 'error.main'}
                    >
                      {report.technicianUtilization.variance >= 0 ? '+' : ''}{report.technicianUtilization.variance.toFixed(1)}%
                    </Typography>
                  </TableCell>
                  <TableCell align="center">{getTrendIcon(report.technicianUtilization.trend)}</TableCell>
                  <TableCell align="center">
                    <Chip
                      label={report.technicianUtilization.status}
                      color={
                        report.technicianUtilization.status === 'good' ? 'success' :
                        report.technicianUtilization.status === 'warning' ? 'warning' : 'error'
                      }
                      size="small"
                    />
                  </TableCell>
                </TableRow>

                <TableRow>
                  <TableCell>Cost per Work Order</TableCell>
                  <TableCell align="right">{formatCurrency(report.costPerWorkOrder.value)}</TableCell>
                  <TableCell align="right">{formatCurrency(report.costPerWorkOrder.target)}</TableCell>
                  <TableCell align="right">
                    <Typography
                      color={report.costPerWorkOrder.variance <= 0 ? 'success.main' : 'error.main'}
                    >
                      {report.costPerWorkOrder.variance >= 0 ? '+' : ''}{report.costPerWorkOrder.variance.toFixed(1)}%
                    </Typography>
                  </TableCell>
                  <TableCell align="center">{getTrendIcon(report.costPerWorkOrder.trend)}</TableCell>
                  <TableCell align="center">
                    <Chip
                      label={report.costPerWorkOrder.status}
                      color={
                        report.costPerWorkOrder.status === 'good' ? 'success' :
                        report.costPerWorkOrder.status === 'warning' ? 'warning' : 'error'
                      }
                      size="small"
                    />
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>
    </Box>
  );
};