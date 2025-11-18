import React from 'react';
import { Box, Typography } from '@mui/material';
import DataTable from '../components/common/DataTable';
import { mockQuery } from '../gmaoMockData';

const EmployeesPage: React.FC = () => {
  const employeeColumns = [
    { id: 'name', label: 'Name' },
    { id: 'code', label: 'Code' },
    { id: 'position', label: 'Position' },
    { id: 'role', label: 'Role' },
    { id: 'username', label: 'Username' }
  ];

  const employeeRows = mockQuery.employees.map(employee => ({
    id: employee.id,
    name: employee.name,
    code: '',
    position: employee.position || employee.role,
    role: employee.role.charAt(0).toUpperCase() + employee.role.slice(1),
    username: `${employee.name} (${employee.username})`
  }));

  const handleEmployeeCreate = () => {
    console.log('Create new employee');
  };

  const handleEmployeeExport = () => {
    console.log('Export employees');
  };

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 600, mb: 3 }}>
        Employees
      </Typography>

      <DataTable
        columns={employeeColumns}
        rows={employeeRows}
        onCreateClick={handleEmployeeCreate}
        onExportClick={handleEmployeeExport}
        emptyMessage="No employees found"
      />
    </Box>
  );
};

export default EmployeesPage;