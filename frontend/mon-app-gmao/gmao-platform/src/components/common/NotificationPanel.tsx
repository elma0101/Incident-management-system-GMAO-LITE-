import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  IconButton,
  Chip,
  Badge,
  Divider,
  Button,
  Menu,
  MenuItem,
  FormControlLabel,
  Switch,
  Select,
  FormControl,
  InputLabel,
  Checkbox,
  ListItemButton
} from '@mui/material';
import {
  Notifications as NotificationsIcon,
  NotificationsActive as NotificationsActiveIcon,
  Settings as SettingsIcon,
  Delete as DeleteIcon,
  MarkEmailRead as MarkReadIcon,
  Clear as ClearIcon,
  FilterList as FilterIcon,
  WorkOutline as WorkOrderIcon,
  Assignment as TaskIcon,
  Settings as SystemIcon,
  Build as MaintenanceIcon,
  Circle as CircleIcon
} from '@mui/icons-material';
import { 
  useNotifications, 
  NotificationMessage, 
  NotificationCategory, 
  NotificationPriority,
  NotificationPreferences 
} from '../../contexts/NotificationContext';

interface NotificationPanelProps {
  open: boolean;
  onClose: () => void;
  anchorEl?: HTMLElement | null;
}

const NotificationPanel: React.FC<NotificationPanelProps> = ({ open, onClose, anchorEl }) => {
  const {
    filteredMessages,
    unreadCount,
    preferences,
    filter,
    markAsRead,
    markAllRead,
    deleteMessage,
    clearAll,
    updatePreferences,
    updateFilter,
    isConnected,
    connectionError
  } = useNotifications();

  const [showSettings, setShowSettings] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Get icon for notification category
  const getCategoryIcon = (category: NotificationCategory) => {
    switch (category) {
      case NotificationCategory.WORK_ORDER:
        return <WorkOrderIcon fontSize="small" />;
      case NotificationCategory.TASK:
        return <TaskIcon fontSize="small" />;
      case NotificationCategory.MAINTENANCE:
        return <MaintenanceIcon fontSize="small" />;
      case NotificationCategory.SYSTEM:
        return <SystemIcon fontSize="small" />;
      default:
        return <CircleIcon fontSize="small" />;
    }
  };

  // Get color for notification priority
  const getPriorityColor = (priority: NotificationPriority) => {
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
  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  // Handle notification click
  const handleNotificationClick = (message: NotificationMessage) => {
    if (!message.read) {
      markAsRead(message.id);
    }
    // TODO: Navigate to relevant page based on message data
    onClose();
  };

  // Handle preference change
  const handlePreferenceChange = (key: keyof NotificationPreferences, value: boolean) => {
    updatePreferences({ [key]: value });
  };

  // Handle filter change
  const handleCategoryFilterChange = (category: NotificationCategory, checked: boolean) => {
    const newCategories = checked
      ? [...filter.categories, category]
      : filter.categories.filter(c => c !== category);
    updateFilter({ categories: newCategories });
  };

  const handlePriorityFilterChange = (priority: NotificationPriority, checked: boolean) => {
    const newPriorities = checked
      ? [...filter.priorities, priority]
      : filter.priorities.filter(p => p !== priority);
    updateFilter({ priorities: newPriorities });
  };

  return (
    <Menu
      anchorEl={anchorEl}
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: 400,
          maxHeight: 600,
          overflow: 'hidden'
        }
      }}
      transformOrigin={{ horizontal: 'right', vertical: 'top' }}
      anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
    >
      {/* Header */}
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Badge badgeContent={unreadCount} color="error">
              {unreadCount > 0 ? <NotificationsActiveIcon /> : <NotificationsIcon />}
            </Badge>
            Notifications
          </Typography>
          <Box>
            <IconButton 
              size="small" 
              onClick={() => setShowFilters(!showFilters)}
              aria-label="filter notifications"
            >
              <FilterIcon />
            </IconButton>
            <IconButton 
              size="small" 
              onClick={() => setShowSettings(!showSettings)}
              aria-label="notification settings"
            >
              <SettingsIcon />
            </IconButton>
          </Box>
        </Box>
        
        {/* Connection Status */}
        <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
          <CircleIcon 
            sx={{ 
              fontSize: 8, 
              color: isConnected ? 'success.main' : 'error.main' 
            }} 
          />
          <Typography variant="caption" color="text.secondary">
            {isConnected ? 'Connected' : connectionError || 'Disconnected'}
          </Typography>
        </Box>

        {/* Action Buttons */}
        <Box sx={{ mt: 1, display: 'flex', gap: 1 }}>
          <Button
            size="small"
            startIcon={<MarkReadIcon />}
            onClick={markAllRead}
            disabled={unreadCount === 0}
          >
            Mark All Read
          </Button>
          <Button
            size="small"
            startIcon={<ClearIcon />}
            onClick={clearAll}
            disabled={filteredMessages.length === 0}
          >
            Clear All
          </Button>
        </Box>
      </Box>

      {/* Filters */}
      {showFilters && (
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="subtitle2" gutterBottom>
            Filters
          </Typography>
          
          <Typography variant="caption" display="block" gutterBottom>
            Categories:
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
            {Object.values(NotificationCategory).map(category => (
              <FormControlLabel
                key={category}
                control={
                  <Checkbox
                    size="small"
                    checked={filter.categories.includes(category)}
                    onChange={(e) => handleCategoryFilterChange(category, e.target.checked)}
                  />
                }
                label={category.replace('_', ' ')}
                sx={{ fontSize: '0.75rem' }}
              />
            ))}
          </Box>

          <Typography variant="caption" display="block" gutterBottom>
            Priorities:
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {Object.values(NotificationPriority).map(priority => (
              <FormControlLabel
                key={priority}
                control={
                  <Checkbox
                    size="small"
                    checked={filter.priorities.includes(priority)}
                    onChange={(e) => handlePriorityFilterChange(priority, e.target.checked)}
                  />
                }
                label={priority}
                sx={{ fontSize: '0.75rem' }}
              />
            ))}
          </Box>
        </Box>
      )}

      {/* Settings */}
      {showSettings && (
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="subtitle2" gutterBottom>
            Notification Preferences
          </Typography>
          
          <FormControlLabel
            control={
              <Switch
                checked={preferences.workOrderAssignments}
                onChange={(e) => handlePreferenceChange('workOrderAssignments', e.target.checked)}
              />
            }
            label="Work Order Assignments"
          />
          <FormControlLabel
            control={
              <Switch
                checked={preferences.workOrderUpdates}
                onChange={(e) => handlePreferenceChange('workOrderUpdates', e.target.checked)}
              />
            }
            label="Work Order Updates"
          />
          <FormControlLabel
            control={
              <Switch
                checked={preferences.materialAlerts}
                onChange={(e) => handlePreferenceChange('materialAlerts', e.target.checked)}
              />
            }
            label="Material Alerts"
          />
          <FormControlLabel
            control={
              <Switch
                checked={preferences.signatureRequests}
                onChange={(e) => handlePreferenceChange('signatureRequests', e.target.checked)}
              />
            }
            label="Signature Requests"
          />
          <FormControlLabel
            control={
              <Switch
                checked={preferences.overdueAlerts}
                onChange={(e) => handlePreferenceChange('overdueAlerts', e.target.checked)}
              />
            }
            label="Overdue Alerts"
          />
          <FormControlLabel
            control={
              <Switch
                checked={preferences.soundEnabled}
                onChange={(e) => handlePreferenceChange('soundEnabled', e.target.checked)}
              />
            }
            label="Sound Notifications"
          />
          <FormControlLabel
            control={
              <Switch
                checked={preferences.desktopNotifications}
                onChange={(e) => handlePreferenceChange('desktopNotifications', e.target.checked)}
              />
            }
            label="Desktop Notifications"
          />
        </Box>
      )}

      {/* Notifications List */}
      <Box sx={{ maxHeight: 300, overflow: 'auto' }}>
        {filteredMessages.length === 0 ? (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <NotificationsIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
            <Typography variant="body2" color="text.secondary">
              No notifications
            </Typography>
          </Box>
        ) : (
          <List sx={{ p: 0 }}>
            {filteredMessages.map((message, index) => (
              <React.Fragment key={message.id}>
                <ListItemButton
                  onClick={() => handleNotificationClick(message)}
                  sx={{
                    backgroundColor: message.read ? 'transparent' : 'action.hover',
                    '&:hover': {
                      backgroundColor: 'action.selected'
                    }
                  }}
                >
                  <ListItemIcon>
                    {getCategoryIcon(message.category)}
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: message.read ? 'normal' : 'bold' }}>
                          {message.title}
                        </Typography>
                        <Chip
                          label={message.priority}
                          size="small"
                          color={getPriorityColor(message.priority) as any}
                          variant="outlined"
                        />
                      </Box>
                    }
                    secondary={
                      <Box>
                        <Typography variant="body2" color="text.secondary" noWrap>
                          {message.message}
                        </Typography>
                        <Typography variant="caption" color="text.disabled">
                          {formatTimestamp(message.timestamp)}
                        </Typography>
                      </Box>
                    }
                  />
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteMessage(message.id);
                    }}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </ListItemButton>
                {index < filteredMessages.length - 1 && <Divider />}
              </React.Fragment>
            ))}
          </List>
        )}
      </Box>
    </Menu>
  );
};

export default NotificationPanel;