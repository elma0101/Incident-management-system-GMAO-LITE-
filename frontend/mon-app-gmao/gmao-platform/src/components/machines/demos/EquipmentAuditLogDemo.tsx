import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Stack,
  Alert,
  Divider,
  Paper
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  ChangeCircle as ChangeCircleIcon,
  AttachFile as AttachFileIcon,
  Delete as DeleteIcon
} from '@mui/icons-material';
import { EquipmentAuditLog } from '../EquipmentAuditLog';
import { equipmentAuditService } from '../../../services/equipmentAuditService';
import { useEquipmentAudit } from '../../../hooks/useEquipmentAudit';
import { MachineProps, EquipmentStatus, Priority, EquipmentCriticality } from '../../../types';

/**
 * Demo component showcasing the Equipment Audit Trail functionality
 */
export const EquipmentAuditLogDemo: React.FC = () => {
  const [demoEquipmentId] = useState('demo-equipment-001');
  const [message, setMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');

  const { 
    trackCreation, 
    trackUpdate, 
    trackStatusChange, 
    trackFileOperation,
    isTracking 
  } = useEquipmentAudit({
    userId: 'demo-user',
    userName: 'Demo User',
    userRole: 'technician'
  });

  const mockEquipment: MachineProps = {
    id: demoEquipmentId,
    name: 'Demo Pump System',
    code: 'PUMP-001',
    type: 'Centrifugal Pump',
    location: 'Building A - Floor 1',
    status: EquipmentStatus.OPERATIONAL,
    priority: Priority.STANDARD,
    downtime: 0,
    maintenanceTasks: 0,
    criticality: EquipmentCriticality.MEDIUM,
    manufacturer: 'Demo Manufacturer',
    model: 'DM-2000',
    serialNumber: 'SN123456789',
    installationDate: new Date('2023-01-15'),
    warrantyExpiry: new Date('2025-01-15')
  };

  const showMessage = (msg: string, type: 'success' | 'error' = 'success') => {
    setMessage(msg);
    setMessageType(type);
    setTimeout(() => setMessage(null), 3000);
  };

  const handleCreateEquipment = async () => {
    try {
      await trackCreation(mockEquipment, 'Demo equipment creation');
      showMessage('Equipment creation tracked successfully!');
    } catch (error) {
      showMessage('Failed to track equipment creation', 'error');
    }
  };

  const handleUpdateEquipment = async () => {
    try {
      const updatedEquipment = {
        ...mockEquipment,
        name: 'Updated Demo Pump System',
        model: 'DM-2000-V2',
        criticality: EquipmentCriticality.HIGH
      };
      
      await trackUpdate(mockEquipment, updatedEquipment, 'Demo equipment update - upgraded model');
      showMessage('Equipment update tracked successfully!');
    } catch (error) {
      showMessage('Failed to track equipment update', 'error');
    }
  };

  const handleStatusChange = async () => {
    try {
      await trackStatusChange(
        mockEquipment,
        EquipmentStatus.OPERATIONAL,
        EquipmentStatus.MAINTENANCE,
        'Scheduled maintenance demo'
      );
      showMessage('Status change tracked successfully!');
    } catch (error) {
      showMessage('Failed to track status change', 'error');
    }
  };

  const handleFileAdd = async () => {
    try {
      await trackFileOperation(
        demoEquipmentId,
        'file_added',
        'maintenance_manual_v2.pdf',
        'application/pdf'
      );
      showMessage('File addition tracked successfully!');
    } catch (error) {
      showMessage('Failed to track file addition', 'error');
    }
  };

  const handleFileRemove = async () => {
    try {
      await trackFileOperation(
        demoEquipmentId,
        'file_removed',
        'old_schematic.dwg',
        'application/dwg'
      );
      showMessage('File removal tracked successfully!');
    } catch (error) {
      showMessage('Failed to track file removal', 'error');
    }
  };

  const handleClearData = () => {
    equipmentAuditService.clearAuditData();
    showMessage('Audit data cleared!');
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Equipment Audit Trail Demo
      </Typography>
      
      <Typography variant="body1" color="text.secondary" paragraph>
        This demo showcases the equipment audit trail system that tracks all changes 
        made to equipment records, including creation, updates, status changes, and file operations.
      </Typography>

      {message && (
        <Alert severity={messageType} sx={{ mb: 3 }}>
          {message}
        </Alert>
      )}

      <Stack direction="row" spacing={2} sx={{ mb: 3 }}>
        <Paper sx={{ p: 2, flex: 1 }}>
          <Typography variant="h6" gutterBottom>
            Demo Actions
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            Click these buttons to generate audit trail entries:
          </Typography>
          
          <Stack spacing={2}>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleCreateEquipment}
              disabled={isTracking}
              fullWidth
            >
              Create Equipment
            </Button>
            
            <Button
              variant="contained"
              startIcon={<EditIcon />}
              onClick={handleUpdateEquipment}
              disabled={isTracking}
              fullWidth
            >
              Update Equipment
            </Button>
            
            <Button
              variant="contained"
              startIcon={<ChangeCircleIcon />}
              onClick={handleStatusChange}
              disabled={isTracking}
              fullWidth
            >
              Change Status
            </Button>
            
            <Button
              variant="contained"
              startIcon={<AttachFileIcon />}
              onClick={handleFileAdd}
              disabled={isTracking}
              fullWidth
            >
              Add File
            </Button>
            
            <Button
              variant="contained"
              startIcon={<DeleteIcon />}
              onClick={handleFileRemove}
              disabled={isTracking}
              fullWidth
            >
              Remove File
            </Button>
            
            <Divider />
            
            <Button
              variant="outlined"
              color="warning"
              onClick={handleClearData}
              fullWidth
            >
              Clear Demo Data
            </Button>
          </Stack>
        </Paper>

        <Paper sx={{ p: 2, flex: 1 }}>
          <Typography variant="h6" gutterBottom>
            Equipment Details
          </Typography>
          <Stack spacing={1}>
            <Typography variant="body2">
              <strong>Name:</strong> {mockEquipment.name}
            </Typography>
            <Typography variant="body2">
              <strong>Code:</strong> {mockEquipment.code}
            </Typography>
            <Typography variant="body2">
              <strong>Type:</strong> {mockEquipment.type}
            </Typography>
            <Typography variant="body2">
              <strong>Location:</strong> {mockEquipment.location}
            </Typography>
            <Typography variant="body2">
              <strong>Status:</strong> {mockEquipment.status}
            </Typography>
            <Typography variant="body2">
              <strong>Criticality:</strong> {mockEquipment.criticality}
            </Typography>
          </Stack>
        </Paper>
      </Stack>

      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Audit Trail
          </Typography>
          <EquipmentAuditLog 
            equipmentId={demoEquipmentId}
            onRollback={(restoredEquipment) => {
              showMessage(`Equipment rolled back to: ${restoredEquipment.name}`);
            }}
          />
        </CardContent>
      </Card>

      <Box sx={{ mt: 3 }}>
        <Typography variant="h6" gutterBottom>
          Features Demonstrated
        </Typography>
        <Stack spacing={1}>
          <Typography variant="body2">
            • <strong>Modification Tracking:</strong> All equipment changes are automatically tracked
          </Typography>
          <Typography variant="body2">
            • <strong>User Attribution:</strong> Each change includes user information and timestamp
          </Typography>
          <Typography variant="body2">
            • <strong>Version History:</strong> Complete version history with rollback capability
          </Typography>
          <Typography variant="body2">
            • <strong>Change Details:</strong> Detailed field-by-field change tracking
          </Typography>
          <Typography variant="body2">
            • <strong>File Operations:</strong> Tracking of file additions and removals
          </Typography>
          <Typography variant="body2">
            • <strong>Audit Log Display:</strong> User-friendly audit trail visualization
          </Typography>
          <Typography variant="body2">
            • <strong>Rollback Functionality:</strong> Ability to restore previous versions
          </Typography>
        </Stack>
      </Box>
    </Box>
  );
};

export default EquipmentAuditLogDemo;