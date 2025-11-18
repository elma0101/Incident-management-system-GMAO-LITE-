import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Typography,
  Alert,
  Chip,
  Box,
  Autocomplete,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider
} from '@mui/material';
import {
  Warning as WarningIcon,
  Person as PersonIcon,
  Schedule as ScheduleIcon,
  Build as BuildIcon,
  Assignment as AssignmentIcon
} from '@mui/icons-material';
// Using standard HTML datetime-local input instead of MUI date picker to avoid compatibility issues
import { 
  WorkOrder, 
  WorkOrderAssignment, 
  Priority, 
  WorkOrderStatus,
  EmployeeProps,
  TaskProps,
  MaterialRequirement,
  EmployeeRole
} from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';

interface WorkOrderAssignmentModalProps {
  open: boolean;
  onClose: () => void;
  onAssign: (workOrder: WorkOrder) => void;
  employees: EmployeeProps[];
  tasks: TaskProps[];
}

const WorkOrderAssignmentModal: React.FC<WorkOrderAssignmentModalProps> = ({
  open,
  onClose,
  onAssign,
  employees,
  tasks
}) => {
  const { t } = useLanguage();
  
  // Form state
  const [selectedTask, setSelectedTask] = useState<TaskProps | null>(null);
  const [selectedTechnician, setSelectedTechnician] = useState<EmployeeProps | null>(null);
  const [priority, setPriority] = useState<Priority>(Priority.STANDARD);
  const [dueDate, setDueDate] = useState<Date>(new Date(Date.now() + 24 * 60 * 60 * 1000)); // Tomorrow
  const [estimatedDuration, setEstimatedDuration] = useState<number>(120); // 2 hours default
  const [instructions, setInstructions] = useState<string>('');
  const [requiredMaterials, setRequiredMaterials] = useState<MaterialRequirement[]>([]);
  const [requiredSkills, setRequiredSkills] = useState<string[]>([]);
  
  // Validation and warnings
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [warnings, setWarnings] = useState<string[]>([]);

  // Reset form when modal opens/closes
  useEffect(() => {
    if (open) {
      setSelectedTask(null);
      setSelectedTechnician(null);
      setPriority(Priority.STANDARD);
      setDueDate(new Date(Date.now() + 24 * 60 * 60 * 1000));
      setEstimatedDuration(120);
      setInstructions('');
      setRequiredMaterials([]);
      setRequiredSkills([]);
      setErrors({});
      setWarnings([]);
    }
  }, [open]);

  // Update form when task is selected
  useEffect(() => {
    if (selectedTask) {
      setEstimatedDuration(selectedTask.estimatedDuration || 120);
      setInstructions(selectedTask.workInstructions || '');
      setRequiredSkills(selectedTask.requiredSkills || []);
      
      // Convert task materials to material requirements
      if (selectedTask.materialsUsed) {
        const materials: MaterialRequirement[] = selectedTask.materialsUsed.map(material => ({
          materialId: material.materialId,
          materialName: material.materialName,
          requiredQuantity: material.quantity,
          unit: material.unit,
          isOptional: false
        }));
        setRequiredMaterials(materials);
      }
    }
  }, [selectedTask]);

  // Validate technician workload and generate warnings
  useEffect(() => {
    if (selectedTechnician) {
      const newWarnings: string[] = [];
      
      // Check workload
      if (selectedTechnician.activeTasks > 5) {
        newWarnings.push(t('workCards.warnings.overloaded', { 
          name: selectedTechnician.name, 
          tasks: selectedTechnician.activeTasks 
        }));
      }
      
      // Check efficiency
      if (selectedTechnician.efficiency && selectedTechnician.efficiency < 70) {
        newWarnings.push(t('workCards.warnings.lowEfficiency', { 
          name: selectedTechnician.name, 
          efficiency: selectedTechnician.efficiency 
        }));
      }
      
      // Check skills match
      if (selectedTask && selectedTask.requiredSkills) {
        const technicianSkills = selectedTechnician.skills || [];
        const missingSkills = selectedTask.requiredSkills.filter(
          skill => !technicianSkills.includes(skill)
        );
        
        if (missingSkills.length > 0) {
          newWarnings.push(t('workCards.warnings.missingSkills', { 
            skills: missingSkills.join(', ') 
          }));
        }
      }
      
      setWarnings(newWarnings);
    } else {
      setWarnings([]);
    }
  }, [selectedTechnician, selectedTask, t]);

  // Validate form
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (!selectedTask) {
      newErrors.task = t('workCards.validation.taskRequired');
    }
    
    if (!selectedTechnician) {
      newErrors.technician = t('workCards.validation.technicianRequired');
    }
    
    if (!dueDate || dueDate <= new Date()) {
      newErrors.dueDate = t('workCards.validation.dueDateFuture');
    }
    
    if (estimatedDuration <= 0) {
      newErrors.estimatedDuration = t('workCards.validation.durationPositive');
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission
  const handleAssign = () => {
    if (!validateForm() || !selectedTask || !selectedTechnician) {
      return;
    }

    // Create work order
    const workOrder: WorkOrder = {
      id: `wo-${Date.now()}`,
      taskId: selectedTask.id,
      technicianId: selectedTechnician.id,
      assignedBy: 'current-user', // In real app, get from auth context
      assignedAt: new Date(),
      dueDate,
      priority,
      status: WorkOrderStatus.ASSIGNED,
      title: selectedTask.title,
      description: selectedTask.description,
      instructions,
      equipment: selectedTask.machine,
      location: selectedTask.location,
      estimatedDuration,
      timeTracking: [],
      materialConsumption: [],
      notes: [],
      attachments: selectedTask.attachments || [],
      signatures: []
    };

    onAssign(workOrder);
  };

  // Get available technicians (filter out inactive ones)
  const availableTechnicians = employees.filter(emp => 
    emp.isActive && emp.role === EmployeeRole.TECHNICIAN
  );

  // Get technician workload color
  const getTechnicianWorkloadColor = (technician: EmployeeProps) => {
    if (technician.activeTasks > 5) return 'error';
    if (technician.activeTasks > 3) return 'warning';
    return 'success';
  };

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="md" 
      fullWidth
      PaperProps={{
        sx: { minHeight: '600px' }
      }}
    >
        <DialogTitle>
          <Box display="flex" alignItems="center" gap={1}>
            <AssignmentIcon />
            {t('workCards.assignWorkOrder')}
          </Box>
        </DialogTitle>
        
        <DialogContent>
          <Grid container spacing={3}>
            {/* Task Selection */}
            <Grid item xs={12}>
              <Autocomplete
                options={tasks}
                getOptionLabel={(task) => `${task.title} - ${task.machine}`}
                value={selectedTask}
                onChange={(_, newValue) => setSelectedTask(newValue)}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label={t('workCards.selectTask')}
                    error={!!errors.task}
                    helperText={errors.task}
                    required
                  />
                )}
                renderOption={(props, task) => (
                  <Box component="li" {...props}>
                    <Box>
                      <Typography variant="body1">{task.title}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {task.machine} - {task.location}
                      </Typography>
                      <Box display="flex" gap={1} mt={0.5}>
                        <Chip 
                          label={task.priority} 
                          size="small" 
                          color={task.priority === Priority.URGENT ? 'error' : 
                                 task.priority === Priority.HIGH ? 'warning' : 'default'}
                        />
                        <Chip 
                          label={`${task.estimatedDuration}min`} 
                          size="small" 
                          variant="outlined"
                        />
                      </Box>
                    </Box>
                  </Box>
                )}
              />
            </Grid>

            {/* Task Details */}
            {selectedTask && (
              <Grid item xs={12}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      {t('workCards.taskDetails')}
                    </Typography>
                    <Typography variant="body2" paragraph>
                      {selectedTask.description}
                    </Typography>
                    
                    <Grid container spacing={2}>
                      <Grid item xs={6}>
                        <Typography variant="body2" color="text.secondary">
                          {t('workCards.equipment')}: {selectedTask.machine}
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="body2" color="text.secondary">
                          {t('workCards.location')}: {selectedTask.location}
                        </Typography>
                      </Grid>
                    </Grid>

                    {selectedTask.requiredSkills && selectedTask.requiredSkills.length > 0 && (
                      <Box mt={2}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          {t('workCards.requiredSkills')}:
                        </Typography>
                        <Box display="flex" gap={0.5} flexWrap="wrap">
                          {selectedTask.requiredSkills.map((skill, index) => (
                            <Chip key={index} label={skill} size="small" variant="outlined" />
                          ))}
                        </Box>
                      </Box>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            )}

            {/* Technician Selection */}
            <Grid item xs={12}>
              <Autocomplete
                options={availableTechnicians}
                getOptionLabel={(technician) => technician.name}
                value={selectedTechnician}
                onChange={(_, newValue) => setSelectedTechnician(newValue)}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label={t('workCards.selectTechnician')}
                    error={!!errors.technician}
                    helperText={errors.technician}
                    required
                  />
                )}
                renderOption={(props, technician) => (
                  <Box component="li" {...props}>
                    <Box sx={{ width: '100%' }}>
                      <Box display="flex" justifyContent="space-between" alignItems="center">
                        <Typography variant="body1">{technician.name}</Typography>
                        <Chip 
                          label={`${technician.activeTasks} active`}
                          size="small"
                          color={getTechnicianWorkloadColor(technician)}
                        />
                      </Box>
                      <Typography variant="body2" color="text.secondary">
                        {technician.position} - {technician.department}
                      </Typography>
                      {technician.efficiency && (
                        <Typography variant="body2" color="text.secondary">
                          {t('workCards.efficiency')}: {technician.efficiency}%
                        </Typography>
                      )}
                    </Box>
                  </Box>
                )}
              />
            </Grid>

            {/* Warnings */}
            {warnings.length > 0 && (
              <Grid item xs={12}>
                <Alert severity="warning" icon={<WarningIcon />}>
                  <Typography variant="body2" gutterBottom>
                    {t('workCards.assignmentWarnings')}:
                  </Typography>
                  <List dense>
                    {warnings.map((warning, index) => (
                      <ListItem key={index} sx={{ py: 0 }}>
                        <ListItemText primary={warning} />
                      </ListItem>
                    ))}
                  </List>
                </Alert>
              </Grid>
            )}

            {/* Assignment Details */}
            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>{t('workCards.priority')}</InputLabel>
                <Select
                  value={priority}
                  label={t('workCards.priority')}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                >
                  <MenuItem value={Priority.STANDARD}>{t('workCards.standard')}</MenuItem>
                  <MenuItem value={Priority.HIGH}>{t('workCards.high')}</MenuItem>
                  <MenuItem value={Priority.URGENT}>{t('workCards.urgent')}</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label={t('workCards.dueDate')}
                type="datetime-local"
                value={dueDate.toISOString().slice(0, 16)}
                onChange={(e) => setDueDate(new Date(e.target.value))}
                error={!!errors.dueDate}
                helperText={errors.dueDate}
                InputLabelProps={{
                  shrink: true,
                }}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label={t('workCards.estimatedDuration')}
                type="number"
                value={estimatedDuration}
                onChange={(e) => setEstimatedDuration(Number(e.target.value))}
                error={!!errors.estimatedDuration}
                helperText={errors.estimatedDuration || t('workCards.durationInMinutes')}
                InputProps={{
                  endAdornment: 'min'
                }}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label={t('workCards.specialInstructions')}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder={t('workCards.instructionsPlaceholder')}
              />
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions>
          <Button onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button 
            onClick={handleAssign}
            variant="contained"
            disabled={!selectedTask || !selectedTechnician}
          >
            {t('workCards.assignWorkOrder')}
          </Button>
        </DialogActions>
      </Dialog>
  );
};

export default WorkOrderAssignmentModal;