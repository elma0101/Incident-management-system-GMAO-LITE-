import React, { useState } from 'react';
import { Box, Container, Alert, Snackbar } from '@mui/material';
import SidebarNavigation from './SidebarNavigation';
import TopBar from './TopBar';
import { NavigationSection } from '../../types';
import { mockStore } from '../../gmaoMockData';

interface MainLayoutProps {
  children: React.ReactNode;
  selectedSection: NavigationSection;
  onSectionChange: (section: NavigationSection) => void;
}

const MainLayout: React.FC<MainLayoutProps> = ({
  children,
  selectedSection,
  onSectionChange
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showUrgentNotification, setShowUrgentNotification] = useState(true);

  const handleMenuClick = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <TopBar
        onMenuClick={handleMenuClick}
        user={mockStore.user}
        notificationCount={mockStore.notifications.unreadCount}
      />
      
      <SidebarNavigation
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        selectedSection={selectedSection}
        onSectionChange={onSectionChange}
      />
      
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          mt: 8, // Account for AppBar height
          ml: sidebarOpen ? '280px' : 0,
          transition: 'margin-left 0.3s ease'
        }}
      >
        {/* Urgent Notification Banner */}
        {mockStore.notifications.hasUrgentNotification && showUrgentNotification && (
          <Alert
            severity="error"
            onClose={() => setShowUrgentNotification(false)}
            sx={{ mb: 2 }}
          >
            There is an urgent notification for you! Please check notifications section.
          </Alert>
        )}
        
        <Container maxWidth={false} disableGutters>
          {children}
        </Container>
      </Box>
      
      {/* Success notification for task creation */}
      <Snackbar
        open={false}
        autoHideDuration={6000}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert severity="success" sx={{ width: '100%' }}>
          Task was successfully created
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default MainLayout;