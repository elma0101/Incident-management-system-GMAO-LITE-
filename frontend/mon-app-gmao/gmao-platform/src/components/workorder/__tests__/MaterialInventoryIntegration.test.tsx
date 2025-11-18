import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import MaterialConsumption from '../MaterialConsumption';
import { LanguageProvider } from '../../../contexts/LanguageContext';
import { MaterialRequirement, MaterialConsumption as MaterialConsumptionType } from '../../../types';

// Mock the inventory integration hooks
jest.mock('../../../hooks/useGmaoApi', () => ({
  useInventory: jest.fn()
}));

jest.mock('../../../hooks/useInventoryIntegration', () => ({
  useMaterialManagement: jest.fn()
}));

const mockUseInventory = require('../../../hooks/useGmaoApi').useInventory;
const mockUseMaterialManagement = require('../../../hooks/useInventoryIntegration').useMaterialManagement;

const theme = createTheme();

const mockInventoryData = [
  {
    id: '1',
    title: 'Spare Part A',
    code: 'SPA-001',
    description: 'High quality spare part',
    availableQuantity: 50,
    minimumQuantity: 10,
    warehouse: 'Main Warehouse',
    area: 'Rack A1',
    type: 'Spare Parts',
    unit: 'pieces',
    cost: 25.50
  },
  {
    id: '2',
    title: 'Lubricant Oil',
    code: 'LUB-002',
    description: 'Premium lubricant oil',
    availableQuantity: 5,
    minimumQuantity: 20,
    warehouse: 'Main Warehouse',
    area: 'Tank B2',
    type: 'Consumables',
    unit: 'liters',
    cost: 15.75
  }
];

const mockRequiredMaterials: MaterialRequirement[] = [
  {
    materialId: '1',
    materialName: 'Spare Part A',
    requiredQuantity: 2,
    unit: 'pieces',
    isOptional: false
  },
  {
    materialId: '2',
    materialName: 'Lubricant Oil',
    requiredQuantity: 1,
    unit: 'liters',
    isOptional: true
  }
];

const mockConsumedMaterials: MaterialConsumptionType[] = [
  {
    id: 'consumption-1',
    workOrderId: 'wo-123',
    materialId: '1',
    materialName: 'Spare Part A',
    quantityUsed: 1,
    unit: 'pieces',
    warehouseId: 'main-warehouse',
    warehouseName: 'Main Warehouse',
    consumedAt: new Date('2025-01-29T10:00:00Z'),
    consumedBy: 'technician-1',
    cost: 25.50,
    notes: 'Used for motor repair'
  }
];

const mockReservations = [
  {
    id: 'res-1',
    materialId: '1',
    materialName: 'Spare Part A',
    quantity: 2,
    unit: 'pieces',
    warehouseId: 'main-warehouse',
    warehouseName: 'Main Warehouse',
    workOrderId: 'wo-123',
    reservedBy: 'manager-1',
    reservedAt: new Date('2025-01-29T09:00:00Z'),
    expiresAt: new Date('2025-01-30T09:00:00Z'),
    status: 'active' as const
  }
];

const mockLowStockAlerts = [
  {
    id: '2',
    title: 'Lubricant Oil',
    code: 'LUB-002',
    description: 'Premium lubricant oil',
    availableQuantity: 5,
    reservedQuantity: 0,
    minimumQuantity: 20,
    warehouse: 'Main Warehouse',
    warehouseId: 'main-warehouse',
    area: 'Tank B2',
    type: 'Consumables',
    unit: 'liters',
    cost: 15.75,
    lastUpdated: new Date(),
    isActive: true
  }
];

const defaultProps = {
  workOrderId: 'wo-123',
  requiredMaterials: mockRequiredMaterials,
  consumedMaterials: mockConsumedMaterials,
  onMaterialConsume: jest.fn(),
  onMaterialReturn: jest.fn(),
  onMaterialEdit: jest.fn(),
  onMaterialRemove: jest.fn(),
  enableReservations: true,
  enableReturns: true
};

const renderComponent = (props = {}) => {
  return render(
    <ThemeProvider theme={theme}>
      <LanguageProvider>
        <MaterialConsumption {...defaultProps} {...props} />
      </LanguageProvider>
    </ThemeProvider>
  );
};

describe('MaterialConsumption - Inventory Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    mockUseInventory.mockReturnValue({
      data: mockInventoryData,
      loading: false,
      error: null
    });

    mockUseMaterialManagement.mockReturnValue({
      reservations: mockReservations,
      reservationsLoading: false,
      reservationsError: null,
      reserveMaterials: jest.fn().mockResolvedValue(mockReservations),
      consumption: [],
      consumptionLoading: false,
      consumeMaterial: jest.fn().mockResolvedValue(mockConsumedMaterials[0]),
      returnMaterial: jest.fn().mockResolvedValue({}),
      lowStockAlerts: mockLowStockAlerts,
      checkMaterialAvailability: jest.fn().mockResolvedValue({
        materialId: '1',
        warehouseId: 'main-warehouse',
        available: true,
        currentQuantity: 50,
        reservedQuantity: 2,
        availableQuantity: 48,
        minimumQuantity: 10,
        unit: 'pieces',
        lastChecked: new Date()
      }),
      refetchReservations: jest.fn(),
      refetchConsumption: jest.fn()
    });
  });

  it('displays material reservations when enabled', () => {
    renderComponent();
    
    expect(screen.getByText('Material Reservations')).toBeInTheDocument();
    expect(screen.getByText(/Spare Part A: 2 pieces \(active\)/)).toBeInTheDocument();
  });

  it('shows low stock alerts', () => {
    renderComponent();
    
    expect(screen.getByText('Low Stock Alert')).toBeInTheDocument();
    expect(screen.getByText('1 materials are below minimum stock levels')).toBeInTheDocument();
  });

  it('displays reserve materials button when reservations are enabled', () => {
    renderComponent();
    
    expect(screen.getByText('Reserve Materials')).toBeInTheDocument();
  });

  it('opens reservation dialog when reserve materials button is clicked', async () => {
    renderComponent();
    
    fireEvent.click(screen.getByText('Reserve Materials'));
    
    await waitFor(() => {
      expect(screen.getByText('Reserve Required Materials')).toBeInTheDocument();
      expect(screen.getByText('Reserve all required materials for this work order to ensure availability.')).toBeInTheDocument();
    });
  });

  it('shows return material button for consumed materials when returns are enabled', () => {
    renderComponent();
    
    const returnButton = screen.getByLabelText('Return Material');
    expect(returnButton).toBeInTheDocument();
  });

  it('opens return dialog when return button is clicked', async () => {
    renderComponent();
    
    fireEvent.click(screen.getByLabelText('Return Material'));
    
    await waitFor(() => {
      expect(screen.getByText('Return Material')).toBeInTheDocument();
      expect(screen.getByText('Return unused Spare Part A to inventory.')).toBeInTheDocument();
    });
  });

  it('validates material availability during consumption', async () => {
    const mockConsumeMaterial = jest.fn().mockRejectedValue(new Error('Insufficient material available'));
    
    mockUseMaterialManagement.mockReturnValue({
      ...mockUseMaterialManagement(),
      consumeMaterial: mockConsumeMaterial
    });

    renderComponent();
    
    fireEvent.click(screen.getByText('Add Material'));
    
    await waitFor(() => {
      expect(screen.getByText('Add Material Consumption')).toBeInTheDocument();
    });
  });

  it('handles reservation errors gracefully', async () => {
    const mockReserveMaterials = jest.fn().mockRejectedValue(new Error('Reservation failed'));
    
    mockUseMaterialManagement.mockReturnValue({
      ...mockUseMaterialManagement(),
      reserveMaterials: mockReserveMaterials,
      reservationsError: 'Reservation failed'
    });

    renderComponent();
    
    fireEvent.click(screen.getByText('Reserve Materials'));
    
    await waitFor(() => {
      expect(screen.getByText('Reservation failed')).toBeInTheDocument();
    });
  });

  it('disables reservation button when loading', () => {
    mockUseMaterialManagement.mockReturnValue({
      ...mockUseMaterialManagement(),
      reservationsLoading: true
    });

    renderComponent();
    
    const reserveButton = screen.getByText('Reserve Materials');
    expect(reserveButton.closest('button')).toBeDisabled();
  });

  it('shows refresh button for real-time updates', () => {
    renderComponent();
    
    const refreshButton = screen.getByTestId('RefreshIcon');
    expect(refreshButton).toBeInTheDocument();
  });

  it('calls refetch functions when refresh button is clicked', () => {
    const mockRefetchReservations = jest.fn();
    const mockRefetchConsumption = jest.fn();
    
    mockUseMaterialManagement.mockReturnValue({
      ...mockUseMaterialManagement(),
      refetchReservations: mockRefetchReservations,
      refetchConsumption: mockRefetchConsumption
    });

    renderComponent();
    
    const refreshButton = screen.getByTestId('RefreshIcon').closest('button');
    fireEvent.click(refreshButton!);
    
    expect(mockRefetchReservations).toHaveBeenCalled();
    expect(mockRefetchConsumption).toHaveBeenCalled();
  });

  it('handles return material functionality', async () => {
    const mockReturnMaterial = jest.fn().mockResolvedValue({});
    
    mockUseMaterialManagement.mockReturnValue({
      ...mockUseMaterialManagement(),
      returnMaterial: mockReturnMaterial
    });

    renderComponent();
    
    // Open return dialog
    fireEvent.click(screen.getByLabelText('Return Material'));
    
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('Return unused Spare Part A to inventory.')).toBeInTheDocument();
    });

    // Set return quantity
    const quantityInput = screen.getByLabelText('Return Quantity');
    fireEvent.change(quantityInput, { target: { value: '0.5' } });

    // Set return reason
    const reasonInput = screen.getByLabelText('Return Reason');
    fireEvent.change(reasonInput, { target: { value: 'Excess material' } });

    // Submit return
    fireEvent.click(screen.getByRole('button', { name: 'Return Material' }));

    await waitFor(() => {
      expect(mockReturnMaterial).toHaveBeenCalledWith(
        '1',
        0.5,
        'main-warehouse',
        'current_user',
        'Excess material',
        'good'
      );
    });
  });

  it('validates return quantity limits', async () => {
    renderComponent();
    
    // Open return dialog
    fireEvent.click(screen.getByLabelText('Return Material'));
    
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('Return unused Spare Part A to inventory.')).toBeInTheDocument();
    });

    const quantityInput = screen.getByLabelText('Return Quantity');
    
    // Try to set quantity higher than consumed
    fireEvent.change(quantityInput, { target: { value: '5' } });
    
    // Should be clamped to maximum consumed quantity
    expect(quantityInput).toHaveValue(1); // Maximum consumed quantity
  });

  it('shows reservation status in availability check', async () => {
    renderComponent();
    
    fireEvent.click(screen.getByText('Add Material'));
    
    await waitFor(() => {
      expect(screen.getByText('Add Material Consumption')).toBeInTheDocument();
    });

    // Select warehouse first
    const warehouseSelect = screen.getByLabelText('Warehouse');
    fireEvent.mouseDown(warehouseSelect);
    fireEvent.click(screen.getAllByText('Main Warehouse')[1]); // Select the dropdown option

    // Select material
    const materialInput = screen.getByLabelText('Material');
    fireEvent.change(materialInput, { target: { value: 'Spare Part A' } });
    
    await waitFor(() => {
      expect(screen.getByText(/Reserved for this work order/)).toBeInTheDocument();
    });
  });
});