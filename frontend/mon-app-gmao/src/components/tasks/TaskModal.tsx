import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
  Stack,
  IconButton,
  Typography,
  Box,
  Chip,
  Divider
} from '@mui/material';
import {
  Close,
  AttachFile,
  LocationOn,
  Person,
  Schedule,
  Save,
  CheckCircle
} from '@mui/icons-material';
import { TaskProps, Priority, TaskType } from '../../types';

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  task?: TaskProps | null;
  onSave: (task: Partial<TaskProps>) => void;
  mode: 'create' | 'edit' | 'view';
}

const TaskModal: React.FC<TaskModalProps> = ({
  open,
  onClose,
  task,
  onSave,
  mode
}) => {
  const [formData, setFormData] = useState({
    title: task?.title || '',
    description: task?.description || '',
    location: task?.location || '',
    machine: task?.machine || '',
    assignee: task?.assignee || '',
    scheduledDate: task?.scheduledDate ? task.scheduledDate.toISOString().split('T')[0] : '',
    priority: task?.priority || Priority.STANDARD,
    type: task?.type || TaskType.MAINTENANCE,
    isUrgent: task?.isUrgent || false
  });

  const [attachments, setAttachments] = useState<File[]>([]);
  const [usedMaterials, setUsedMaterials] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    const taskData: Partial<TaskProps> = {
      ...formData,
      scheduledDate: new Date(formData.scheduledDate),
      estimatedDuration: 90 // Default duration
    };
    
    if (task?.id) {
      taskData.id = task.id;
    }
    
    onSave(taskData);
    onClose();
  };

  const isViewMode = mode === 'view';
  const isCreateMode = mode === 'create';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 }
      }}
    >
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6">
          {isCreateMode ? 'New task' : isViewMode ? task?.title : 'Edit task'}
        </Typography>
        <IconButton onClick={onClose} size="small">
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={3}>
          {/* Basic Information */}
          <Stack spacing={2}>
            <TextField
              label="Title *"
              value={formData.title}
              onChange={(e) => handleInputChange('title', e.target.value)}
              fullWidth
              disabled={isViewMode}
              required
            />

            <TextField
              label="Description"
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              multiline
              rows={3}
              fullWidth
              disabled={isViewMode}
              placeholder="Describe the task, equipment that are relevant etc."
            />
          </Stack>

          {/* Location and Machine */}
          <Stack direction="row" spacing={2}>
            <FormControl fullWidth>
              <InputLabel>Location</InputLabel>
              <Select
                value={formData.location}
                label="Location"
                onChange={(e) => handleInputChange('location', e.target.value)}
                disabled={isViewMode}
                startAdornment={<LocationOn sx={{ mr: 1, color: 'text.secondary' }} />}
              >
                <MenuItem value="Building 1">Building 1</MenuItem>
                <MenuItem value="Building 2">Building 2</MenuItem>
                <MenuItem value="Workshop 1">Workshop 1</MenuItem>
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>Machine</InputLabel>
              <Select
                value={formData.machine}
                label="Machine"
                onChange={(e) => handleInputChange('machine', e.target.value)}
                disabled={isViewMode}
              >
                <MenuItem value="CCTV Fisheye camera (111)">CCTV Fisheye camera (111)</MenuItem>
                <MenuItem value="Machine 1 (test)">Machine 1 (test)</MenuItem>
                <MenuItem value="Machine 2 (test)">Machine 2 (test)</MenuItem>
              </Select>
            </FormControl>
          </Stack>

          {/* Task Performer and Schedule */}
          <Stack direction="row" spacing={2}>
            <FormControl fullWidth>
              <InputLabel>Task Performer(s)</InputLabel>
              <Select
                value={formData.assignee}
                label="Task Performer(s)"
                onChange={(e) => handleInputChange('assignee', e.target.value)}
                disabled={isViewMode}
                startAdornment={<Person sx={{ mr: 1, color: 'text.secondary' }} />}
              >
                <MenuItem value="John Adams">John Adams</MenuItem>
                <MenuItem value="John Smith">John Smith</MenuItem>
                <MenuItem value="Peter Adams">Peter Adams</MenuItem>
              </Select>
            </FormControl>

            <TextField
              label="Scheduled for"
              type="date"
              value={formData.scheduledDate}
              onChange={(e) => handleInputChange('scheduledDate', e.target.value)}
              fullWidth
              disabled={isViewMode}
              InputLabelProps={{ shrink: true }}
              InputProps={{
                startAdornment: <Schedule sx={{ mr: 1, color: 'text.secondary' }} />
              }}
            />
          </Stack>

          {/* Urgent checkbox */}
          <FormControlLabel
            control={
              <Checkbox
                checked={formData.isUrgent}
                onChange={(e) => handleInputChange('isUrgent', e.target.checked)}
                disabled={isViewMode}
              />
            }
            label="Urgent ( will be assigned for today )"
          />

          {/* View mode specific sections */}
          {isViewMode && task && (
            <>
              <Divider />
              
              {/* Files section */}
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Files
                </Typography>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Chip
                    label="Attachment 1"
                    variant="outlined"
                    color="success"
                    size="small"
                  />
                  <Typography variant="body2" color="text.secondary">
                    stock-photo-closeup-of-cable-and-wire-in-computer-networks-systems-591922874.jpg
                  </Typography>
                </Stack>
              </Box>

              {/* Used materials */}
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Used materials
                </Typography>
                <Stack direction="row" spacing={2}>
                  <TextField
                    select
                    label="Material"
                    value="Cables 3 x15 (00002001)"
                    size="small"
                    sx={{ minWidth: 200 }}
                  >
                    <MenuItem value="Cables 3 x15 (00002001)">Cables 3 x15 (00002001)</MenuItem>
                  </TextField>
                  <TextField
                    select
                    label="Warehouse"
                    value="Warehouse 1 (930 m.)"
                    size="small"
                    sx={{ minWidth: 200 }}
                  >
                    <MenuItem value="Warehouse 1 (930 m.)">Warehouse 1 (930 m.)</MenuItem>
                  </TextField>
                  <TextField
                    label="Quantity"
                    value="2"
                    size="small"
                    sx={{ width: 100 }}
                  />
                </Stack>
              </Box>

              {/* Performer(s) */}
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Performer(s)
                </Typography>
                <Stack direction="row" spacing={2}>
                  <TextField
                    select
                    label="Performer name(s)"
                    value="John Adams"
                    size="small"
                    sx={{ minWidth: 200 }}
                  >
                    <MenuItem value="John Adams">John Adams</MenuItem>
                  </TextField>
                  <TextField
                    select
                    label="Task Performer(s)"
                    value="John Adams"
                    size="small"
                    sx={{ minWidth: 200 }}
                  >
                    <MenuItem value="John Adams">John Adams</MenuItem>
                  </TextField>
                </Stack>
              </Box>

              {/* Notes */}
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Notes
                </Typography>
                <TextField
                  multiline
                  rows={3}
                  fullWidth
                  value="Cable was faulty. Replaced successfully."
                  placeholder="Note"
                />
              </Box>
            </>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button onClick={onClose} variant="outlined" startIcon={<Close />}>
          Cancel
        </Button>
        
        {isViewMode ? (
          <>
            <Button variant="contained" color="success" startIcon={<Save />}>
              Save changes
            </Button>
            <Button variant="outlined" color="warning">
              Skip
            </Button>
            <Button variant="contained" color="success" startIcon={<CheckCircle />}>
              Check as finished
            </Button>
          </>
        ) : (
          <Button
            onClick={handleSave}
            variant="contained"
            disabled={!formData.title.trim()}
          >
            {isCreateMode ? 'Create' : 'Save'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default TaskModal;