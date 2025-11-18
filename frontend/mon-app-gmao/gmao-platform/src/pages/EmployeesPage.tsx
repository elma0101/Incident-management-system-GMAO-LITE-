import React from 'react';
import { Box, Typography, CircularProgress, Alert, Button, Chip } from '@mui/material';
import DataTable from '../components/common/DataTable';
import { useEmployees } from '../hooks/useGmaoApi';
import { useLanguage } from '../contexts/LanguageContext';

const EmployeesPage: React.FC = () => {
  const { data: employees, loading: employeesLoading, error: employeesError, refetch } = useEmployees();
  const { t } = useLanguage();

  const employeeColumns = [
    { id: 'name', label: t('employees.name') },
    { id: 'code', label: t('employees.code') },
    { id: 'position', label: t('employees.position') },
    { id: 'role', label: t('employees.role'), format: (value: string) => <Chip label={value} color="primary" size="small" /> },
    { id: 'username', label: t('employees.username') },
    { id: 'activeTasks', label: t('employees.activeTasks') },
    { id: 'completedTasks', label: t('employees.completedTasks') }
  ];

  const employeeRows = employees?.map(employee => ({
    id: employee.id,
    name: employee.name,
    code: employee.id.substring(0, 8),
    position: employee.position || employee.role,
    role: employee.role.charAt(0).toUpperCase() + employee.role.slice(1).toLowerCase(),
    username: `${employee.name} (${employee.username})`,
    activeTasks: employee.activeTasks || 0,
    completedTasks: employee.completedTasks || 0
  })) || [];

  const handleEmployeeCreate = () => {
    console.log('Create new employee');
  };

  const handleEmployeeExport = () => {
    console.log('Export employees');
  };

  if (employeesError) {
    return (
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 600, mb: 3 }}>
          {t('employees.title')}
        </Typography>
        <Alert severity="error" sx={{ mb: 2 }}>
          {t('employees.errorLoading')} {employeesError}
        </Alert>
        <Button onClick={refetch} variant="outlined">
          {t('common.retry')}
        </Button>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 600, mb: 3 }}>
        {t('employees.title')} ({employees?.length || 0})
      </Typography>

      {employeesLoading ? (
        <Box display="flex" justifyContent="center" p={4}>
          <CircularProgress />
        </Box>
      ) : (
        <DataTable
          columns={employeeColumns}
          rows={employeeRows}
          onCreateClick={handleEmployeeCreate}
          onExportClick={handleEmployeeExport}
          emptyMessage={t('employees.noEmployees')}
        />
      )}
    </Box>
  );
};

export default EmployeesPage;