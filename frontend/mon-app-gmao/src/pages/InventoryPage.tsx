import React, { useState } from 'react';
import { Box, Typography, Tabs, Tab, Chip } from '@mui/material';
import DataTable from '../components/common/DataTable';
import { mockQuery } from '../gmaoMockData';

const InventoryPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const inventoryColumns = [
    { id: 'nr', label: 'Nr' },
    { id: 'title', label: 'Title' },
    { id: 'code', label: 'Code' },
    { id: 'description', label: 'Description' },
    { id: 'availableQuantity', label: 'Available quantity' },
    { id: 'minimumQuantity', label: 'Minimum quantity' },
    { id: 'warehouse', label: 'Warehouse' },
    { id: 'area', label: 'Area' },
    { id: 'unit', label: 'Unit' }
  ];

  const inventoryRows = mockQuery.inventory.map((item, index) => ({
    id: item.id,
    nr: index + 1,
    title: item.title,
    code: item.code,
    description: item.description,
    availableQuantity: `${item.availableQuantity} ${item.unit.split(' ')[1]}`,
    minimumQuantity: `${item.minimumQuantity} ${item.unit.split(' ')[1]}`,
    warehouse: item.warehouse,
    area: item.area,
    unit: item.unit
  }));

  const handleInventoryCreate = () => {
    console.log('Create new inventory item');
  };

  const handleInventoryExport = () => {
    console.log('Export inventory');
  };

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 600, mb: 3 }}>
        Inventory
      </Typography>

      {/* Tabs */}
      <Tabs value={activeTab} onChange={handleTabChange} sx={{ mb: 3 }}>
        <Tab label="Materials" />
        <Tab label="Suppliers" />
        <Tab label="Warehouses" />
      </Tabs>

      {activeTab === 0 && (
        <DataTable
          columns={inventoryColumns}
          rows={inventoryRows}
          onCreateClick={handleInventoryCreate}
          onExportClick={handleInventoryExport}
          emptyMessage="No inventory items found"
        />
      )}

      {activeTab === 1 && (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography color="text.secondary">
            No suppliers data available
          </Typography>
        </Box>
      )}

      {activeTab === 2 && (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography color="text.secondary">
            No warehouses data available
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default InventoryPage;