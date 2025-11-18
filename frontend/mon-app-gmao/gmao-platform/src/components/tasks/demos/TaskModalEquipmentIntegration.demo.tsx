// Demo component to test TaskModal equipment loading integration
// This demonstrates the enhanced equipment loading with caching

import React, { useState } from 'react';
import { Box, Button, Typography, Paper, Stack, Alert } from '@mui/material';
import TaskModal from '../TaskModal';
import { TaskProps, Priority, TaskType } from '../../../types';
import { TaskFormProvider } from '../../../contexts/TaskFormContext';

const TaskModalEquipmentIntegrationDemo: React.FC = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskProps | null>(null);
  const [mode, setMode] = useState<'create' | 'edit' | 'view'>('create');
  const [savedTasks, setSavedTasks] = useState<TaskProps[]>([]);

  // Mock task for editing
  const mockTask: TaskProps = {
    id: 'demo-task-1',
    title: 'Demo Maintenance Task',
    description: 'This is a demo task to test equipment loading',
    status: 'pending',
    priority: Priority.STANDARD,
    type: TaskType.MAINTENANCE,
    assignee: 'demo-user',
    machine: 'TM001',
    location: 'Factory A',
    scheduledDate: new Date(),
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
    estimatedDuration: 120,
    isUrgent: false,
    attachments: [],
    workInstructions: 'Demo work instructions',
    safetyRequirements: ['Safety glasses', 'Gloves'],
    requiredTools: ['Wrench', 'Screwdriver'],
    materialsUsed: [],
    notes: 'Demo notes'
  };

  const handleOpenModal = (taskMode: 'create' | 'edit' | 'view', task?: TaskProps) => {
    setMode(taskMode);
    setSelectedTask(task || null);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedTask(null);
  };

  const handleSaveTask = (taskData: Partial<TaskProps>) => {
    console.log('Saving task with equipment data:', taskData);
    
    // Mock save operation
    const newTask: TaskProps = {
      id: taskData.id || `demo-task-${Date.now()}`,
      title: taskData.title || 'Untitled Task',
      description: taskData.description || '',
      status: 'pending',
      priority: taskData.priority || Priority.STANDARD,
      type: taskData.type || TaskType.MAINTENANCE,
      assignee: taskData.assignee || '',
      machine: taskData.machine || '',
      location: taskData.location || '',
      scheduledDate: taskData.scheduledDate || new Date(),
      dueDate: taskData.dueDate || new Date(),
      estimatedDuration: taskData.estimatedDuration || 60,
      isUrgent: taskData.isUrgent || false,
      attachments: taskData.attachments || [],
      workInstructions: taskData.workInstructions,
      safetyRequirements: taskData.safetyRequirements,
      requiredTools: taskData.requiredTools,
      materialsUsed: taskData.materialsUsed,
      notes: taskData.notes
    };

    if (mode === 'create') {
      setSavedTasks(prev => [...prev, newTask]);
    } else {
      setSavedTasks(prev => prev.map(t => t.id === newTask.id ? newTask : t));
    }

    handleCloseModal();
  };

  return (
    <TaskFormProvider>
      <Box sx={{ p: 3, maxWidth: 800, mx: 'auto' }}>
        <Typography variant="h4" gutterBottom>
          TaskModal Equipment Loading Integration Demo
        </Typography>
        
        <Alert severity="info" sx={{ mb: 3 }}>
          This demo showcases the enhanced equipment loading functionality with caching, 
          search capabilities, and error handling in the TaskModal component.
        </Alert>

        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Test Equipment Loading Features
          </Typography>
          
          <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
            <Button
              variant="contained"
              onClick={() => handleOpenModal('create')}
            >
              Create New Task
            </Button>
            
            <Button
              variant="outlined"
              onClick={() => handleOpenModal('edit', mockTask)}
            >
              Edit Demo Task
            </Button>
            
            <Button
              variant="text"
              onClick={() => handleOpenModal('view', mockTask)}
            >
              View Demo Task
            </Button>
          </Stack>

          <Typography variant="body2" color="text.secondary">
            Features to test:
          </Typography>
          <ul>
            <li>Equipment dropdown with search and autocomplete</li>
            <li>Equipment caching for improved performance</li>
            <li>Loading indicators during equipment fetch</li>
            <li>Error handling with fallback to cached data</li>
            <li>Equipment details display with status indicators</li>
            <li>Auto-population of location when equipment is selected</li>
          </ul>
        </Paper>

        {savedTasks.length > 0 && (
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Saved Tasks ({savedTasks.length})
            </Typography>
            
            {savedTasks.map((task, index) => (
              <Box key={task.id} sx={{ mb: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                <Typography variant="subtitle1" fontWeight="medium">
                  {task.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Equipment: {task.machine} | Location: {task.location}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Assignee: {task.assignee} | Priority: {task.priority}
                </Typography>
                {task.attachments && task.attachments.length > 0 && (
                  <Typography variant="body2" color="text.secondary">
                    Attachments: {task.attachments.length} files
                  </Typography>
                )}
                
                <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                  <Button
                    size="small"
                    onClick={() => handleOpenModal('edit', task)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="small"
                    onClick={() => handleOpenModal('view', task)}
                  >
                    View
                  </Button>
                </Stack>
              </Box>
            ))}
          </Paper>
        )}

        <TaskModal
          open={modalOpen}
          onClose={handleCloseModal}
          task={selectedTask}
          onSave={handleSaveTask}
          mode={mode}
        />
      </Box>
    </TaskFormProvider>
  );
};

export default TaskModalEquipmentIntegrationDemo;