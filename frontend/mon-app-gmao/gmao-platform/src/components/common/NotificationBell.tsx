import React, { useState } from 'react';
import {
  IconButton,
  Badge,
  Tooltip,
  Box
} from '@mui/material';
import {
  Notifications as NotificationsIcon,
  NotificationsActive as NotificationsActiveIcon,
  NotificationsOff as NotificationsOffIcon
} from '@mui/icons-material';
import { useNotifications } from '../../contexts/NotificationContext';
import NotificationPanel from './NotificationPanel';

interface NotificationBellProps {
  size?: 'small' | 'medium' | 'large';
  color?: 'inherit' | 'primary' | 'secondary' | 'default';
}

const NotificationBell: React.FC<NotificationBellProps> = ({ 
  size = 'medium', 
  color = 'inherit' 
}) => {
  const { unreadCount, isConnected, lastMessage } = useNotifications();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
    setPanelOpen(true);
  };

  const handleClose = () => {
    setPanelOpen(false);
    setAnchorEl(null);
  };

  // Determine which icon to show
  const getNotificationIcon = () => {
    if (!isConnected) {
      return <NotificationsOffIcon />;
    }
    
    if (unreadCount > 0) {
      return <NotificationsActiveIcon />;
    }
    
    return <NotificationsIcon />;
  };

  // Get tooltip text
  const getTooltipText = () => {
    if (!isConnected) {
      return 'Notifications disconnected';
    }
    
    if (unreadCount === 0) {
      return 'No new notifications';
    }
    
    if (unreadCount === 1) {
      return '1 new notification';
    }
    
    return `${unreadCount} new notifications`;
  };

  return (
    <Box>
      <Tooltip title={getTooltipText()}>
        <IconButton
          size={size}
          color={color}
          onClick={handleClick}
          sx={{
            position: 'relative',
            '&:hover': {
              backgroundColor: 'action.hover'
            }
          }}
        >
          <Badge
            badgeContent={unreadCount}
            color="error"
            max={99}
            invisible={unreadCount === 0}
            sx={{
              '& .MuiBadge-badge': {
                animation: unreadCount > 0 && lastMessage ? 'pulse 2s infinite' : 'none',
                '@keyframes pulse': {
                  '0%': {
                    transform: 'scale(1)',
                    opacity: 1,
                  },
                  '50%': {
                    transform: 'scale(1.1)',
                    opacity: 0.8,
                  },
                  '100%': {
                    transform: 'scale(1)',
                    opacity: 1,
                  },
                }
              }
            }}
          >
            {getNotificationIcon()}
          </Badge>
        </IconButton>
      </Tooltip>

      <NotificationPanel
        open={panelOpen}
        onClose={handleClose}
        anchorEl={anchorEl}
      />
    </Box>
  );
};

export default NotificationBell;