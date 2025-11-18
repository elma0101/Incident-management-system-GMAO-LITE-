import React, { useState, useEffect, useCallback } from 'react';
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
  Box,
  Stepper,
  Step,
  StepLabel,
  Alert,
  Chip,
  Stack,
  Divider,
  IconButton,
  Tooltip,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Paper,
  Tabs,
  Tab,
  FormHelperText,
  InputAdornment,
  Collapse,
  CircularProgress
} from '@mui/material';
import {
  Close,
  Add,
  Delete,
  Info,
  Warning,
  CheckCircle,
  Error as ErrorIcon,
  ExpandMore,
  ExpandLess,
  CalendarToday,
  Build,
  Business,
  LocationOn,
  Settings,
  Image as ImageIcon,
  Description as DocumentIcon
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import {
  MachineProps,
  EquipmentFormData,
  EquipmentStatus,
  EquipmentCriticality,
  MaintenanceIntervalUnit,
  MaintenanceType,
  Priority,
  EquipmentFile,
  EquipmentValidationResult,
  LocationNode
} from '../../types';
import { equipmentValidationService } from '../../services/equipmentValidation';
import ImageUploadManager from './ImageUploadManager';
import LocationBranchSelector from './LocationBranchSelector';
import { useLocationsTree } from '../../hooks/useGmaoApi';
import { useLanguage } from '../../contexts/LanguageContext';
import { useEquipmentAudit } from '../../hooks/useEquipmentAudit';

interface EquipmentModalProps {
  open: boolean;
  onClose: () => void;
  equipment?: MachineProps | null;
  mode: 'create' | 'edit' | 'view';
  onSave: (equipment: Partial<MachineProps>) => Promise<void>;
  loading?: boolean;
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

const TabPanel: React.FC<TabPanelProps> = ({ children, value, index, ...other }) => {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`equipment-tabpanel-${index}`}
      aria-labelledby={`equipment-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
};

const EquipmentModal: React.FC<EquipmentModalProps> = ({
  open,
  onClose,
  equipment,
  mode,
  onSave,
  loading = false
}) => {
  const { t } = useLanguage();
  const { data: locationsTree } = useLocationsTree();
  const { 
    createEquipmentWithAudit, 
    updateEquipmentWithAudit,
    isTracking: auditTracking,
    error: auditError 
  } = useEquipmentAudit({
    userId: 'current_user', // In real app, get from auth context
    userName: 'Current User',
    userRole: 'technician'
  });
  
  // Form state
  const [formData, setFormData] = useState<EquipmentFormData>({
    name: '',
    code: '',
    type: '',
    description: '',
    location: '',
    locationPath: '',
    manufacturer: '',
    model: '',
    serialNumber: '',
    installationDate: undefined,
    warrantyExpiry: undefined,
    maintenanceInterval: undefined,
    maintenanceIntervalUnit: MaintenanceIntervalUnit.DAYS,
    lastMaintenanceDate: undefined,
    nextMaintenanceDate: undefined,
    maintenanceType: MaintenanceType.CALENDAR,
    status: EquipmentStatus.OPERATIONAL,
    priority: Priority.STANDARD,
    criticality: EquipmentCriticality.MEDIUM,
    images: [],
    documents: [],
    anomaliesPossibles: [],
    costCenter: '',
    assetValue: undefined,
    notes: ''
  });

  // UI state
  const [activeTab, setActiveTab] = useState(0);
  const [validation, setValidation] = useState<EquipmentValidationResult>({
    isValid: true,
    errors: {},
    warnings: {},
    fieldValidation: {}
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [locationSelectorOpen, setLocationSelectorOpen] = useState(false);
  const [anomalyInput, setAnomalyInput] = useState('');
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    basic: true,
    technical: true,
    maintenance: true,
    financial: true
  });

  // Initialize form data when equipment changes
  useEffect(() => {
    if (equipment && mode !== 'create') {
      setFormData({
        name: equipment.name || '',
        code: equipment.code || '',
        type: equipment.type || '',
        description: equipment.description || '',
        location: equipment.location || '',
        locationPath: equipment.locationPath || '',
        manufacturer: equipment.manufacturer || '',
        model: equipment.model || '',
        serialNumber: equipment.serialNumber || '',
        installationDate: equipment.installationDate || undefined,
        warrantyExpiry: equipment.warrantyExpiry || undefined,
        maintenanceInterval: equipment.maintenanceInterval || undefined,
        maintenanceIntervalUnit: equipment.maintenanceIntervalUnit || MaintenanceIntervalUnit.DAYS,
        lastMaintenanceDate: equipment.lastMaintenance || undefined,
        nextMaintenanceDate: equipment.nextMaintenance || undefined,
        maintenanceType: equipment.maintenanceType || MaintenanceType.CALENDAR,
        status: equipment.status || EquipmentStatus.OPERATIONAL,
        priority: equipment.priority || Priority.STANDARD,
        criticality: equipment.criticality || EquipmentCriticality.MEDIUM,
        images: equipment.images || [],
        documents: equipment.documents || [],
        anomaliesPossibles: equipment.anomaliesPossibles || [],
        costCenter: equipment.costCenter || '',
        assetValue: equipment.assetValue || undefined,
        notes: equipment.notes || ''
      });
    } else if (mode === 'create') {
      // Reset form for create mode
      setFormData({
        name: '',
        code: '',
        type: '',
        description: '',
        location: '',
        locationPath: '',
        manufacturer: '',
        model: '',
        serialNumber: '',
        installationDate: undefined,
        warrantyExpiry: undefined,
        maintenanceInterval: undefined,
        maintenanceIntervalUnit: MaintenanceIntervalUnit.DAYS,
        lastMaintenanceDate: undefined,
        nextMaintenanceDate: undefined,
        maintenanceType: MaintenanceType.CALENDAR,
        status: EquipmentStatus.OPERATIONAL,
        priority: Priority.STANDARD,
        criticality: EquipmentCriticality.MEDIUM,
        images: [],
        documents: [],
        anomaliesPossibles: [],
        costCenter: '',
        assetValue: undefined,
        notes: ''
      });
    }
  }, [equipment, mode]);

  // Validate form whenever formData changes
  useEffect(() => {
    const validateForm = async () => {
      try {
        const result = await equipmentValidationService.validateEquipmentForm(formData);
        setValidation(result);
      } catch (error) {
        console.error('Validation error:', error);
      }
    };

    validateForm();
  }, [formData]);

  // Handle form field changes
  const handleFieldChange = useCallback((field: keyof EquipmentFormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  }, []);

  // Handle location selection
  const handleLocationSelect = useCallback((locationCode: string) => {
    // Find location path
    const findLocationPath = (nodes: LocationNode[], code: string, path: string[] = []): string[] | null => {
      for (const node of nodes) {
        const currentPath = [...path, node.nom];
        if (node.code === code) {
          return currentPath;
        }
        if (node.children) {
          const result = findLocationPath(node.children, code, currentPath);
          if (result) return result;
        }
      }
      return null;
    };

    const locationPath = locationsTree ? findLocationPath(locationsTree, locationCode) : null;
    
    handleFieldChange('location', locationCode);
    handleFieldChange('locationPath', locationPath ? locationPath.join(' > ') : '');
    setLocationSelectorOpen(false);
  }, [locationsTree, handleFieldChange]);

  // Handle anomaly management
  const handleAddAnomaly = useCallback(() => {
    if (anomalyInput.trim() && !formData.anomaliesPossibles.includes(anomalyInput.trim())) {
      handleFieldChange('anomaliesPossibles', [...formData.anomaliesPossibles, anomalyInput.trim()]);
      setAnomalyInput('');
    }
  }, [anomalyInput, formData.anomaliesPossibles, handleFieldChange]);

  const handleRemoveAnomaly = useCallback((index: number) => {
    const newAnomalies = formData.anomaliesPossibles.filter((_, i) => i !== index);
    handleFieldChange('anomaliesPossibles', newAnomalies);
  }, [formData.anomaliesPossibles, handleFieldChange]);

  // Handle section expansion
  const toggleSection = useCallback((section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  }, []);

  // Handle form submission
  const handleSubmit = useCallback(async () => {
    if (!validation.isValid) {
      // Focus on first tab with errors
      const tabsWithErrors = [
        { tab: 0, fields: ['name', 'code', 'type', 'location', 'description'] },
        { tab: 1, fields: ['manufacturer', 'model', 'serialNumber', 'installationDate', 'warrantyExpiry'] },
        { tab: 2, fields: ['maintenanceInterval', 'maintenanceIntervalUnit', 'lastMaintenanceDate', 'nextMaintenanceDate', 'maintenanceType'] },
        { tab: 3, fields: ['images', 'documents'] }
      ];

      for (const { tab, fields } of tabsWithErrors) {
        if (fields.some(field => validation.errors[field])) {
          setActiveTab(tab);
          break;
        }
      }
      return;
    }

    setIsSubmitting(true);
    try {
      const equipmentData: Partial<MachineProps> = {
        ...formData,
        id: equipment?.id,
        lastMaintenance: formData.lastMaintenanceDate,
        nextMaintenance: formData.nextMaintenanceDate,
        // Convert form data to equipment format
        downtime: equipment?.downtime || 0,
        maintenanceTasks: equipment?.maintenanceTasks || 0,
        efficiency: equipment?.efficiency,
        alerts: equipment?.alerts || []
      };

      // Track audit trail based on mode
      if (mode === 'create') {
        const { equipment: savedEquipment } = await createEquipmentWithAudit(
          equipmentData as MachineProps,
          'Equipment created via form'
        );
        await onSave(savedEquipment);
      } else if (mode === 'edit' && equipment) {
        const { equipment: savedEquipment } = await updateEquipmentWithAudit(
          equipment,
          equipmentData as MachineProps,
          'Equipment updated via form'
        );
        await onSave(savedEquipment);
      } else {
        await onSave(equipmentData);
      }

      onClose();
    } catch (error) {
      console.error('Error saving equipment:', error);
    } finally {
      setIsSubmitting(false);
    }
  }, [validation, formData, equipment, onSave, onClose]);

  // Get field error/warning
  const getFieldStatus = useCallback((field: string) => {
    const fieldValidation = validation.fieldValidation[field];
    if (!fieldValidation) return { error: false, warning: false, message: '' };
    
    return {
      error: !fieldValidation.isValid,
      warning: fieldValidation.isValid && !!fieldValidation.warning,
      message: fieldValidation.error || fieldValidation.warning || ''
    };
  }, [validation]);

  // Render field with validation
  const renderTextField = useCallback((
    field: keyof EquipmentFormData,
    label: string,
    options: {
      required?: boolean;
      multiline?: boolean;
      rows?: number;
      type?: string;
      disabled?: boolean;
      placeholder?: string;
      startAdornment?: React.ReactNode;
      endAdornment?: React.ReactNode;
    } = {}
  ) => {
    const fieldStatus = getFieldStatus(field);
    const value = formData[field];
    
    return (
      <TextField
        fullWidth
        label={label}
        value={value || ''}
        onChange={(e) => handleFieldChange(field, e.target.value)}
        error={fieldStatus.error}
        helperText={fieldStatus.message}
        required={options.required}
        multiline={options.multiline}
        rows={options.rows}
        type={options.type}
        disabled={options.disabled || mode === 'view'}
        placeholder={options.placeholder}
        InputProps={{
          startAdornment: options.startAdornment,
          endAdornment: options.endAdornment
        }}
      />
    );
  }, [formData, getFieldStatus, handleFieldChange, mode]);

  // Render select field with validation
  const renderSelectField = useCallback((
    field: keyof EquipmentFormData,
    label: string,
    options: Array<{ value: any; label: string; color?: string }>,
    required: boolean = false
  ) => {
    const fieldStatus = getFieldStatus(field);
    const value = formData[field];
    
    return (
      <FormControl fullWidth error={fieldStatus.error} required={required}>
        <InputLabel>{label}</InputLabel>
        <Select
          value={value || ''}
          label={label}
          onChange={(e) => handleFieldChange(field, e.target.value)}
          disabled={mode === 'view'}
        >
          {options.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              <Stack direction="row" alignItems="center" spacing={1}>
                <span>{option.label}</span>
                {option.color && (
                  <Chip size="small" label={option.label} color={option.color as any} />
                )}
              </Stack>
            </MenuItem>
          ))}
        </Select>
        {fieldStatus.message && (
          <FormHelperText>{fieldStatus.message}</FormHelperText>
        )}
      </FormControl>
    );
  }, [formData, getFieldStatus, handleFieldChange, mode]);

  // Render date field with validation
  const renderDateField = useCallback((
    field: keyof EquipmentFormData,
    label: string,
    required: boolean = false
  ) => {
    const fieldStatus = getFieldStatus(field);
    const value = formData[field] as Date | undefined;
    
    return (
      <DatePicker
        label={label}
        value={value || null}
        onChange={(date) => handleFieldChange(field, date)}
        disabled={mode === 'view'}
        slotProps={{
          textField: {
            fullWidth: true,
            required,
            error: fieldStatus.error,
            helperText: fieldStatus.message,
            InputProps: {
              startAdornment: (
                <InputAdornment position="start">
                  <CalendarToday />
                </InputAdornment>
              )
            }
          }
        }}
      />
    );
  }, [formData, getFieldStatus, handleFieldChange, mode]);

  const isReadOnly = mode === 'view';
  const modalTitle = mode === 'create' ? 'Create Equipment' : 
                   mode === 'edit' ? 'Edit Equipment' : 
                   'View Equipment';

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Dialog
        open={open}
        onClose={onClose}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: { height: '90vh', maxHeight: '900px' }
        }}
      >
        <DialogTitle>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="h6">{modalTitle}</Typography>
            <IconButton onClick={onClose} size="small" aria-label="close">
              <Close />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent dividers sx={{ p: 0 }}>
          <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tabs
              value={activeTab}
              onChange={(_, newValue) => setActiveTab(newValue)}
              variant="scrollable"
              scrollButtons="auto"
            >
              <Tab
                label={
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Info />
                    <span>Basic Info</span>
                    {Object.keys(validation.errors).some(key => 
                      ['name', 'code', 'type', 'location', 'description'].includes(key)
                    ) && <ErrorIcon color="error" fontSize="small" />}
                  </Stack>
                }
              />
              <Tab
                label={
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Build />
                    <span>Technical Specs</span>
                    {Object.keys(validation.errors).some(key => 
                      ['manufacturer', 'model', 'serialNumber', 'installationDate', 'warrantyExpiry'].includes(key)
                    ) && <ErrorIcon color="error" fontSize="small" />}
                  </Stack>
                }
              />
              <Tab
                label={
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Settings />
                    <span>Maintenance</span>
                    {Object.keys(validation.errors).some(key => 
                      ['maintenanceInterval', 'maintenanceIntervalUnit', 'lastMaintenanceDate', 'nextMaintenanceDate'].includes(key)
                    ) && <ErrorIcon color="error" fontSize="small" />}
                  </Stack>
                }
              />
              <Tab
                label={
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <ImageIcon />
                    <span>Documentation</span>
                    {Object.keys(validation.errors).some(key => 
                      ['images', 'documents'].includes(key)
                    ) && <ErrorIcon color="error" fontSize="small" />}
                  </Stack>
                }
              />
            </Tabs>
          </Box>

          <Box sx={{ px: 3 }}>
            {/* Basic Information Tab */}
            <TabPanel value={activeTab} index={0}>
              <Grid container spacing={3}>
                {/* Basic Information Section */}
                <Grid item xs={12}>
                  <Paper sx={{ p: 2 }}>
                    <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
                      <IconButton
                        size="small"
                        onClick={() => toggleSection('basic')}
                      >
                        {expandedSections.basic ? <ExpandLess /> : <ExpandMore />}
                      </IconButton>
                      <Typography variant="h6">
                        Basic Information
                      </Typography>
                    </Stack>
                    
                    <Collapse in={expandedSections.basic}>
                      <Grid container spacing={2}>
                        <Grid item xs={12} md={6}>
                          {renderTextField('name', 'Equipment Name', { required: true })}
                        </Grid>
                        <Grid item xs={12} md={6}>
                          {renderTextField('code', 'Equipment Code', { required: true })}
                        </Grid>
                        <Grid item xs={12} md={6}>
                          {renderTextField('type', 'Equipment Type', { required: true })}
                        </Grid>
                        <Grid item xs={12} md={6}>
                          {renderSelectField('status', 'Status', [
                            { value: EquipmentStatus.OPERATIONAL, label: 'Operational', color: 'success' },
                            { value: EquipmentStatus.MAINTENANCE, label: 'Maintenance', color: 'warning' },
                            { value: EquipmentStatus.BREAKDOWN, label: 'Breakdown', color: 'error' },
                            { value: EquipmentStatus.STANDBY, label: 'Standby', color: 'info' },
                            { value: EquipmentStatus.TESTING, label: 'Testing', color: 'secondary' },
                            { value: EquipmentStatus.DECOMMISSIONED, label: 'Decommissioned', color: 'default' }
                          ], true)}
                        </Grid>
                        <Grid item xs={12} md={6}>
                          {renderSelectField('priority', 'Priority', [
                            { value: Priority.STANDARD, label: 'Standard', color: 'default' },
                            { value: Priority.HIGH, label: 'High', color: 'warning' },
                            { value: Priority.URGENT, label: 'Urgent', color: 'error' }
                          ], true)}
                        </Grid>
                        <Grid item xs={12} md={6}>
                          {renderSelectField('criticality', 'Criticality', [
                            { value: EquipmentCriticality.LOW, label: 'Low', color: 'success' },
                            { value: EquipmentCriticality.MEDIUM, label: 'Medium', color: 'info' },
                            { value: EquipmentCriticality.HIGH, label: 'High', color: 'warning' },
                            { value: EquipmentCriticality.CRITICAL, label: 'Critical', color: 'error' }
                          ], true)}
                        </Grid>
                        <Grid item xs={12}>
                          {renderTextField('description', 'Description', { 
                            multiline: true, 
                            rows: 3,
                            placeholder: 'Enter equipment description...'
                          })}
                        </Grid>
                      </Grid>
                    </Collapse>
                  </Paper>
                </Grid>

                {/* Location Section */}
                <Grid item xs={12}>
                  <Paper sx={{ p: 2 }}>
                    <Typography variant="h6" sx={{ mb: 2 }}>
                      <LocationOn sx={{ mr: 1, verticalAlign: 'middle' }} />
                      Location
                    </Typography>
                    
                    <Grid container spacing={2}>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          label="Selected Location"
                          value={formData.locationPath || formData.location || ''}
                          onClick={() => !isReadOnly && setLocationSelectorOpen(true)}
                          InputProps={{
                            readOnly: true,
                            endAdornment: !isReadOnly && (
                              <InputAdornment position="end">
                                <Button
                                  size="small"
                                  onClick={() => setLocationSelectorOpen(true)}
                                >
                                  Select
                                </Button>
                              </InputAdornment>
                            )
                          }}
                          error={getFieldStatus('location').error}
                          helperText={getFieldStatus('location').message}
                          required
                        />
                      </Grid>
                    </Grid>

                    {/* Location Selector Dialog */}
                    <Dialog
                      open={locationSelectorOpen}
                      onClose={() => setLocationSelectorOpen(false)}
                      maxWidth="sm"
                      fullWidth
                    >
                      <DialogTitle>
                        Select Location
                      </DialogTitle>
                      <DialogContent>
                        <List>
                          {locationsTree?.map(root => (
                            <LocationBranchSelector
                              key={root.code}
                              node={root}
                              selected={formData.location}
                              onSelect={handleLocationSelect}
                            />
                          ))}
                        </List>
                      </DialogContent>
                      <DialogActions>
                        <Button onClick={() => setLocationSelectorOpen(false)}>
                          Cancel
                        </Button>
                      </DialogActions>
                    </Dialog>
                  </Paper>
                </Grid>
              </Grid>
            </TabPanel>

            {/* Technical Specifications Tab */}
            <TabPanel value={activeTab} index={1}>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <Paper sx={{ p: 2 }}>
                    <Typography variant="h6" sx={{ mb: 2 }}>
                      <Business sx={{ mr: 1, verticalAlign: 'middle' }} />
                      Technical Specifications
                    </Typography>
                    
                    <Grid container spacing={2}>
                      <Grid item xs={12} md={6}>
                        {renderTextField('manufacturer', 'Manufacturer')}
                      </Grid>
                      <Grid item xs={12} md={6}>
                        {renderTextField('model', 'Model')}
                      </Grid>
                      <Grid item xs={12} md={6}>
                        {renderTextField('serialNumber', 'Serial Number')}
                      </Grid>
                      <Grid item xs={12} md={6}>
                        {renderTextField('costCenter', 'Cost Center')}
                      </Grid>
                      <Grid item xs={12} md={6}>
                        {renderDateField('installationDate', 'Installation Date')}
                      </Grid>
                      <Grid item xs={12} md={6}>
                        {renderDateField('warrantyExpiry', 'Warranty Expiry')}
                      </Grid>
                      <Grid item xs={12} md={6}>
                        {renderTextField('assetValue', 'Asset Value', { 
                          type: 'number',
                          startAdornment: <InputAdornment position="start">$</InputAdornment>
                        })}
                      </Grid>
                    </Grid>
                  </Paper>
                </Grid>
              </Grid>
            </TabPanel>

            {/* Maintenance Configuration Tab */}
            <TabPanel value={activeTab} index={2}>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <Paper sx={{ p: 2 }}>
                    <Typography variant="h6" sx={{ mb: 2 }}>
                      <Settings sx={{ mr: 1, verticalAlign: 'middle' }} />
                      Maintenance Configuration
                    </Typography>
                    
                    <Grid container spacing={2}>
                      <Grid item xs={12} md={6}>
                        {renderTextField('maintenanceInterval', 'Maintenance Interval', { 
                          type: 'number'
                        })}
                      </Grid>
                      <Grid item xs={12} md={6}>
                        {renderSelectField('maintenanceIntervalUnit', 'Interval Unit', [
                          { value: MaintenanceIntervalUnit.DAYS, label: 'Days' },
                          { value: MaintenanceIntervalUnit.HOURS, label: 'Hours' },
                          { value: MaintenanceIntervalUnit.CYCLES, label: 'Cycles' }
                        ])}
                      </Grid>
                      <Grid item xs={12} md={6}>
                        {renderSelectField('maintenanceType', 'Maintenance Type', [
                          { value: MaintenanceType.CALENDAR, label: 'Calendar Based' },
                          { value: MaintenanceType.USAGE, label: 'Usage Based' },
                          { value: MaintenanceType.CONDITION, label: 'Condition Based' }
                        ])}
                      </Grid>
                      <Grid item xs={12} md={6}>
                        {renderDateField('lastMaintenanceDate', 'Last Maintenance')}
                      </Grid>
                      <Grid item xs={12} md={6}>
                        {renderDateField('nextMaintenanceDate', 'Next Maintenance')}
                      </Grid>
                    </Grid>
                  </Paper>
                </Grid>

                {/* Possible Anomalies Section */}
                <Grid item xs={12}>
                  <Paper sx={{ p: 2 }}>
                    <Typography variant="h6" sx={{ mb: 2 }}>
                      <Warning sx={{ mr: 1, verticalAlign: 'middle' }} />
                      Possible Anomalies
                    </Typography>
                    
                    {!isReadOnly && (
                      <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
                        <TextField
                          fullWidth
                          size="small"
                          placeholder="Add possible anomaly..."
                          value={anomalyInput}
                          onChange={(e) => setAnomalyInput(e.target.value)}
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddAnomaly();
                            }
                          }}
                        />
                        <Button
                          variant="outlined"
                          startIcon={<Add />}
                          onClick={handleAddAnomaly}
                          disabled={!anomalyInput.trim()}
                        >
                          Add
                        </Button>
                      </Stack>
                    )}

                    <List>
                      {formData.anomaliesPossibles.map((anomaly, index) => (
                        <ListItem key={index} divider>
                          <ListItemText primary={anomaly} />
                          {!isReadOnly && (
                            <ListItemSecondaryAction>
                              <IconButton
                                edge="end"
                                onClick={() => handleRemoveAnomaly(index)}
                                size="small"
                              >
                                <Delete />
                              </IconButton>
                            </ListItemSecondaryAction>
                          )}
                        </ListItem>
                      ))}
                      {formData.anomaliesPossibles.length === 0 && (
                        <ListItem>
                          <ListItemText 
                            primary="No anomalies defined" 
                            sx={{ fontStyle: 'italic', color: 'text.secondary' }}
                          />
                        </ListItem>
                      )}
                    </List>
                  </Paper>
                </Grid>

                {/* Notes Section */}
                <Grid item xs={12}>
                  <Paper sx={{ p: 2 }}>
                    <Typography variant="h6" sx={{ mb: 2 }}>
                      Notes
                    </Typography>
                    {renderTextField('notes', 'Additional Notes', { 
                      multiline: true, 
                      rows: 4,
                      placeholder: 'Enter any additional notes about this equipment...'
                    })}
                  </Paper>
                </Grid>
              </Grid>
            </TabPanel>

            {/* Documentation Tab */}
            <TabPanel value={activeTab} index={3}>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <Paper sx={{ p: 2 }}>
                    <Typography variant="h6" sx={{ mb: 2 }}>
                      <DocumentIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                      Documentation
                    </Typography>
                    
                    <ImageUploadManager
                      equipmentId={equipment?.id}
                      images={formData.images}
                      documents={formData.documents}
                      onImagesChange={(images) => handleFieldChange('images', images)}
                      onDocumentsChange={(documents) => handleFieldChange('documents', documents)}
                      disabled={isReadOnly}
                      error={getFieldStatus('images').error ? getFieldStatus('images').message : 
                             getFieldStatus('documents').error ? getFieldStatus('documents').message : undefined}
                    />
                  </Paper>
                </Grid>
              </Grid>
            </TabPanel>
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Stack direction="row" spacing={2} sx={{ width: '100%' }}>
            {/* Validation Summary */}
            <Box sx={{ flex: 1 }}>
              {Object.keys(validation.errors).length > 0 && (
                <Alert severity="error" sx={{ mb: 1 }}>
                  Please fix the validation errors before saving
                </Alert>
              )}
              {Object.keys(validation.warnings).length > 0 && Object.keys(validation.errors).length === 0 && (
                <Alert severity="warning" sx={{ mb: 1 }}>
                  There are some warnings to review
                </Alert>
              )}
              {auditError && (
                <Alert severity="error" sx={{ mb: 1 }}>
                  Audit tracking error: {auditError}
                </Alert>
              )}
              {validation.isValid && Object.keys(validation.warnings).length === 0 && (
                <Stack direction="row" alignItems="center" spacing={1}>
                  <CheckCircle color="success" fontSize="small" />
                  <Typography variant="body2" color="success.main">
                    All validations passed
                  </Typography>
                </Stack>
              )}
            </Box>

            {/* Action Buttons */}
            <Stack direction="row" spacing={1}>
              <Button onClick={onClose} disabled={isSubmitting}>
                Cancel
              </Button>
              {!isReadOnly && (
                <Button
                  variant="contained"
                  onClick={handleSubmit}
                  disabled={!validation.isValid || isSubmitting || loading || auditTracking}
                  aria-label={mode === 'create' ? 'Create equipment' : 'Save equipment'}
                >
                  {isSubmitting || loading ? (
                    <CircularProgress size={20} />
                  ) : (
                    mode === 'create' ? 'Create' : 'Save'
                  )}
                </Button>
              )}
            </Stack>
          </Stack>
        </DialogActions>
      </Dialog>
    </LocalizationProvider>
  );
};

export default EquipmentModal;