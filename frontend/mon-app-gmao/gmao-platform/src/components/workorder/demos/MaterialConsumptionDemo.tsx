import React, { useState } from 'react';
import { Box, Typography, Paper, Divider, Button, Alert } from '@mui/material';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import MaterialConsumption from '../MaterialConsumption';
import { MaterialRequirement, MaterialConsumption as MaterialConsumptionType } from '../../../types';
import { LanguageProvider } from '../../../contexts/LanguageContext';

// Mock the useInventory hook for demo
jest.mock('../../../hooks/useGmaoApi', () => ({
  useInventory: () => ({
    data: [
      {
        id: '1',
        title: 'Oil Filter',
        code: 'OF-001',
        description: 'Standard oil filter for hydraulic systems',
        availableQuantity: 50,
        minimumQuantity: 10,
        warehouse: 'Main Warehouse',
        area: 'A1-Shelf-3',
        type: 'Spare Parts',
        unit: 'pieces',
        cost: 15.50
      },
      {
        id: '2',
        title: 'Hydraulic Oil',
        code: 'HO-001',
        description: 'Premium hydraulic oil ISO 46',
        availableQuantity: 5,
        minimumQuantity: 10,
        warehouse: 'Main Warehouse',
        area: 'B2-Tank-1',
        type: 'Consumables',
        unit: 'liters',
        cost: 25.00
      },
      {
        id: '3',
        title: 'Ball Bearing',
        code: 'BR-001',
        description: 'Deep groove ball bearing 6205',
        availableQuantity: 20,
        minimumQuantity: 5,
        warehouse: 'Secondary Warehouse',
        area: 'C1-Drawer-2',
        type: 'Spare Parts',
        unit: 'pieces',
        cost: 45.00
      },
      {
        id: '4',
        title: 'Grease',
        code: 'GR-001',
        description: 'Multi-purpose lithium grease',
        availableQuantity: 15,
        minimumQuantity: 8,
        warehouse: 'Main Warehouse',
        area: 'A2-Shelf-1',
        type: 'Consumables',
        unit: 'tubes',
        cost: 8.75
      },
      {
        id: '5',
        title: 'V-Belt',
        code: 'VB-001',
        description: 'V-belt A50',
        availableQuantity: 3,
        minimumQuantity: 5,
        warehouse: 'Secondary Warehouse',
        area: 'D1-Rack-1',
        type: 'Spare Parts',
        unit: 'pieces',
        cost: 22.30
      }
    ],
    loading: false,
    error: null
  })
}));

const theme = createTheme();

const MaterialConsumptionDemo: React.FC = () => {
  const [requiredMaterials] = useState<MaterialRequirement[]>([
    {
      materialId: '1',
      materialName: 'Oil Filter',
      requiredQuantity: 2,
      unit: 'pieces',
      isOptional: false
    },
    {
      materialId: '2',
      materialName: 'Hydraulic Oil',
      requiredQuantity: 3,
      unit: 'liters',
      isOptional: false
    },
    {
      materialId: '4',
      materialName: 'Grease',
      requiredQuantity: 1,
      unit: 'tubes',
      isOptional: true
    }
  ]);

  const [consumedMaterials, setConsumedMaterials] = useState<MaterialConsumptionType[]>([
    {
      id: 'consumption-1',
      workOrderId: 'demo-wo-1',
      materialId: '1',
      materialName: 'Oil Filter',
      quantityUsed: 1,
      unit: 'pieces',
      warehouseId: 'main-warehouse',
      warehouseName: 'Main Warehouse',
      consumedAt: new Date('2025-01-29T09:30:00Z'),
      consumedBy: 'John Smith',
      cost: 15.50,
      notes: 'Replaced during routine maintenance'
    },
    {
      id: 'consumption-2',
      workOrderId: 'demo-wo-1',
      materialId: '4',
      materialName: 'Grease',
      quantityUsed: 2,
      unit: 'tubes',
      warehouseId: 'main-warehouse',
      warehouseName: 'Main Warehouse',
      consumedAt: new Date('2025-01-29T10:15:00Z'),
      consumedBy: 'John Smith',
      cost: 17.50,
      notes: 'Applied to all bearing points'
    }
  ]);

  const [demoMode, setDemoMode] = useState<'normal' | 'readonly'>('normal');
  const [notifications, setNotifications] = useState<string[]>([]);

  const addNotification = (message: string) => {
    setNotifications(prev => [...prev, message]);
    setTimeout(() => {
      setNotifications(prev => prev.slice(1));
    }, 5000);
  };

  const handleMaterialConsume = (consumption: MaterialConsumptionType) => {
    setConsumedMaterials(prev => [...prev, consumption]);
    addNotification(`Added ${consumption.quantityUsed} ${consumption.unit} of ${consumption.materialName}`);
  };

  const handleMaterialReturn = (consumptionId: string, quantity: number) => {
    const consumption = consumedMaterials.find(c => c.id === consumptionId);
    if (consumption) {
      addNotification(`Returned ${quantity} ${consumption.unit} of ${consumption.materialName}`);
    }
  };

  const handleMaterialEdit = (consumptionId: string, updates: Partial<MaterialConsumptionType>) => {
    setConsumedMaterials(prev => 
      prev.map(consumption => 
        consumption.id === consumptionId 
          ? { ...consumption, ...updates }
          : consumption
      )
    );
    addNotification(`Updated material consumption`);
  };

  const handleMaterialRemove = (consumptionId: string) => {
    const consumption = consumedMaterials.find(c => c.id === consumptionId);
    setConsumedMaterials(prev => prev.filter(c => c.id !== consumptionId));
    if (consumption) {
      addNotification(`Removed ${consumption.materialName} consumption`);
    }
  };

  const resetDemo = () => {
    setConsumedMaterials([
      {
        id: 'consumption-1',
        workOrderId: 'demo-wo-1',
        materialId: '1',
        materialName: 'Oil Filter',
        quantityUsed: 1,
        unit: 'pieces',
        warehouseId: 'main-warehouse',
        warehouseName: 'Main Warehouse',
        consumedAt: new Date('2025-01-29T09:30:00Z'),
        consumedBy: 'John Smith',
        cost: 15.50,
        notes: 'Replaced during routine maintenance'
      }
    ]);
    setNotifications([]);
    addNotification('Demo reset to initial state');
  };

  return (
    <ThemeProvider theme={theme}>
      <LanguageProvider>
        <Box sx={{ p: 3, maxWidth: 1200, mx: 'auto' }}>
          <Typography variant="h4" gutterBottom>
            Material Consumption Component Demo
          </Typography>
          
          <Typography variant="body1" color="text.secondary" paragraph>
            This demo showcases the MaterialConsumption component functionality including:
            material selection with inventory integration, quantity validation, warehouse selection,
            cost calculation, and material consumption tracking.
          </Typography>

          {/* Demo Controls */}
          <Paper sx={{ p: 2, mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Demo Controls
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Button
                variant={demoMode === 'normal' ? 'contained' : 'outlined'}
                onClick={() => setDemoMode('normal')}
              >
                Normal Mode
              </Button>
              <Button
                variant={demoMode === 'readonly' ? 'contained' : 'outlined'}
                onClick={() => setDemoMode('readonly')}
              >
                Read-Only Mode
              </Button>
              <Button
                variant="outlined"
                onClick={resetDemo}
              >
                Reset Demo
              </Button>
            </Box>
          </Paper>

          {/* Notifications */}
          {notifications.map((notification, index) => (
            <Alert key={index} severity="info" sx={{ mb: 1 }}>
              {notification}
            </Alert>
          ))}

          {/* Demo Scenario Info */}
          <Paper sx={{ p: 2, mb: 3, bgcolor: 'grey.50' }}>
            <Typography variant="h6" gutterBottom>
              Demo Scenario: Hydraulic Pump Maintenance
            </Typography>
            <Typography variant="body2" paragraph>
              Work Order: WO-2025-001 - Scheduled maintenance on Hydraulic Pump HP-001
            </Typography>
            <Typography variant="body2">
              <strong>Required Materials:</strong>
            </Typography>
            <ul>
              <li>Oil Filter: 2 pieces (Required)</li>
              <li>Hydraulic Oil: 3 liters (Required)</li>
              <li>Grease: 1 tube (Optional)</li>
            </ul>
            <Typography variant="body2" sx={{ mt: 1 }}>
              <strong>Available Inventory:</strong> Main Warehouse and Secondary Warehouse with various materials.
              Some materials show low stock warnings (Hydraulic Oil: 5/10, V-Belt: 3/5).
            </Typography>
          </Paper>

          <Divider sx={{ my: 3 }} />

          {/* Material Consumption Component */}
          <MaterialConsumption
            workOrderId="demo-wo-1"
            requiredMaterials={requiredMaterials}
            consumedMaterials={consumedMaterials}
            onMaterialConsume={handleMaterialConsume}
            onMaterialReturn={handleMaterialReturn}
            onMaterialEdit={handleMaterialEdit}
            onMaterialRemove={handleMaterialRemove}
            readOnly={demoMode === 'readonly'}
          />

          {/* Demo Features */}
          <Paper sx={{ p: 2, mt: 3 }}>
            <Typography variant="h6" gutterBottom>
              Features Demonstrated
            </Typography>
            <Box component="ul" sx={{ pl: 2 }}>
              <li>
                <strong>Warehouse Selection:</strong> Choose from available warehouses to filter materials
              </li>
              <li>
                <strong>Material Search:</strong> Autocomplete with material codes and availability info
              </li>
              <li>
                <strong>Inventory Validation:</strong> Prevents over-consumption and shows low stock warnings
              </li>
              <li>
                <strong>Cost Calculation:</strong> Automatic cost calculation based on quantity and unit price
              </li>
              <li>
                <strong>Required Materials Tracking:</strong> Visual indicators for fulfillment status
              </li>
              <li>
                <strong>Material Management:</strong> Edit quantities, add notes, and remove consumptions
              </li>
              <li>
                <strong>Total Cost Summary:</strong> Real-time calculation of total material costs
              </li>
              <li>
                <strong>Read-Only Mode:</strong> Disable editing for completed work orders
              </li>
            </Box>
          </Paper>

          {/* Test Instructions */}
          <Paper sx={{ p: 2, mt: 3, bgcolor: 'info.light', color: 'info.contrastText' }}>
            <Typography variant="h6" gutterBottom>
              Try These Actions
            </Typography>
            <Box component="ol" sx={{ pl: 2 }}>
              <li>Click "Add Material" to open the consumption dialog</li>
              <li>Select "Main Warehouse" and choose "Hydraulic Oil" (notice low stock warning)</li>
              <li>Try entering 10 liters (should show insufficient inventory error)</li>
              <li>Enter 2 liters and add notes, then submit</li>
              <li>Edit an existing consumption by clicking the edit icon</li>
              <li>Switch to Read-Only mode to see the disabled state</li>
              <li>Observe how the required materials chips change color based on fulfillment</li>
            </Box>
          </Paper>
        </Box>
      </LanguageProvider>
    </ThemeProvider>
  );
};

export default MaterialConsumptionDemo;