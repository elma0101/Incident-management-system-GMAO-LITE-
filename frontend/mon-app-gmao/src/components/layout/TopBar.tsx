import React from 'react';
import {
  AppBar,
  Toolbar,
  IconButton,
  Typography,
  Badge,
  Avatar,
  Box,
  Button,
  Stack
} from '@mui/material';
import {
  Menu as MenuIcon,
  Notifications,
  Language
} from '@mui/icons-material';

interface TopBarProps {
  onMenuClick: () => void;
  user: {
    name: string;
    avatar: string;
  };
  notificationCount: number;
}

const TopBar: React.FC<TopBarProps> = ({
  onMenuClick,
  user,
  notificationCount
}) => {
  return (
    <AppBar 
      position="fixed" 
      sx={{ 
        zIndex: (theme) => theme.zIndex.drawer + 1,
        backgroundColor: 'background.paper',
        color: 'text.primary',
        boxShadow: 1
      }}
    >
      <Toolbar>
        <IconButton
          color="inherit"
          aria-label="open drawer"
          onClick={onMenuClick}
          edge="start"
          sx={{ mr: 2 }}
        >
          <MenuIcon />
        </IconButton>

        <Box sx={{ flexGrow: 1 }} />

        <Stack direction="row" spacing={1} alignItems="center">
          <Typography variant="body2" color="text.secondary">
            {user.name}
          </Typography>
          
          <IconButton color="inherit">
            <Badge badgeContent={notificationCount} color="error">
              <Notifications />
            </Badge>
          </IconButton>

          <Typography variant="body2" color="text.secondary">
            06/08/2025
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Week 32
          </Typography>

          <Button
            variant="outlined"
            size="small"
            startIcon={<Language />}
            sx={{ ml: 1 }}
          >
            EN
          </Button>

          <Avatar
            src={user.avatar}
            alt={user.name}
            sx={{ width: 32, height: 32, ml: 1 }}
          />
        </Stack>
      </Toolbar>
    </AppBar>
  );
};

export default TopBar;