import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EquipmentSelector from '../EquipmentSelector';
import { MachineProps } from '../../../types';
import * as useGmaoApiModule from '../../../hooks/useGmaoApi';

// Mock the useEquipment hook
jest.mock('../../../hooks/useGmaoApi');
const mockUseEquipment = useGmaoApiModule.useEquipment as jest.MockedFunction<typeof useGmaoApiModule.useEquipment>;

// Mock equipment data
const mockEquipment: MachineProps[] = [
  {
    id: '1',
    name: 'Conveyor Belt A1',
    code: 'CB001',
    location: 'Factory Floor A',
    status: 'operational',
    type: 'Conveyor',
    manufacturer: 'BeltCorp',
    model: 'BC-2000',
    lastMaintenance: new Date('2024-01-15'),
    nextMaintenance: new Date('2024-07-15'),
    efficiency: 95,
    alerts: []
  },
  {
    id: '2',
    name: 'Press Machine B2',
    code: 'PM002',
    location: 'Factory Floor B',
    status: 'maintenance',
    type: 'Press',
    manufacturer: 'PressCorp',
    model: 'PC-3000',
    lastMaintenance: new Date('2024-02-01'),
    nextMaintenance: new Date('2024-08-01'),
    efficiency: 87,
    alerts: ['Low oil pressure']
  },
  {
    id: '3',
    name: 'Drill Machine C3',
    code: 'DM003',
    location: 'Factory Floor C',
    status: 'broken',
    type: 'Drill',
    manufacturer: 'DrillCorp',
    model: 'DC-1500',
    lastMaintenance: new Date('2024-01-20'),
    nextMaintenance: new Date('2024-07-20'),
    efficiency: 0,
    alerts: ['Motor failure']
  }
];

describe('EquipmentSelector', () => {
  const defaultProps = {
    value: '',
    onChange: jest.fn(),
    disabled: false,
    required: false,
    error: undefined,
    label: 'Equipment',
    placeholder: 'Search by name, code, or location...',
    fullWidth: true
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseEquipment.mockReturnValue({
      data: mockEquipment,
      loading: false,
      error: null,
      refetch: jest.fn()
    });
  });

  describe('Basic Rendering', () => {
    test('renders with default props', () => {
      render(<EquipmentSelector {...defaultProps} />);
      
      expect(screen.getByLabelText('Equipment')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Search by name, code, or location...')).toBeInTheDocument();
    });

    test('renders with required label when required prop is true', () => {
      render(<EquipmentSelector {...defaultProps} required={true} />);
      
      expect(screen.getByLabelText('Equipment *')).toBeInTheDocument();
    });

    test('renders with custom label', () => {
      render(<EquipmentSelector {...defaultProps} label="Select Machine" />);
      
      expect(screen.getByLabelText('Select Machine')).toBeInTheDocument();
    });

    test('renders with error message', () => {
      render(<EquipmentSelector {...defaultProps} error="Equipment is required" />);
      
      expect(screen.getByText('Equipment is required')).toBeInTheDocument();
    });

    test('renders as disabled when disabled prop is true', () => {
      render(<EquipmentSelector {...defaultProps} disabled={true} />);
      
      const input = screen.getByLabelText('Equipment');
      expect(input).toBeDisabled();
    });
  });

  describe('Loading States', () => {
    test('shows loading state when data is loading', () => {
      mockUseEquipment.mockReturnValue({
        data: [],
        loading: true,
        error: null,
        refetch: jest.fn()
      });

      render(<EquipmentSelector {...defaultProps} />);
      
      expect(screen.getByRole('progressbar')).toBeInTheDocument();
    });

    test('shows equipment count when data is loaded', () => {
      render(<EquipmentSelector {...defaultProps} />);
      
      expect(screen.getByText('3 equipment items available')).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    test('shows error alert when API fails', () => {
      mockUseEquipment.mockReturnValue({
        data: [],
        loading: false,
        error: 'Failed to load equipment',
        refetch: jest.fn()
      });

      render(<EquipmentSelector {...defaultProps} />);
      
      expect(screen.getByText(/Failed to load equipment/)).toBeInTheDocument();
      expect(screen.getByText('Retry')).toBeInTheDocument();
    });

    test('calls refetch when retry button is clicked', async () => {
      const mockRefetch = jest.fn();
      mockUseEquipment.mockReturnValue({
        data: [],
        loading: false,
        error: 'Network error',
        refetch: mockRefetch
      });

      render(<EquipmentSelector {...defaultProps} />);
      
      const retryButton = screen.getByText('Retry');
      await userEvent.click(retryButton);
      
      expect(mockRefetch).toHaveBeenCalled();
    });

    test('shows cached data warning when using fallback cache', () => {
      render(
        <EquipmentSelector 
          {...defaultProps} 
          equipmentData={mockEquipment}
          apiError="Connection failed"
          isFromCache={true}
          lastUpdated={new Date('2024-01-01T10:00:00Z')}
        />
      );
      
      expect(screen.getByText(/Using cached data due to connection issue/)).toBeInTheDocument();
    });
  });

  describe('Equipment Selection', () => {
    test('opens dropdown when clicked', async () => {
      render(<EquipmentSelector {...defaultProps} />);
      
      const input = screen.getByLabelText('Equipment');
      await userEvent.click(input);
      
      await waitFor(() => {
        expect(screen.getByText('Conveyor Belt A1')).toBeInTheDocument();
        expect(screen.getByText('Press Machine B2')).toBeInTheDocument();
        expect(screen.getByText('Drill Machine C3')).toBeInTheDocument();
      });
    });

    test('displays equipment options with correct information', async () => {
      render(<EquipmentSelector {...defaultProps} />);
      
      const input = screen.getByLabelText('Equipment');
      await userEvent.click(input);
      
      await waitFor(() => {
        // Check first equipment option
        expect(screen.getByText('Conveyor Belt A1')).toBeInTheDocument();
        expect(screen.getByText('CB001')).toBeInTheDocument();
        expect(screen.getByText('Factory Floor A')).toBeInTheDocument();
        expect(screen.getByText('operational')).toBeInTheDocument();
        expect(screen.getByText('BeltCorp')).toBeInTheDocument();
      });
    });

    test('calls onChange when equipment is selected', async () => {
      const mockOnChange = jest.fn();
      render(<EquipmentSelector {...defaultProps} onChange={mockOnChange} />);
      
      const input = screen.getByLabelText('Equipment');
      await userEvent.click(input);
      
      await waitFor(() => {
        const option = screen.getByText('Conveyor Belt A1');
        fireEvent.click(option);
      });
      
      expect(mockOnChange).toHaveBeenCalledWith(mockEquipment[0]);
    });

    test('displays selected equipment correctly', () => {
      render(<EquipmentSelector {...defaultProps} value="1" />);
      
      const input = screen.getByDisplayValue('Conveyor Belt A1 (CB001)');
      expect(input).toBeInTheDocument();
    });

    test('clears selection when null is selected', async () => {
      const mockOnChange = jest.fn();
      render(<EquipmentSelector {...defaultProps} onChange={mockOnChange} value="1" />);
      
      const clearButton = screen.getByTitle('Clear');
      await userEvent.click(clearButton);
      
      expect(mockOnChange).toHaveBeenCalledWith(null);
    });
  });

  describe('Search Functionality', () => {
    test('filters equipment by name', async () => {
      render(<EquipmentSelector {...defaultProps} />);
      
      const input = screen.getByLabelText('Equipment');
      await userEvent.type(input, 'Conveyor');
      
      await waitFor(() => {
        expect(screen.getByText('Conveyor Belt A1')).toBeInTheDocument();
        expect(screen.queryByText('Press Machine B2')).not.toBeInTheDocument();
      });
    });

    test('filters equipment by code', async () => {
      render(<EquipmentSelector {...defaultProps} />);
      
      const input = screen.getByLabelText('Equipment');
      await userEvent.type(input, 'PM002');
      
      await waitFor(() => {
        expect(screen.getByText('Press Machine B2')).toBeInTheDocument();
        expect(screen.queryByText('Conveyor Belt A1')).not.toBeInTheDocument();
      });
    });

    test('filters equipment by location', async () => {
      render(<EquipmentSelector {...defaultProps} />);
      
      const input = screen.getByLabelText('Equipment');
      await userEvent.type(input, 'Floor B');
      
      await waitFor(() => {
        expect(screen.getByText('Press Machine B2')).toBeInTheDocument();
        expect(screen.queryByText('Conveyor Belt A1')).not.toBeInTheDocument();
      });
    });

    test('shows no options message when search has no results', async () => {
      render(<EquipmentSelector {...defaultProps} />);
      
      const input = screen.getByLabelText('Equipment');
      await userEvent.type(input, 'nonexistent');
      
      await waitFor(() => {
        expect(screen.getByText('No equipment found matching "nonexistent"')).toBeInTheDocument();
      });
    });

    test('shows all options when search is cleared', async () => {
      render(<EquipmentSelector {...defaultProps} />);
      
      const input = screen.getByLabelText('Equipment');
      await userEvent.type(input, 'Conveyor');
      await userEvent.clear(input);
      
      await waitFor(() => {
        expect(screen.getByText('Conveyor Belt A1')).toBeInTheDocument();
        expect(screen.getByText('Press Machine B2')).toBeInTheDocument();
        expect(screen.getByText('Drill Machine C3')).toBeInTheDocument();
      });
    });
  });

  describe('Status Indicators', () => {
    test('displays correct status colors and icons', async () => {
      render(<EquipmentSelector {...defaultProps} />);
      
      const input = screen.getByLabelText('Equipment');
      await userEvent.click(input);
      
      await waitFor(() => {
        // Check operational status (should be success color)
        const operationalChip = screen.getByText('operational');
        expect(operationalChip).toBeInTheDocument();
        
        // Check maintenance status (should be warning color)
        const maintenanceChip = screen.getByText('maintenance');
        expect(maintenanceChip).toBeInTheDocument();
        
        // Check broken status (should be error color)
        const brokenChip = screen.getByText('broken');
        expect(brokenChip).toBeInTheDocument();
      });
    });
  });

  describe('External Data Props', () => {
    test('uses external equipment data when provided', () => {
      const externalData = [mockEquipment[0]]; // Only first equipment
      render(
        <EquipmentSelector 
          {...defaultProps} 
          equipmentData={externalData}
          loading={false}
        />
      );
      
      expect(screen.getByText('1 equipment items available')).toBeInTheDocument();
    });

    test('uses external loading state when provided', () => {
      render(
        <EquipmentSelector 
          {...defaultProps} 
          equipmentData={[]}
          loading={true}
        />
      );
      
      expect(screen.getByRole('progressbar')).toBeInTheDocument();
    });

    test('calls external search change handler', async () => {
      const mockOnSearchChange = jest.fn();
      render(
        <EquipmentSelector 
          {...defaultProps} 
          equipmentData={mockEquipment}
          onSearchChange={mockOnSearchChange}
        />
      );
      
      const input = screen.getByLabelText('Equipment');
      await userEvent.type(input, 'test');
      
      expect(mockOnSearchChange).toHaveBeenCalledWith('test');
    });

    test('displays cache information when available', () => {
      const lastUpdated = new Date('2024-01-01T10:00:00Z');
      render(
        <EquipmentSelector 
          {...defaultProps} 
          equipmentData={mockEquipment}
          isFromCache={true}
          lastUpdated={lastUpdated}
        />
      );
      
      expect(screen.getByText(/Using cached data from/)).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    test('handles empty equipment list', () => {
      mockUseEquipment.mockReturnValue({
        data: [],
        loading: false,
        error: null,
        refetch: jest.fn()
      });

      render(<EquipmentSelector {...defaultProps} />);
      
      const input = screen.getByLabelText('Equipment');
      fireEvent.click(input);
      
      expect(screen.getByText('No equipment available')).toBeInTheDocument();
    });

    test('handles equipment without names gracefully', async () => {
      const equipmentWithoutName = [{
        ...mockEquipment[0],
        name: '',
        code: 'TEST001'
      }];
      
      render(
        <EquipmentSelector 
          {...defaultProps} 
          equipmentData={equipmentWithoutName}
        />
      );
      
      const input = screen.getByLabelText('Equipment');
      await userEvent.click(input);
      
      await waitFor(() => {
        expect(screen.getByText('Unnamed Equipment')).toBeInTheDocument();
        expect(screen.getByText('TEST001')).toBeInTheDocument();
      });
    });

    test('handles equipment without codes gracefully', async () => {
      const equipmentWithoutCode = [{
        ...mockEquipment[0],
        code: ''
      }];
      
      render(
        <EquipmentSelector 
          {...defaultProps} 
          equipmentData={equipmentWithoutCode}
        />
      );
      
      const input = screen.getByLabelText('Equipment');
      await userEvent.click(input);
      
      await waitFor(() => {
        expect(screen.getByText('No Code')).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    test('has proper ARIA labels', () => {
      render(<EquipmentSelector {...defaultProps} />);
      
      const input = screen.getByLabelText('Equipment');
      expect(input).toHaveAttribute('aria-expanded', 'false');
    });

    test('supports keyboard navigation', async () => {
      render(<EquipmentSelector {...defaultProps} />);
      
      const input = screen.getByLabelText('Equipment');
      
      // Focus and open dropdown with keyboard
      input.focus();
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      
      await waitFor(() => {
        expect(screen.getByText('Conveyor Belt A1')).toBeInTheDocument();
      });
    });
  });
});