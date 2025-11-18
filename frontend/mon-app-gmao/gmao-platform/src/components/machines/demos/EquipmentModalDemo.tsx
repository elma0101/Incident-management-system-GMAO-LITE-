import React, { useState } from 'react';
import {
  Box,
  Button,
  Stack,
  Typography,
  Paper,
  Alert,
  Chip
} from '@mui/material';
import {
  Add,
  Edit,
  Visibility
} from '@mui/icons-material';
import EquipmentModal from '../EquipmentModal';
import {
  MachineProps,
  EquipmentStatus,
  EquipmentCriticality,
  Priority,
  MaintenanceIntervalUnit,
  MaintenanceType
} from '../../../types';

const EquipmentModalDemo: React.FC = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [loading, setLoading] = useState(false);
  const [savedEquipment, setSavedEquipment] = useState<MachineProps | null>(null);

  // Sample equipment data for edit/view modes
  const sampleEquipment: MachineProps = {
    id: 'demo-equipment-1',
    name: 'Industrial Pump A1',
    code: 'PUMP-A1-001',
    type: 'Centrifugal Pump',
    location: 'FLOOR1',
    status: EquipmentStatus.OPERATIONAL,
    priority: Priority.HIGH,
    manufacturer: 'Grundfos',
    model: 'CR 32-4',
    serialNumber: 'GF123456789',
    description: 'High-efficiency centrifugal pump for water circulation in the main production line.',
    criticality: EquipmentCriticality.HIGH,
    maintenanceInterval: 90,
    maintenanceIntervalUnit: MaintenanceIntervalUnit.DAYS,
    maintenanceType: MaintenanceType.CALENDAR,
    costCenter: 'PROD-001',
    assetValue: 15000,
    installationDate: new Date('2023-01-15'),
    warrantyExpiry: new Date('2025-01-15'),
    lastMaintenance: new Date('2024-10-01'),
    nextMaintenance: new Date('2024-12-30'),
    downtime: 0,
    maintenanceTasks: 0,
    images: [],
    documents: [],
    anomaliesPossibles: [
      'Unusual vibration during operation',
      'Decreased flow rate',
      'Overheating of motor',
      'Seal leakage'
    ],
    notes: 'Critical equipment for main production line. Requires immediate attention if any issues arise.'
  };

  const handleOpenModal = (mode: 'create' | 'edit' | 'view') => {
    setModalMode(mode);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setLoading(false);
  };

  const handleSaveEquipment = async (equipmentData: Partial<MachineProps>) => {
    setLoading(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Create a complete equipment object
    const completeEquipment: MachineProps = {
      id: equipmentData.id || `demo-${Date.now()}`,
      downtime: 0,
      maintenanceTasks: 0,
      ...equipmentData
    } as MachineProps;
    
    setSavedEquipment(completeEquipment);
    setLoading(false);
    setModalOpen(false);
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Equipment Modal Demo
      </Typography>
      
      <Typography variant="body1" sx={{ mb: 3 }}>
        This demo showcases the EquipmentModal component in different modes:
        create, edit, and view. The modal includes comprehensive equipment
        management features including technical specifications, maintenance
        configuration, and file uploads.
      </Typography>

      {/* Demo Controls */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Demo Controls
        </Typography>
        
        <Stack direction="row" spacing={2} flexWrap="wrap">
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => handleOpenModal('create')}
            color="primary"
          >
            Create Equipment
          </Button>
          
          <Button
            variant="outlined"
            startIcon={<Edit />}
            onClick={() => handleOpenModal('edit')}
            color="secondary"
          >
            Edit Equipment
          </Button>
          
          <Button
            variant="outlined"
            startIcon={<Visibility />}
            onClick={() => handleOpenModal('view')}
            color="info"
          >
            View Equipment
          </Button>
        </Stack>
      </Paper>

      {/* Features Overview */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Modal Features
        </Typography>
        
        <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 2 }}>
          <Chip label="Tabbed Interface" color="primary" variant="outlined" />
          <Chip label="Form Validation" color="secondary" variant="outlined" />
          <Chip label="Location Hierarchy" color="info" variant="outlined" />
          <Chip label="File Upload" color="success" variant="outlined" />
          <Chip label="Maintenance Config" color="warning" variant="outlined" />
          <Chip label="Anomaly Management" color="error" variant="outlined" />
        </Stack>
        
        <Typography variant="body2" color="text.secondary">
          The modal includes four main tabs: Basic Info, Technical Specs, 
          Maintenance, and Documentation. Each tab contains relevant fields
          with proper validation and user-friendly interfaces.
        </Typography>
      </Paper>

      {/* Last Saved Equipment */}
      {savedEquipment && (
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Last Saved Equipment
          </Typography>
          
          <Stack spacing={1}>
            <Typography variant="body2">
              <strong>Name:</strong> {savedEquipment.name}
            </Typography>
            <Typography variant="body2">
              <strong>Code:</strong> {savedEquipment.code}
            </Typography>
            <Typography variant="body2">
              <strong>Type:</strong> {savedEquipment.type}
            </Typography>
            <Typography variant="body2">
              <strong>Status:</strong> 
              <Chip 
                size="small" 
                label={savedEquipment.status} 
                color={savedEquipment.status === EquipmentStatus.OPERATIONAL ? 'success' : 'warning'}
                sx={{ ml: 1 }}
              />
            </Typography>
            <Typography variant="body2">
              <strong>Priority:</strong>
              <Chip 
                size="small" 
                label={savedEquipment.priority} 
                color={
                  savedEquipment.priority === Priority.URGENT ? 'error' : 
                  savedEquipment.priority === Priority.HIGH ? 'warning' : 'default'
                }
                sx={{ ml: 1 }}
              />
            </Typography>
            {savedEquipment.description && (
              <Typography variant="body2">
                <strong>Description:</strong> {savedEquipment.description}
              </Typography>
            )}
          </Stack>
        </Paper>
      )}

      {/* Usage Instructions */}
      <Alert severity="info" sx={{ mb: 3 }}>
        <Typography variant="body2">
          <strong>Usage Instructions:</strong>
        </Typography>
        <ul style={{ margin: '8px 0', paddingLeft: '20px' }}>
          <li>Click "Create Equipment" to open the modal in create mode</li>
          <li>Click "Edit Equipment" to open with sample data for editing</li>
          <li>Click "View Equipment" to open in read-only mode</li>
          <li>Navigate between tabs to see different sections</li>
          <li>Try adding anomalies in the Maintenance tab</li>
          <li>Test form validation by leaving required fields empty</li>
        </ul>
      </Alert>

      {/* Equipment Modal */}
      <EquipmentModal
        open={modalOpen}
        onClose={handleCloseModal}
        equipment={modalMode !== 'create' ? sampleEquipment : null}
        mode={modalMode}
        onSave={handleSaveEquipment}
        loading={loading}
      />
    </Box>
  );
};

export default EquipmentModalDemo;