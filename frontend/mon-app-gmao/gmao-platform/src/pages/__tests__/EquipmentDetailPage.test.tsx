import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import EquipmentDetailPage from '../EquipmentDetailPage';
import { LanguageProvider } from '../../contexts/LanguageContext';
import { gmaoApi } from '../../api/gmaoApi';
import { MachineProps, EquipmentStatus, EquipmentCriticality } from '../../types';

// Mock the API
jest.mock('../../api/gmaoApi');
const mockedGmaoApi = gmaoApi as jest.Mocked<typeof gmaoApi>;

// Mock react-router-dom
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  useParams: () => ({ id: 'test-equipment-1' })
}));

const theme = createTheme();

const mockEquipment: MachineProps = {
  id: 'test-equipment-1',
  name: 'Test Equipment',
  code: 'EQ001',
  type: 'Pump',
  location: 'Building A',
  status: EquipmentStatus.OPERATIONAL,
  priority: 'standard' as any,
  manufacturer: 'Test Manufacturer',
  model: 'Model X',
  serialNumber: 'SN123456',
  installationDate: new Date('2023-01-15'),
  warrantyExpiry: new Date('2025-01-15'),
  lastMaintenance: new Date('2024-01-15'),
  nextMaintenance: new Date('2024-04-15'),
  efficiency: 85,
  downtime: 0,
  maintenanceTasks: 2,
  description: 'Test equipment description',
  criticality: EquipmentCriticality.MEDIUM,
  maintenanceInterval: 90,
  maintenanceIntervalUnit: 'days' as any,
  images: [
    {
      id: 'img1',
      name: 'equipment-photo.jpg',
      size: 1024000,
      type: 'image/jpeg',
      url: 'https://example.com/image.jpg',
      preview: 'https://example.com/image.jpg',
      category: 'photo' as any,
      isMainImage: true
    }
  ],
  documents: [
    {
      id: 'doc1',
      name: 'manual.pdf',
      size: 2048000,
      type: 'application/pdf',
      url: 'https://example.com/manual.pdf',
      category: 'manual' as any
    }
  ]
};

const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ThemeProvider theme={theme}>
    <LanguageProvider>
      <MemoryRouter initialEntries={['/machines/test-equipment-1']}>
        {children}
      </MemoryRouter>
    </LanguageProvider>
  </ThemeProvider>
);

describe('EquipmentDetailPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedGmaoApi.getEquipmentById.mockResolvedValue(mockEquipment);
  });

  it('renders equipment detail page with basic information', async () => {
    render(
      <TestWrapper>
        <EquipmentDetailPage />
      </TestWrapper>
    );

    // Wait for loading to complete
    await waitFor(() => {
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    // Check if equipment name is displayed (use role to be more specific)
    expect(screen.getByRole('heading', { name: 'Test Equipment' })).toBeInTheDocument();
    expect(screen.getByText('EQ001')).toBeInTheDocument();
    expect(screen.getByText('Building A')).toBeInTheDocument();
    expect(screen.getByText('Pump')).toBeInTheDocument();
  });

  it('displays technical specifications', async () => {
    render(
      <TestWrapper>
        <EquipmentDetailPage />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    // Check technical specifications
    expect(screen.getByText('Test Manufacturer')).toBeInTheDocument();
    expect(screen.getByText('Model X')).toBeInTheDocument();
    expect(screen.getByText('SN123456')).toBeInTheDocument();
  });

  it('displays maintenance configuration', async () => {
    render(
      <TestWrapper>
        <EquipmentDetailPage />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    // Check maintenance configuration
    expect(screen.getByText('90 days')).toBeInTheDocument();
  });

  it('displays performance metrics', async () => {
    render(
      <TestWrapper>
        <EquipmentDetailPage />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    // Check performance metrics
    expect(screen.getByText('85%')).toBeInTheDocument();
    expect(screen.getByText('Efficiency')).toBeInTheDocument();
  });

  it('displays action buttons', async () => {
    render(
      <TestWrapper>
        <EquipmentDetailPage />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    // Check action buttons
    expect(screen.getByText('Edit')).toBeInTheDocument();
    expect(screen.getByText('Create Task')).toBeInTheDocument();
    expect(screen.getByText('QR Code')).toBeInTheDocument();
  });

  it('handles navigation actions', async () => {
    render(
      <TestWrapper>
        <EquipmentDetailPage />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    // Test back navigation
    const backButton = screen.getByText('Machines');
    fireEvent.click(backButton);
    expect(mockNavigate).toHaveBeenCalledWith('/machines');

    // Test edit navigation
    const editButton = screen.getByText('Edit');
    fireEvent.click(editButton);
    expect(mockNavigate).toHaveBeenCalledWith('/machines/test-equipment-1/edit');

    // Test create task navigation
    const createTaskButton = screen.getByText('Create Task');
    fireEvent.click(createTaskButton);
    expect(mockNavigate).toHaveBeenCalledWith('/tasks/create?equipment=test-equipment-1');
  });

  it('displays tabs correctly', async () => {
    render(
      <TestWrapper>
        <EquipmentDetailPage />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    // Check tabs
    expect(screen.getByText('Overview')).toBeInTheDocument();
    expect(screen.getByText('Images')).toBeInTheDocument();
    expect(screen.getByText('Documents')).toBeInTheDocument();
    expect(screen.getByText('Maintenance History')).toBeInTheDocument();
    expect(screen.getByText('Troubleshooting')).toBeInTheDocument();
  });

  it('switches between tabs', async () => {
    render(
      <TestWrapper>
        <EquipmentDetailPage />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    // Click on Images tab
    const imagesTab = screen.getByText('Images');
    fireEvent.click(imagesTab);

    // Should show image content
    expect(screen.getByText('equipment-photo.jpg')).toBeInTheDocument();

    // Click on Documents tab
    const documentsTab = screen.getByText('Documents');
    fireEvent.click(documentsTab);

    // Should show document content
    expect(screen.getByText('manual.pdf')).toBeInTheDocument();
  });

  it('handles API errors gracefully', async () => {
    mockedGmaoApi.getEquipmentById.mockRejectedValue(new Error('API Error'));

    render(
      <TestWrapper>
        <EquipmentDetailPage />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText(/API Error/)).toBeInTheDocument();
    });

    expect(screen.getByText('Back to Machines')).toBeInTheDocument();
  });

  it('handles missing equipment gracefully', async () => {
    mockedGmaoApi.getEquipmentById.mockResolvedValue(null as any);

    render(
      <TestWrapper>
        <EquipmentDetailPage />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('Equipment not found')).toBeInTheDocument();
    });
  });

  it('displays alerts when present', async () => {
    render(
      <TestWrapper>
        <EquipmentDetailPage />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    // Check for alert message (from mock data in component)
    expect(screen.getByText('Preventive maintenance due in 5 days')).toBeInTheDocument();
    expect(screen.getByText('Acknowledge')).toBeInTheDocument();
  });

  it('displays troubleshooting information', async () => {
    render(
      <TestWrapper>
        <EquipmentDetailPage />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    // Click on Troubleshooting tab
    const troubleshootingTab = screen.getByText('Troubleshooting');
    fireEvent.click(troubleshootingTab);

    // Check for troubleshooting content
    expect(screen.getByText('Known Anomalies')).toBeInTheDocument();
    expect(screen.getByText('Troubleshooting Guide')).toBeInTheDocument();
    expect(screen.getByText('Quick Diagnostic Actions')).toBeInTheDocument();
    
    // Check for mock anomalies
    expect(screen.getByText('Unusual vibration during operation')).toBeInTheDocument();
    expect(screen.getByText('Temperature running higher than normal')).toBeInTheDocument();
    
    // Check for troubleshooting guide content
    expect(screen.getByText(/Basic Troubleshooting Steps/)).toBeInTheDocument();
    
    // Check for diagnostic action buttons
    expect(screen.getByText('Report Issue')).toBeInTheDocument();
    expect(screen.getByText('Schedule Maintenance')).toBeInTheDocument();
    expect(screen.getByText('Update Status')).toBeInTheDocument();
  });

  it('handles diagnostic actions', async () => {
    render(
      <TestWrapper>
        <EquipmentDetailPage />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    // Click on Troubleshooting tab
    const troubleshootingTab = screen.getByText('Troubleshooting');
    fireEvent.click(troubleshootingTab);

    // Test Report Issue action
    const reportIssueButton = screen.getByText('Report Issue');
    fireEvent.click(reportIssueButton);
    expect(mockNavigate).toHaveBeenCalledWith('/tasks/create?equipment=test-equipment-1');

    // Test Schedule Maintenance action
    const scheduleMaintenanceButton = screen.getByText('Schedule Maintenance');
    fireEvent.click(scheduleMaintenanceButton);
    expect(mockNavigate).toHaveBeenCalledWith('/tasks/create?equipment=test-equipment-1&type=maintenance');
  });
});