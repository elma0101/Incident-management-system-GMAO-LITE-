import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Typography, 
  CircularProgress, 
  Grid, 
  Card, 
  CardContent, 
  Button,
  Chip,
  Alert,
  Tabs,
  Tab,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Add as AddIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  Refresh as RefreshIcon,
  Assignment as AssignmentIcon,
  Timeline as TimelineIcon,
  Warning as WarningIcon
} from '@mui/icons-material';
import DataTable from '../components/common/DataTable';
import { useEmployees, useTasks } from '../hooks/useGmaoApi';
import { useLanguage } from '../contexts/LanguageContext';
import { 
  WorkOrder, 
  WorkOrderStatus, 
  Priority, 
  TechnicianPerformance,
  WorkOrderMonitoring,
  EmployeeProps 
} from '../types';

// Import components we'll create
import WorkOrderAssignmentModal from '../components/workorder/WorkOrderAssignmentModal';
import WorkOrderMonitoringDashboard from '../components/workorder/WorkOrderMonitoringDashboard';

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
      id={`work-cards-tabpanel-${index}`}
      aria-labelledby={`work-cards-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
}

const WorkCardsPage: React.FC = () => {
  const { data: employees, loading: empLoading, refetch: refetchEmployees } = useEmployees();
  const { data: tasks, loading: taskLoading, refetch: refetchTasks } = useTasks();
  const { t } = useLanguage();

  // State management
  const [tabValue, setTabValue] = useState(0);
  const [assignmentModalOpen, setAssignmentModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<WorkOrderStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all');
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [monitoring, setMonitoring] = useState<WorkOrderMonitoring | null>(null);
  const [loading, setLoading] = useState(false);

  const combinedLoading = empLoading || taskLoading || loading;

  // Mock data for work orders (in real implementation, this would come from API)
  useEffect(() => {
    const mockWorkOrders: WorkOrder[] = [
      {
        id: 'wo-1',
        taskId: 'task-1',
        technicianId: 'emp-1',
        assignedBy: 'manager-1',
        assignedAt: new Date('2024-01-15T08:00:00'),
        dueDate: new Date('2024-01-16T17:00:00'),
        priority: Priority.HIGH,
        status: WorkOrderStatus.IN_PROGRESS,
        title: 'Pump Maintenance',
        description: 'Routine maintenance on water pump #3',
        equipment: 'PUMP-003',
        location: 'Building A - Floor 2',
        estimatedDuration: 240,
        timeTracking: [],
        materialConsumption: [],
        notes: [],
        attachments: [],
        signatures: []
      },
      {
        id: 'wo-2',
        taskId: 'task-2',
        technicianId: 'emp-2',
        assignedBy: 'manager-1',
        assignedAt: new Date('2024-01-15T09:00:00'),
        dueDate: new Date('2024-01-15T15:00:00'),
        priority: Priority.URGENT,
        status: WorkOrderStatus.ASSIGNED,
        title: 'Emergency Repair',
        description: 'Electrical fault in production line',
        equipment: 'LINE-001',
        location: 'Production Floor',
        estimatedDuration: 180,
        timeTracking: [],
        materialConsumption: [],
        notes: [],
        attachments: [],
        signatures: []
      }
    ];

    const mockMonitoring: WorkOrderMonitoring = {
      activeOrders: mockWorkOrders.filter(wo => wo.status !== WorkOrderStatus.COMPLETED),
      overdueOrders: mockWorkOrders.filter(wo => new Date() > wo.dueDate && wo.status !== WorkOrderStatus.COMPLETED),
      completedToday: 3,
      averageCompletionTime: 195,
      technicianPerformance: (employees || []).map(emp => ({
        technicianId: emp.id,
        technicianName: emp.name,
        period: {
          startDate: new Date('2024-01-01'),
          endDate: new Date('2024-01-31')
        },
        totalAssigned: emp.activeTasks + emp.completedTasks,
        totalCompleted: emp.completedTasks,
        totalInProgress: emp.activeTasks,
        totalOverdue: Math.floor(Math.random() * 3),
        averageCompletionTime: 180 + Math.random() * 120,
        totalWorkingHours: 160,
        efficiency: emp.efficiency || 85,
        averageQualityRating: 4.2 + Math.random() * 0.8,
        reworkCount: Math.floor(Math.random() * 2),
        customerSatisfactionScore: 4.0 + Math.random() * 1.0,
        materialAccuracy: 92 + Math.random() * 8,
        wastePercentage: Math.random() * 5
      }))
    };

    setWorkOrders(mockWorkOrders);
    setMonitoring(mockMonitoring);
  }, [employees]);

  // Filter work orders based on search and filters
  const filteredWorkOrders = workOrders.filter(wo => {
    const matchesSearch = wo.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         wo.equipment.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         wo.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || wo.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || wo.priority === priorityFilter;
    
    return matchesSearch && matchesStatus && matchesPriority;
  });

  // Get technician performance with workload warnings
  const getTechnicianPerformanceWithWarnings = () => {
    if (!monitoring) return [];
    
    return monitoring.technicianPerformance.map(perf => {
      const isOverloaded = perf.totalInProgress > 5;
      const hasOverdue = perf.totalOverdue > 0;
      const lowEfficiency = perf.efficiency < 70;
      
      return {
        ...perf,
        warnings: {
          overloaded: isOverloaded,
          overdue: hasOverdue,
          lowEfficiency: lowEfficiency
        }
      };
    });
  };

  // Handle tab change
  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  // Handle refresh
  const handleRefresh = async () => {
    setLoading(true);
    try {
      await Promise.all([refetchEmployees(), refetchTasks()]);
    } catch (error) {
      console.error('Failed to refresh data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle work order assignment
  const handleWorkOrderAssigned = (newWorkOrder: WorkOrder) => {
    setWorkOrders(prev => [...prev, newWorkOrder]);
    setAssignmentModalOpen(false);
    
    // Update monitoring data
    if (monitoring) {
      const updatedMonitoring = {
        ...monitoring,
        activeOrders: [...monitoring.activeOrders, newWorkOrder]
      };
      setMonitoring(updatedMonitoring);
    }
  };

  // Technician performance columns
  const performanceColumns = [
    { id: 'technicianName', label: t('workCards.technician') },
    { id: 'totalInProgress', label: t('workCards.activeTasks') },
    { id: 'totalCompleted', label: t('workCards.completed') },
    { id: 'efficiency', label: t('workCards.efficiency') },
    { id: 'warnings', label: t('workCards.status') },
    { id: 'actions', label: t('common.actions') }
  ];

  // Work orders columns
  const workOrderColumns = [
    { id: 'title', label: t('workCards.workOrder') },
    { id: 'technician', label: t('workCards.technician') },
    { id: 'equipment', label: t('workCards.equipment') },
    { id: 'priority', label: t('workCards.priority') },
    { id: 'status', label: t('workCards.status') },
    { id: 'dueDate', label: t('workCards.dueDate') },
    { id: 'actions', label: t('common.actions') }
  ];

  const performanceRows = getTechnicianPerformanceWithWarnings().map(perf => {
    const employee = employees?.find(emp => emp.id === perf.technicianId);
    
    return {
      id: perf.technicianId,
      technicianName: perf.technicianName,
      totalInProgress: perf.totalInProgress,
      totalCompleted: perf.totalCompleted,
      efficiency: `${Math.round(perf.efficiency)}%`,
      warnings: (
        <Box display="flex" gap={0.5}>
          {perf.warnings.overloaded && (
            <Tooltip title={t('workCards.overloadedWarning')}>
              <Chip 
                icon={<WarningIcon />} 
                label={t('workCards.overloaded')} 
                color="warning" 
                size="small" 
              />
            </Tooltip>
          )}
          {perf.warnings.overdue && (
            <Tooltip title={t('workCards.overdueWarning')}>
              <Chip 
                icon={<WarningIcon />} 
                label={t('workCards.overdue')} 
                color="error" 
                size="small" 
              />
            </Tooltip>
          )}
          {perf.warnings.lowEfficiency && (
            <Tooltip title={t('workCards.lowEfficiencyWarning')}>
              <Chip 
                label={t('workCards.lowEfficiency')} 
                color="info" 
                size="small" 
              />
            </Tooltip>
          )}
          {!perf.warnings.overloaded && !perf.warnings.overdue && !perf.warnings.lowEfficiency && (
            <Chip label={t('workCards.normal')} color="success" size="small" />
          )}
        </Box>
      ),
      actions: (
        <Button
          variant="outlined"
          size="small"
          startIcon={<AssignmentIcon />}
          onClick={() => setAssignmentModalOpen(true)}
          disabled={perf.warnings.overloaded}
        >
          {t('workCards.assign')}
        </Button>
      )
    };
  });

  const workOrderRows = filteredWorkOrders.map(wo => {
    const technician = employees?.find(emp => emp.id === wo.technicianId);
    
    return {
      id: wo.id,
      title: wo.title,
      technician: technician?.name || wo.technicianId,
      equipment: wo.equipment,
      priority: (
        <Chip 
          label={wo.priority} 
          color={wo.priority === Priority.URGENT ? 'error' : wo.priority === Priority.HIGH ? 'warning' : 'default'}
          size="small"
        />
      ),
      status: (
        <Chip 
          label={wo.status} 
          color={wo.status === WorkOrderStatus.COMPLETED ? 'success' : 
                 wo.status === WorkOrderStatus.IN_PROGRESS ? 'primary' : 'default'}
          size="small"
        />
      ),
      dueDate: wo.dueDate.toLocaleDateString(),
      actions: (
        <Button
          variant="outlined"
          size="small"
          startIcon={<TimelineIcon />}
        >
          {t('workCards.viewDetails')}
        </Button>
      )
    };
  });

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" sx={{ fontWeight: 600 }}>
          {t('workCards.title')}
        </Typography>
        <Box display="flex" gap={2}>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setAssignmentModalOpen(true)}
          >
            {t('workCards.assignWorkOrder')}
          </Button>
          <IconButton onClick={handleRefresh} disabled={combinedLoading}>
            <RefreshIcon />
          </IconButton>
        </Box>
      </Box>

      {/* Monitoring Dashboard */}
      {monitoring && (
        <WorkOrderMonitoringDashboard 
          monitoring={monitoring}
          onRefresh={handleRefresh}
        />
      )}

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs value={tabValue} onChange={handleTabChange}>
          <Tab label={t('workCards.technicianPerformance')} />
          <Tab label={t('workCards.activeWorkOrders')} />
        </Tabs>
      </Box>

      {/* Technician Performance Tab */}
      <TabPanel value={tabValue} index={0}>
        {combinedLoading ? (
          <Box display="flex" justifyContent="center" p={4}>
            <CircularProgress />
          </Box>
        ) : (
          <DataTable columns={performanceColumns} rows={performanceRows} />
        )}
      </TabPanel>

      {/* Active Work Orders Tab */}
      <TabPanel value={tabValue} index={1}>
        {/* Filters */}
        <Box display="flex" gap={2} mb={3} flexWrap="wrap">
          <TextField
            placeholder={t('workCards.searchWorkOrders')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
            sx={{ minWidth: 250 }}
          />
          
          <FormControl sx={{ minWidth: 150 }}>
            <InputLabel>{t('workCards.status')}</InputLabel>
            <Select
              value={statusFilter}
              label={t('workCards.status')}
              onChange={(e) => setStatusFilter(e.target.value as WorkOrderStatus | 'all')}
            >
              <MenuItem value="all">{t('common.all')}</MenuItem>
              <MenuItem value={WorkOrderStatus.ASSIGNED}>{t('workCards.assigned')}</MenuItem>
              <MenuItem value={WorkOrderStatus.IN_PROGRESS}>{t('workCards.inProgress')}</MenuItem>
              <MenuItem value={WorkOrderStatus.PAUSED}>{t('workCards.paused')}</MenuItem>
              <MenuItem value={WorkOrderStatus.COMPLETED}>{t('workCards.completed')}</MenuItem>
            </Select>
          </FormControl>

          <FormControl sx={{ minWidth: 150 }}>
            <InputLabel>{t('workCards.priority')}</InputLabel>
            <Select
              value={priorityFilter}
              label={t('workCards.priority')}
              onChange={(e) => setPriorityFilter(e.target.value as Priority | 'all')}
            >
              <MenuItem value="all">{t('common.all')}</MenuItem>
              <MenuItem value={Priority.STANDARD}>{t('workCards.standard')}</MenuItem>
              <MenuItem value={Priority.HIGH}>{t('workCards.high')}</MenuItem>
              <MenuItem value={Priority.URGENT}>{t('workCards.urgent')}</MenuItem>
            </Select>
          </FormControl>
        </Box>

        {combinedLoading ? (
          <Box display="flex" justifyContent="center" p={4}>
            <CircularProgress />
          </Box>
        ) : (
          <DataTable columns={workOrderColumns} rows={workOrderRows} />
        )}
      </TabPanel>

      {/* Work Order Assignment Modal */}
      <WorkOrderAssignmentModal
        open={assignmentModalOpen}
        onClose={() => setAssignmentModalOpen(false)}
        onAssign={handleWorkOrderAssigned}
        employees={employees || []}
        tasks={tasks || []}
      />
    </Box>
  );
};

export default WorkCardsPage;


