import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Grid,
  Alert,
  Chip,
  Divider,
} from '@mui/material';
import {
  Assessment as AssessmentIcon,
  TrendingUp as TrendingUpIcon,
  Download as DownloadIcon,
} from '@mui/icons-material';
import { WorkOrderReportingDashboard } from '../WorkOrderReportingDashboard';

export const WorkOrderReportingDemo: React.FC = () => {
  const [showDashboard, setShowDashboard] = useState(false);

  const features = [
    {
      title: 'Work Order Completion Reports',
      description: 'Track completion rates, overdue orders, and completion trends over time',
      icon: <AssessmentIcon color="primary" />,
    },
    {
      title: 'Technician Performance Analytics',
      description: 'Monitor individual technician efficiency, quality ratings, and workload distribution',
      icon: <TrendingUpIcon color="success" />,
    },
    {
      title: 'Material Usage Reports',
      description: 'Analyze material consumption, waste, cost trends, and inventory impact',
      icon: <AssessmentIcon color="info" />,
    },
    {
      title: 'Efficiency Metrics & KPIs',
      description: 'Track time efficiency, material accuracy, quality scores, and benchmark comparisons',
      icon: <TrendingUpIcon color="warning" />,
    },
    {
      title: 'Export Functionality',
      description: 'Export reports in PDF, Excel, or CSV formats for external analysis',
      icon: <DownloadIcon color="secondary" />,
    },
  ];

  const kpiMetrics = [
    { name: 'Completion Rate', value: '85.5%', status: 'warning', target: '90%' },
    { name: 'Avg Response Time', value: '2h 15m', status: 'critical', target: '1h 30m' },
    { name: 'Customer Satisfaction', value: '4.2/5', status: 'warning', target: '4.5/5' },
    { name: 'First Time Fix Rate', value: '78%', status: 'warning', target: '85%' },
    { name: 'Material Accuracy', value: '92%', status: 'good', target: '95%' },
    { name: 'Cost per Work Order', value: '$450', status: 'warning', target: '$400' },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'good':
        return 'success';
      case 'warning':
        return 'warning';
      case 'critical':
        return 'error';
      default:
        return 'default';
    }
  };

  if (showDashboard) {
    return (
      <Box>
        <Box mb={2}>
          <Button
            variant="outlined"
            onClick={() => setShowDashboard(false)}
            sx={{ mb: 2 }}
          >
            ← Back to Demo Overview
          </Button>
        </Box>
        <WorkOrderReportingDashboard />
      </Box>
    );
  }

  return (
    <Box p={3}>
      <Typography variant="h4" gutterBottom>
        Work Order Reporting & Analytics Demo
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Comprehensive reporting and analytics system for work order management with real-time KPIs,
        performance tracking, and detailed insights.
      </Typography>

      <Alert severity="info" sx={{ mb: 4 }}>
        <Typography variant="subtitle2" gutterBottom>
          Demo Features
        </Typography>
        <Typography variant="body2">
          This demo showcases the complete work order reporting system including KPI dashboards,
          completion analytics, technician performance tracking, material usage reports, and
          efficiency metrics with export capabilities.
        </Typography>
      </Alert>

      {/* Key Features */}
      <Typography variant="h5" gutterBottom sx={{ mt: 4 }}>
        Key Features
      </Typography>
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {features.map((feature, index) => (
          <Grid item xs={12} md={6} lg={4} key={index}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Box display="flex" alignItems="center" mb={2}>
                  {feature.icon}
                  <Typography variant="h6" ml={1}>
                    {feature.title}
                  </Typography>
                </Box>
                <Typography variant="body2" color="text.secondary">
                  {feature.description}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Sample KPI Overview */}
      <Typography variant="h5" gutterBottom>
        Sample KPI Overview
      </Typography>
      <Grid container spacing={2} sx={{ mb: 4 }}>
        {kpiMetrics.map((kpi, index) => (
          <Grid item xs={12} sm={6} md={4} key={index}>
            <Card>
              <CardContent>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  {kpi.name}
                </Typography>
                <Typography variant="h5" gutterBottom>
                  {kpi.value}
                </Typography>
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Chip
                    label={kpi.status}
                    color={getStatusColor(kpi.status) as any}
                    size="small"
                  />
                  <Typography variant="caption" color="text.secondary">
                    Target: {kpi.target}
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Report Types */}
      <Typography variant="h5" gutterBottom>
        Available Report Types
      </Typography>
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom color="primary">
                Completion Reports
              </Typography>
              <Typography variant="body2" paragraph>
                • Total work orders and completion statistics
              </Typography>
              <Typography variant="body2" paragraph>
                • Completion rate trends over time
              </Typography>
              <Typography variant="body2" paragraph>
                • Status breakdown (completed, pending, overdue)
              </Typography>
              <Typography variant="body2" paragraph>
                • Priority analysis and average completion times
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom color="success.main">
                Performance Analytics
              </Typography>
              <Typography variant="body2" paragraph>
                • Individual technician performance metrics
              </Typography>
              <Typography variant="body2" paragraph>
                • Efficiency ratios and quality ratings
              </Typography>
              <Typography variant="body2" paragraph>
                • Workload distribution and utilization
              </Typography>
              <Typography variant="body2" paragraph>
                • Performance trends and comparisons
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom color="info.main">
                Material Usage Reports
              </Typography>
              <Typography variant="body2" paragraph>
                • Material consumption and cost analysis
              </Typography>
              <Typography variant="body2" paragraph>
                • Waste analysis and efficiency tracking
              </Typography>
              <Typography variant="body2" paragraph>
                • Inventory impact and reorder alerts
              </Typography>
              <Typography variant="body2" paragraph>
                • Top materials by usage and cost
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom color="warning.main">
                Efficiency Metrics
              </Typography>
              <Typography variant="body2" paragraph>
                • Time efficiency and completion ratios
              </Typography>
              <Typography variant="body2" paragraph>
                • Material accuracy and cost efficiency
              </Typography>
              <Typography variant="body2" paragraph>
                • Quality metrics and customer satisfaction
              </Typography>
              <Typography variant="body2" paragraph>
                • Benchmark comparisons and trends
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Divider sx={{ my: 4 }} />

      {/* Interactive Features */}
      <Typography variant="h5" gutterBottom>
        Interactive Features
      </Typography>
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={4}>
          <Box textAlign="center">
            <AssessmentIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
            <Typography variant="h6" gutterBottom>
              Real-time Updates
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Live data updates with automatic refresh and real-time notifications
            </Typography>
          </Box>
        </Grid>
        <Grid item xs={12} md={4}>
          <Box textAlign="center">
            <TrendingUpIcon sx={{ fontSize: 48, color: 'success.main', mb: 2 }} />
            <Typography variant="h6" gutterBottom>
              Interactive Charts
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Dynamic charts with drill-down capabilities and trend analysis
            </Typography>
          </Box>
        </Grid>
        <Grid item xs={12} md={4}>
          <Box textAlign="center">
            <DownloadIcon sx={{ fontSize: 48, color: 'secondary.main', mb: 2 }} />
            <Typography variant="h6" gutterBottom>
              Export Options
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Export reports in multiple formats (PDF, Excel, CSV) for external use
            </Typography>
          </Box>
        </Grid>
      </Grid>

      {/* Demo Actions */}
      <Box textAlign="center" mt={4}>
        <Button
          variant="contained"
          size="large"
          onClick={() => setShowDashboard(true)}
          startIcon={<AssessmentIcon />}
        >
          Launch Reporting Dashboard
        </Button>
      </Box>

      {/* Technical Implementation Notes */}
      <Alert severity="success" sx={{ mt: 4 }}>
        <Typography variant="subtitle2" gutterBottom>
          Implementation Highlights
        </Typography>
        <Typography variant="body2">
          • Comprehensive reporting service with multiple report types<br />
          • Real-time data updates and interactive visualizations<br />
          • Export functionality with multiple format support<br />
          • Responsive design optimized for desktop and mobile<br />
          • Extensive test coverage for reliability and performance
        </Typography>
      </Alert>
    </Box>
  );
};