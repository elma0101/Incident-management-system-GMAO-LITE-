import React, { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Grid,
  Stack,
  Chip
} from '@mui/material';
import {
  PlayArrow,
  Visibility,
  Edit
} from '@mui/icons-material';
import WorkOrderModal from '../WorkOrderModal';
import { 
  WorkOrder, 
  WorkOrderStatus, 
  Priority, 
  EmployeeRole,
  SignatureType,
  WorkNoteType,
  TimeSession,
  MaterialConsumption,
  WorkNote,
  DigitalSignature
} from '../../../types';

const WorkOrderModalDemo: React.FC = () => {
  const [selectedWorkOrder, setSelectedWorkOrder] = useState<WorkOrder | null>(null);
  const [modalMode, setModalMode] = useState<'view' | 'execute' | 'complete'>('view');
  const [modalOpen, setModalOpen] = useState(false);

  // Sample work orders with different states
  const sampleWorkOrders: WorkOrder[] = [
    {
      id: 'wo-1',
      taskId: 'task-1',
      technicianId: 'tech-1',
      assignedBy: 'manager-1',
      assignedAt: new Date('2024-01-15T08:00:00Z'),
      dueDate: new Date('2024-01-15T17:00:00Z'),
      priority: Priority.HIGH,
      status: WorkOrderStatus.ASSIGNED,
      title: 'Replace Motor Bearings',
      description: 'Replace worn bearings in main production motor due to excessive vibration and noise.',
      instructions: `Safety Protocol:
1. Ensure power is completely disconnected and locked out
2. Wear appropriate PPE including safety glasses and gloves
3. Use proper lifting techniques for heavy components

Procedure:
1. Remove motor housing cover
2. Extract old bearings using bearing puller
3. Clean bearing seats thoroughly
4. Install new bearings with proper alignment
5. Reassemble motor housing
6. Test motor operation`,
      equipment: 'Motor-001',
      location: 'Production Floor A',
      estimatedDuration: 120,
      timeTracking: [],
      materialConsumption: [],
      notes: [],
      attachments: [],
      signatures: []
    },
    {
      id: 'wo-2',
      taskId: 'task-2',
      technicianId: 'tech-1',
      assignedBy: 'manager-1',
      assignedAt: new Date('2024-01-15T09:00:00Z'),
      dueDate: new Date('2024-01-15T16:00:00Z'),
      priority: Priority.STANDARD,
      status: WorkOrderStatus.IN_PROGRESS,
      title: 'Conveyor Belt Maintenance',
      description: 'Routine maintenance on conveyor belt system including lubrication and tension adjustment.',
      instructions: 'Follow standard maintenance checklist. Check belt tension, lubricate bearings, inspect for wear.',
      equipment: 'Conveyor-B2',
      location: 'Warehouse Section B',
      estimatedDuration: 90,
      timeTracking: [
        {
          id: 'session-1',
          workOrderId: 'wo-2',
          technicianId: 'tech-1',
          startTime: new Date(Date.now() - 1800000), // 30 minutes ago
          totalDuration: 1800,
          isActive: true
        }
      ],
      materialConsumption: [
        {
          id: 'consumption-1',
          workOrderId: 'wo-2',
          materialId: 'mat-1',
          materialName: 'Industrial Lubricant',
          quantityUsed: 0.5,
          unit: 'L',
          warehouseId: 'wh-1',
          warehouseName: 'Main Warehouse',
          consumedAt: new Date(Date.now() - 900000), // 15 minutes ago
          consumedBy: 'tech-1',
          cost: 25.50
        }
      ],
      notes: [
        {
          id: 'note-1',
          workOrderId: 'wo-2',
          content: 'Belt tension was found to be 15% below specification. Adjusting to proper tension.',
          createdAt: new Date(Date.now() - 600000), // 10 minutes ago
          createdBy: 'tech-1',
          type: WorkNoteType.OBSERVATION
        }
      ],
      attachments: [],
      signatures: []
    },
    {
      id: 'wo-3',
      taskId: 'task-3',
      technicianId: 'tech-2',
      assignedBy: 'manager-1',
      assignedAt: new Date('2024-01-14T14:00:00Z'),
      dueDate: new Date('2024-01-14T18:00:00Z'),
      priority: Priority.URGENT,
      status: WorkOrderStatus.COMPLETED,
      title: 'Emergency Pump Repair',
      description: 'Emergency repair of cooling system pump due to seal failure causing coolant leak.',
      instructions: 'Emergency procedure. Replace pump seals and test system pressure.',
      equipment: 'Pump-C1',
      location: 'Cooling System Room',
      estimatedDuration: 180,
      actualDuration: 165,
      completedAt: new Date('2024-01-14T17:45:00Z'),
      timeTracking: [
        {
          id: 'session-2',
          workOrderId: 'wo-3',
          technicianId: 'tech-2',
          startTime: new Date('2024-01-14T14:30:00Z'),
          endTime: new Date('2024-01-14T17:15:00Z'),
          totalDuration: 9900, // 2h 45m
          isActive: false
        }
      ],
      materialConsumption: [
        {
          id: 'consumption-2',
          workOrderId: 'wo-3',
          materialId: 'mat-2',
          materialName: 'Pump Seal Kit',
          quantityUsed: 1,
          unit: 'set',
          warehouseId: 'wh-1',
          warehouseName: 'Main Warehouse',
          consumedAt: new Date('2024-01-14T15:00:00Z'),
          consumedBy: 'tech-2',
          cost: 85.00
        },
        {
          id: 'consumption-3',
          workOrderId: 'wo-3',
          materialId: 'mat-3',
          materialName: 'Thread Sealant',
          quantityUsed: 1,
          unit: 'tube',
          warehouseId: 'wh-1',
          warehouseName: 'Main Warehouse',
          consumedAt: new Date('2024-01-14T16:30:00Z'),
          consumedBy: 'tech-2',
          cost: 12.50
        }
      ],
      notes: [
        {
          id: 'note-2',
          workOrderId: 'wo-3',
          content: 'Seal failure was caused by excessive pressure. Recommended pressure relief valve inspection.',
          createdAt: new Date('2024-01-14T15:30:00Z'),
          createdBy: 'tech-2',
          type: WorkNoteType.ISSUE
        },
        {
          id: 'note-3',
          workOrderId: 'wo-3',
          content: 'New seals installed successfully. System pressure tested and within normal range.',
          createdAt: new Date('2024-01-14T17:00:00Z'),
          createdBy: 'tech-2',
          type: WorkNoteType.SOLUTION
        }
      ],
      attachments: [],
      signatures: [
        {
          id: 'sig-1',
          workOrderId: 'wo-3',
          signatureType: SignatureType.TECHNICIAN_COMPLETION,
          signerName: 'John Smith',
          signerId: 'tech-2',
          signatureData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
          timestamp: new Date('2024-01-14T17:15:00Z'),
          deviceInfo: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      ],
      efficiency: 0.92,
      qualityRating: 4.8,
      customerSatisfaction: 5.0
    }
  ];

  const handleOpenModal = (workOrder: WorkOrder, mode: 'view' | 'execute' | 'complete') => {
    setSelectedWorkOrder(workOrder);
    setModalMode(mode);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedWorkOrder(null);
  };

  const handleUpdateWorkOrder = (updates: Partial<WorkOrder>) => {
    console.log('Work order updates:', updates);
    // In a real application, this would update the work order in the backend
  };

  const getStatusColor = (status: WorkOrderStatus) => {
    switch (status) {
      case WorkOrderStatus.ASSIGNED: return 'default';
      case WorkOrderStatus.IN_PROGRESS: return 'info';
      case WorkOrderStatus.PAUSED: return 'warning';
      case WorkOrderStatus.COMPLETED: return 'success';
      case WorkOrderStatus.VERIFIED: return 'success';
      case WorkOrderStatus.CANCELLED: return 'error';
      default: return 'default';
    }
  };

  const getPriorityColor = (priority: Priority) => {
    switch (priority) {
      case Priority.URGENT: return 'error';
      case Priority.HIGH: return 'warning';
      case Priority.STANDARD: return 'default';
      default: return 'default';
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Work Order Modal Demo
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        This demo showcases the WorkOrderModal component with different work order states and modes.
      </Typography>

      <Grid container spacing={3}>
        {sampleWorkOrders.map((workOrder) => (
          <Grid item xs={12} md={6} lg={4} key={workOrder.id}>
            <Card>
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                  <Typography variant="h6" component="div">
                    {workOrder.title}
                  </Typography>
                  <Stack direction="row" spacing={1}>
                    <Chip 
                      label={workOrder.status.replace('_', ' ')} 
                      color={getStatusColor(workOrder.status) as any}
                      size="small"
                    />
                    <Chip 
                      label={workOrder.priority} 
                      color={getPriorityColor(workOrder.priority) as any}
                      size="small"
                      variant="outlined"
                    />
                  </Stack>
                </Box>

                <Typography variant="body2" color="text.secondary" paragraph>
                  {workOrder.description}
                </Typography>

                <Box mb={2}>
                  <Typography variant="caption" display="block">
                    Equipment: {workOrder.equipment}
                  </Typography>
                  <Typography variant="caption" display="block">
                    Location: {workOrder.location}
                  </Typography>
                  <Typography variant="caption" display="block">
                    Due: {workOrder.dueDate.toLocaleDateString()}
                  </Typography>
                </Box>

                <Stack direction="row" spacing={1}>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<Visibility />}
                    onClick={() => handleOpenModal(workOrder, 'view')}
                  >
                    View
                  </Button>
                  {workOrder.status !== WorkOrderStatus.COMPLETED && (
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={workOrder.status === WorkOrderStatus.ASSIGNED ? <PlayArrow /> : <Edit />}
                      onClick={() => handleOpenModal(workOrder, 'execute')}
                    >
                      {workOrder.status === WorkOrderStatus.ASSIGNED ? 'Start' : 'Continue'}
                    </Button>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <WorkOrderModal
        open={modalOpen}
        workOrder={selectedWorkOrder}
        onClose={handleCloseModal}
        onUpdate={handleUpdateWorkOrder}
        mode={modalMode}
        currentUserId="current_user"
        currentUserRole={EmployeeRole.TECHNICIAN}
      />
    </Box>
  );
};

export default WorkOrderModalDemo;