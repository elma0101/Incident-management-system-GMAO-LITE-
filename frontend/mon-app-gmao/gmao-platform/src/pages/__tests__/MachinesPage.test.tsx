import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import MachinesPage from '../MachinesPage';
import { LanguageProvider } from '../../contexts/LanguageContext';
import { ThemeContext } from '../../contexts/ThemeContext';
import { theme } from '../../theme';
import { gmaoApi } from '../../api/gmaoApi';

// Mock the API
jest.mock('../../api/gmaoApi');
const mockGmaoApi = gmaoApi as jest.Mocked<typeof gmaoApi>;

// Mock the hooks
jest.mock('../../hooks/useGmaoApi', () => ({
  useEquipment: () => ({
    data: [
      {
        id: '1',
        name: 'Test Machine',
        code: 'TM001',
        type: 'Pump',
        location: 'LOC001',
        status: 'operational',
        priority: 'standard',
        manufacturer: 'Test Manufacturer',
        downtime: 0,
        maintenanceTasks: 2
      }
    ],
    loading: false,
    error: null,
    refetch: jest.fn()
  }),
  useLocationsTree: () => ({
    data: [
      {
        code: 'LOC001',
        nom: 'Test Location',
        children: []
      }
    ]
  })
}));

// Mock components
jest.mock('../../components/machines/EquipmentModal', () => {
  return function MockEquipmentModal({ open, onClose, onSave }: any) {
    return open ? (
      <div data-testid="equipment-modal">
        <button onClick={() => onSave({})}>Save</button>
        <button onClick={onClose}>Close</button>
      </div>
    ) : null;
  };
});

jest.mock('../../components/machines/QRCodeButton', () => {
  return function MockQRCodeButton() {
    return <button data-testid="qr-code-button">QR</button>;
  };
});

jest.mock('../../components/machines/QRCodeModal', () => {
  return function MockQRCodeModal() {
    return <div data-testid="qr-code-modal" />;
  };
});

const renderWithProviders = (component: React.ReactElement) => {
  return render(
    <BrowserRouter>
      <ThemeProvider theme={theme}>
        <LocalizationProvider dateAdapter={AdapterDateFns}>
          <LanguageProvider>
            <ThemeContext.Provider value={{ isDarkMode: false, toggleDarkMode: jest.fn() }}>
              {component}
            </ThemeContext.Provider>
          </LanguageProvider>
        </LocalizationProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
};

describe('MachinesPage CRUD Operations', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGmaoApi.createEquipment.mockResolvedValue({} as any);
    mockGmaoApi.updateEquipment.mockResolvedValue({} as any);
    mockGmaoApi.deleteEquipment.mockResolvedValue();
  });

  test('renders machines page with equipment data', () => {
    renderWithProviders(<MachinesPage />);
    
    expect(screen.getByText('Test Machine')).toBeInTheDocument();
    expect(screen.getByText('TM001')).toBeInTheDocument();
  });

  test('opens create equipment modal when create button is clicked', async () => {
    renderWithProviders(<MachinesPage />);
    
    const createButton = screen.getByRole('button', { name: /create/i });
    fireEvent.click(createButton);
    
    await waitFor(() => {
      expect(screen.getByTestId('equipment-modal')).toBeInTheDocument();
    });
  });

  test('opens edit equipment modal when edit button is clicked', async () => {
    renderWithProviders(<MachinesPage />);
    
    const editButton = screen.getByLabelText(/edit/i);
    fireEvent.click(editButton);
    
    await waitFor(() => {
      expect(screen.getByTestId('equipment-modal')).toBeInTheDocument();
    });
  });

  test('opens view equipment modal when view button is clicked', async () => {
    renderWithProviders(<MachinesPage />);
    
    const viewButton = screen.getByLabelText(/view/i);
    fireEvent.click(viewButton);
    
    await waitFor(() => {
      expect(screen.getByTestId('equipment-modal')).toBeInTheDocument();
    });
  });

  test('opens delete confirmation dialog when delete button is clicked', async () => {
    renderWithProviders(<MachinesPage />);
    
    const deleteButton = screen.getByLabelText(/delete/i);
    fireEvent.click(deleteButton);
    
    await waitFor(() => {
      expect(screen.getByText(/confirm delete/i)).toBeInTheDocument();
      expect(screen.getByText('Test Machine')).toBeInTheDocument();
    });
  });

  test('calls createEquipment API when saving new equipment', async () => {
    renderWithProviders(<MachinesPage />);
    
    // Open create modal
    const createButton = screen.getByRole('button', { name: /create/i });
    fireEvent.click(createButton);
    
    await waitFor(() => {
      expect(screen.getByTestId('equipment-modal')).toBeInTheDocument();
    });
    
    // Save equipment
    const saveButton = screen.getByText('Save');
    fireEvent.click(saveButton);
    
    await waitFor(() => {
      expect(mockGmaoApi.createEquipment).toHaveBeenCalled();
    });
  });

  test('calls deleteEquipment API when confirming delete', async () => {
    renderWithProviders(<MachinesPage />);
    
    // Open delete dialog
    const deleteButton = screen.getByLabelText(/delete/i);
    fireEvent.click(deleteButton);
    
    await waitFor(() => {
      expect(screen.getByText(/confirm delete/i)).toBeInTheDocument();
    });
    
    // Confirm delete
    const confirmButton = screen.getByRole('button', { name: /delete/i });
    fireEvent.click(confirmButton);
    
    await waitFor(() => {
      expect(mockGmaoApi.deleteEquipment).toHaveBeenCalledWith('1');
    });
  });

  test('preserves existing functionality - QR code button is present', () => {
    renderWithProviders(<MachinesPage />);
    
    expect(screen.getByTestId('qr-code-button')).toBeInTheDocument();
  });

  test('preserves existing functionality - location filtering is present', () => {
    renderWithProviders(<MachinesPage />);
    
    expect(screen.getByText(/filter by location/i)).toBeInTheDocument();
    expect(screen.getByText('Test Location')).toBeInTheDocument();
  });

  test('preserves existing functionality - search and filters are present', () => {
    renderWithProviders(<MachinesPage />);
    
    expect(screen.getByRole('button', { name: /filters/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export/i })).toBeInTheDocument();
  });
});