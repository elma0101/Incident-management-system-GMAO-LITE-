// src/components/Header.js
import React, { useState } from 'react';
import { 
  AppBar, 
  Toolbar, 
  Typography, 
  IconButton, 
  Avatar,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Chip,
  Box,
  Tooltip
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import {
  Home as HomeIcon,
  AccountCircle,
  Settings,
  Logout,
  Person,
  ExpandMore
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import TestComponent from './TestComponent';

const Header = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);

  const handleMenuOpen = (event) => {
    console.log('🔧 DEBUG: Menu open clicked', event.currentTarget);
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleProfile = () => {
    handleMenuClose();
    // Navigate to profile page (we'll create this)
    navigate('/profile');
  };

  const handleLogout = async () => {
    handleMenuClose();
    try {
      await logout();
      // After successful logout, navigate to login page
      navigate('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  if (!isAuthenticated) {
    return null; // Don't show header on login page
  }

  // Debug logging
  console.log('🔧 DEBUG: Header render - anchorEl:', anchorEl, 'menuOpen:', Boolean(anchorEl));

  return (
    <>
      <TestComponent />
      <AppBar position="static" sx={{ mb: 4 }}>
        <Toolbar>
        <HomeIcon sx={{ mr: 2 }} />
        <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
          GMAO Platform - UPDATED VERSION
        </Typography>

        {/* User Info and Menu */}
        <Box display="flex" alignItems="center" gap={2}>
          <Box display="flex" flexDirection="column" alignItems="flex-end">
            <Typography variant="body2" color="inherit">
              {user?.full_name || 'User'}
            </Typography>
            <Chip 
              label={user?.role || 'USER'} 
              size="small" 
              color="secondary"
              sx={{ height: 16, fontSize: '0.6rem' }}
            />
          </Box>

          {/* Direct Logout Button for Testing */}
          <IconButton
            color="inherit"
            onClick={handleLogout}
            sx={{ 
              bgcolor: 'error.main',
              '&:hover': { bgcolor: 'error.dark' },
              color: 'white'
            }}
            title="Logout"
          >
            <Logout />
          </IconButton>

          <Box position="relative">
            <Tooltip title="User menu">
              <IconButton
                color="inherit"
                onClick={handleMenuOpen}
                sx={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 1,
                  '&:hover': { backgroundColor: 'rgba(255,255,255,0.1)' }
                }}
              >
                <Avatar 
                  sx={{ width: 32, height: 32, bgcolor: 'secondary.main' }}
                >
                  {user?.full_name?.charAt(0) || 'U'}
                </Avatar>
                <ExpandMore sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
            
            {/* Debug indicator */}
            {Boolean(anchorEl) && (
              <Box
                sx={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  bgcolor: 'red',
                  color: 'white',
                  p: 1,
                  fontSize: '12px',
                  zIndex: 9999
                }}
              >
                DEBUG: Menu should be open!
              </Box>
            )}
          </Box>

          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            PaperProps={{
              sx: {
                minWidth: 220,
                mt: 1,
                bgcolor: 'background.paper',
                boxShadow: 3,
                '& .MuiMenuItem-root': {
                  px: 2,
                  py: 1.5,
                }
              }
            }}
          >
            {/* User Info Header */}
            <MenuItem disabled sx={{ opacity: 1, cursor: 'default' }}>
              <ListItemIcon>
                <Avatar 
                  sx={{ width: 24, height: 24, bgcolor: 'primary.main' }}
                >
                  {user?.full_name?.charAt(0) || 'U'}
                </Avatar>
              </ListItemIcon>
              <ListItemText>
                <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                  {user?.full_name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {user?.email}
                </Typography>
              </ListItemText>
            </MenuItem>
            
            <Divider />
            
            {/* Profile Settings */}
            <MenuItem onClick={handleProfile}>
              <ListItemIcon>
                <Settings fontSize="small" />
              </ListItemIcon>
              <ListItemText>
                <Typography variant="body2">Profile Settings</Typography>
              </ListItemText>
            </MenuItem>
            
            <Divider />
            
            {/* Logout */}
            <MenuItem 
              onClick={handleLogout}
              sx={{ 
                color: 'error.main',
                '&:hover': { backgroundColor: 'error.light', color: 'error.contrastText' }
              }}
            >
              <ListItemIcon sx={{ color: 'inherit' }}>
                <Logout fontSize="small" />
              </ListItemIcon>
              <ListItemText>
                <Typography variant="body2">Logout</Typography>
              </ListItemText>
            </MenuItem>
          </Menu>
        </Box>
      </Toolbar>
    </AppBar>
    </>
  );
};

export default Header;
                <Typography variant="caption" color="text.secondary">
                  {user?.email}
                </Typography>
              </ListItemText>
            </MenuItem>
            
            <Divider />
            
            {/* Profile Settings */}
            <MenuItem onClick={handleProfile}>
              <ListItemIcon>
                <Settings fontSize="small" />
              </ListItemIcon>
              <ListItemText>
                <Typography variant="body2">Profile Settings</Typography>
              </ListItemText>
            </MenuItem>
            
            <Divider />
            
            {/* Logout */}
            <MenuItem 
              onClick={handleLogout}
              sx={{ 
                color: 'error.main',
                '&:hover': { backgroundColor: 'error.light', color: 'error.contrastText' }
              }}
            >
              <ListItemIcon sx={{ color: 'inherit' }}>
                <Logout fontSize="small" />
              </ListItemIcon>
              <ListItemText>
                <Typography variant="body2">Logout</Typography>
              </ListItemText>
            </MenuItem>
          </Menu>
        </Box>
      </Toolbar>
    </AppBar>
    </>
  );
};

export default Header;