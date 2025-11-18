import React, { useState } from 'react';
import { Box, Typography, Tabs, Tab, Stack, TextField, Button } from '@mui/material';
import { Search, FilterList, FileDownload } from '@mui/icons-material';
import DataTable from '../components/common/DataTable';
import TaskModal from '../components/tasks/TaskModal';
import StatusChip from '../components/common/StatusChip';
import { mockQuery } from '../gmaoMockData';
import { TaskProps } from '../types';

const TasksPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskProps | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');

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

  const handleTaskSave = (taskData: Partial<TaskProps>) => {
    console.log('Saving task:', taskData);
    setTaskModalOpen(false);
  };

  const taskColumns = [
    { id: 'status', label: 'Status', format: (value: string) => <StatusChip status={value} /> },
    { id: 'group', label: 'Group' },
    { id: 'id', label: 'Task' },
    { id: 'title', label: 'Name' },
    { id: 'type', label: 'Type' },
    { id: 'priority', label: 'Priority', format: (value: string) => <StatusChip status={value} /> },
    { id: 'category', label: 'Task category' },
    { id: 'shift', label: 'Shift' },
    { id: 'machine', label: 'Machine' }
  ];

  const taskRows = mockQuery.tasks.map(task => ({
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

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 600, mb: 3 }}>
        Tasks
      </Typography>

      {/* Tabs */}
      <Tabs value={activeTab} onChange={handleTabChange} sx={{ mb: 3 }}>
        <Tab label="All" />
        <Tab label="Periodic groups" />
        <Tab label="Conditional groups" />
      </Tabs>

      {/* Filters */}
      <Stack direction="row" spacing={2} mb={3}>
        <TextField
          placeholder="Search"
          size="small"
          InputProps={{
            startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />
          }}
          sx={{ minWidth: 200 }}
        />
        <TextField
          label="From"
          type="date"
          size="small"
          defaultValue="2025-01-01"
          InputLabelProps={{ shrink: true }}
        />
        <TextField
          label="To"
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
          Filters
        </Button>
        <Button
          startIcon={<FileDownload />}
          variant="outlined"
          size="small"
        >
          Export
        </Button>
      </Stack>

      {/* Tasks Table */}
      <DataTable
        columns={taskColumns}
        rows={taskRows}
        onRowClick={handleTaskView}
        onCreateClick={handleTaskCreate}
        searchable={false} // We have custom search above
        filterable={false} // We have custom filters above
        exportable={false} // We have custom export above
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

export default TasksPage;