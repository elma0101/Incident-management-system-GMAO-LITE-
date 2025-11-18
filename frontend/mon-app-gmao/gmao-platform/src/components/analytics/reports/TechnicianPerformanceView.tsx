import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Avatar,
  LinearProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tabs,
  Tab,
} from '@mui/material';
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
  ScatterChart,
  Scatter,
} from 'recharts';
import { TechnicianPerformanceReport, TechnicianPerformance } from '../../../services/workOrderReportingService';

interface TechnicianPerformanceViewProps {
  report: TechnicianPerformanceReport;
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
      {value === index && <Box>{children}</Box>}
    </div>
  );
}

export const TechnicianPerformanceView: React.FC<TechnicianPerformanceViewProps> = ({ report }) => {
  const [activeTab, setActiveTab] = useState(0);
  const [selectedTechnician, setSelectedTechnician] = useState<string>('all');

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const getPerformanceColor = (value: number, threshold: { good: number; warning: number }) => {
    if (value >= threshold.good) return 'success';
    if (value >= threshold.warning) return 'warning';
    return 'error';
  };

  const getEfficiencyColor = (efficiency: number) => {
    if (efficiency >= 90) return 'success';
    if (efficiency >= 70) return 'warning';
    return 'error';
  };

  const formatPercentage = (value: number) => `${value.toFixed(1)}%`;

  const renderPerformanceCard = (technician: TechnicianPerformance) => (
    <Card key={technician.technicianId} sx={{ mb: 2 }}>
      <CardContent>
        <Box display="flex" alignItems="center" mb={2}>
          <Avatar sx={{ mr: 2, bgcolor: 'primary.main' }}>
            {technician.technicianName.charAt(0)}
          </Avatar>
          <Box flexGrow={1}>
            <Typography variant="h6">{technician.technicianName}</Typography>
            <Typography variant="body2" color="text.secondary">
              ID: {technician.technicianId}
            </Typography>
          </Box>
          <Chip
            label={`${technician.efficiency.toFixed(1)}% Efficiency`}
            color={getEfficiencyColor(technician.efficiency) as any}
          />
        </Box>

        <Grid container spacing={2}>
          <Grid item xs={6} sm={3}>
            <Typography variant="body2" color="text.secondary">
              Completed
            </Typography>
            <Typography variant="h6">{technician.totalCompleted}</Typography>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Typography variant="body2" color="text.secondary">
              In Progress
            </Typography>
            <Typography variant="h6">{technician.totalInProgress}</Typography>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Typography variant="body2" color="text.secondary">
              Overdue
            </Typography>
            <Typography variant="h6" color="error.main">
              {technician.totalOverdue}
            </Typography>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Typography variant="body2" color="text.secondary">
              Quality Rating
            </Typography>
            <Typography variant="h6">
              {technician.averageQualityRating.toFixed(1)}/5
            </Typography>
          </Grid>
        </Grid>

        <Box mt={2}>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Working Hours: {technician.totalWorkingHours.toFixed(1)}h
          </Typography>
          <LinearProgress
            variant="determinate"
            value={Math.min((technician.totalWorkingHours / 40) * 100, 100)}
            color={technician.totalWorkingHours > 40 ? 'warning' : 'primary'}
          />
        </Box>
      </CardContent>
    </Card>
  );

  const radarData = report.technicians.slice(0, 5).map(tech => ({
    technician: tech.technicianName.split(' ')[0],
    efficiency: tech.efficiency,
    quality: tech.averageQualityRating * 20, // Scale to 100
    satisfaction: tech.customerSatisfactionScore,
    completionRate: (tech.totalCompleted / tech.totalAssigned) * 100,
  }));

  return (
    <Box>
      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Total Technicians
              </Typography>
              <Typography variant="h3" color="primary">
                {report.technicians.length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Avg Efficiency
              </Typography>
              <Typography variant="h3" color="success.main">
                {formatPercentage(report.averageMetrics.efficiency)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Avg Quality Rating
              </Typography>
              <Typography variant="h3" color="info.main">
                {report.averageMetrics.averageQualityRating.toFixed(1)}/5
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Total Working Hours
              </Typography>
              <Typography variant="h3" color="warning.main">
                {report.averageMetrics.totalWorkingHours.toFixed(0)}h
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Tabs */}
      <Paper>
        <Tabs value={activeTab} onChange={handleTabChange} variant="scrollable" scrollButtons="auto">
          <Tab label="Overview" />
          <Tab label="Top Performers" />
          <Tab label="Performance Trends" />
          <Tab label="Workload Distribution" />
          <Tab label="Detailed Analysis" />
        </Tabs>

        <TabPanel value={activeTab} index={0}>
          <Box p={3}>
            <Grid container spacing={3}>
              {/* Performance Radar Chart */}
              <Grid item xs={12} lg={6}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Performance Comparison (Top 5)
                    </Typography>
                    <ResponsiveContainer width="100%" height={400}>
                      <RadarChart data={radarData}>
                        <PolarGrid />
                        <PolarAngleAxis dataKey="technician" />
                        <PolarRadiusAxis angle={90} domain={[0, 100]} />
                        <Radar
                          name="Efficiency"
                          dataKey="efficiency"
                          stroke="#8884d8"
                          fill="#8884d8"
                          fillOpacity={0.6}
                        />
                        <Radar
                          name="Quality"
                          dataKey="quality"
                          stroke="#82ca9d"
                          fill="#82ca9d"
                          fillOpacity={0.6}
                        />
                        <Radar
                          name="Satisfaction"
                          dataKey="satisfaction"
                          stroke="#ffc658"
                          fill="#ffc658"
                          fillOpacity={0.6}
                        />
                        <Legend />
                      </RadarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </Grid>

              {/* Efficiency vs Quality Scatter */}
              <Grid item xs={12} lg={6}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Efficiency vs Quality
                    </Typography>
                    <ResponsiveContainer width="100%" height={400}>
                      <ScatterChart
                        data={report.technicians.map(tech => ({
                          efficiency: tech.efficiency,
                          quality: tech.averageQualityRating,
                          name: tech.technicianName,
                        }))}
                      >
                        <CartesianGrid />
                        <XAxis
                          type="number"
                          dataKey="efficiency"
                          name="Efficiency"
                          unit="%"
                          domain={[0, 120]}
                        />
                        <YAxis
                          type="number"
                          dataKey="quality"
                          name="Quality"
                          unit="/5"
                          domain={[0, 5]}
                        />
                        <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                        <Scatter name="Technicians" dataKey="quality" fill="#8884d8" />
                      </ScatterChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Box>
        </TabPanel>

        <TabPanel value={activeTab} index={1}>
          <Box p={3}>
            <Typography variant="h6" gutterBottom>
              Top Performers
            </Typography>
            <Grid container spacing={2}>
              {report.topPerformers.map((technician) => (
                <Grid item xs={12} md={6} lg={4} key={technician.technicianId}>
                  {renderPerformanceCard(technician)}
                </Grid>
              ))}
            </Grid>
          </Box>
        </TabPanel>

        <TabPanel value={activeTab} index={2}>
          <Box p={3}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Performance Trends Over Time
                </Typography>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart>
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
                    {report.performanceTrends.slice(0, 5).map((trend, index) => (
                      <Line
                        key={trend.technicianId}
                        type="monotone"
                        dataKey="value"
                        data={trend.trends}
                        stroke={`hsl(${index * 60}, 70%, 50%)`}
                        name={trend.technicianName}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Box>
        </TabPanel>

        <TabPanel value={activeTab} index={3}>
          <Box p={3}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Workload Distribution
                </Typography>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={report.workloadDistribution}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="technicianName" angle={-45} textAnchor="end" height={100} />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="assignedCount" fill="#8884d8" name="Assigned" />
                    <Bar dataKey="completedCount" fill="#82ca9d" name="Completed" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Box>
        </TabPanel>

        <TabPanel value={activeTab} index={4}>
          <Box p={3}>
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Technician</TableCell>
                    <TableCell align="right">Assigned</TableCell>
                    <TableCell align="right">Completed</TableCell>
                    <TableCell align="right">In Progress</TableCell>
                    <TableCell align="right">Overdue</TableCell>
                    <TableCell align="right">Efficiency</TableCell>
                    <TableCell align="right">Quality</TableCell>
                    <TableCell align="right">Satisfaction</TableCell>
                    <TableCell align="right">Working Hours</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {report.technicians.map((technician) => (
                    <TableRow key={technician.technicianId}>
                      <TableCell>
                        <Box display="flex" alignItems="center">
                          <Avatar sx={{ mr: 1, width: 32, height: 32 }}>
                            {technician.technicianName.charAt(0)}
                          </Avatar>
                          {technician.technicianName}
                        </Box>
                      </TableCell>
                      <TableCell align="right">{technician.totalAssigned}</TableCell>
                      <TableCell align="right">{technician.totalCompleted}</TableCell>
                      <TableCell align="right">{technician.totalInProgress}</TableCell>
                      <TableCell align="right">
                        <Typography color={technician.totalOverdue > 0 ? 'error' : 'inherit'}>
                          {technician.totalOverdue}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Chip
                          label={formatPercentage(technician.efficiency)}
                          color={getEfficiencyColor(technician.efficiency) as any}
                          size="small"
                        />
                      </TableCell>
                      <TableCell align="right">
                        {technician.averageQualityRating.toFixed(1)}/5
                      </TableCell>
                      <TableCell align="right">
                        {technician.customerSatisfactionScore.toFixed(1)}%
                      </TableCell>
                      <TableCell align="right">
                        {technician.totalWorkingHours.toFixed(1)}h
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </TabPanel>
      </Paper>
    </Box>
  );
};