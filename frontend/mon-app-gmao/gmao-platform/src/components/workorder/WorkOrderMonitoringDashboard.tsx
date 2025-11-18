import React from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  LinearProgress,
  IconButton,
  Tooltip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider
} from '@mui/material';
import {
  Assignment as AssignmentIcon,
  Schedule as ScheduleIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  TrendingUp as TrendingUpIcon,
  Person as PersonIcon,
  Refresh as RefreshIcon,
  Speed as SpeedIcon
} from '@mui/icons-material';
import { 
  WorkOrderMonitoring, 
  WorkOrderStatus, 
  Priority 
} from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';

interface WorkOrderMonitoringDashboardProps {
  monitoring: WorkOrderMonitoring;
  onRefresh?: () => void;
}

const WorkOrderMonitoringDashboard: React.FC<WorkOrderMonitoringDashboardProps> = ({
  monitoring,
  onRefresh
}) => {
  const { t } = useLanguage();

  // Calculate summary statistics
  const totalActive = monitoring.activeOrders.length;
  const totalOverdue = monitoring.overdueOrders.length;
  const completedToday = monitoring.completedToday;
  const avgCompletionTime = monitoring.averageCompletionTime;

  // Get priority distribution
  const priorityDistribution = monitoring.activeOrders.reduce((acc, order) => {
    acc[order.priority] = (acc[order.priority] || 0) + 1;
    return acc;
  }, {} as Record<Priority, number>);

  // Get status distribution
  const statusDistribution = monitoring.activeOrders.reduce((acc, order) => {
    acc[order.status] = (acc[order.status] || 0) + 1;
    return acc;
  }, {} as Record<WorkOrderStatus, number>);

  // Get top performers
  const topPerformers = monitoring.technicianPerformance
    .sort((a, b) => b.efficiency - a.efficiency)
    .slice(0, 3);

  // Get technicians needing attention
  const needsAttention = monitoring.technicianPerformance
    .filter(perf => perf.totalOverdue > 0 || perf.efficiency < 70 || perf.totalInProgress > 5)
    .slice(0, 3);

  // Format time duration
  const formatDuration = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  // Get priority color
  const getPriorityColor = (priority: Priority) => {
    switch (priority) {
      case Priority.URGENT: return 'error';
      case Priority.HIGH: return 'warning';
      default: return 'default';
    }
  };

  // Get status color
  const getStatusColor = (status: WorkOrderStatus) => {
    switch (status) {
      case WorkOrderStatus.COMPLETED: return 'success';
      case WorkOrderStatus.IN_PROGRESS: return 'primary';
      case WorkOrderStatus.PAUSED: return 'warning';
      case WorkOrderStatus.ASSIGNED: return 'info';
      default: return 'default';
    }
  };

  return (
    <Box mb={4}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          {t('workCards.monitoringDashboard')}
        </Typography>
        {onRefresh && (
          <IconButton onClick={onRefresh} size="small">
            <RefreshIcon />
          </IconButton>
        )}
      </Box>

      <Grid container spacing={3}>
        {/* Key Metrics Cards */}
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="text.secondary" gutterBottom variant="body2">
                    {t('workCards.activeWorkOrders')}
                  </Typography>
                  <Typography variant="h4" component="div">
                    {totalActive}
                  </Typography>
                </Box>
                <AssignmentIcon color="primary" sx={{ fontSize: 40 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="text.secondary" gutterBottom variant="body2">
                    {t('workCards.overdueOrders')}
                  </Typography>
                  <Typography variant="h4" component="div" color={totalOverdue > 0 ? 'error.main' : 'inherit'}>
                    {totalOverdue}
                  </Typography>
                </Box>
                <WarningIcon color={totalOverdue > 0 ? 'error' : 'disabled'} sx={{ fontSize: 40 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="text.secondary" gutterBottom variant="body2">
                    {t('workCards.completedToday')}
                  </Typography>
                  <Typography variant="h4" component="div" color="success.main">
                    {completedToday}
                  </Typography>
                </Box>
                <CheckCircleIcon color="success" sx={{ fontSize: 40 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="text.secondary" gutterBottom variant="body2">
                    {t('workCards.avgCompletionTime')}
                  </Typography>
                  <Typography variant="h4" component="div">
                    {formatDuration(avgCompletionTime)}
                  </Typography>
                </Box>
                <SpeedIcon color="info" sx={{ fontSize: 40 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Priority Distribution */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                {t('workCards.priorityDistribution')}
              </Typography>
              <Box>
                {Object.entries(priorityDistribution).map(([priority, count]) => (
                  <Box key={priority} mb={2}>
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                      <Chip 
                        label={priority} 
                        color={getPriorityColor(priority as Priority)}
                        size="small"
                      />
                      <Typography variant="body2">
                        {count} {t('workCards.orders')}
                      </Typography>
                    </Box>
                    <LinearProgress 
                      variant="determinate" 
                      value={(count / totalActive) * 100}
                      color={getPriorityColor(priority as Priority)}
                    />
                  </Box>
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Status Distribution */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                {t('workCards.statusDistribution')}
              </Typography>
              <Box>
                {Object.entries(statusDistribution).map(([status, count]) => (
                  <Box key={status} mb={2}>
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                      <Chip 
                        label={status} 
                        color={getStatusColor(status as WorkOrderStatus)}
                        size="small"
                      />
                      <Typography variant="body2">
                        {count} {t('workCards.orders')}
                      </Typography>
                    </Box>
                    <LinearProgress 
                      variant="determinate" 
                      value={(count / totalActive) * 100}
                      color={getStatusColor(status as WorkOrderStatus)}
                    />
                  </Box>
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Top Performers */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1} mb={2}>
                <TrendingUpIcon color="success" />
                <Typography variant="h6">
                  {t('workCards.topPerformers')}
                </Typography>
              </Box>
              <List dense>
                {topPerformers.map((performer, index) => (
                  <React.Fragment key={performer.technicianId}>
                    <ListItem>
                      <ListItemIcon>
                        <PersonIcon />
                      </ListItemIcon>
                      <ListItemText
                        primary={performer.technicianName}
                        secondary={
                          <>
                            <Typography variant="body2" component="span">
                              {t('workCards.efficiency')}: {Math.round(performer.efficiency)}%
                            </Typography>
                            <br />
                            <Typography variant="body2" component="span" color="text.secondary">
                              {performer.totalCompleted} {t('workCards.completed')} | 
                              {performer.totalInProgress} {t('workCards.active')}
                            </Typography>
                          </>
                        }
                      />
                      <Chip 
                        label={`#${index + 1}`} 
                        color="success" 
                        size="small" 
                        variant="outlined"
                      />
                    </ListItem>
                    {index < topPerformers.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Needs Attention */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1} mb={2}>
                <WarningIcon color="warning" />
                <Typography variant="h6">
                  {t('workCards.needsAttention')}
                </Typography>
              </Box>
              {needsAttention.length === 0 ? (
                <Box display="flex" alignItems="center" justifyContent="center" py={4}>
                  <Typography variant="body2" color="text.secondary">
                    {t('workCards.allTechniciansPerformingWell')}
                  </Typography>
                </Box>
              ) : (
                <List dense>
                  {needsAttention.map((performer, index) => {
                    const issues = [];
                    if (performer.totalOverdue > 0) {
                      issues.push(`${performer.totalOverdue} ${t('workCards.overdue')}`);
                    }
                    if (performer.efficiency < 70) {
                      issues.push(`${Math.round(performer.efficiency)}% ${t('workCards.efficiency')}`);
                    }
                    if (performer.totalInProgress > 5) {
                      issues.push(`${performer.totalInProgress} ${t('workCards.activeTasks')}`);
                    }

                    return (
                      <React.Fragment key={performer.technicianId}>
                        <ListItem>
                          <ListItemIcon>
                            <PersonIcon />
                          </ListItemIcon>
                          <ListItemText
                            primary={performer.technicianName}
                            secondary={
                              <Typography variant="body2" component="span" color="warning.main">
                                {issues.join(' | ')}
                              </Typography>
                            }
                          />
                          <Chip 
                            label={t('workCards.review')} 
                            color="warning" 
                            size="small" 
                            variant="outlined"
                          />
                        </ListItem>
                        {index < needsAttention.length - 1 && <Divider />}
                      </React.Fragment>
                    );
                  })}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default WorkOrderMonitoringDashboard;