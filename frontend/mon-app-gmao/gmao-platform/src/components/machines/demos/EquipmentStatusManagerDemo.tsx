import React, { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  Alert
} from '@mui/material';
import { EquipmentStatusManager } from '../EquipmentStatusManager';
import { EquipmentStatusApprovals } from '../EquipmentStatusApprovals';
import { EquipmentStatus, MachineProps } from '../../../types';

const mockEquipment: MachineProps[] = [
  {
    id: 'eq-001',
    name: 'CNC Machine A',
    code: 'CNC-001',
    type: 'CNC Machine',
    location: 'Factory Floor A',
    status: EquipmentStatus.OPERATIONAL,
    priority: 'high',
    downtime: 0,
    maintenanceTasks: 2
  },
  {
    id: 'eq-002',
    name: 'Hydraulic Press B',
    code: 'HP-002',
    type: 'Hydraulic Press',
    location: 'Factory Floor B',
    status: EquipmentStatus.MAINTENANCE,
    priority: 'medium',
    downtime: 24,
    maintenanceTasks: 1
  },
  {
    id: 'eq-003',
    name: 'Conveyor System C',
    code: 'CS-003',
    type: 'Conveyor',
    location: 'Assembly Line',
    status: EquipmentStatus.BREAKDOWN,
    priority: 'critical',
    downtime: 8,
    maintenanceTasks: 3
  },
  {
    id: 'eq-004',
    name: 'Packaging Machine D',
    code: 'PM-004',
    type: 'Packaging Machine',
    location: 'Packaging Area',
    status: EquipmentStatus.STANDBY,
    priority: 'low',
    downtime: 0,
    maintenanceTasks: 0
  }
];

const statusColors = {
  [EquipmentStatus.OPERATIONAL]: 'success',
  [EquipmentStatus.MAINTENANCE]: 'warning',
  [EquipmentStatus.BREAKDOWN]: 'error',
  [EquipmentStatus.STANDBY]: 'info',
  [EquipmentStatus.TESTING]: 'warning',
  [EquipmentStatus.DECOMMISSIONED]: 'default'
} as const;

export const EquipmentStatusManagerDemo: React.FC = () => {
  const [equipment, setEquipment] = useState<MachineProps[]>(mockEquipment);
  const [selectedEquipment, setSelectedEquipment] = useState<MachineProps | null>(null);
  const [statusManagerOpen, setStatusManagerOpen] = useState(false);
  const [currentUserRole] = useState('supervisor'); // Mock user role

  const handleStatusChanged = (updatedEquipment: MachineProps) => {
    setEquipment(prev => 
      prev.map(eq => eq.id === updatedEquipment.id ? updatedEquipment : eq)
    );
  };

  const handleApprovalProcessed = (request: any, approved: boolean) => {
    console.log(`Approval ${approved ? 'granted' : 'denied'} for request:`, request);
  };

  const openStatusManager = (eq: MachineProps) => {
    setSelectedEquipment(eq);
    setStatusManagerOpen(true);
  };

  return (
    <Box p={3}>
      <Typography variant="h4" gutterBottom>
        Equipment Status Management Demo
      </Typography>
      
      <Alert severity="info" sx={{ mb: 3 }}>
        This demo showcases the equipment status management system with lifecycle state handling,
        status transition validation, notifications, and approval workflows.
      </Alert>

      <Grid container spacing={3}>
        {/* Equipment List */}
        <Grid item xs={12} md={8}>
          <Typography variant="h6" gutterBottom>
            Equipment Status Overview
          </Typography>
          
          <Grid container spacing={2}>
            {equipment.map((eq) => (
              <Grid item xs={12} sm={6} key={eq.id}>
                <Card>
                  <CardContent>
                    <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                      <Box>
                        <Typography variant="h6" component="div">
                          {eq.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {eq.code} • {eq.location}
                        </Typography>
                      </Box>
                      <Chip
                        label={eq.status}
                        color={statusColors[eq.status as EquipmentStatus]}
                        size="small"
                      />
                    </Box>

                    <Box mb={2}>
                      <Typography variant="body2" color="text.secondary">
                        Priority: <strong>{eq.priority}</strong>
                      </Typography>
                      {eq.downtime > 0 && (
                        <Typography variant="body2" color="error">
                          Downtime: {eq.downtime} hours
                        </Typography>
                      )}
                      <Typography variant="body2" color="text.secondary">
                        Maintenance Tasks: {eq.maintenanceTasks}
                      </Typography>
                    </Box>

                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() => openStatusManager(eq)}
                      fullWidth
                    >
                      Manage Status
                    </Button>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Grid>

        {/* Status Approvals */}
        <Grid item xs={12} md={4}>
          <EquipmentStatusApprovals
            currentUserId="user-supervisor-001"
            userRole={currentUserRole}
            onApprovalProcessed={handleApprovalProcessed}
          />
        </Grid>
      </Grid>

      {/* Status Manager Dialog */}
      {selectedEquipment && (
        <EquipmentStatusManager
          equipment={selectedEquipment}
          open={statusManagerOpen}
          onClose={() => {
            setStatusManagerOpen(false);
            setSelectedEquipment(null);
          }}
          onStatusChanged={handleStatusChanged}
          currentUserRole={currentUserRole}
        />
      )}

      {/* Demo Instructions */}
      <Box mt={4}>
        <Typography variant="h6" gutterBottom>
          Demo Features
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1" gutterBottom>
                  Status Management
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  • Click "Manage Status" on any equipment to open the status management dialog
                  • Change equipment status with proper validation and business rules
                  • View equipment availability for task assignments
                  • Track status history with audit trail
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1" gutterBottom>
                  Approval Workflow
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  • Some status changes require approval (e.g., decommissioning)
                  • Supervisors and managers can approve/reject requests
                  • Notifications are sent to relevant stakeholders
                  • Full audit trail is maintained
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
};