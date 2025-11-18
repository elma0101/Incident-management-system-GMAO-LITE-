import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Chip,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Stack,
  IconButton,
  Badge,
  Alert,
  Divider,
  Tooltip,
  LinearProgress
} from '@mui/material';
import {
  Search as SearchIcon,
  PlayArrow as StartIcon,
  CheckCircle as CompleteIcon,
  AccessTime as TimeIcon,
  Assignment as AssignmentIcon,
  LocationOn as LocationIcon,
  Build as ToolIcon,
  Refresh as RefreshIcon,
  Notifications as NotificationIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useTasks } from '../hooks/useGmaoApi';
import { useLanguage } from '../contexts/LanguageContext';
import { 
  TaskProps, 
  WorkOrder, 
  WorkOrderStatus, 
  Priority,
  PersonalWorkCard,
  WorkNoteType
} from '../types';
import WorkOrderModal from '../components/workorder/WorkOrderModal';
import StatusChip from '../components/common/StatusChip';

// Enhanced work card interface for display
interface EnhancedWorkCard extends PersonalWorkCard {
  isOverdue: boolean;
  timeRemaining: number; // in minutes
  urgencyScore: number; // calculated priority score
}

// Filter and sort options
interface FilterOptions {
  status: WorkOrderStatus | 'all';
  priority: Priority | 'all';
  equipment: string;
  dateRange: 'today' | 'week' | 'month' | 'all';
}

interface SortOptions {
  field: 'priority' | 'dueDate' | 'assignedDate' | 'urgencyScore';
  direction: 'asc' | 'desc';
}

const PersonalWorkCardPage: React.FC = () => {
  const { user } = useAuth();
  const { data: tasks, loading, refetch } = useTasks();
  const { t } = useLanguage();

  // State management
  const [selectedWorkOrder, setSelectedWorkOrder] = useState<WorkOrder | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<FilterOptions>({
    status: 'all',
    priority: 'all',
    equipment: '',
    dateRange: 'all'
  });
  const [sortOptions, setSortOptions] = useState<SortOptions>({
    field: 'urgencyScore',
    direction: 'desc'
  });

  const [notifications, setNotifications] = useState<string[]>([]);

  // Transform tasks to work orders (mock transformation for now)
  const transformTaskToWorkOrder = useCallback((task: TaskProps): EnhancedWorkCard => {
    const now = new Date();
    const dueDate = task.dueDate || new Date(task.scheduledDate.getTime() + task.estimatedDuration * 60000);
    const timeRemaining = Math.max(0, Math.floor((dueDate.getTime() - now.getTime()) / (1000 * 60)));
    const isOverdue = dueDate < now;
    
    // Calculate urgency score based on priority, due date, and status
    let urgencyScore = 0;
    if (task.priority === 'urgent') urgencyScore += 100;
    else if (task.priority === 'high') urgencyScore += 50;
    else urgencyScore += 10;
    
    if (isOverdue) urgencyScore += 200;
    else if (timeRemaining < 60) urgencyScore += 75; // Less than 1 hour
    else if (timeRemaining < 240) urgencyScore += 25; // Less than 4 hours
    
    if (task.isUrgent) urgencyScore += 150;

    // Map task status to work order status
    const statusMapping: Record<string, WorkOrderStatus> = {
      'upcoming': WorkOrderStatus.ASSIGNED,
      'in_progress': WorkOrderStatus.IN_PROGRESS,
      'on_hold': WorkOrderStatus.PAUSED,
      'completed': WorkOrderStatus.COMPLETED,
      'for_confirmation': WorkOrderStatus.VERIFIED,
      'canceled': WorkOrderStatus.CANCELLED
    };

    return {
      id: task.id,
      taskId: task.id,
      title: task.title,
      description: task.description,
      priority: task.priority,
      status: statusMapping[task.status] || WorkOrderStatus.ASSIGNED,
      assignedDate: task.scheduledDate,
      dueDate,
      estimatedDuration: task.estimatedDuration,
      equipment: task.machine,
      location: task.location,
      instructions: task.workInstructions,
      requiredMaterials: task.materialsUsed?.map(material => ({
        materialId: material.materialId,
        materialName: material.materialName,
        requiredQuantity: material.quantity,
        unit: material.unit,
        isOptional: false
      })) || [],
      timeTracking: [],
      materialConsumption: [],
      notes: task.notes ? [{
        id: 'note_1',
        workOrderId: task.id,
        content: task.notes,
        createdAt: new Date(),
        createdBy: user?.username || 'system',
        type: WorkNoteType.GENERAL
      }] : [],
      signatures: [],
      isOverdue,
      timeRemaining,
      urgencyScore
    };
  }, [user]);

  // Filter and transform tasks to work orders
  const myWorkOrders = useMemo(() => {
    const userTasks = (tasks || []).filter(task => 
      task.assignee === (user?.full_name || user?.username)
    );
    
    return userTasks.map(transformTaskToWorkOrder);
  }, [tasks, user, transformTaskToWorkOrder]);

  // Apply filters and search
  const filteredWorkOrders = useMemo(() => {
    let filtered = myWorkOrders;

    // Apply search filter
    if (searchTerm.trim()) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(workOrder =>
        workOrder.title.toLowerCase().includes(search) ||
        workOrder.description.toLowerCase().includes(search) ||
        workOrder.equipment.toLowerCase().includes(search) ||
        workOrder.location.toLowerCase().includes(search)
      );
    }

    // Apply status filter
    if (filters.status !== 'all') {
      filtered = filtered.filter(workOrder => workOrder.status === filters.status);
    }

    // Apply priority filter
    if (filters.priority !== 'all') {
      filtered = filtered.filter(workOrder => workOrder.priority === filters.priority);
    }

    // Apply equipment filter
    if (filters.equipment.trim()) {
      const equipment = filters.equipment.toLowerCase();
      filtered = filtered.filter(workOrder =>
        workOrder.equipment.toLowerCase().includes(equipment)
      );
    }

    // Apply date range filter
    if (filters.dateRange !== 'all') {
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      filtered = filtered.filter(workOrder => {
        const dueDate = workOrder.dueDate;
        
        switch (filters.dateRange) {
          case 'today':
            return dueDate >= startOfDay && dueDate < new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);
          case 'week':
            const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
            return dueDate >= now && dueDate <= weekFromNow;
          case 'month':
            const monthFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
            return dueDate >= now && dueDate <= monthFromNow;
          default:
            return true;
        }
      });
    }

    return filtered;
  }, [myWorkOrders, searchTerm, filters]);

  // Apply sorting
  const sortedWorkOrders = useMemo(() => {
    const sorted = [...filteredWorkOrders];
    
    sorted.sort((a, b) => {
      let comparison = 0;
      
      switch (sortOptions.field) {
        case 'priority':
          const priorityOrder = { 'urgent': 3, 'high': 2, 'standard': 1 };
          comparison = priorityOrder[a.priority] - priorityOrder[b.priority];
          break;
        case 'dueDate':
          comparison = a.dueDate.getTime() - b.dueDate.getTime();
          break;
        case 'assignedDate':
          comparison = a.assignedDate.getTime() - b.assignedDate.getTime();
          break;
        case 'urgencyScore':
          comparison = a.urgencyScore - b.urgencyScore;
          break;
        default:
          comparison = 0;
      }
      
      return sortOptions.direction === 'desc' ? -comparison : comparison;
    });
    
    return sorted;
  }, [filteredWorkOrders, sortOptions]);

  // Handle work order actions
  const handleStartWork = useCallback((workOrder: EnhancedWorkCard) => {
    const workOrderData: WorkOrder = {
      ...workOrder,
      technicianId: user?.username || 'current_user',
      assignedBy: 'system',
      assignedAt: workOrder.assignedDate,
      attachments: [],
      actualDuration: undefined,
      completedAt: undefined,
      efficiency: undefined,
      qualityRating: undefined,
      customerSatisfaction: undefined
    };
    
    setSelectedWorkOrder(workOrderData);
    setModalOpen(true);
  }, [user]);

  const handleCompleteWork = useCallback((workOrder: EnhancedWorkCard) => {
    // Quick complete action - could show a simplified completion dialog
    console.log('Quick complete work order:', workOrder.id);
    // For now, just open the modal in complete mode
    const workOrderData: WorkOrder = {
      ...workOrder,
      status: WorkOrderStatus.IN_PROGRESS, // Set to in progress so completion tab is available
      technicianId: user?.username || 'current_user',
      assignedBy: 'system',
      assignedAt: workOrder.assignedDate,
      attachments: [],
      actualDuration: undefined,
      completedAt: undefined,
      efficiency: undefined,
      qualityRating: undefined,
      customerSatisfaction: undefined
    };
    
    setSelectedWorkOrder(workOrderData);
    setModalOpen(true);
  }, [user]);

  const handleViewDetails = useCallback((workOrder: EnhancedWorkCard) => {
    const workOrderData: WorkOrder = {
      ...workOrder,
      technicianId: user?.username || 'current_user',
      assignedBy: 'system',
      assignedAt: workOrder.assignedDate,
      attachments: [],
      actualDuration: undefined,
      completedAt: undefined,
      efficiency: undefined,
      qualityRating: undefined,
      customerSatisfaction: undefined
    };
    
    setSelectedWorkOrder(workOrderData);
    setModalOpen(true);
  }, [user]);

  const handleWorkOrderUpdate = useCallback((updates: Partial<WorkOrder>) => {
    if (selectedWorkOrder) {
      setSelectedWorkOrder({ ...selectedWorkOrder, ...updates });
      // Here you would typically call an API to update the work order
      console.log('Work order updated:', updates);
    }
  }, [selectedWorkOrder]);

  // Real-time updates simulation
  useEffect(() => {
    const interval = setInterval(() => {
      // Simulate real-time notifications
      const overdueCount = myWorkOrders.filter(wo => wo.isOverdue).length;
      const urgentCount = myWorkOrders.filter(wo => wo.priority === 'urgent').length;
      
      const newNotifications: string[] = [];
      if (overdueCount > 0) {
        newNotifications.push(`${overdueCount} overdue work order(s)`);
      }
      if (urgentCount > 0) {
        newNotifications.push(`${urgentCount} urgent work order(s)`);
      }
      
      setNotifications(newNotifications);
    }, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, [myWorkOrders]);



  // Get priority color
  const getPriorityColor = (priority: Priority) => {
    switch (priority) {
      case 'urgent': return 'error';
      case 'high': return 'warning';
      case 'standard': return 'default';
      default: return 'default';
    }
  };

  // Format time remaining
  const formatTimeRemaining = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  };

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 600 }}>
            {t('workCards.personalTitle')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {sortedWorkOrders.length} work orders • {sortedWorkOrders.filter(wo => wo.status === WorkOrderStatus.ASSIGNED).length} pending
          </Typography>
        </Box>
        <Box display="flex" gap={2} alignItems="center">
          {notifications.length > 0 && (
            <Badge badgeContent={notifications.length} color="error">
              <IconButton>
                <NotificationIcon />
              </IconButton>
            </Badge>
          )}
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={refetch}
            disabled={loading}
          >
            Refresh
          </Button>
        </Box>
      </Box>

      {/* Notifications */}
      {notifications.length > 0 && (
        <Box mb={3}>
          {notifications.map((notification, index) => (
            <Alert key={index} severity="warning" sx={{ mb: 1 }}>
              {notification}
            </Alert>
          ))}
        </Box>
      )}

      {/* Search and Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                placeholder="Search work orders..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12} md={2}>
              <FormControl fullWidth>
                <InputLabel>Status</InputLabel>
                <Select
                  value={filters.status}
                  label="Status"
                  onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as WorkOrderStatus | 'all' }))}
                >
                  <MenuItem value="all">All Statuses</MenuItem>
                  <MenuItem value={WorkOrderStatus.ASSIGNED}>Assigned</MenuItem>
                  <MenuItem value={WorkOrderStatus.IN_PROGRESS}>In Progress</MenuItem>
                  <MenuItem value={WorkOrderStatus.PAUSED}>Paused</MenuItem>
                  <MenuItem value={WorkOrderStatus.COMPLETED}>Completed</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={2}>
              <FormControl fullWidth>
                <InputLabel>Priority</InputLabel>
                <Select
                  value={filters.priority}
                  label="Priority"
                  onChange={(e) => setFilters(prev => ({ ...prev, priority: e.target.value as Priority | 'all' }))}
                >
                  <MenuItem value="all">All Priorities</MenuItem>
                  <MenuItem value="urgent">Urgent</MenuItem>
                  <MenuItem value="high">High</MenuItem>
                  <MenuItem value="standard">Standard</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={2}>
              <FormControl fullWidth>
                <InputLabel>Due Date</InputLabel>
                <Select
                  value={filters.dateRange}
                  label="Due Date"
                  onChange={(e) => setFilters(prev => ({ ...prev, dateRange: e.target.value as FilterOptions['dateRange'] }))}
                >
                  <MenuItem value="all">All Dates</MenuItem>
                  <MenuItem value="today">Due Today</MenuItem>
                  <MenuItem value="week">Due This Week</MenuItem>
                  <MenuItem value="month">Due This Month</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={2}>
              <FormControl fullWidth>
                <InputLabel>Sort By</InputLabel>
                <Select
                  value={`${sortOptions.field}_${sortOptions.direction}`}
                  label="Sort By"
                  onChange={(e) => {
                    const [field, direction] = e.target.value.split('_');
                    setSortOptions({ field: field as SortOptions['field'], direction: direction as 'asc' | 'desc' });
                  }}
                >
                  <MenuItem value="urgencyScore_desc">Urgency (High to Low)</MenuItem>
                  <MenuItem value="dueDate_asc">Due Date (Earliest First)</MenuItem>
                  <MenuItem value="priority_desc">Priority (High to Low)</MenuItem>
                  <MenuItem value="assignedDate_desc">Recently Assigned</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Loading State */}
      {loading && (
        <Box display="flex" justifyContent="center" p={4}>
          <CircularProgress />
        </Box>
      )}

      {/* Work Orders Grid */}
      {!loading && (
        <Grid container spacing={3}>
          {sortedWorkOrders.length === 0 ? (
            <Grid item xs={12}>
              <Card>
                <CardContent sx={{ textAlign: 'center', py: 6 }}>
                  <AssignmentIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                  <Typography variant="h6" color="text.secondary" gutterBottom>
                    No work orders found
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {searchTerm || filters.status !== 'all' || filters.priority !== 'all' 
                      ? 'Try adjusting your search or filters'
                      : 'You have no assigned work orders at the moment'
                    }
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ) : (
            sortedWorkOrders.map((workOrder) => (
              <Grid item xs={12} md={6} lg={4} key={workOrder.id}>
                <Card 
                  sx={{ 
                    height: '100%',
                    border: workOrder.isOverdue ? '2px solid' : '1px solid',
                    borderColor: workOrder.isOverdue ? 'error.main' : 'divider',
                    '&:hover': {
                      boxShadow: 4,
                      transform: 'translateY(-2px)',
                      transition: 'all 0.2s ease-in-out'
                    }
                  }}
                >
                  <CardContent>
                    {/* Header */}
                    <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                      <Box flex={1}>
                        <Typography variant="h6" component="div" noWrap>
                          {workOrder.title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                          #{workOrder.id.slice(-8)}
                        </Typography>
                      </Box>
                      <Box display="flex" gap={0.5} flexWrap="wrap">
                        <StatusChip status={workOrder.status} size="small" />
                        <Chip 
                          label={workOrder.priority} 
                          size="small" 
                          color={getPriorityColor(workOrder.priority)}
                          variant="outlined"
                        />
                      </Box>
                    </Box>

                    {/* Progress Bar for In Progress Work Orders */}
                    {workOrder.status === WorkOrderStatus.IN_PROGRESS && (
                      <Box mb={2}>
                        <LinearProgress 
                          variant="determinate" 
                          value={Math.min(100, (workOrder.estimatedDuration - workOrder.timeRemaining) / workOrder.estimatedDuration * 100)}
                          sx={{ height: 6, borderRadius: 3 }}
                        />
                      </Box>
                    )}

                    {/* Details */}
                    <Stack spacing={1} mb={2}>
                      <Box display="flex" alignItems="center" gap={1}>
                        <ToolIcon fontSize="small" color="action" />
                        <Typography variant="body2" noWrap>
                          {workOrder.equipment}
                        </Typography>
                      </Box>
                      <Box display="flex" alignItems="center" gap={1}>
                        <LocationIcon fontSize="small" color="action" />
                        <Typography variant="body2" noWrap>
                          {workOrder.location}
                        </Typography>
                      </Box>
                      <Box display="flex" alignItems="center" gap={1}>
                        <TimeIcon fontSize="small" color="action" />
                        <Typography 
                          variant="body2" 
                          color={workOrder.isOverdue ? 'error' : 'text.secondary'}
                        >
                          {workOrder.isOverdue 
                            ? `Overdue by ${formatTimeRemaining(-workOrder.timeRemaining)}`
                            : `Due in ${formatTimeRemaining(workOrder.timeRemaining)}`
                          }
                        </Typography>
                      </Box>
                    </Stack>

                    {/* Description */}
                    <Typography 
                      variant="body2" 
                      color="text.secondary" 
                      sx={{ 
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        mb: 2
                      }}
                    >
                      {workOrder.description}
                    </Typography>

                    {/* Metadata */}
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                      <Typography variant="caption" color="text.secondary">
                        Assigned: {workOrder.assignedDate.toLocaleDateString()}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Est: {workOrder.estimatedDuration}min
                      </Typography>
                    </Box>
                  </CardContent>

                  <Divider />

                  <CardActions sx={{ justifyContent: 'space-between', px: 2 }}>
                    <Button
                      size="small"
                      onClick={() => handleViewDetails(workOrder)}
                    >
                      View Details
                    </Button>
                    
                    <Box display="flex" gap={1}>
                      {workOrder.status === WorkOrderStatus.ASSIGNED && (
                        <Tooltip title="Start Work">
                          <Button
                            size="small"
                            variant="contained"
                            color="success"
                            startIcon={<StartIcon />}
                            onClick={() => handleStartWork(workOrder)}
                          >
                            Start
                          </Button>
                        </Tooltip>
                      )}
                      
                      {(workOrder.status === WorkOrderStatus.IN_PROGRESS || workOrder.status === WorkOrderStatus.PAUSED) && (
                        <Tooltip title="Complete Work">
                          <Button
                            size="small"
                            variant="contained"
                            color="primary"
                            startIcon={<CompleteIcon />}
                            onClick={() => handleCompleteWork(workOrder)}
                          >
                            Complete
                          </Button>
                        </Tooltip>
                      )}
                    </Box>
                  </CardActions>
                </Card>
              </Grid>
            ))
          )}
        </Grid>
      )}

      {/* Work Order Modal */}
      <WorkOrderModal
        open={modalOpen}
        workOrder={selectedWorkOrder}
        onClose={() => {
          setModalOpen(false);
          setSelectedWorkOrder(null);
        }}
        onUpdate={handleWorkOrderUpdate}
        mode="execute"
        currentUserId={user?.username}
      />
    </Box>
  );
};

export default PersonalWorkCardPage;


