import React, { useState } from 'react';
import { Box, Typography, Stack, Paper, Chip } from '@mui/material';
import CalendarView from '../components/calendar/CalendarView';
import TaskModal from '../components/tasks/TaskModal';
import { mockQuery } from '../gmaoMockData';
import { TaskProps } from '../types';

const CalendarPage: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskProps | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');

  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
  };

  const handleTaskCreate = () => {
    setSelectedTask(null);
    setModalMode('create');
    setTaskModalOpen(true);
  };

  const handleTaskSave = (taskData: Partial<TaskProps>) => {
    console.log('Saving task:', taskData);
    // Here you would typically call an API to save the task
    setTaskModalOpen(false);
  };

  const handleViewModeChange = (mode: 'month' | 'week') => {
    setViewMode(mode);
  };

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 600, mb: 3 }}>
        Calendar
      </Typography>

      {/* Task Summary Cards */}
      <Stack direction="row" spacing={2} mb={3}>
        <Paper sx={{ p: 2, flex: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
            Your tasks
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
            Task needed confirmation
          </Typography>
          <Typography variant="body2" color="text.secondary">
            There are no tasks for confirmation
          </Typography>
        </Paper>

        <Paper sx={{ p: 2, flex: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
            Tasks created by me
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
        tasks={mockQuery.tasks}
        selectedDate={selectedDate}
        onDateSelect={handleDateSelect}
        onTaskCreate={handleTaskCreate}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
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