import React, { useState } from 'react';
import { Box, Typography, Stack, Paper, Chip } from '@mui/material';
import CalendarView from '../components/calendar/CalendarView';
import TaskModal from '../components/tasks/TaskModal';
import { useTasks, useCreateTask } from '../hooks/useGmaoApi';
import { mockQuery } from '../gmaoMockData';
import { TaskProps } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

const CalendarPage: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskProps | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const { data: tasks, refetch: refetchTasks } = useTasks();
  const createTaskMutation = useCreateTask(() => refetchTasks());
  const { t } = useLanguage();

  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
  };

  const handleTaskCreate = () => {
    setSelectedTask(null);
    setModalMode('create');
    setTaskModalOpen(true);
  };

  const handleTaskClick = (task: TaskProps) => {
    setSelectedTask(task);
    setModalMode('view');
    setTaskModalOpen(true);
  };

  const handleTaskSave = async (taskData: Partial<TaskProps>) => {
    await createTaskMutation.mutate({
      ...taskData,
      scheduledDate: taskData.scheduledDate || selectedDate,
    });
    setTaskModalOpen(false);
  };

  const handleViewModeChange = (mode: 'month' | 'week') => {
    setViewMode(mode);
  };

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 600, mb: 3 }}>
        {t('calendar.title')}
      </Typography>

      {/* Task Summary Cards */}
      <Stack direction="row" spacing={2} mb={3}>
        <Paper sx={{ p: 2, flex: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
            {t('calendar.yourTasks')}
          </Typography>
          <Stack spacing={1}>
            {mockQuery.tasks.slice(0, 3).map(task => (
              <Stack key={task.id} direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="body2">{task.title}</Typography>
                <Chip label={task.assignee} size="small" />
              </Stack>
            ))}
          </Stack>
        </Paper>

        <Paper sx={{ p: 2, flex: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
            {t('calendar.taskNeededConfirmation')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('calendar.noTasksConfirmation')}
          </Typography>
        </Paper>

        <Paper sx={{ p: 2, flex: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
            {t('calendar.tasksCreatedByMe')}
          </Typography>
          <Stack spacing={1}>
            {mockQuery.tasks.slice(0, 2).map(task => (
              <Stack key={task.id} direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="body2">{task.title}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {task.location}
                </Typography>
              </Stack>
            ))}
          </Stack>
        </Paper>
      </Stack>

      {/* Calendar Component */}
      <CalendarView
        tasks={tasks || []}
        selectedDate={selectedDate}
        onDateSelect={handleDateSelect}
        onTaskCreate={handleTaskCreate}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        onTaskClick={handleTaskClick}
      />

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

export default CalendarPage;