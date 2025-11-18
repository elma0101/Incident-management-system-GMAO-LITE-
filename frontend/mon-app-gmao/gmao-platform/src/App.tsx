import React, { useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import { useWorkOrders } from './hooks/useWorkOrders';
import ApiTest from './components/ApiTest';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { CustomThemeProvider } from './contexts/ThemeContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { WorkOrderProvider } from './contexts/WorkOrderContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import MainLayout from './components/layout/MainLayout';
import CalendarPage from './pages/CalendarPage';
import TasksPage from './pages/TasksPage';
import MachinesPage from './pages/MachinesPage';
import WorkCardsPage from './pages/WorkCardsPage';
import PersonalWorkCardPage from './pages/PersonalWorkCardPage';
import InventoryPage from './pages/InventoryPage';
import EmployeesPage from './pages/EmployeesPage';
import RequestsPage from './pages/RequestsPage';
import SubmitRequestPage from './pages/SubmitRequestPage';
import ProfilePage from './pages/ProfilePage';
import PerformanceDashboard from './components/analytics/PerformanceDashboard';
import { NavigationSection } from './types';
import CreateMachinePage from './pages/CreateMachinePage';
import EquipmentDetailPage from './pages/EquipmentDetailPage';
import TestDatabase from './components/TestDatabase';

const App: React.FC = () => {
  console.log('App component rendering...');
  const [selectedSection, setSelectedSection] = useState<NavigationSection>(NavigationSection.CALENDAR);
  const { workOrders } = useWorkOrders();

  const renderContent = () => {
    switch (selectedSection) {
      case NavigationSection.CALENDAR:
        return <CalendarPage />;
      case NavigationSection.TASKS:
        return <TasksPage />;
      case NavigationSection.WORK_CARDS:
        return <WorkCardsPage />;
      case NavigationSection.PERSONAL_WORK_CARD:
        return <PersonalWorkCardPage />;
      case NavigationSection.MACHINES:
        return <MachinesPage />;
      case NavigationSection.INVENTORY:
      case 'stock' as NavigationSection:
        return <InventoryPage />;
      case NavigationSection.ANALYTICS:
      case 'analytics' as NavigationSection:
        return <PerformanceDashboard workOrders={workOrders} />;
      case 'employees' as NavigationSection:
        return <EmployeesPage />;
      case 'requests' as NavigationSection:
        return <RequestsPage />;
      case 'submit_request' as NavigationSection:
        return <SubmitRequestPage />;
      default:
        return <CalendarPage />;
    }
  };

  return (
    <CustomThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <NotificationProvider>
            <WorkOrderProvider>
          <Routes>
            {/* API Test route */}
            <Route 
              path="/api-test" 
              element={<ApiTest />} 
            />

            {/* Database Test route */}
            <Route 
              path="/test-database" 
              element={<TestDatabase />} 
            />

            {/* Profile route - standalone */}
            <Route 
              path="/profile" 
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              } 
            />
            {/* Create Machine route */}
            <Route
              path="/machines/create"
              element={
                <ProtectedRoute>
                  <CreateMachinePage />
                </ProtectedRoute>
              }
            />
            {/* Equipment Detail route */}
            <Route
              path="/machines/:id"
              element={
                <ProtectedRoute>
                  <EquipmentDetailPage />
                </ProtectedRoute>
              }
            />
            {/* Main app routes - with layout */}
            <Route 
              path="/*" 
              element={
                <ProtectedRoute>
                  <MainLayout
                    selectedSection={selectedSection}
                    onSectionChange={setSelectedSection}
                  >
                    {renderContent()}
                  </MainLayout>
                </ProtectedRoute>
              } 
            />
          </Routes>
            </WorkOrderProvider>
          </NotificationProvider>
        </AuthProvider>
      </LanguageProvider>
    </CustomThemeProvider>
  );
};

export default App;