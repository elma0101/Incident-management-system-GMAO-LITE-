import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import EquipmentModal from '../EquipmentModal';
import { LanguageProvider } from '../../../contexts/LanguageContext';
import { 
  EquipmentStatus, 
  EquipmentCriticality, 
  Priority, 
  MaintenanceIntervalUnit,
  MaintenanceType,
  MachineProps 
} from '../../../types';

// Mock the hooks
jest.mock('../../../hooks/useGmaoApi', () => ({
  useLocationsTree: () => ({
    data: [
      {
        code: 'SITE1',
        nom: 'Site 1',
        children: [
          {
            code: 'BUILDING1',
            nom: 'Building 1',
            children: [
              {
                code: 'FLOOR1',
                nom: 'Floor 1',
                children: []
              }
            ]
          }
        ]
      }
    ]
  })
}));

// Mock the validation service
jest.mock('../../../services/equipmentValidation', () => ({
  equipmentValidationService: {
    validateEquipmentForm: jest.fn().mockResolvedValue({
      isValid: true,
      errors: {},
      warnings: {},
      fieldValidation: {}
    })
  }
}));

const theme = createTheme();

const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ThemeProvider theme={theme}>
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <LanguageProvider>
        {children}
      </LanguageProvider>
    </LocalizationProvider>
  </ThemeProvider>
);

const mockEquipment: MachineProps = {
  id: 'test-equipment-1',
  name: 'Test Equipment',
  code: 'TEST-001',
  type: 'Pump',
  location: 'FLOOR1',
  status: EquipmentStatus.OPERATIONAL,
  priority: Priority.STANDARD,
  manufacturer: 'Test Manufacturer',
  model: 'Model X',
  serialNumber: 'SN123456',
  downtime: 0,
  maintenanceTasks: 0,
  criticality: EquipmentCriticality.MEDIUM,
  maintenanceInterval: 30,
  maintenanceIntervalUnit: MaintenanceIntervalUnit.DAYS,
  maintenanceType: MaintenanceType.CALENDAR,
  description: 'Test equipment description',
  images: [],
  documents: [],
  anomaliesPossibles: ['Test anomaly'],
  costCenter: 'CC001',
  assetValue: 10000,
  notes: 'Test notes'
};

describe('EquipmentModal', () => {
  const mockOnClose = jest.fn();
  const mockOnSave = jest.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders create mode correctly', () => {
    render(
      <TestWrapper>
        <EquipmentModal
          open={true}
          onClose={mockOnClose}
          mode="create"
          onSave={mockOnSave}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Create Equipment')).toBeInTheDocument();
    expect(screen.getByLabelText(/Equipment Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Equipment Code/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Equipment Type/i)).toBeInTheDocument();
  });

  it('renders edit mode with equipment data', () => {
    render(
      <TestWrapper>
        <EquipmentModal
          open={true}
          onClose={mockOnClose}
          equipment={mockEquipment}
          mode="edit"
          onSave={mockOnSave}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Edit Equipment')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Test Equipment')).toBeInTheDocument();
    expect(screen.getByDisplayValue('TEST-001')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Pump')).toBeInTheDocument();
  });

  it('renders view mode as read-only', () => {
    render(
      <TestWrapper>
        <EquipmentModal
          open={true}
          onClose={mockOnClose}
          equipment={mockEquipment}
          mode="view"
          onSave={mockOnSave}
        />
      </TestWrapper>
    );

    expect(screen.getByText('View Equipment')).toBeInTheDocument();
    
    // Check that form fields are disabled
    const nameField = screen.getByDisplayValue('Test Equipment');
    expect(nameField).toBeDisabled();
    
    // Save button should not be present in view mode
    expect(screen.queryByText('Save')).not.toBeInTheDocument();
  });

  it('handles form field changes', async () => {
    render(
      <TestWrapper>
        <EquipmentModal
          open={true}
          onClose={mockOnClose}
          mode="create"
          onSave={mockOnSave}
        />
      </TestWrapper>
    );

    const nameField = screen.getByLabelText(/Equipment Name/i);
    fireEvent.change(nameField, { target: { value: 'New Equipment Name' } });
    
    expect(nameField).toHaveValue('New Equipment Name');
  });

  it('navigates between tabs', () => {
    render(
      <TestWrapper>
        <EquipmentModal
          open={true}
          onClose={mockOnClose}
          mode="create"
          onSave={mockOnSave}
        />
      </TestWrapper>
    );

    // Click on Technical Specs tab
    const techSpecsTab = screen.getByText('Technical Specs');
    fireEvent.click(techSpecsTab);
    
    expect(screen.getByLabelText(/Manufacturer/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Model/i)).toBeInTheDocument();
  });

  it('handles location selection', async () => {
    render(
      <TestWrapper>
        <EquipmentModal
          open={true}
          onClose={mockOnClose}
          mode="create"
          onSave={mockOnSave}
        />
      </TestWrapper>
    );

    // Click on location field to open selector
    const locationField = screen.getByLabelText(/Selected Location/i);
    fireEvent.click(locationField);
    
    // Wait for location selector dialog to open
    await waitFor(() => {
      expect(screen.getByText('Select Location')).toBeInTheDocument();
    });
  });

  it('handles anomaly management', async () => {
    render(
      <TestWrapper>
        <EquipmentModal
          open={true}
          onClose={mockOnClose}
          mode="create"
          onSave={mockOnSave}
        />
      </TestWrapper>
    );

    // Navigate to maintenance tab
    const maintenanceTab = screen.getByText('Maintenance');
    fireEvent.click(maintenanceTab);

    // Add an anomaly
    const anomalyInput = screen.getByPlaceholderText(/Add possible anomaly/i);
    fireEvent.change(anomalyInput, { target: { value: 'Test anomaly' } });
    
    const addButton = screen.getByText('Add');
    fireEvent.click(addButton);

    await waitFor(() => {
      expect(screen.getByText('Test anomaly')).toBeInTheDocument();
    });
  });

  it('handles form submission in create mode', async () => {
    render(
      <TestWrapper>
        <EquipmentModal
          open={true}
          onClose={mockOnClose}
          mode="create"
          onSave={mockOnSave}
        />
      </TestWrapper>
    );

    // Fill required fields
    fireEvent.change(screen.getByLabelText(/Equipment Name/i), { 
      target: { value: 'Test Equipment' } 
    });
    fireEvent.change(screen.getByLabelText(/Equipment Code/i), { 
      target: { value: 'TEST-001' } 
    });
    fireEvent.change(screen.getByLabelText(/Equipment Type/i), { 
      target: { value: 'Pump' } 
    });

    // Submit form
    const createButton = screen.getByText('Create');
    fireEvent.click(createButton);

    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Test Equipment',
          code: 'TEST-001',
          type: 'Pump'
        })
      );
    });
  });

  it('handles form submission in edit mode', async () => {
    render(
      <TestWrapper>
        <EquipmentModal
          open={true}
          onClose={mockOnClose}
          equipment={mockEquipment}
          mode="edit"
          onSave={mockOnSave}
        />
      </TestWrapper>
    );

    // Modify a field
    const nameField = screen.getByDisplayValue('Test Equipment');
    fireEvent.change(nameField, { target: { value: 'Modified Equipment' } });

    // Submit form
    const saveButton = screen.getByText('Save');
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'test-equipment-1',
          name: 'Modified Equipment'
        })
      );
    });
  });

  it('closes modal when close button is clicked', () => {
    render(
      <TestWrapper>
        <EquipmentModal
          open={true}
          onClose={mockOnClose}
          mode="create"
          onSave={mockOnSave}
        />
      </TestWrapper>
    );

    const closeButton = screen.getByLabelText(/close/i);
    fireEvent.click(closeButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('closes modal when cancel button is clicked', () => {
    render(
      <TestWrapper>
        <EquipmentModal
          open={true}
          onClose={mockOnClose}
          mode="create"
          onSave={mockOnSave}
        />
      </TestWrapper>
    );

    const cancelButton = screen.getByText('Cancel');
    fireEvent.click(cancelButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('displays validation errors', async () => {
    // Mock validation service to return errors
    const mockValidationService = require('../../../services/equipmentValidation').equipmentValidationService;
    mockValidationService.validateEquipmentForm.mockResolvedValue({
      isValid: false,
      errors: {
        name: 'Equipment name is required',
        code: 'Equipment code is required'
      },
      warnings: {},
      fieldValidation: {
        name: { isValid: false, error: 'Equipment name is required' },
        code: { isValid: false, error: 'Equipment code is required' }
      }
    });

    render(
      <TestWrapper>
        <EquipmentModal
          open={true}
          onClose={mockOnClose}
          mode="create"
          onSave={mockOnSave}
        />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('Please fix the validation errors before saving')).toBeInTheDocument();
    });
  });

  it('handles loading state', () => {
    render(
      <TestWrapper>
        <EquipmentModal
          open={true}
          onClose={mockOnClose}
          mode="create"
          onSave={mockOnSave}
          loading={true}
        />
      </TestWrapper>
    );

    // When loading is true, the button shows a CircularProgress instead of text
    const createButton = screen.getByRole('button', { name: /create equipment/i });
    expect(createButton).toBeDisabled();
    
    // Check that CircularProgress is shown
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });
});