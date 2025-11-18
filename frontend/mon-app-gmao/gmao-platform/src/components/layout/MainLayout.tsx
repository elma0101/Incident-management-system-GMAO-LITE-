import React, { useEffect, useState } from 'react';
import { Box, Container, Alert, Snackbar } from '@mui/material';
import SidebarNavigation from './SidebarNavigation';
import TopBar from './TopBar';
import { useNotifications } from '../../contexts/NotificationContext';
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
  const { unreadCount } = useNotifications();

  const handleMenuClick = () => {
    setSidebarOpen(!sidebarOpen);
  };

  // Lightweight global navigation bridge for pages (e.g., RequestsPage)
  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<string>;
      const target = (custom.detail as any) as string;
      if (target) {
        onSectionChange(target as NavigationSection);
      }
    };
    window.addEventListener('navigate-section', handler as EventListener);
    return () => window.removeEventListener('navigate-section', handler as EventListener);
  }, [onSectionChange]);

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <TopBar
        onMenuClick={handleMenuClick}
        user={mockStore.user}
        notificationCount={unreadCount}
        onNavigateToTasks={() => onSectionChange('tasks' as NavigationSection)}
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
          p: 0, // This padding creates the gap between sidebar and page content
          mt: 8, // Account for AppBar height
          ml: sidebarOpen ? '100px' : 0,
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