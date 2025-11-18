import React, { useState } from 'react';
import {
  AppBar,
  Toolbar,
  IconButton,
  Typography,
  Badge,
  Avatar,
  Box,
  Button,
  Stack,
  Menu,
  MenuItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Chip,
  Paper,
  Box as MuiBox
} from '@mui/material';
import {
  Menu as MenuIcon,
  Language,
  LightMode,
  DarkMode
} from '@mui/icons-material';
import { useNotifications } from '../../contexts/NotificationContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import NotificationBell from '../common/NotificationBell';

interface TopBarProps {
  onMenuClick: () => void;
  user: {
    name: string;
    avatar: string;
  };
  notificationCount: number;
  onNavigateToTasks?: () => void;
}

const TopBar: React.FC<TopBarProps> = ({
  onMenuClick,
  user,
  notificationCount,
  onNavigateToTasks
}) => {
  const { mode, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'fr' : 'en');
  };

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
          
          <NotificationBell color="inherit" />

          <Typography variant="body2" color="text.secondary">
            {new Date().toLocaleDateString('en-GB', { 
              day: '2-digit', 
              month: '2-digit', 
              year: 'numeric' 
            })}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('time.week')} {(() => {
              const now = new Date();
              const start = new Date(now.getFullYear(), 0, 1);
              const days = Math.floor((now.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
              return Math.ceil((days + start.getDay() + 1) / 7);
            })()}
          </Typography>

          <IconButton
            color="inherit"
            onClick={toggleTheme}
            sx={{ ml: 1 }}
            title={`Switch to ${mode === 'light' ? 'dark' : 'light'} mode`}
          >
            {mode === 'light' ? <DarkMode /> : <LightMode />}
          </IconButton>

          <Button
            variant="outlined"
            size="small"
            startIcon={<Language />}
            onClick={toggleLanguage}
            sx={{ ml: 1 }}
          >
            {language.toUpperCase()}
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