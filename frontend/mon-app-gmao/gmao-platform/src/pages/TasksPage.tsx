import React, { useState } from 'react';
import { Box, Typography, Tabs, Tab, Stack, TextField, Button, CircularProgress, Alert } from '@mui/material';
import { Search, FilterList, FileDownload } from '@mui/icons-material';
import DataTable from '../components/common/DataTable';
import TaskModal from '../components/tasks/TaskModal';
import StatusChip from '../components/common/StatusChip';
import { useTasks, useCreateTask, useUpdateTask, useDeleteTask } from '../hooks/useGmaoApi';
import { TaskProps, TaskStatus } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

const TasksPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskProps | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const { t } = useLanguage();
  
  // API hooks
  const { data: tasks, loading: tasksLoading, error: tasksError, refetch: refetchTasks } = useTasks();
  const createTaskMutation = useCreateTask(() => {
    refetchTasks();
    setTaskModalOpen(false);
  });
  const updateTaskMutation = useUpdateTask(() => {
    refetchTasks();
    setTaskModalOpen(false);
  });
  const deleteTaskMutation = useDeleteTask(() => {
    refetchTasks();
  });

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const handleTaskCreate = () => {
    setSelectedTask(null);
    setModalMode('create');
    setTaskModalOpen(true);
  };

  const handleTaskEdit = (task: TaskProps) => {
    setSelectedTask(task);
    setModalMode('edit');
    setTaskModalOpen(true);
  };

  const handleTaskView = (task: TaskProps) => {
    setSelectedTask(task);
    setModalMode('view');
    setTaskModalOpen(true);
  };

  const handleTaskSave = async (taskData: Partial<TaskProps>) => {
    try {
      if (modalMode === 'create') {
        await createTaskMutation.mutate(taskData);
      } else if (modalMode === 'edit' && selectedTask) {
        await updateTaskMutation.mutate({ id: selectedTask.id, data: taskData });
      }
    } catch (error) {
      console.error('Error saving task:', error);
    }
  };

  const handleTaskDelete = async (taskId: string) => {
    try {
      await deleteTaskMutation.mutate(taskId);
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  };

  const taskColumns = [
    { id: 'status', label: t('tasks.status'), format: (value: string) => <StatusChip status={value} /> },
    { id: 'group', label: t('tasks.group') },
    { id: 'id', label: t('tasks.task') },
    { id: 'title', label: t('tasks.name') },
    { id: 'type', label: t('tasks.type') },
    { id: 'priority', label: t('tasks.priority'), format: (value: string) => <StatusChip status={value} /> },
    { id: 'category', label: t('tasks.category') },
    { id: 'shift', label: t('tasks.shift') },
    { id: 'machine', label: t('tasks.machine') }
  ];

  const taskRows = tasks.map(task => ({
    id: task.id,
    status: task.status,
    group: '1',
    title: task.title,
    type: task.type,
    priority: task.priority,
    category: 'Standard priority',
    shift: '',
    machine: task.machine
  }));

  // Filter tasks based on active tab
  const getFilteredTasks = () => {
    if (!tasks) return [];
    
    switch (activeTab) {
      case 0: // All
        return tasks;
      case 1: // Periodic groups (recurring tasks)
        return tasks.filter(task => task.type === 'PREVENTIVE');
      case 2: // Conditional groups (urgent/corrective tasks)
        return tasks.filter(task => task.isUrgent || task.type === 'CORRECTIVE');
      default:
        return tasks;
    }
  };

  const filteredTasks = getFilteredTasks();
  const filteredTaskRows = filteredTasks.map(task => ({
    id: task.id,
    status: task.status,
    group: '1',
    title: task.title,
    type: task.type,
    priority: task.priority,
    category: 'Standard priority',
    shift: '',
    machine: task.machine
  }));

  if (tasksError) {
    return (
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 600, mb: 3 }}>
          {t('tasks.title')}
        </Typography>
        <Alert severity="error" sx={{ mb: 2 }}>
          {t('tasks.errorLoading')} {tasksError}
        </Alert>
        <Button onClick={refetchTasks} variant="outlined">
          {t('common.retry')}
        </Button>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 600, mb: 3 }}>
        {t('tasks.title')}
      </Typography>

      {/* Tabs */}
      <Tabs value={activeTab} onChange={handleTabChange} sx={{ mb: 3 }}>
        <Tab label={`${t('tasks.all')} (${tasks?.length || 0})`} />
        <Tab label={t('tasks.periodicGroups')} />
        <Tab label={t('tasks.conditionalGroups')} />
      </Tabs>

      {/* Filters */}
      <Stack direction="row" spacing={2} mb={3}>
        <TextField
          placeholder={t('common.searchPlaceholder')}
          size="small"
          InputProps={{
            startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />
          }}
          sx={{ minWidth: 200 }}
        />
        <TextField
          label={t('tasks.from')}
          type="date"
          size="small"
          defaultValue="2025-01-01"
          InputLabelProps={{ shrink: true }}
        />
        <TextField
          label={t('tasks.to')}
          type="date"
          size="small"
          defaultValue="2025-01-31"
          InputLabelProps={{ shrink: true }}
        />
        <Button
          startIcon={<FilterList />}
          variant="outlined"
          size="small"
        >
          {t('common.filters')}
        </Button>
        <Button
          startIcon={<FileDownload />}
          variant="outlined"
          size="small"
        >
          {t('common.export')}
        </Button>
      </Stack>

      {/* Tasks Table */}
      {tasksLoading ? (
        <Box display="flex" justifyContent="center" p={4}>
          <CircularProgress />
        </Box>
      ) : (
        <DataTable
          columns={taskColumns}
          rows={filteredTaskRows}
          onRowClick={handleTaskView}
          onCreateClick={handleTaskCreate}
          searchable={false} // We have custom search above
          filterable={false} // We have custom filters above
          exportable={false} // We have custom export above
        />
      )}

      {/* Task Modal */}
      <TaskModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        task={selectedTask}
        onSave={handleTaskSave}
        mode={modalMode}
      />
    </Box>
  );
};

export default TasksPage;