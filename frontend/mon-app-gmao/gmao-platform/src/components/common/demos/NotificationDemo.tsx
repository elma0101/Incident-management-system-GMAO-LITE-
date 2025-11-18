import React, { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Stack,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField
} from '@mui/material';
import { 
  NotificationProvider, 
  useNotifications,
  NotificationCategory,
  NotificationPriority,
  WorkOrderNotificationEvent
} from '../../../contexts/NotificationContext';
import NotificationBell from '../NotificationBell';
import { useWorkOrderNotifications } from '../../../hooks/useWorkOrderNotifications';
import { WorkOrder, WorkOrderStatus, Priority } from '../../../types';

// Mock work order for demo
const mockWorkOrder: WorkOrder = {
  id: 'WO-DEMO-001',
  taskId: 'TASK-DEMO-001',
  technicianId: 'TECH-001',
  assignedBy: 'MANAGER-001',
  assignedAt: new Date(),
  dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
  priority: Priority.HIGH,
  status: WorkOrderStatus.ASSIGNED,
  title: 'Demo Equipment Maintenance',
  description: 'Demonstration work order for notification system',
  equipment: 'Demo Equipment A',
  location: 'Demo Factory Floor',
  estimatedDuration: 120,
  timeTracking: [],
  materialConsumption: [],
  notes: [],
  attachments: [],
  signatures: []
};

const NotificationDemoContent: React.FC = () => {
  const { messages, isConnected, connectionError } = useNotifications();
  const {
    notifyWorkOrderAssigned,
    notifyWorkOrderStarted,
    notifyWorkOrderCompleted,
    notifyWorkOrderOverdue,
    workOrderNotifications,
    unreadWorkOrderCount
  } = useWorkOrderNotifications();

  const [selectedEvent, setSelectedEvent] = useState<string>(WorkOrderNotificationEvent.WORK_ORDER_ASSIGNED);
  const [customMessage, setCustomMessage] = useState('');

  // Simulate sending different types of notifications
  const handleSendNotification = async () => {
    try {
      switch (selectedEvent) {
        case WorkOrderNotificationEvent.WORK_ORDER_ASSIGNED:
          await notifyWorkOrderAssigned(mockWorkOrder);
          break;
        case WorkOrderNotificationEvent.WORK_ORDER_STARTED:
          await notifyWorkOrderStarted(mockWorkOrder, 'John Doe');
          break;
        case WorkOrderNotificationEvent.WORK_ORDER_COMPLETED:
          await notifyWorkOrderCompleted(mockWorkOrder, 'John Doe', 100);
          break;
        case WorkOrderNotificationEvent.WORK_ORDER_OVERDUE:
          await notifyWorkOrderOverdue({
            ...mockWorkOrder,
            dueDate: new Date(Date.now() - 24 * 60 * 60 * 1000) // Yesterday
          });
          break;
        default:
          console.log('Unknown event type');
      }
    } catch (error) {
      console.error('Failed to send notification:', error);
    }
  };

  return (
    <Box sx={{ p: 3, maxWidth: 1200, mx: 'auto' }}>
      <Typography variant="h4" gutterBottom>
        Work Order Notification System Demo
      </Typography>

      {/* Connection Status */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Connection Status
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box
              sx={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                backgroundColor: isConnected ? 'success.main' : 'error.main'
              }}
            />
            <Typography>
              {isConnected ? 'Connected to notification server' : connectionError || 'Disconnected'}
            </Typography>
          </Box>
        </CardContent>
      </Card>

      <Box sx={{ display: 'flex', gap: 3 }}>
        {/* Left Panel - Controls */}
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Send Test Notifications
            </Typography>

            <Stack spacing={3}>
              <FormControl fullWidth>
                <InputLabel>Notification Type</InputLabel>
                <Select
                  value={selectedEvent}
                  onChange={(e) => setSelectedEvent(e.target.value)}
                  label="Notification Type"
                >
                  <MenuItem value={WorkOrderNotificationEvent.WORK_ORDER_ASSIGNED}>
                    Work Order Assigned
                  </MenuItem>
                  <MenuItem value={WorkOrderNotificationEvent.WORK_ORDER_STARTED}>
                    Work Order Started
                  </MenuItem>
                  <MenuItem value={WorkOrderNotificationEvent.WORK_ORDER_COMPLETED}>
                    Work Order Completed
                  </MenuItem>
                  <MenuItem value={WorkOrderNotificationEvent.WORK_ORDER_OVERDUE}>
                    Work Order Overdue
                  </MenuItem>
                </Select>
              </FormControl>

              <TextField
                label="Custom Message (Optional)"
                multiline
                rows={3}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                placeholder="Add a custom message to the notification..."
              />

              <Button
                variant="contained"
                onClick={handleSendNotification}
                disabled={!isConnected}
                fullWidth
              >
                Send Notification
              </Button>
            </Stack>

            <Divider sx={{ my: 3 }} />

            <Typography variant="h6" gutterBottom>
              Mock Work Order Details
            </Typography>
            <Typography variant="body2" color="text.secondary">
              ID: {mockWorkOrder.id}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Equipment: {mockWorkOrder.equipment}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Priority: {mockWorkOrder.priority}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Status: {mockWorkOrder.status}
            </Typography>
          </CardContent>
        </Card>

        {/* Right Panel - Notification Bell and Stats */}
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
              <Typography variant="h6">
                Notification Bell
              </Typography>
              <NotificationBell size="large" />
            </Box>

            <Stack spacing={2}>
              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Total Notifications
                </Typography>
                <Typography variant="h4">
                  {messages.length}
                </Typography>
              </Box>

              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Work Order Notifications
                </Typography>
                <Typography variant="h4">
                  {workOrderNotifications.length}
                </Typography>
              </Box>

              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Unread Work Orders
                </Typography>
                <Typography variant="h4" color="error.main">
                  {unreadWorkOrderCount}
                </Typography>
              </Box>
            </Stack>

            <Divider sx={{ my: 3 }} />

            <Typography variant="h6" gutterBottom>
              Recent Notifications
            </Typography>
            <Box sx={{ maxHeight: 200, overflow: 'auto' }}>
              {messages.slice(0, 5).map((message, index) => (
                <Box key={message.id} sx={{ mb: 1, p: 1, bgcolor: 'grey.50', borderRadius: 1 }}>
                  <Typography variant="body2" fontWeight="bold">
                    {message.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {message.event} • {new Date(message.timestamp).toLocaleTimeString()}
                  </Typography>
                </Box>
              ))}
              {messages.length === 0 && (
                <Typography variant="body2" color="text.secondary" textAlign="center">
                  No notifications yet
                </Typography>
              )}
            </Box>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
};

const NotificationDemo: React.FC = () => {
  return (
    <NotificationProvider>
      <NotificationDemoContent />
    </NotificationProvider>
  );
};

export default NotificationDemo;