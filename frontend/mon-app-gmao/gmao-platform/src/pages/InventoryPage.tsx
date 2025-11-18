import React, { useState } from 'react';
import { Box, Typography, Tabs, Tab, Chip } from '@mui/material';
import DataTable from '../components/common/DataTable';
import { mockQuery } from '../gmaoMockData';
import { useLanguage } from '../contexts/LanguageContext';

const InventoryPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);
  const { t } = useLanguage();

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const inventoryColumns = [
    { id: 'nr', label: t('inventory.nr') },
    { id: 'title', label: t('inventory.title') },
    { id: 'code', label: t('inventory.code') },
    { id: 'description', label: t('inventory.description') },
    { id: 'availableQuantity', label: t('inventory.availableQuantity') },
    { id: 'minimumQuantity', label: t('inventory.minimumQuantity') },
    { id: 'warehouse', label: t('inventory.warehouse') },
    { id: 'area', label: t('inventory.area') },
    { id: 'unit', label: t('inventory.unit') }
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
        {t('inventory.title')}
      </Typography>

      {/* Tabs */}
      <Tabs value={activeTab} onChange={handleTabChange} sx={{ mb: 3 }}>
        <Tab label={t('inventory.materials')} />
        <Tab label={t('inventory.suppliers')} />
        <Tab label={t('inventory.warehouses')} />
      </Tabs>

      {activeTab === 0 && (
        <DataTable
          columns={inventoryColumns}
          rows={inventoryRows}
          onCreateClick={handleInventoryCreate}
          onExportClick={handleInventoryExport}
          emptyMessage={t('inventory.noItems')}
        />
      )}

      {activeTab === 1 && (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography color="text.secondary">
            {t('inventory.noSuppliers')}
          </Typography>
        </Box>
      )}

      {activeTab === 2 && (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography color="text.secondary">
            {t('inventory.noWarehouses')}
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default InventoryPage;