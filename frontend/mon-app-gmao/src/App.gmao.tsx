import React, { useState } from 'react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { BrowserRouter as Router } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import CalendarPage from './pages/CalendarPage';
import TasksPage from './pages/TasksPage';
import MachinesPage from './pages/MachinesPage';
import InventoryPage from './pages/InventoryPage';
import EmployeesPage from './pages/EmployeesPage';
import AnalyticsDashboard from './components/analytics/AnalyticsDashboard';
import { NavigationSection } from './types';
import theme from './theme';

const App: React.FC = () => {
  const [selectedSection, setSelectedSection] = useState<NavigationSection>(NavigationSection.CALENDAR);

  const renderContent = () => {
    switch (selectedSection) {
      case NavigationSection.CALENDAR:
        return <CalendarPage />;
      case NavigationSection.TASKS:
        return <TasksPage />;
      case NavigationSection.MACHINES:
        return <MachinesPage />;
      case NavigationSection.INVENTORY:
      case 'stock' as NavigationSection:
        return <InventoryPage />;
      case NavigationSection.ANALYTICS:
      case 'analytics' as NavigationSection:
        return <AnalyticsDashboard />;
      case 'employees' as NavigationSection:
        return <EmployeesPage />;
      default:
        return <CalendarPage />;
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <MainLayout
          selectedSection={selectedSection}
          onSectionChange={setSelectedSection}
        >
          {renderContent()}
        </MainLayout>
      </Router>
    </ThemeProvider>
  );
};

export default App;