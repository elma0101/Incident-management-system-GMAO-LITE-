import React, { useState } from 'react';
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
  Tabs,
  Tab,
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
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ComposedChart,
  Area,
} from 'recharts';
import { EfficiencyMetricsReport } from '../../../services/workOrderReportingService';

interface EfficiencyMetricsViewProps {
  report: EfficiencyMetricsReport;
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
      id={`efficiency-tabpanel-${index}`}
      aria-labelledby={`efficiency-tab-${index}`}
      {...other}
    >
      {value === index && <Box>{children}</Box>}
    </div>
  );
}

export const EfficiencyMetricsView: React.FC<EfficiencyMetricsViewProps> = ({ report }) => {
  const [activeTab, setActiveTab] = useState(0);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const formatPercentage = (value: number) => `${value.toFixed(1)}%`;
  const formatHours = (minutes: number) => `${(minutes / 60).toFixed(1)}h`;

  const getEfficiencyColor = (efficiency: number) => {
    if (efficiency >= 90) return 'success';
    if (efficiency >= 70) return 'warning';
    return 'error';
  };

  const getBenchmarkStatus = (variance: number) => {
    if (Math.abs(variance) <= 5) return 'on_target';
    return variance > 0 ? 'above' : 'below';
  };

  const getBenchmarkIcon = (status: string) => {
    switch (status) {
      case 'above':
        return <TrendingUpIcon color="success" />;
      case 'below':
        return <TrendingDownIcon color="error" />;
      default:
        return <CheckCircleIcon color="success" />;
    }
  };

  const getQualityIcon = (rating: number) => {
    if (rating >= 4.5) return <CheckCircleIcon color="success" />;
    if (rating >= 3.5) return <WarningIcon color="warning" />;
    return <ErrorIcon color="error" />;
  };

  const radarData = [
    {
      metric: 'Time Efficiency',
      value: report.timeEfficiency.efficiencyRatio,
    },
    {
      metric: 'Material Efficiency',
      value: report.materialEfficiency.costEfficiencyRatio,
    },
    {
      metric: 'Quality Score',
      value: report.qualityMetrics.averageQualityRating * 20, // Scale to 100
    },
    {
      metric: 'First Time Fix',
      value: report.qualityMetrics.firstTimeFixRate,
    },
    {
      metric: 'Overall Efficiency',
      value: report.overallEfficiency,
    },
  ];

  return (
    <Box>
      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Overall Efficiency
              </Typography>
              <Typography variant="h3" color="primary">
                {formatPercentage(report.overallEfficiency)}
              </Typography>
              <LinearProgress
                variant="determinate"
                value={report.overallEfficiency}
                color={getEfficiencyColor(report.overallEfficiency) as any}
                sx={{ mt: 1 }}
              />
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Time Efficiency
              </Typography>
              <Typography variant="h3" color="success.main">
                {formatPercentage(report.timeEfficiency.efficiencyRatio)}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Avg: {formatHours(report.timeEfficiency.averageActualTime)} / 
                Est: {formatHours(report.timeEfficiency.averageEstimatedTime)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Material Efficiency
              </Typography>
              <Typography variant="h3" color="info.main">
                {formatPercentage(report.materialEfficiency.costEfficiencyRatio)}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Accuracy: {formatPercentage(report.materialEfficiency.materialAccuracyRate)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Quality Score
              </Typography>
              <Typography variant="h3" color="warning.main">
                {report.qualityMetrics.averageQualityRating.toFixed(1)}/5
              </Typography>
              <Box display="flex" alignItems="center" mt={1}>
                {getQualityIcon(report.qualityMetrics.averageQualityRating)}
                <Typography variant="body2" color="text.secondary" ml={1}>
                  First Time Fix: {formatPercentage(report.qualityMetrics.firstTimeFixRate)}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Tabs */}
      <Paper>
        <Tabs value={activeTab} onChange={handleTabChange} variant="scrollable" scrollButtons="auto">
          <Tab label="Overview" />
          <Tab label="Time Analysis" />
          <Tab label="Material Analysis" />
          <Tab label="Quality Metrics" />
          <Tab label="Benchmarks" />
        </Tabs>

        <TabPanel value={activeTab} index={0}>
          <Box p={3}>
            <Grid container spacing={3}>
              {/* Efficiency Radar Chart */}
              <Grid item xs={12} lg={6}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Efficiency Overview
                    </Typography>
                    <ResponsiveContainer width="100%" height={400}>
                      <RadarChart data={radarData}>
                        <PolarGrid />
                        <PolarAngleAxis dataKey="metric" />
                        <PolarRadiusAxis angle={90} domain={[0, 100]} />
                        <Radar
                          name="Efficiency"
                          dataKey="value"
                          stroke="#8884d8"
                          fill="#8884d8"
                          fillOpacity={0.6}
                        />
                        <Tooltip />
                      </RadarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </Grid>

              {/* Efficiency Trends */}
              <Grid item xs={12} lg={6}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Efficiency Trends
                    </Typography>
                    <ResponsiveContainer width="100%" height={400}>
                      <LineChart data={report.trendAnalysis}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis
                          dataKey="date"
                          tickFormatter={(value) => new Date(value).toLocaleDateString()}
                        />
                        <YAxis />
                        <Tooltip
                          labelFormatter={(value) => new Date(value).toLocaleDateString()}
                        />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="timeEfficiency"
                          stroke="#8884d8"
                          name="Time Efficiency"
                        />
                        <Line
                          type="monotone"
                          dataKey="materialEfficiency"
                          stroke="#82ca9d"
                          name="Material Efficiency"
                        />
                        <Line
                          type="monotone"
                          dataKey="qualityScore"
                          stroke="#ffc658"
                          name="Quality Score"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Box>
        </TabPanel>

        <TabPanel value={activeTab} index={1}>
          <Box p={3}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Time Efficiency Analysis
                </Typography>
                <Grid container spacing={3}>
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle1" gutterBottom>
                      Time Metrics
                    </Typography>
                    <Table size="small">
                      <TableBody>
                        <TableRow>
                          <TableCell>Average Estimated Time</TableCell>
                          <TableCell align="right">
                            {formatHours(report.timeEfficiency.averageEstimatedTime)}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Average Actual Time</TableCell>
                          <TableCell align="right">
                            {formatHours(report.timeEfficiency.averageActualTime)}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Efficiency Ratio</TableCell>
                          <TableCell align="right">
                            <Chip
                              label={formatPercentage(report.timeEfficiency.efficiencyRatio)}
                              color={getEfficiencyColor(report.timeEfficiency.efficiencyRatio) as any}
                            />
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>On-Time Completion Rate</TableCell>
                          <TableCell align="right">
                            {formatPercentage(report.timeEfficiency.onTimeCompletionRate)}
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Box>
        </TabPanel>

        <TabPanel value={activeTab} index={2}>
          <Box p={3}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Material Efficiency Analysis
                </Typography>
                <Grid container spacing={3}>
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle1" gutterBottom>
                      Cost Metrics
                    </Typography>
                    <Table size="small">
                      <TableBody>
                        <TableRow>
                          <TableCell>Average Estimated Cost</TableCell>
                          <TableCell align="right">
                            ${report.materialEfficiency.averageEstimatedCost.toFixed(2)}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Average Actual Cost</TableCell>
                          <TableCell align="right">
                            ${report.materialEfficiency.averageActualCost.toFixed(2)}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Cost Efficiency Ratio</TableCell>
                          <TableCell align="right">
                            <Chip
                              label={formatPercentage(report.materialEfficiency.costEfficiencyRatio)}
                              color={getEfficiencyColor(report.materialEfficiency.costEfficiencyRatio) as any}
                            />
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Material Accuracy Rate</TableCell>
                          <TableCell align="right">
                            {formatPercentage(report.materialEfficiency.materialAccuracyRate)}
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Box>
        </TabPanel>

        <TabPanel value={activeTab} index={3}>
          <Box p={3}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Quality Metrics Analysis
                </Typography>
                <Grid container spacing={3}>
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle1" gutterBottom>
                      Quality Indicators
                    </Typography>
                    <Table size="small">
                      <TableBody>
                        <TableRow>
                          <TableCell>Average Quality Rating</TableCell>
                          <TableCell align="right">
                            <Box display="flex" alignItems="center" justifyContent="flex-end">
                              {getQualityIcon(report.qualityMetrics.averageQualityRating)}
                              <Typography ml={1}>
                                {report.qualityMetrics.averageQualityRating.toFixed(1)}/5
                              </Typography>
                            </Box>
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>First Time Fix Rate</TableCell>
                          <TableCell align="right">
                            {formatPercentage(report.qualityMetrics.firstTimeFixRate)}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Rework Rate</TableCell>
                          <TableCell align="right">
                            <Typography color={report.qualityMetrics.reworkRate > 10 ? 'error' : 'inherit'}>
                              {formatPercentage(report.qualityMetrics.reworkRate)}
                            </Typography>
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Customer Satisfaction</TableCell>
                          <TableCell align="right">
                            {formatPercentage(report.qualityMetrics.customerSatisfactionScore)}
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Box>
        </TabPanel>

        <TabPanel value={activeTab} index={4}>
          <Box p={3}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Benchmark Comparison
                </Typography>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Metric</TableCell>
                        <TableCell align="right">Current Value</TableCell>
                        <TableCell align="right">Benchmark</TableCell>
                        <TableCell align="right">Variance</TableCell>
                        <TableCell align="center">Status</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {report.benchmarkComparison.map((benchmark) => (
                        <TableRow key={benchmark.metric}>
                          <TableCell>{benchmark.metric}</TableCell>
                          <TableCell align="right">{benchmark.currentValue.toFixed(1)}</TableCell>
                          <TableCell align="right">{benchmark.benchmarkValue.toFixed(1)}</TableCell>
                          <TableCell align="right">
                            <Typography
                              color={
                                benchmark.variance > 0
                                  ? benchmark.status === 'above' ? 'success.main' : 'error.main'
                                  : benchmark.variance < 0
                                  ? benchmark.status === 'below' ? 'error.main' : 'success.main'
                                  : 'text.primary'
                              }
                            >
                              {benchmark.variance > 0 ? '+' : ''}{benchmark.variance.toFixed(1)}%
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            {getBenchmarkIcon(benchmark.status)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Box>
        </TabPanel>
      </Paper>
    </Box>
  );