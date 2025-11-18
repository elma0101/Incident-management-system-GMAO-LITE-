import React from 'react';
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
  Divider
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
import { LocationOn, PrecisionManufacturing, Category, CalendarMonth } from '@mui/icons-material';
import KPICard from './KPICard';

const AnalyticsDashboard: React.FC = () => {
  // Mock data for charts
  const downtimeData = [
    { name: 'Washing BOILER XSLT - 1', value: 180 },
    { name: 'CCTV camera', value: 140 },
    { name: 'CNC ROUTER 01', value: 120 },
    { name: 'Fire Assembly GXRT', value: 100 },
    { name: 'CNC ROUTER 02', value: 80 },
    { name: 'CCTV Fisheye camera', value: 60 }
  ];

  const pieData = [
    { name: 'Urgent', value: 30, color: '#C62828' },
    { name: 'One off tasks', value: 25, color: '#F57C00' },
    { name: 'Maintenance', value: 25, color: '#2E7D32' },
    { name: 'Stopped by operator', value: 20, color: '#0288D1' }
  ];

  const taskStatusData = [
    { status: 'Completed', count: 0, color: '#2E7D32' },
    { status: 'Delayed', count: 0, color: '#C62828' },
    { status: 'For confirmation', count: 0, color: '#F57C00' },
    { status: 'In progress', count: 0, color: '#0288D1' },
    { status: 'On hold', count: 0, color: '#9E9E9E' },
    { status: 'Upcoming', count: 4, color: '#1565C0' },
    { status: 'Missed', count: 0, color: '#C62828' },
    { status: 'Canceled', count: 0, color: '#757575' }
  ];

  return (
    <Box>
      {/* Header */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" sx={{ fontWeight: 600 }}>
          Analytics
        </Typography>
        <Stack direction="row" spacing={2}>
          <TextField
            label="From"
            type="date"
            defaultValue="2025-01-01"
            size="small"
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            label="To"
            type="date"
            defaultValue="2025-01-31"
            size="small"
            InputLabelProps={{ shrink: true }}
          />
          <Button variant="outlined" startIcon={<LocationOn />}>
            Location
          </Button>
          <Button variant="outlined" startIcon={<PrecisionManufacturing />}>
            Machines
          </Button>
          <Button variant="outlined" startIcon={<Category />}>
            Machine type
          </Button>
          <Button variant="outlined" startIcon={<CalendarMonth />}>
            Task category
          </Button>
        </Stack>
      </Stack>

      {/* Summary Section */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Summary
          </Typography>
          <Button variant="text" size="small">
            Expand
          </Button>
        </Stack>

        <Stack direction="row" spacing={3}>
          <KPICard
            title="0h 0m Machine downtime"
            value="0"
            subtitle="Total downtime of all tasks"
            color="primary"
            trend={{ value: 100, isPositive: true, period: "versus previous period" }}
          />
          <KPICard
            title="0h 0m Downtime due to emergency"
            value="0"
            subtitle="Total downtime due to emergency"
            color="error"
            trend={{ value: 100, isPositive: true, period: "versus previous period" }}
          />
          <KPICard
            title="0h 0m Preventive maintenance"
            value="0"
            subtitle="Total downtime of periodic and conditional tasks"
            color="success"
            trend={{ value: 100, isPositive: true, period: "versus previous period" }}
          />
          <KPICard
            title="0h 0m Mean time to recover (MTTR)"
            value="0"
            subtitle="Includes urgent and one-off tasks"
            color="warning"
            trend={{ value: 100, isPositive: true, period: "versus previous period" }}
          />
        </Stack>
      </Paper>

      {/* Charts Section */}
      <Stack direction="row" spacing={3} mb={3}>
        {/* Total downtime chart */}
        <Paper sx={{ flex: 1, p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
            Total downtime
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            The graph shows the downtime for the tasks by type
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
            Percentage distribution by reasons
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            The graph shows the aggregated downtime for the entire requested period with a breakdown by reason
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
          Machines with the highest total downtime
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={3}>
          Combined graph illustrating all registered downtime in the selected period
        </Typography>
        
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <Typography color="text.secondary">No items</Typography>
        </Box>

        {/* Legend */}
        <Stack direction="row" spacing={3} mt={2}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <Box sx={{ width: 16, height: 16, backgroundColor: '#C62828', borderRadius: 1 }} />
            <Typography variant="body2">Urgent</Typography>
          </Stack>
          <Stack direction="row" alignItems="center" spacing={1}>
            <Box sx={{ width: 16, height: 16, backgroundColor: '#F57C00', borderRadius: 1 }} />
            <Typography variant="body2">One off tasks</Typography>
          </Stack>
          <Stack direction="row" alignItems="center" spacing={1}>
            <Box sx={{ width: 16, height: 16, backgroundColor: '#2E7D32', borderRadius: 1 }} />
            <Typography variant="body2">Maintenance</Typography>
          </Stack>
          <Stack direction="row" alignItems="center" spacing={1}>
            <Box sx={{ width: 16, height: 16, backgroundColor: '#0288D1', borderRadius: 1 }} />
            <Typography variant="body2">Stopped by operator</Typography>
          </Stack>
        </Stack>
      </Paper>

      {/* Bottom charts */}
      <Stack direction="row" spacing={3}>
        <Paper sx={{ flex: 1, p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
            With the highest downtime due to urgent tasks
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            The graph shows the top 10 machines with the longest downtime due to urgent tasks
          </Typography>
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography color="text.secondary">No items</Typography>
          </Box>
        </Paper>

        <Paper sx={{ flex: 1, p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
            With the highest number of stops due to urgent tasks
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            The graph shows the machines with the most frequent stops for urgent repair
          </Typography>
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography color="text.secondary">No items</Typography>
          </Box>
        </Paper>
      </Stack>
    </Box>
  );
};

export default AnalyticsDashboard;