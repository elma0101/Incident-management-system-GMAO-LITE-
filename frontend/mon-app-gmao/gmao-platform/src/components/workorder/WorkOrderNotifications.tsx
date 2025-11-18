import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  Avatar,
  Button,
  IconButton,
  Divider
} from '@mui/material';
import {
  Assignment as AssignmentIcon,
  PlayArrow as StartIcon,
  Pause as PauseIcon,
  CheckCircle as CompleteIcon,
  Warning as WarningIcon,
  Inventory as MaterialIcon,
  Draw as SignatureIcon,
  Close as CloseIcon
} from '@mui/icons-material';
import { 
  NotificationMessage, 
  WorkOrderNotificationEvent, 
  NotificationPriority 
} from '../../contexts/NotificationContext';
import { WorkOrderStatus, Priority } from '../../types';

interface WorkOrderNotificationProps {
  notification: NotificationMessage;
  onAction?: (action: string, data?: any) => void;
  onDismiss?: () => void;
  compact?: boolean;
}

const WorkOrderNotification: React.FC<WorkOrderNotificationProps> = ({
  notification,
  onAction,
  onDismiss,
  compact = false
}) => {
  const { event, data, title, message, timestamp, priority } = notification;

  // Get icon for work order event
  const getEventIcon = () => {
    switch (event) {
      case WorkOrderNotificationEvent.WORK_ORDER_ASSIGNED:
        return <AssignmentIcon color="primary" />;
      case WorkOrderNotificationEvent.WORK_ORDER_STARTED:
        return <StartIcon color="success" />;
      case WorkOrderNotificationEvent.WORK_ORDER_PAUSED:
        return <PauseIcon color="warning" />;
      case WorkOrderNotificationEvent.WORK_ORDER_COMPLETED:
        return <CompleteIcon color="success" />;
      case WorkOrderNotificationEvent.WORK_ORDER_OVERDUE:
        return <WarningIcon color="error" />;
      case WorkOrderNotificationEvent.MATERIAL_CONSUMED:
        return <MaterialIcon color="info" />;
      case WorkOrderNotificationEvent.SIGNATURE_REQUIRED:
        return <SignatureIcon color="primary" />;
      default:
        return <AssignmentIcon />;
    }
  };

  // Get color for priority
  const getPriorityColor = () => {
    switch (priority) {
      case NotificationPriority.URGENT:
        return 'error';
      case NotificationPriority.HIGH:
        return 'warning';
      case NotificationPriority.MEDIUM:
        return 'info';
      case NotificationPriority.LOW:
        return 'default';
      default:
        return 'default';
    }
  };

  // Format timestamp
  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  // Get action buttons based on event type
  const getActionButtons = () => {
    const buttons = [];

    switch (event) {
      case WorkOrderNotificationEvent.WORK_ORDER_ASSIGNED:
        buttons.push(
          <Button
            key="view"
            size="small"
            variant="outlined"
            onClick={() => onAction?.('view', data)}
          >
            View Work Order
          </Button>
        );
        if (data?.canStart) {
          buttons.push(
            <Button
              key="start"
              size="small"
              variant="contained"
              color="primary"
              onClick={() => onAction?.('start', data)}
            >
              Start Work
            </Button>
          );
        }
        break;

      case WorkOrderNotificationEvent.WORK_ORDER_OVERDUE:
        buttons.push(
          <Button
            key="view"
            size="small"
            variant="outlined"
            color="error"
            onClick={() => onAction?.('view', data)}
          >
            View Overdue
          </Button>
        );
        break;

      case WorkOrderNotificationEvent.SIGNATURE_REQUIRED:
        buttons.push(
          <Button
            key="sign"
            size="small"
            variant="contained"
            color="primary"
            onClick={() => onAction?.('sign', data)}
          >
            Sign Now
          </Button>
        );
        break;

      case WorkOrderNotificationEvent.MATERIAL_CONSUMED:
        buttons.push(
          <Button
            key="view-materials"
            size="small"
            variant="outlined"
            onClick={() => onAction?.('viewMaterials', data)}
          >
            View Materials
          </Button>
        );
        break;

      default:
        buttons.push(
          <Button
            key="view"
            size="small"
            variant="outlined"
            onClick={() => onAction?.('view', data)}
          >
            View Details
          </Button>
        );
        break;
    }

    return buttons;
  };

  if (compact) {
    return (
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          p: 1,
          borderLeft: 4,
          borderColor: `${getPriorityColor()}.main`,
          backgroundColor: 'background.paper',
          '&:hover': {
            backgroundColor: 'action.hover'
          }
        }}
      >
        <Avatar sx={{ width: 32, height: 32 }}>
          {getEventIcon()}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" noWrap>
            {title}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap>
            {data?.workOrderId && `WO-${data.workOrderId} • `}
            {formatTime(timestamp)}
          </Typography>
        </Box>
        <Chip
          label={priority}
          size="small"
          color={getPriorityColor() as any}
          variant="outlined"
        />
        {onDismiss && (
          <IconButton size="small" onClick={onDismiss}>
            <CloseIcon fontSize="small" />
          </IconButton>
        )}
      </Box>
    );
  }

  return (
    <Card
      sx={{
        mb: 1,
        borderLeft: 4,
        borderColor: `${getPriorityColor()}.main`
      }}
    >
      <CardContent sx={{ pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
          <Avatar sx={{ mt: 0.5 }}>
            {getEventIcon()}
          </Avatar>
          
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <Typography variant="h6" component="div" noWrap>
                {title}
              </Typography>
              <Chip
                label={priority}
                size="small"
                color={getPriorityColor() as any}
                variant="outlined"
              />
              {onDismiss && (
                <IconButton size="small" onClick={onDismiss} sx={{ ml: 'auto' }}>
                  <CloseIcon />
                </IconButton>
              )}
            </Box>

            <Typography variant="body2" color="text.secondary" paragraph>
              {message}
            </Typography>

            {/* Work Order Details */}
            {data && (
              <Box sx={{ mb: 2 }}>
                {data.workOrderId && (
                  <Typography variant="caption" display="block">
                    Work Order: WO-{data.workOrderId}
                  </Typography>
                )}
                {data.equipment && (
                  <Typography variant="caption" display="block">
                    Equipment: {data.equipment}
                  </Typography>
                )}
                {data.technician && (
                  <Typography variant="caption" display="block">
                    Technician: {data.technician}
                  </Typography>
                )}
                {data.dueDate && (
                  <Typography variant="caption" display="block">
                    Due: {new Date(data.dueDate).toLocaleString()}
                  </Typography>
                )}
                {data.materialName && data.quantity && (
                  <Typography variant="caption" display="block">
                    Material: {data.materialName} ({data.quantity} {data.unit})
                  </Typography>
                )}
              </Box>
            )}

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="caption" color="text.disabled">
                {formatTime(timestamp)}
              </Typography>
              <Box sx={{ ml: 'auto', display: 'flex', gap: 1 }}>
                {getActionButtons()}
              </Box>
            </Box>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
};

interface WorkOrderNotificationListProps {
  notifications: NotificationMessage[];
  onAction?: (action: string, data?: any) => void;
  onDismiss?: (notificationId: string) => void;
  compact?: boolean;
  maxItems?: number;
}

export const WorkOrderNotificationList: React.FC<WorkOrderNotificationListProps> = ({
  notifications,
  onAction,
  onDismiss,
  compact = false,
  maxItems = 10
}) => {
  const workOrderNotifications = notifications
    .filter(n => n.event.startsWith('work_order'))
    .slice(0, maxItems);

  if (workOrderNotifications.length === 0) {
    return (
      <Box sx={{ p: 2, textAlign: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          No work order notifications
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      {workOrderNotifications.map((notification, index) => (
        <React.Fragment key={notification.id}>
          <WorkOrderNotification
            notification={notification}
            onAction={onAction}
            onDismiss={() => onDismiss?.(notification.id)}
            compact={compact}
          />
          {!compact && index < workOrderNotifications.length - 1 && (
            <Divider sx={{ my: 1 }} />
          )}
        </React.Fragment>
      ))}
    </Box>
  );
};

export default WorkOrderNotification;