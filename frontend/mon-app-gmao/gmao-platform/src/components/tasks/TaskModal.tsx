import React, { useMemo, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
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
  Divider,
  Alert,
  FormHelperText,
  CircularProgress,
  Tooltip
} from '@mui/material';
import {
  Close,
  LocationOn,
  Person,
  Schedule,
  Save,
  CheckCircle,
  Warning,
  Error as ErrorIcon,
  Refresh
} from '@mui/icons-material';
import { TaskProps, Priority, TaskType, LocationNode, TaskFormData, MachineProps, FileAttachment } from '../../types';
import { useLocationsTree, useEmployees } from '../../hooks/useGmaoApi';
import { useEquipmentWithCache } from '../../hooks/useEquipmentWithCache';
import { gmaoApi } from '../../api/gmaoApi';
import EquipmentSelector from '../machines/EquipmentSelector';
import FileUpload from '../common/FileUpload';
import { TaskFormProvider, useTaskForm } from '../../contexts/TaskFormContext';
import { getRecommendedTechnicians, TechnicianMatch, getRequiredSpecializations } from '../../utils/technicianMatching';

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  task?: TaskProps | null;
  onSave: (task: Partial<TaskProps>) => void;
  mode: 'create' | 'edit' | 'view';
}

// Validation schema using Yup
const taskValidationSchema = yup.object({
  title: yup
    .string()
    .required('Title is required')
    .min(3, 'Title must be at least 3 characters')
    .max(100, 'Title must not exceed 100 characters'),
  assignee: yup
    .string()
    .required('Assignee is required'),
  machine: yup
    .string()
    .required('Machine selection is required'),
  scheduledDate: yup
    .string()
    .required('Scheduled date is required')
    .test('valid-date', 'Please enter a valid date', (value) => {
      if (!value) return false;
      const date = new Date(value);
      return !isNaN(date.getTime());
    }),
  location: yup
    .string()
    .required('Location is required'),
  priority: yup
    .string()
    .required('Priority is required'),
  type: yup
    .string()
    .required('Type is required'),
  isUrgent: yup
    .boolean(),
  description: yup
    .string()
    .max(1000, 'Description must not exceed 1000 characters'),
  estimatedDuration: yup
    .number()
    .min(1, 'Duration must be at least 1 minute')
    .max(480, 'Duration cannot exceed 8 hours (480 minutes)'),
  attachments: yup
    .array()
    .max(10, 'Maximum 10 files allowed'),
  workInstructions: yup.string().optional(),
  safetyRequirements: yup.array().optional(),
  requiredTools: yup.array().optional(),
  materialsUsed: yup.array().optional(),
  notes: yup.string().optional()
});

// Enhanced TaskModal Content Component
const TaskModalContent: React.FC<TaskModalProps> = ({
  open,
  onClose,
  task,
  onSave,
  mode
}) => {
  const { data: locationsTree } = useLocationsTree();
  const { data: employees, loading: employeesLoading } = useEmployees();
  
  // Enhanced equipment loading with caching and search
  const {
    data: equipmentList,
    loading: equipmentLoading,
    error: equipmentError,
    searchTerm: equipmentSearchTerm,
    setSearchTerm: setEquipmentSearchTerm,
    refetch: refetchEquipment,
    clearCache: clearEquipmentCache,
    isFromCache: equipmentFromCache,
    lastUpdated: equipmentLastUpdated
  } = useEquipmentWithCache('', true);
  const {
    validationState,
    isSubmitting,
    isDirty,
    updateField,
    updateFiles,
    validateForm,
    initializeForm,
    setSubmitting,
    markAsClean
  } = useTaskForm();

  // State for selected equipment details
  const [selectedEquipmentDetails, setSelectedEquipmentDetails] = React.useState<MachineProps | null>(null);
  const [loadingEquipmentDetails, setLoadingEquipmentDetails] = React.useState(false);
  const [equipmentDetailsError, setEquipmentDetailsError] = React.useState<string | null>(null);
  
  // State for technician recommendations
  const [recommendedTechnicians, setRecommendedTechnicians] = React.useState<TechnicianMatch[]>([]);
  
  // State to track if user has attempted to submit (to show validation errors)
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = React.useState(false);

  // Mode constants
  const isViewMode = mode === 'view';
  const isCreateMode = mode === 'create';

  // React Hook Form setup (moved before callbacks that use it)
  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isValid },
    reset,
    trigger
  } = useForm<TaskFormData>({
    resolver: yupResolver(taskValidationSchema) as any,
    mode: 'onChange',
    defaultValues: {
      title: '',
      description: '',
      location: '',
      machine: '',
      assignee: '',
      scheduledDate: '',
      priority: Priority.STANDARD,
      type: TaskType.MAINTENANCE,
      isUrgent: false,
      attachments: [],
      estimatedDuration: 60,
      workInstructions: '',
      safetyRequirements: [],
      requiredTools: [],
      materialsUsed: [],
      notes: ''
    }
  });

  // Function to load equipment details by ID (moved after useForm)
  const loadEquipmentDetails = React.useCallback(async (equipmentId: string) => {
    if (!equipmentId) return;
    
    try {
      setLoadingEquipmentDetails(true);
      setEquipmentDetailsError(null);
      
      const equipment = await gmaoApi.getEquipmentById(equipmentId);
      
      // Merge with existing equipment details if available
      setSelectedEquipmentDetails(prevDetails => {
        if (prevDetails && prevDetails.id === equipment.id) {
          // Merge the new details with existing ones
          return {
            ...prevDetails,
            ...equipment,
            // Preserve any existing data that might not be in the API response
            alerts: equipment.alerts || prevDetails.alerts
          };
        }
        return equipment;
      });
      
      // Auto-populate location if it wasn't set and equipment has location
      if (equipment.location) {
        setValue('location', equipment.location);
        updateField('location', equipment.location);
        trigger('location');
      }
      
    } catch (error) {
      console.error('Failed to load equipment details:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to load equipment details';
      setEquipmentDetailsError(errorMessage);
      
      // Don't clear existing equipment details on error, just show the error
      // This allows users to still see basic equipment info even if detailed loading fails
    } finally {
      setLoadingEquipmentDetails(false);
    }
  }, [setValue, updateField, trigger]);

  // Watch form values for real-time updates (currently unused but available for future enhancements)
  // const watchedValues = watch();

  // Flatten locations for dropdown
  const flatLocations = useMemo(() => {
    const out: { code: string; label: string }[] = [];
    const walk = (node: LocationNode, prefix = '') => {
      out.push({ code: node.code, label: `${prefix}${node.nom}` });
      node.children?.forEach(child => walk(child, `${prefix}› `));
    };
    locationsTree?.forEach(n => walk(n));
    return out;
  }, [locationsTree]);

  // Initialize form when task changes
  useEffect(() => {
    if (task) {
      const formData: TaskFormData = {
        title: task.title,
        description: task.description,
        location: task.location,
        machine: task.machine,
        assignee: task.assignee,
        scheduledDate: task.scheduledDate.toISOString().split('T')[0],
        priority: task.priority,
        type: task.type,
        isUrgent: task.isUrgent,
        attachments: task.attachments || [],
        estimatedDuration: task.estimatedDuration,
        workInstructions: task.workInstructions,
        safetyRequirements: task.safetyRequirements,
        requiredTools: task.requiredTools,
        materialsUsed: task.materialsUsed,
        notes: task.notes
      };
      
      reset(formData);
      initializeForm(task);
      
      // Set equipment details if available
      if (task.machineDetails) {
        setSelectedEquipmentDetails(task.machineDetails);
      } else if (task.machine) {
        // If we have a machine ID but no details, try to fetch them
        loadEquipmentDetails(task.machine);
      }
    } else {
      reset();
      initializeForm();
      setSelectedEquipmentDetails(null);
    }
  }, [task, reset, initializeForm]);

  // Reset hasAttemptedSubmit when modal opens/closes and preload equipment cache
  useEffect(() => {
    if (open) {
      setHasAttemptedSubmit(false);
      
      // Preload equipment cache for better performance
      // This ensures equipment data is available even if the user hasn't searched yet
      if (!equipmentList || equipmentList.length === 0) {
        // Trigger initial equipment load if not already loaded
        setEquipmentSearchTerm('');
      }
    }
  }, [open, equipmentList, setEquipmentSearchTerm]);

  // Update recommended technicians when employees are loaded or equipment changes
  useEffect(() => {
    if (employees && employees.length > 0) {
      const recommendations = getRecommendedTechnicians(employees, selectedEquipmentDetails);
      setRecommendedTechnicians(recommendations);
    }
  }, [employees, selectedEquipmentDetails]);

  // Handle equipment selection and auto-populate location
  const handleEquipmentChange = async (equipment: MachineProps | null) => {
    if (equipment) {
      // Auto-populate machine and location fields
      setValue('machine', equipment.id);
      setValue('location', equipment.location);
      updateField('machine', equipment.id);
      updateField('location', equipment.location);
      
      // Store equipment details for display (use provided equipment data first)
      setSelectedEquipmentDetails(equipment);
      
      // Update recommended technicians based on selected equipment
      if (employees && employees.length > 0) {
        const recommendations = getRecommendedTechnicians(employees, equipment);
        setRecommendedTechnicians(recommendations);
      }
      
      // Load additional equipment details if not already available
      // Check if we need more detailed information beyond what's in the cache
      const needsDetailedInfo = !equipment.lastMaintenance || 
                               !equipment.nextMaintenance || 
                               equipment.efficiency === undefined ||
                               !equipment.alerts;
      
      if (needsDetailedInfo) {
        try {
          await loadEquipmentDetails(equipment.id);
        } catch (error) {
          // If loading additional details fails, we still have the basic equipment info
          console.warn('Failed to load additional equipment details:', error);
          // Set a warning that detailed info is not available
          setEquipmentDetailsError(`Could not load detailed information for ${equipment.name}. Basic information is still available.`);
        }
      }
      
      // Trigger validation for both fields
      trigger(['machine', 'location']);
    } else {
      // Clear fields when no equipment is selected
      setValue('machine', '');
      setValue('location', '');
      updateField('machine', '');
      updateField('location', '');
      setSelectedEquipmentDetails(null);
      setEquipmentDetailsError(null);
      
      // Reset technician recommendations to show all employees
      if (employees && employees.length > 0) {
        const recommendations = getRecommendedTechnicians(employees, null);
        setRecommendedTechnicians(recommendations);
      }
      
      // Trigger validation to show required field errors
      trigger(['machine', 'location']);
    }
  };

  // Handle file changes
  const handleFilesChange = (files: FileAttachment[]) => {
    setValue('attachments', files);
    updateFiles(files);
    trigger('attachments');
  };

  // Handle form submission
  const onSubmit = async (data: any) => {
    try {
      setSubmitting(true);
      setHasAttemptedSubmit(true); // Mark that user has attempted to submit
      
      // Validate using context validation as well
      const isFormValid = validateForm();
      
      // Trigger validation on all fields to show any remaining errors
      await trigger();
      
      if (!isFormValid || !isValid) {
        setSubmitting(false);
        // Scroll to top to show validation summary
        const dialogContent = document.querySelector('[role="dialog"] .MuiDialogContent-root');
        if (dialogContent) {
          dialogContent.scrollTop = 0;
        }
        return;
      }

      const taskData: Partial<TaskProps> = {
        ...data,
        scheduledDate: new Date(data.scheduledDate),
        id: task?.id
      };
      
      await onSave(taskData);
      markAsClean();
      onClose();
    } catch (error) {
      console.error('Error saving task:', error);
      // You could add a toast notification here for better UX
    } finally {
      setSubmitting(false);
    }
  };

  // Handle close with unsaved changes warning
  const handleClose = () => {
    if ((isDirty || validationState.isDirty) && mode !== 'view') {
      const hasErrors = Object.keys(validationState.errors).some(key => validationState.errors[key]);
      const message = hasErrors 
        ? 'You have unsaved changes with validation errors. Are you sure you want to close without saving?'
        : 'You have unsaved changes. Are you sure you want to close without saving?';
      
      const confirmClose = window.confirm(message);
      if (!confirmClose) return;
    }
    onClose();
  };



  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 }
      }}
    >
      <form onSubmit={handleSubmit(onSubmit)}>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6">
            {isCreateMode ? 'New task' : isViewMode ? task?.title : 'Edit task'}
          </Typography>
          <IconButton onClick={handleClose} size="small">
            <Close />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          <Stack spacing={3}>
            {/* Validation Summary - Only show after submit attempt */}
            {hasAttemptedSubmit && !validationState.isValid && Object.keys(validationState.errors).length > 0 && (
              <Alert severity="error" sx={{ mb: 2 }}>
                <Typography variant="body2" fontWeight="medium">
                  Please fix the following errors:
                </Typography>
                <ul style={{ margin: '8px 0', paddingLeft: '20px' }}>
                  {Object.entries(validationState.errors).filter(([_, error]) => error && typeof error === 'string' && error.trim() !== '').map(([field, error]) => (
                    <li key={field}>
                      <strong>{field.charAt(0).toUpperCase() + field.slice(1)}:</strong> {error as string}
                    </li>
                  ))}
                </ul>
              </Alert>
            )}

            {/* Validation Warnings - Only show after submit attempt */}
            {hasAttemptedSubmit && Object.keys(validationState.warnings).length > 0 && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                <Typography variant="body2" fontWeight="medium">
                  Please review the following warnings:
                </Typography>
                <ul style={{ margin: '8px 0', paddingLeft: '20px' }}>
                  {Object.entries(validationState.warnings).filter(([_, warning]) => warning && typeof warning === 'string' && warning.trim() !== '').map(([field, warning]) => (
                    <li key={field}>
                      <strong>{field.charAt(0).toUpperCase() + field.slice(1)}:</strong> {warning as string}
                    </li>
                  ))}
                </ul>
              </Alert>
            )}

            {/* Basic Information */}
            <Stack spacing={2}>
              <Controller
                name="title"
                control={control}
                render={({ field }) => {
                  const contextError = validationState.errors.title;
                  const hasError = hasAttemptedSubmit && (!!errors.title || !!contextError);
                  const errorMessage = hasAttemptedSubmit ? (errors.title?.message || contextError) : '';
                  
                  return (
                    <TextField
                      {...field}
                      label="Title *"
                      fullWidth
                      disabled={isViewMode}
                      error={hasError}
                      helperText={errorMessage || (field.value ? `${field.value.length}/100 characters` : '')}
                      onChange={(e) => {
                        field.onChange(e);
                        updateField('title', e.target.value);
                        // Only trigger validation if user has attempted to submit
                        if (hasAttemptedSubmit) {
                          setTimeout(() => trigger('title'), 0);
                        }
                      }}
                      onBlur={() => {
                        field.onBlur();
                        // Only trigger validation if user has attempted to submit
                        if (hasAttemptedSubmit) {
                          trigger('title');
                        }
                      }}
                    />
                  );
                }}
              />

              <Controller
                name="description"
                control={control}
                render={({ field }) => {
                  const contextError = validationState.errors.description;
                  const hasError = hasAttemptedSubmit && (!!errors.description || !!contextError);
                  const errorMessage = hasAttemptedSubmit ? (errors.description?.message || contextError) : '';
                  
                  return (
                    <TextField
                      {...field}
                      label="Description"
                      multiline
                      rows={3}
                      fullWidth
                      disabled={isViewMode}
                      placeholder="Describe the task, equipment that are relevant etc."
                      error={hasError}
                      helperText={errorMessage || (field.value ? `${field.value.length}/1000 characters` : '')}
                      onChange={(e) => {
                        field.onChange(e);
                        updateField('description', e.target.value);
                        // Only trigger validation if user has attempted to submit
                        if (hasAttemptedSubmit) {
                          setTimeout(() => trigger('description'), 0);
                        }
                      }}
                      onBlur={() => {
                        field.onBlur();
                        // Only trigger validation if user has attempted to submit
                        if (hasAttemptedSubmit) {
                          trigger('description');
                        }
                      }}
                    />
                  );
                }}
              />
            </Stack>

            {/* Equipment Loading Status */}
            {equipmentError && !equipmentLoading && !equipmentFromCache && (
              <Alert 
                severity="warning" 
                action={
                  <Stack direction="row" spacing={1}>
                    <Button
                      size="small"
                      onClick={refetchEquipment}
                      disabled={equipmentLoading}
                      startIcon={equipmentLoading ? <CircularProgress size={16} /> : <Refresh />}
                    >
                      Retry
                    </Button>
                    <Button
                      size="small"
                      onClick={clearEquipmentCache}
                      variant="outlined"
                    >
                      Clear Cache
                    </Button>
                  </Stack>
                }
              >
                Equipment loading failed: {equipmentError}. You can still create tasks by typing equipment names manually.
              </Alert>
            )}

            {/* Equipment and Location */}
            <Stack direction="row" spacing={2}>
              <Controller
                name="machine"
                control={control}
                render={({ field }) => {
                  const contextError = validationState.errors.machine;
                  const errorMessage = hasAttemptedSubmit ? (errors.machine?.message || contextError) : '';
                  
                  return (
                    <Box sx={{ flex: 2 }}>
                      <EquipmentSelector
                        value={field.value}
                        onChange={(equipment) => {
                          handleEquipmentChange(equipment);
                          // Only trigger validation if user has attempted to submit
                          if (hasAttemptedSubmit) {
                            setTimeout(() => trigger('machine'), 0);
                          }
                        }}
                        disabled={isViewMode}
                        required
                        error={errorMessage}
                        label="Equipment"
                        placeholder="Search by name, code, or location..."
                        // Enhanced equipment loading integration
                        equipmentData={equipmentList}
                        loading={equipmentLoading}
                        apiError={equipmentError}
                        onRefetch={refetchEquipment}
                        onSearchChange={setEquipmentSearchTerm}
                        searchTerm={equipmentSearchTerm}
                        isFromCache={equipmentFromCache}
                        lastUpdated={equipmentLastUpdated}
                      />
                    </Box>
                  );
                }}
              />

              <Controller
                name="location"
                control={control}
                render={({ field }) => {
                  const contextError = validationState.errors.location;
                  const hasError = hasAttemptedSubmit && (!!errors.location || !!contextError);
                  const errorMessage = hasAttemptedSubmit ? (errors.location?.message || contextError) : '';
                  
                  return (
                    <Box sx={{ flex: 1 }}>
                      <FormControl fullWidth error={hasError}>
                        <InputLabel>Location *</InputLabel>
                        <Select
                          {...field}
                          label="Location *"
                          disabled={isViewMode}
                          startAdornment={<LocationOn sx={{ mr: 1, color: 'text.secondary' }} />}
                          MenuProps={{
                            PaperProps: {
                              style: {
                                maxHeight: 300,
                                width: 'auto',
                                minWidth: 200,
                              },
                            },
                            anchorOrigin: {
                              vertical: 'bottom',
                              horizontal: 'left',
                            },
                            transformOrigin: {
                              vertical: 'top',
                              horizontal: 'left',
                            },
                          }}
                          onChange={(e) => {
                            field.onChange(e);
                            updateField('location', e.target.value);
                            // Only trigger validation if user has attempted to submit
                            if (hasAttemptedSubmit) {
                              setTimeout(() => trigger('location'), 0);
                            }
                          }}
                        >
                          {flatLocations.map(l => (
                            <MenuItem key={l.code} value={l.code}>{l.label}</MenuItem>
                          ))}
                        </Select>
                        {hasError && (
                          <FormHelperText>{errorMessage}</FormHelperText>
                        )}
                      </FormControl>
                    </Box>
                  );
                }}
              />
            </Stack>

            {/* Equipment Details Display */}
            {(selectedEquipmentDetails || loadingEquipmentDetails || equipmentDetailsError) && (
              <Box sx={{ 
                p: 2, 
                bgcolor: 'background.paper', 
                border: 1, 
                borderColor: selectedEquipmentDetails && 
                  (selectedEquipmentDetails.status === 'maintenance' || 
                   selectedEquipmentDetails.status === 'under_maintenance' ||
                   selectedEquipmentDetails.status === 'broken' ||
                   selectedEquipmentDetails.status === 'out_of_order') 
                  ? 'warning.main' 
                  : 'divider', 
                borderRadius: 1,
                mt: 1
              }}>
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
                  <Typography variant="subtitle2" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {loadingEquipmentDetails ? (
                      <CircularProgress size={16} />
                    ) : equipmentDetailsError ? (
                      <ErrorIcon fontSize="small" color="error" />
                    ) : selectedEquipmentDetails && 
                      (selectedEquipmentDetails.status === 'operational' || selectedEquipmentDetails.status === 'active') ? (
                      <CheckCircle fontSize="small" color="success" />
                    ) : (
                      <Warning fontSize="small" color="warning" />
                    )}
                    Equipment Details
                  </Typography>
                  
                  {/* Cache and loading indicators */}
                  <Stack direction="row" spacing={0.5} alignItems="center">
                    {equipmentFromCache && (
                      <Tooltip title={`Data loaded from cache (${equipmentLastUpdated?.toLocaleString()})`} arrow>
                        <Chip
                          label="Cached"
                          size="small"
                          variant="outlined"
                          color="info"
                          sx={{ fontSize: '0.7rem', height: 20 }}
                        />
                      </Tooltip>
                    )}
                    {equipmentLoading && (
                      <Tooltip title="Loading equipment data..." arrow>
                        <CircularProgress size={16} />
                      </Tooltip>
                    )}
                  </Stack>
                </Stack>
                
                {loadingEquipmentDetails && (
                  <Typography variant="body2" color="text.secondary">
                    Loading equipment details...
                  </Typography>
                )}
                
                {equipmentDetailsError && (
                  <Alert 
                    severity="error" 
                    sx={{ mt: 1 }}
                    action={
                      selectedEquipmentDetails && (
                        <Button
                          size="small"
                          onClick={() => loadEquipmentDetails(selectedEquipmentDetails.id)}
                          disabled={loadingEquipmentDetails}
                        >
                          Retry
                        </Button>
                      )
                    }
                  >
                    {equipmentDetailsError}
                  </Alert>
                )}
                
                {selectedEquipmentDetails && !loadingEquipmentDetails && (
                  <>
                    {/* Equipment availability warning */}
                    {(selectedEquipmentDetails.status === 'maintenance' || 
                      selectedEquipmentDetails.status === 'under_maintenance' ||
                      selectedEquipmentDetails.status === 'broken' ||
                      selectedEquipmentDetails.status === 'out_of_order') && (
                      <Alert severity="warning" sx={{ mb: 2 }}>
                        <Typography variant="body2">
                          This equipment is currently {selectedEquipmentDetails.status.replace('_', ' ')}. 
                          Tasks can still be assigned but may require coordination with maintenance team.
                        </Typography>
                      </Alert>
                    )}
                    
                    <Stack direction="row" spacing={3} flexWrap="wrap">
                      <Box>
                        <Typography variant="caption" color="text.secondary">Status</Typography>
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <Chip
                            label={selectedEquipmentDetails.status}
                            size="small"
                            color={
                              selectedEquipmentDetails.status === 'operational' || selectedEquipmentDetails.status === 'active'
                                ? 'success'
                                : selectedEquipmentDetails.status === 'maintenance' || selectedEquipmentDetails.status === 'under_maintenance'
                                ? 'warning'
                                : 'error'
                            }
                            variant="filled"
                          />
                          {(selectedEquipmentDetails.status === 'maintenance' || 
                            selectedEquipmentDetails.status === 'under_maintenance' ||
                            selectedEquipmentDetails.status === 'broken' ||
                            selectedEquipmentDetails.status === 'out_of_order') && (
                            <Typography variant="caption" color="warning.main">
                              ⚠️ Equipment may not be available
                            </Typography>
                          )}
                        </Stack>
                      </Box>
                      
                      <Box>
                        <Typography variant="caption" color="text.secondary">Type</Typography>
                        <Typography variant="body2">{selectedEquipmentDetails.type}</Typography>
                      </Box>
                      
                      {selectedEquipmentDetails.manufacturer && (
                        <Box>
                          <Typography variant="caption" color="text.secondary">Manufacturer</Typography>
                          <Typography variant="body2">{selectedEquipmentDetails.manufacturer}</Typography>
                        </Box>
                      )}
                      
                      {selectedEquipmentDetails.model && (
                        <Box>
                          <Typography variant="caption" color="text.secondary">Model</Typography>
                          <Typography variant="body2">{selectedEquipmentDetails.model}</Typography>
                        </Box>
                      )}
                      
                      {selectedEquipmentDetails.lastMaintenance && (
                        <Box>
                          <Typography variant="caption" color="text.secondary">Last Maintenance</Typography>
                          <Typography variant="body2">
                            {selectedEquipmentDetails.lastMaintenance.toLocaleDateString()}
                          </Typography>
                        </Box>
                      )}
                      
                      {selectedEquipmentDetails.nextMaintenance && (
                        <Box>
                          <Typography variant="caption" color="text.secondary">Next Maintenance</Typography>
                          <Typography variant="body2">
                            {selectedEquipmentDetails.nextMaintenance.toLocaleDateString()}
                          </Typography>
                        </Box>
                      )}
                      
                      {selectedEquipmentDetails.efficiency !== undefined && (
                        <Box>
                          <Typography variant="caption" color="text.secondary">Efficiency</Typography>
                          <Typography variant="body2">{selectedEquipmentDetails.efficiency}%</Typography>
                        </Box>
                      )}
                    </Stack>
                    
                    {selectedEquipmentDetails.alerts && selectedEquipmentDetails.alerts.length > 0 && (
                      <Box sx={{ mt: 1 }}>
                        <Typography variant="caption" color="text.secondary">Active Alerts</Typography>
                        <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mt: 0.5 }}>
                          {selectedEquipmentDetails.alerts.map((alert, index) => (
                            <Chip
                              key={index}
                              label={alert}
                              size="small"
                              color="warning"
                              variant="outlined"
                              icon={<Warning fontSize="small" />}
                            />
                          ))}
                        </Stack>
                      </Box>
                    )}
                  </>
                )}
              </Box>
            )}

            {/* Equipment Specialization Display */}
            {selectedEquipmentDetails && (
              <Box sx={{ 
                p: 2, 
                bgcolor: 'info.light', 
                border: 1, 
                borderColor: 'info.main', 
                borderRadius: 1,
                mt: 1
              }}>
                <Typography variant="subtitle2" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  👨‍🔧 Required Specialization for {selectedEquipmentDetails.type}
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mt: 1 }}>
                  {getRequiredSpecializations(selectedEquipmentDetails.type).map((specialization: string, index: number) => (
                    <Chip
                      key={index}
                      label={specialization}
                      size="small"
                      color="primary"
                      variant="outlined"
                      sx={{ fontSize: '0.75rem' }}
                    />
                  ))}
                </Stack>
              </Box>
            )}

            {/* Task Performer and Schedule */}
            <Stack direction="row" spacing={2}>
              <Controller
                name="assignee"
                control={control}
                render={({ field }) => {
                  const contextError = validationState.errors.assignee;
                  const hasError = hasAttemptedSubmit && (!!errors.assignee || !!contextError);
                  const errorMessage = hasAttemptedSubmit ? (errors.assignee?.message || contextError) : '';
                  
                  return (
                    <FormControl fullWidth error={hasError}>
                      <InputLabel>Task Performer(s) *</InputLabel>
                      <Select
                        {...field}
                        label="Task Performer(s) *"
                        disabled={isViewMode || employeesLoading}
                        startAdornment={<Person sx={{ mr: 1, color: 'text.secondary' }} />}
                        MenuProps={{
                          PaperProps: {
                            style: {
                              maxHeight: 300,
                              width: 'auto',
                              minWidth: 250,
                            },
                          },
                          anchorOrigin: {
                            vertical: 'bottom',
                            horizontal: 'left',
                          },
                          transformOrigin: {
                            vertical: 'top',
                            horizontal: 'left',
                          },
                        }}
                        onChange={(e) => {
                          field.onChange(e);
                          updateField('assignee', e.target.value);
                          // Only trigger validation if user has attempted to submit
                          if (hasAttemptedSubmit) {
                            setTimeout(() => trigger('assignee'), 0);
                          }
                        }}
                      >
                        {employeesLoading ? (
                          <MenuItem disabled>
                            <CircularProgress size={20} sx={{ mr: 1 }} />
                            Loading employees...
                          </MenuItem>
                        ) : recommendedTechnicians && recommendedTechnicians.length > 0 ? (
                          recommendedTechnicians.map(({ employee, isSpecialized, specialization, reasonText }) => {
                            // Simple styling based on specialization match
                            const getStyle = () => {
                              if (isSpecialized) {
                                return {
                                  color: 'success.main',
                                  bgcolor: 'success.light',
                                  icon: '✅',
                                  label: 'Specialized'
                                };
                              } else {
                                return {
                                  color: 'info.main',
                                  bgcolor: 'info.light',
                                  icon: '🔧',
                                  label: 'General'
                                };
                              }
                            };

                            const style = getStyle();
                            
                            return (
                              <MenuItem 
                                key={employee.id} 
                                value={employee.name}
                                sx={{
                                  borderLeft: `4px solid ${style.color}`,
                                  mb: 0.5,
                                  '&:hover': {
                                    bgcolor: style.bgcolor + '20'
                                  }
                                }}
                              >
                                <Stack direction="column" spacing={0.5} sx={{ width: '100%' }}>
                                  <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
                                    <Stack direction="row" spacing={1} alignItems="center">
                                      <Typography variant="body2" fontWeight="medium">
                                        {style.icon} {employee.name}
                                      </Typography>
                                      <Chip
                                        label={specialization}
                                        size="small"
                                        variant="outlined"
                                        sx={{ fontSize: '0.7rem', height: '20px' }}
                                      />
                                      {employee.department && (
                                        <Typography variant="caption" color="text.secondary">
                                          • {employee.department}
                                        </Typography>
                                      )}
                                    </Stack>
                                    <Chip
                                      label={style.label}
                                      size="small"
                                      sx={{
                                        bgcolor: style.bgcolor,
                                        color: style.color,
                                        fontSize: '0.65rem',
                                        height: '18px',
                                        fontWeight: 'medium'
                                      }}
                                    />
                                  </Stack>
                                  
                                  {/* Show simple reason for equipment-based assignments */}
                                  {selectedEquipmentDetails && (
                                    <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                                      {reasonText}
                                    </Typography>
                                  )}
                                </Stack>
                              </MenuItem>
                            );
                          })
                        ) : (
                          <MenuItem disabled>No employees available</MenuItem>
                        )}
                      </Select>
                      {hasError && (
                        <FormHelperText>{errorMessage}</FormHelperText>
                      )}
                    </FormControl>
                  );
                }}
              />

              <Controller
                name="scheduledDate"
                control={control}
                render={({ field }) => {
                  const contextError = validationState.errors.scheduledDate;
                  const contextWarning = validationState.warnings.scheduledDate;
                  const hasError = hasAttemptedSubmit && (!!errors.scheduledDate || !!contextError);
                  const errorMessage = hasAttemptedSubmit ? (errors.scheduledDate?.message || contextError) : '';
                  const hasWarning = !!contextWarning && !hasError;
                  
                  return (
                    <Box sx={{ flex: 1 }}>
                      <TextField
                        {...field}
                        label="Scheduled for *"
                        type="date"
                        fullWidth
                        disabled={isViewMode}
                        InputLabelProps={{ shrink: true }}
                        InputProps={{
                          startAdornment: <Schedule sx={{ mr: 1, color: 'text.secondary' }} />
                        }}
                        error={hasError}
                        helperText={errorMessage}
                        onChange={(e) => {
                          field.onChange(e);
                          updateField('scheduledDate', e.target.value);
                          // Only trigger validation if user has attempted to submit
                          if (hasAttemptedSubmit) {
                            setTimeout(() => trigger('scheduledDate'), 0);
                          }
                        }}
                        onBlur={() => {
                          field.onBlur();
                          // Only trigger validation if user has attempted to submit
                          if (hasAttemptedSubmit) {
                            trigger('scheduledDate');
                          }
                        }}
                      />
                      {hasWarning && (
                        <Alert severity="warning" sx={{ mt: 1 }}>
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <Warning fontSize="small" />
                            <Typography variant="body2">
                              {contextWarning}
                            </Typography>
                          </Stack>
                        </Alert>
                      )}
                    </Box>
                  );
                }}
              />
            </Stack>

            {/* Priority and Type */}
            <Stack direction="row" spacing={2}>
              <Controller
                name="priority"
                control={control}
                render={({ field }) => (
                  <FormControl fullWidth>
                    <InputLabel>Priority</InputLabel>
                    <Select
                      {...field}
                      label="Priority"
                      disabled={isViewMode}
                      onChange={(e) => {
                        field.onChange(e);
                        updateField('priority', e.target.value);
                      }}
                    >
                      <MenuItem value={Priority.STANDARD}>Standard</MenuItem>
                      <MenuItem value={Priority.HIGH}>High</MenuItem>
                      <MenuItem value={Priority.URGENT}>Urgent</MenuItem>
                    </Select>
                  </FormControl>
                )}
              />

              <Controller
                name="estimatedDuration"
                control={control}
                render={({ field }) => {
                  const contextError = validationState.errors.estimatedDuration;
                  const hasError = hasAttemptedSubmit && (!!errors.estimatedDuration || !!contextError);
                  const errorMessage = hasAttemptedSubmit ? (errors.estimatedDuration?.message || contextError) : '';
                  
                  // Convert minutes to hours and minutes for display
                  const formatDuration = (minutes: number) => {
                    if (!minutes || minutes === 0) return '';
                    const hours = Math.floor(minutes / 60);
                    const mins = minutes % 60;
                    if (hours === 0) return `${mins} min`;
                    if (mins === 0) return `${hours}h`;
                    return `${hours}h ${mins}min`;
                  };
                  
                  return (
                    <TextField
                      {...field}
                      label="Estimated Duration (minutes)"
                      type="number"
                      fullWidth
                      disabled={isViewMode}
                      error={hasError}
                      helperText={errorMessage || (field.value ? formatDuration(field.value) : '')}
                      inputProps={{ min: 1, max: 480 }}
                      onChange={(e) => {
                        const value = Number(e.target.value);
                        field.onChange(value);
                        updateField('estimatedDuration', value);
                        // Only trigger validation if user has attempted to submit
                        if (hasAttemptedSubmit) {
                          setTimeout(() => trigger('estimatedDuration'), 0);
                        }
                      }}
                      onBlur={() => {
                        field.onBlur();
                        // Only trigger validation if user has attempted to submit
                        if (hasAttemptedSubmit) {
                          trigger('estimatedDuration');
                        }
                      }}
                    />
                  );
                }}
              />
            </Stack>

            {/* Urgent checkbox */}
            <Controller
              name="isUrgent"
              control={control}
              render={({ field }) => (
                <FormControlLabel
                  control={
                    <Checkbox
                      {...field}
                      checked={field.value}
                      disabled={isViewMode}
                      onChange={(e) => {
                        field.onChange(e.target.checked);
                        updateField('isUrgent', e.target.checked);
                      }}
                    />
                  }
                  label="Urgent (will be assigned for today)"
                />
              )}
            />

            {/* File Attachments */}
            {!isViewMode && (
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  File Attachments
                  <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                    (Optional - PDF, images, documents up to 10MB each)
                  </Typography>
                </Typography>
                <Controller
                  name="attachments"
                  control={control}
                  render={({ field }) => {
                    const contextError = validationState.errors.attachments;
                    const hasError = hasAttemptedSubmit && (!!errors.attachments || !!contextError);
                    const errorMessage = hasAttemptedSubmit ? (errors.attachments?.message || contextError) : '';
                    
                    return (
                      <Box>
                        <FileUpload
                          files={field.value}
                          onFilesChange={(files) => {
                            handleFilesChange(files);
                            // Only trigger validation if user has attempted to submit
                            if (hasAttemptedSubmit) {
                              setTimeout(() => trigger('attachments'), 0);
                            }
                          }}
                          disabled={isViewMode}
                          error={errorMessage}
                        />
                        {hasError && (
                          <Alert severity="error" sx={{ mt: 1 }}>
                            {errorMessage}
                          </Alert>
                        )}
                      </Box>
                    );
                  }}
                />
              </Box>
            )}

            {/* View mode specific sections */}
            {isViewMode && task && (
              <>
                <Divider />
                
                {/* Files section */}
                {task.attachments && task.attachments.length > 0 && (
                  <Box>
                    <Typography variant="subtitle2" gutterBottom>
                      Files
                    </Typography>
                    <Stack spacing={1}>
                      {task.attachments.map((file) => (
                        <Stack key={file.id} direction="row" spacing={1} alignItems="center">
                          <Chip
                            label={file.name}
                            variant="outlined"
                            color="success"
                            size="small"
                          />
                          <Typography variant="body2" color="text.secondary">
                            {file.name} ({(file.size / 1024).toFixed(1)} KB)
                          </Typography>
                        </Stack>
                      ))}
                    </Stack>
                  </Box>
                )}

                {/* Used materials */}
                {task.materialsUsed && task.materialsUsed.length > 0 && (
                  <Box>
                    <Typography variant="subtitle2" gutterBottom>
                      Used materials
                    </Typography>
                    <Stack spacing={2}>
                      {task.materialsUsed.map((material, index) => (
                        <Stack key={index} direction="row" spacing={2}>
                          <TextField
                            label="Material"
                            value={`${material.materialName} (${material.materialId})`}
                            size="small"
                            sx={{ minWidth: 200 }}
                            disabled
                          />
                          <TextField
                            label="Warehouse"
                            value={`${material.warehouseName} (${material.warehouseId})`}
                            size="small"
                            sx={{ minWidth: 200 }}
                            disabled
                          />
                          <TextField
                            label="Quantity"
                            value={`${material.quantity} ${material.unit}`}
                            size="small"
                            sx={{ width: 120 }}
                            disabled
                          />
                        </Stack>
                      ))}
                    </Stack>
                  </Box>
                )}

                {/* Notes */}
                {task.notes && (
                  <Box>
                    <Typography variant="subtitle2" gutterBottom>
                      Notes
                    </Typography>
                    <TextField
                      multiline
                      rows={3}
                      fullWidth
                      value={task.notes}
                      disabled
                    />
                  </Box>
                )}
              </>
            )}
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2, gap: 1, flexDirection: 'column', alignItems: 'stretch' }}>
          {/* Validation status indicator - Only show after submit attempt */}
          {!isViewMode && hasAttemptedSubmit && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              {validationState.isValid && isValid ? (
                <Stack direction="row" alignItems="center" spacing={1}>
                  <CheckCircle fontSize="small" color="success" />
                  <Typography variant="body2" color="success.main">
                    Form is valid and ready to submit
                  </Typography>
                </Stack>
              ) : (
                <Stack direction="row" alignItems="center" spacing={1}>
                  <ErrorIcon fontSize="small" color="error" />
                  <Typography variant="body2" color="error.main">
                    Please fix validation errors before submitting
                  </Typography>
                </Stack>
              )}
              
              {isDirty && (
                <Chip 
                  label="Unsaved changes" 
                  size="small" 
                  color="warning" 
                  variant="outlined"
                  sx={{ ml: 'auto' }}
                />
              )}
            </Box>
          )}
          
          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button onClick={handleClose} variant="outlined" startIcon={<Close />}>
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
                type="submit"
                variant="contained"
                disabled={!validationState.isValid || !isValid || isSubmitting}
                startIcon={isSubmitting ? <CircularProgress size={16} /> : <Save />}
                color={validationState.isValid && isValid ? 'primary' : 'inherit'}
              >
                {isSubmitting 
                  ? 'Saving...' 
                  : isCreateMode 
                    ? 'Create Task' 
                    : 'Save Changes'
                }
              </Button>
            )}
          </Stack>
        </DialogActions>
      </form>
    </Dialog>
  );
};

// Main TaskModal component with TaskFormProvider wrapper
const TaskModal: React.FC<TaskModalProps> = (props) => {
  return (
    <TaskFormProvider>
      <TaskModalContent {...props} />
    </TaskFormProvider>
  );
};

export default TaskModal;