import React from 'react';
import { Box, Typography, Chip } from '@mui/material';
import DataTable from '../components/common/DataTable';
import { mockQuery } from '../gmaoMockData';

const MachinesPage: React.FC = () => {
  const machineColumns = [
    { id: 'sections', label: 'Sections' },
    { id: 'title', label: 'Title' },
    { id: 'description', label: 'Description' },
    { id: 'code', label: 'Code' },
    { id: 'costCenter', label: 'Cost center' },
    { id: 'classificationType', label: 'Classification type' },
    { id: 'location', label: 'Location' }
  ];

  const machineRows = mockQuery.machines.map(machine => ({
    id: machine.id,
    sections: '2',
    title: machine.name,
    description: `Description for ${machine.name.toLowerCase()}`,
    code: machine.code,
    costCenter: '',
    classificationType: '',
    location: machine.location
  }));

  const handleMachineCreate = () => {
    console.log('Create new machine');
  };

  const handleMachineExport = () => {
    console.log('Export machines');
  };

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 600, mb: 3 }}>
        Machines
      </Typography>

      <DataTable
        columns={machineColumns}
        rows={machineRows}
        onCreateClick={handleMachineCreate}
        onExportClick={handleMachineExport}
        emptyMessage="No machines found"
      />
    </Box>
  );
};

export default MachinesPage;