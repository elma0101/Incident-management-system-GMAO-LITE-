import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import MaterialConsumption from '../MaterialConsumption';
import { MaterialRequirement, MaterialConsumption as MaterialConsumptionType } from '../../../types';
import { LanguageProvider } from '../../../contexts/LanguageContext';

// Mock the useInventory hook
jest.mock('../../../hooks/useGmaoApi', () => ({
  useInventory: jest.fn()
}));

const mockUseInventory = require('../../../hooks/useGmaoApi').useInventory;

const theme = createTheme();

const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ThemeProvider theme={theme}>
    <LanguageProvider>
      {children}
    </LanguageProvider>
  </ThemeProvider>
);

const mockInventoryData = [
  {
    id: '1',
    title: 'Oil Filter',
    code: 'OF-001',
    description: 'Standard oil filter',
    availableQuantity: 50,
    minimumQuantity: 10,
    warehouse: 'Main Warehouse',
    area: 'A1',
    type: 'Spare Parts',
    unit: 'pieces',
    cost: 15.50
  },
  {
    id: '2',
    title: 'Hydraulic Oil',
    code: 'HO-001',
    description: 'Premium hydraulic oil',
    availableQuantity: 5,
    minimumQuantity: 10,
    warehouse: 'Main Warehouse',
    area: 'B2',
    type: 'Consumables',
    unit: 'liters',
    cost: 25.00
  },
  {
    id: '3',
    title: 'Bearing',
    code: 'BR-001',
    description: 'Ball bearing',
    availableQuantity: 20,
    minimumQuantity: 5,
    warehouse: 'Secondary Warehouse',
    area: 'C1',
    type: 'Spare Parts',
    unit: 'pieces',
    cost: 45.00
  }
];

const mockRequiredMaterials: MaterialRequirement[] = [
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
    isOptional: true
  }
];

const mockConsumedMaterials: MaterialConsumptionType[] = [
  {
    id: 'consumption-1',
    workOrderId: 'wo-1',
    materialId: '1',
    materialName: 'Oil Filter',
    quantityUsed: 1,
    unit: 'pieces',
    warehouseId: 'main-warehouse',
    warehouseName: 'Main Warehouse',
    consumedAt: new Date('2025-01-01T10:00:00Z'),
    consumedBy: 'tech-1',
    cost: 15.50,
    notes: 'Used for routine maintenance'
  }
];

const defaultProps = {
  workOrderId: 'wo-1',
  requiredMaterials: mockRequiredMaterials,
  consumedMaterials: mockConsumedMaterials,
  onMaterialConsume: jest.fn(),
  onMaterialReturn: jest.fn(),
  onMaterialEdit: jest.fn(),
  onMaterialRemove: jest.fn()
};

describe('MaterialConsumption Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseInventory.mockReturnValue({
      data: mockInventoryData,
      loading: false,
      error: null
    });
  });

  it('renders without crashing', () => {
    render(
      <TestWrapper>
        <MaterialConsumption {...defaultProps} />
      </TestWrapper>
    );

    expect(screen.getByText('Material Consumption')).toBeInTheDocument();
  });

  it('displays loading state when inventory is loading', () => {
    mockUseInventory.mockReturnValue({
      data: null,
      loading: true,
      error: null
    });

    render(
      <TestWrapper>
        <MaterialConsumption {...defaultProps} />
      </TestWrapper>
    );

    expect(screen.getByText('Loading inventory data...')).toBeInTheDocument();
  });

  it('displays error state when inventory fails to load', () => {
    mockUseInventory.mockReturnValue({
      data: null,
      loading: false,
      error: new Error('Failed to load')
    });

    render(
      <TestWrapper>
        <MaterialConsumption {...defaultProps} />
      </TestWrapper>
    );

    expect(screen.getByText(/Failed to load inventory data/)).toBeInTheDocument();
  });

  it('displays required materials overview', () => {
    render(
      <TestWrapper>
        <MaterialConsumption {...defaultProps} />
      </TestWrapper>
    );

    expect(screen.getByText('Required Materials')).toBeInTheDocument();
    expect(screen.getByText(/Oil Filter: 1\/2 pieces/)).toBeInTheDocument();
    expect(screen.getByText(/Hydraulic Oil: 0\/3 liters/)).toBeInTheDocument();
  });

  it('displays consumed materials list', () => {
    render(
      <TestWrapper>
        <MaterialConsumption {...defaultProps} />
      </TestWrapper>
    );

    expect(screen.getByText('Oil Filter')).toBeInTheDocument();
    expect(screen.getByText('Main Warehouse')).toBeInTheDocument();
    expect(screen.getByText(/Quantity: 1 pieces/)).toBeInTheDocument();
    expect(screen.getByText(/Quantity: 1 pieces • Cost: €15\.50/)).toBeInTheDocument();
  });

  it('calculates and displays total cost', () => {
    render(
      <TestWrapper>
        <MaterialConsumption {...defaultProps} />
      </TestWrapper>
    );

    expect(screen.getByText('Total Material Cost: €15.50')).toBeInTheDocument();
  });

  it('opens add material dialog when Add Material button is clicked', async () => {
    const user = userEvent.setup();
    
    render(
      <TestWrapper>
        <MaterialConsumption {...defaultProps} />
      </TestWrapper>
    );

    // Find button by text content since it may have loading states
    const addButton = screen.getByText('Add Material').closest('button');
    expect(addButton).toBeInTheDocument();
    await user.click(addButton!);

    expect(screen.getByText('Add Material Consumption')).toBeInTheDocument();
  });

  it('validates form fields in add material dialog', async () => {
    const user = userEvent.setup();
    
    render(
      <TestWrapper>
        <MaterialConsumption {...defaultProps} />
      </TestWrapper>
    );

    // Open dialog
    const addButton = screen.getByRole('button', { name: /add material/i });
    await user.click(addButton);

    // Try to add without filling required fields
    const addDialogButton = screen.getByRole('button', { name: 'Add' });
    expect(addDialogButton).toBeDisabled();
  });

  it('allows warehouse selection and filters materials accordingly', async () => {
    const user = userEvent.setup();
    
    render(
      <TestWrapper>
        <MaterialConsumption {...defaultProps} />
      </TestWrapper>
    );

    // Open dialog
    const addButton = screen.getByText('Add Material').closest('button');
    await user.click(addButton!);

    // Select warehouse
    const warehouseSelect = screen.getByRole('combobox', { name: /warehouse/i });
    await user.click(warehouseSelect);
    
    const mainWarehouseOption = screen.getByRole('option', { name: 'Main Warehouse' });
    await user.click(mainWarehouseOption);

    // Check that material autocomplete is now enabled
    const materialInput = screen.getByLabelText('Material');
    expect(materialInput).not.toBeDisabled();
  });

  it('calculates cost automatically when quantity changes', async () => {
    const user = userEvent.setup();
    
    render(
      <TestWrapper>
        <MaterialConsumption {...defaultProps} />
      </TestWrapper>
    );

    // Open dialog
    const addButton = screen.getByRole('button', { name: /add material/i });
    await user.click(addButton);

    // Select warehouse
    const warehouseSelect = screen.getByRole('combobox', { name: /warehouse/i });
    await user.click(warehouseSelect);
    await user.click(screen.getByRole('option', { name: 'Main Warehouse' }));

    // Select material
    const materialInput = screen.getByLabelText('Material');
    await user.click(materialInput);
    await user.click(screen.getByText(/Oil Filter \(OF-001\)/));

    // Enter quantity
    const quantityInput = screen.getByLabelText('Quantity Used');
    await user.clear(quantityInput);
    await user.type(quantityInput, '3');

    // Check that cost is calculated (3 * 15.50 = 46.50)
    await waitFor(() => {
      const costInput = screen.getByDisplayValue('46.50');
      expect(costInput).toBeInTheDocument();
    });
  });

  it('shows low stock warning for materials below minimum quantity', async () => {
    const user = userEvent.setup();
    
    render(
      <TestWrapper>
        <MaterialConsumption {...defaultProps} />
      </TestWrapper>
    );

    // Open dialog
    const addButton = screen.getByText('Add Material').closest('button');
    await user.click(addButton!);

    // Select warehouse
    const warehouseSelect = screen.getByRole('combobox', { name: /warehouse/i });
    await user.click(warehouseSelect);
    await user.click(screen.getByRole('option', { name: 'Main Warehouse' }));

    // Click on material input to see options
    const materialInput = screen.getByLabelText('Material');
    await user.click(materialInput);

    // Check for low stock warning on Hydraulic Oil (5 available, 10 minimum)
    expect(screen.getByText('Low Stock')).toBeInTheDocument();
  });

  it('prevents consumption when insufficient inventory', async () => {
    const user = userEvent.setup();
    
    render(
      <TestWrapper>
        <MaterialConsumption {...defaultProps} />
      </TestWrapper>
    );

    // Open dialog
    const addButton = screen.getByText('Add Material').closest('button');
    await user.click(addButton!);

    // Select warehouse and material
    const warehouseSelect = screen.getByRole('combobox', { name: /warehouse/i });
    await user.click(warehouseSelect);
    await user.click(screen.getByRole('option', { name: 'Main Warehouse' }));

    const materialInput = screen.getByLabelText('Material');
    await user.click(materialInput);
    await user.click(screen.getByText(/Hydraulic Oil \(HO-001\)/));

    // Try to enter quantity more than available (5)
    const quantityInput = screen.getByLabelText('Quantity Used');
    await user.clear(quantityInput);
    await user.type(quantityInput, '10');

    // Check that Add button is disabled due to validation error
    await waitFor(() => {
      const addButton = screen.getByRole('button', { name: 'Add' });
      expect(addButton).toBeDisabled();
    });
  });

  it('calls onMaterialConsume when adding material successfully', async () => {
    const user = userEvent.setup();
    const mockOnMaterialConsume = jest.fn();
    
    // Mock the consumeMaterial function to return a consumption object
    const mockConsumeMaterial = jest.fn().mockResolvedValue({
      id: 'new-consumption-1',
      workOrderId: 'wo-1',
      materialId: '1',
      materialName: 'Oil Filter',
      quantityUsed: 2,
      unit: 'pieces',
      warehouseId: 'main-warehouse',
      warehouseName: 'Main Warehouse',
      consumedAt: new Date(),
      consumedBy: 'current_user',
      cost: 31.00,
      notes: 'Test consumption'
    });

    // Mock the useMaterialManagement hook
    jest.doMock('../../../hooks/useInventoryIntegration', () => ({
      useMaterialManagement: () => ({
        reservations: [],
        reservationsLoading: false,
        reservationsError: null,
        reserveMaterials: jest.fn(),
        consumption: [],
        consumptionLoading: false,
        consumeMaterial: mockConsumeMaterial,
        returnMaterial: jest.fn(),
        lowStockAlerts: [],
        checkMaterialAvailability: jest.fn(),
        refetchReservations: jest.fn(),
        refetchConsumption: jest.fn()
      })
    }));
    
    render(
      <TestWrapper>
        <MaterialConsumption 
          {...defaultProps} 
          onMaterialConsume={mockOnMaterialConsume}
        />
      </TestWrapper>
    );

    // Open dialog
    const addButton = screen.getByText('Add Material').closest('button');
    await user.click(addButton!);

    // Fill form
    const warehouseSelect = screen.getByRole('combobox', { name: /warehouse/i });
    await user.click(warehouseSelect);
    await user.click(screen.getByRole('option', { name: 'Main Warehouse' }));

    const materialInput = screen.getByLabelText('Material');
    await user.click(materialInput);
    await user.click(screen.getByText(/Oil Filter \(OF-001\)/));

    const quantityInput = screen.getByLabelText('Quantity Used');
    await user.clear(quantityInput);
    await user.type(quantityInput, '2');

    const notesInput = screen.getByLabelText('Notes');
    await user.type(notesInput, 'Test consumption');

    // Submit form
    const addDialogButton = screen.getByRole('button', { name: 'Add' });
    await user.click(addDialogButton);

    // Wait for async operations
    await waitFor(() => {
      expect(mockOnMaterialConsume).toHaveBeenCalled();
    });
  });

  it('allows editing existing material consumption', async () => {
    const user = userEvent.setup();
    const mockOnMaterialEdit = jest.fn();
    
    render(
      <TestWrapper>
        <MaterialConsumption 
          {...defaultProps} 
          onMaterialEdit={mockOnMaterialEdit}
        />
      </TestWrapper>
    );

    // Click edit button on existing consumption
    const editButton = screen.getByLabelText('Edit');
    await user.click(editButton);

    expect(screen.getByText('Edit Material Consumption')).toBeInTheDocument();

    // Change quantity
    const quantityInput = screen.getByLabelText('Quantity Used');
    await user.clear(quantityInput);
    await user.type(quantityInput, '3');

    // Submit changes
    const updateButton = screen.getByRole('button', { name: 'Update' });
    await user.click(updateButton);

    // Verify callback was called
    expect(mockOnMaterialEdit).toHaveBeenCalledWith(
      'consumption-1',
      expect.objectContaining({
        quantityUsed: 3,
        cost: 46.50 // 3 * 15.50
      })
    );
  });

  it('calls onMaterialRemove when remove button is clicked', async () => {
    const user = userEvent.setup();
    const mockOnMaterialRemove = jest.fn();
    
    render(
      <TestWrapper>
        <MaterialConsumption 
          {...defaultProps} 
          onMaterialRemove={mockOnMaterialRemove}
        />
      </TestWrapper>
    );

    // Click remove button
    const removeButton = screen.getByLabelText('Remove');
    await user.click(removeButton);

    expect(mockOnMaterialRemove).toHaveBeenCalledWith('consumption-1');
  });

  it('disables controls when in read-only mode', () => {
    render(
      <TestWrapper>
        <MaterialConsumption {...defaultProps} readOnly={true} />
      </TestWrapper>
    );

    // Add button should not be present
    expect(screen.queryByText('Add Material')).not.toBeInTheDocument();
    
    // Edit and remove buttons should not be present
    expect(screen.queryByLabelText('Edit')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Remove')).not.toBeInTheDocument();
  });

  it('shows correct fulfillment status for required materials', () => {
    const consumedMaterials: MaterialConsumptionType[] = [
      {
        id: 'consumption-1',
        workOrderId: 'wo-1',
        materialId: '1',
        materialName: 'Oil Filter',
        quantityUsed: 2, // Exactly required amount
        unit: 'pieces',
        warehouseId: 'main-warehouse',
        warehouseName: 'Main Warehouse',
        consumedAt: new Date(),
        consumedBy: 'tech-1',
        cost: 31.00
      },
      {
        id: 'consumption-2',
        workOrderId: 'wo-1',
        materialId: '2',
        materialName: 'Hydraulic Oil',
        quantityUsed: 5, // More than required (over-consumed)
        unit: 'liters',
        warehouseId: 'main-warehouse',
        warehouseName: 'Main Warehouse',
        consumedAt: new Date(),
        consumedBy: 'tech-1',
        cost: 125.00
      }
    ];

    render(
      <TestWrapper>
        <MaterialConsumption 
          {...defaultProps} 
          consumedMaterials={consumedMaterials}
        />
      </TestWrapper>
    );

    // Oil Filter should show as fulfilled (green)
    const oilFilterChip = screen.getByText(/Oil Filter: 2\/2 pieces/);
    expect(oilFilterChip).toBeInTheDocument();

    // Hydraulic Oil should show as over-consumed (warning)
    const hydraulicOilChip = screen.getByText(/Hydraulic Oil: 5\/3 liters/);
    expect(hydraulicOilChip).toBeInTheDocument();
  });

  it('handles empty consumed materials list', () => {
    render(
      <TestWrapper>
        <MaterialConsumption 
          {...defaultProps} 
          consumedMaterials={[]}
        />
      </TestWrapper>
    );

    expect(screen.getByText('No materials consumed yet')).toBeInTheDocument();
    expect(screen.getByText('Total Material Cost: €0.00')).toBeInTheDocument();
  });

  it('handles material consumption errors gracefully', async () => {
    const user = userEvent.setup();
    const mockConsumeMaterial = jest.fn().mockRejectedValue(new Error('Inventory service unavailable'));
    
    // Mock the hook to return error state
    jest.doMock('../../../hooks/useInventoryIntegration', () => ({
      useMaterialManagement: () => ({
        reservations: [],
        reservationsLoading: false,
        reservationsError: null,
        reserveMaterials: jest.fn(),
        consumption: [],
        consumptionLoading: false,
        consumeMaterial: mockConsumeMaterial,
        returnMaterial: jest.fn(),
        lowStockAlerts: [],
        checkMaterialAvailability: jest.fn(),
        refetchReservations: jest.fn(),
        refetchConsumption: jest.fn()
      })
    }));

    render(
      <TestWrapper>
        <MaterialConsumption {...defaultProps} />
      </TestWrapper>
    );

    // Open dialog and fill form
    const addButton = screen.getByText('Add Material').closest('button');
    await user.click(addButton!);

    const warehouseSelect = screen.getByRole('combobox', { name: /warehouse/i });
    await user.click(warehouseSelect);
    await user.click(screen.getByRole('option', { name: 'Main Warehouse' }));

    const materialInput = screen.getByLabelText('Material');
    await user.click(materialInput);
    await user.click(screen.getByText(/Oil Filter \(OF-001\)/));

    const quantityInput = screen.getByLabelText('Quantity Used');
    await user.clear(quantityInput);
    await user.type(quantityInput, '1');

    // Try to submit
    const addDialogButton = screen.getByRole('button', { name: 'Add' });
    await user.click(addDialogButton);

    // Should show error message
    await waitFor(() => {
      expect(screen.getByText('Inventory service unavailable')).toBeInTheDocument();
    });
  });

  it('shows material reservations when available', () => {
    const mockReservations = [
      {
        id: 'res-1',
        workOrderId: 'wo-1',
        materialId: '1',
        materialName: 'Oil Filter',
        quantity: 2,
        unit: 'pieces',
        warehouseId: 'main-warehouse',
        status: 'active' as const,
        reservedAt: new Date(),
        reservedBy: 'manager-1'
      }
    ];

    // Mock the hook to return reservations
    jest.doMock('../../../hooks/useInventoryIntegration', () => ({
      useMaterialManagement: () => ({
        reservations: mockReservations,
        reservationsLoading: false,
        reservationsError: null,
        reserveMaterials: jest.fn(),
        consumption: [],
        consumptionLoading: false,
        consumeMaterial: jest.fn(),
        returnMaterial: jest.fn(),
        lowStockAlerts: [],
        checkMaterialAvailability: jest.fn(),
        refetchReservations: jest.fn(),
        refetchConsumption: jest.fn()
      })
    }));

    render(
      <TestWrapper>
        <MaterialConsumption {...defaultProps} enableReservations={true} />
      </TestWrapper>
    );

    expect(screen.getByText('Material Reservations')).toBeInTheDocument();
    expect(screen.getByText(/Oil Filter: 2 pieces \(active\)/)).toBeInTheDocument();
  });

  it('handles material return functionality', async () => {
    const user = userEvent.setup();
    const mockOnMaterialReturn = jest.fn();
    const mockReturnMaterial = jest.fn().mockResolvedValue({});

    // Mock the hook
    jest.doMock('../../../hooks/useInventoryIntegration', () => ({
      useMaterialManagement: () => ({
        reservations: [],
        reservationsLoading: false,
        reservationsError: null,
        reserveMaterials: jest.fn(),
        consumption: [],
        consumptionLoading: false,
        consumeMaterial: jest.fn(),
        returnMaterial: mockReturnMaterial,
        lowStockAlerts: [],
        checkMaterialAvailability: jest.fn(),
        refetchReservations: jest.fn(),
        refetchConsumption: jest.fn()
      })
    }));

    render(
      <TestWrapper>
        <MaterialConsumption 
          {...defaultProps} 
          onMaterialReturn={mockOnMaterialReturn}
          enableReturns={true}
        />
      </TestWrapper>
    );

    // Click return button
    const returnButton = screen.getByLabelText('Return Material');
    await user.click(returnButton);

    // Should open return dialog
    expect(screen.getByText('Return Material')).toBeInTheDocument();
  });

  it('validates form fields correctly', async () => {
    const user = userEvent.setup();
    
    render(
      <TestWrapper>
        <MaterialConsumption {...defaultProps} />
      </TestWrapper>
    );

    // Open dialog
    const addButton = screen.getByText('Add Material').closest('button');
    await user.click(addButton!);

    // Try to submit without filling required fields
    const addDialogButton = screen.getByRole('button', { name: 'Add' });
    expect(addDialogButton).toBeDisabled();

    // Fill warehouse but not material
    const warehouseSelect = screen.getByRole('combobox', { name: /warehouse/i });
    await user.click(warehouseSelect);
    await user.click(screen.getByRole('option', { name: 'Main Warehouse' }));

    // Button should still be disabled
    expect(addDialogButton).toBeDisabled();

    // Fill material but set quantity to 0
    const materialInput = screen.getByLabelText('Material');
    await user.click(materialInput);
    await user.click(screen.getByText(/Oil Filter \(OF-001\)/));

    const quantityInput = screen.getByLabelText('Quantity Used');
    await user.clear(quantityInput);
    await user.type(quantityInput, '0');

    // Button should still be disabled
    expect(addDialogButton).toBeDisabled();

    // Set valid quantity
    await user.clear(quantityInput);
    await user.type(quantityInput, '1');

    // Now button should be enabled
    expect(addDialogButton).not.toBeDisabled();
  });
});