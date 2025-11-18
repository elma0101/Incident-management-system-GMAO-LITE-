import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TaskModal from '../TaskModal';
import { TaskProps, Priority, TaskType, TaskStatus, MachineProps, EmployeeRole } from '../../../types';
import { TaskFormProvider } from '../../../contexts/TaskFormContext';
import * as useGmaoApiModule from '../../../hooks/useGmaoApi';
import * as useEquipmentWithCacheModule from '../../../hooks/useEquipmentWithCache';
import * as gmaoApiModule from '../../../api/gmaoApi';

// Mock all the hooks and API modules
jest.mock('../../../hooks/useGmaoApi');
jest.mock('../../../hooks/useEquipmentWithCache');
jest.mock('../../../api/gmaoApi');

// Mock react-dropzone for file upload testing
jest.mock('react-dropzone', () => ({
  useDropzone: jest.fn()
}));

const mockUseDropzone = require('react-dropzone').useDropzone as jest.MockedFunction<any>;

// Type the mocked modules
const mockUseLocationsTree = useGmaoApiModule.useLocationsTree as jest.MockedFunction<typeof useGmaoApiModule.useLocationsTree>;
const mockUseEmployees = useGmaoApiModule.useEmployees as jest.MockedFunction<typeof useGmaoApiModule.useEmployees>;
const mockUseEquipment = useGmaoApiModule.useEquipment as jest.MockedFunction<typeof useGmaoApiModule.useEquipment>;
const mockUseEquipmentWithCache = useEquipmentWithCacheModule.useEquipmentWithCache as jest.MockedFunction<typeof useEquipmentWithCacheModule.useEquipmentWithCache>;
const mockGmaoApi = gmaoApiModule.gmaoApi as jest.Mocked<typeof gmaoApiModule.gmaoApi>;

// Mock data
const mockLocationsTree = [
  {
    code: 'FACTORY_A',
    nom: 'Factory A',
    children: [
      { code: 'FLOOR_A1', nom: 'Floor A1', children: [] }
    ]
  }
];

const mockEmployees = [
  {
    id: 'emp1',
    name: 'John Smith',
    email: 'john.smith@company.com',
    username: 'jsmith',
    role: EmployeeRole.TECHNICIAN,
    position: 'Senior Technician',
    specializations: ['Mechanical'],
    certifications: ['Safety Level 1'],
    experience: 5,
    isActive: true,
    activeTasks: 0,
    completedTasks: 0
  }
];

const mockEquipment: MachineProps[] = [
  {
    id: 'machine1',
    name: 'Conveyor Belt A1',
    code: 'CB001',
    location: 'FACTORY_A',
    status: 'operational',
    type: 'Conveyor',
    manufacturer: 'BeltCorp',
    model: 'BC-2000',
    lastMaintenance: new Date('2024-01-15'),
    nextMaintenance: new Date('2024-07-15'),
    efficiency: 95,
    alerts: [],
    downtime: 0,
    maintenanceTasks: 0
  }
];

// Helper function to create mock files
const createMockFile = (name: string, size: number, type: string): File => {
  const file = new File(['mock content'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <TaskFormProvider>
    {children}
  </TaskFormProvider>
);

describe('TaskModal Integration Tests', () => {
  const defaultProps = {
    open: true,
    onClose: jest.fn(),
    onSave: jest.fn(),
    mode: 'create' as const
  };

  const mockDropzoneProps = {
    getRootProps: jest.fn(() => ({ 'data-testid': 'dropzone' })),
    getInputProps: jest.fn(() => ({ 'data-testid': 'file-input' })),
    isDragActive: false
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup default mock returns
    mockUseLocationsTree.mockReturnValue({
      data: mockLocationsTree,
      loading: false,
      error: null,
      refetch: jest.fn()
    });

    mockUseEmployees.mockReturnValue({
      data: mockEmployees,
      loading: false,
      error: null,
      refetch: jest.fn()
    });

    mockUseEquipment.mockReturnValue({
      data: mockEquipment,
      loading: false,
      error: null,
      refetch: jest.fn()
    });

    mockUseEquipmentWithCache.mockReturnValue({
      data: mockEquipment,
      loading: false,
      error: null,
      searchTerm: '',
      setSearchTerm: jest.fn(),
      refetch: jest.fn(),
      clearCache: jest.fn(),
      isFromCache: false,
      lastUpdated: new Date()
    });

    mockGmaoApi.getEquipmentById.mockResolvedValue(mockEquipment[0]);

    mockUseDropzone.mockReturnValue(mockDropzoneProps);
  });

  describe('Complete Task Creation Workflow with Equipment Selection', () => {
    test('creates a new task with equipment selection and auto-population', async () => {
      jest.setTimeout(10000); // Increase timeout to 10 seconds
      const mockOnSave = jest.fn();
      
      render(
        <TestWrapper>
          <TaskModal {...defaultProps} onSave={mockOnSave} />
        </TestWrapper>
      );

      // Fill in basic task information
      const titleInput = screen.getByLabelText(/title/i);
      await userEvent.type(titleInput, 'Maintenance Task Test');

      // Select equipment - this should auto-populate location
      const equipmentInput = screen.getByLabelText(/equipment/i);
      await userEvent.click(equipmentInput);

      await waitFor(() => {
        expect(screen.getByText('Conveyor Belt A1')).toBeInTheDocument();
      });

      // Select the first equipment
      const equipmentOption = screen.getByText('Conveyor Belt A1');
      await userEvent.click(equipmentOption);

      // Verify location is auto-populated
      await waitFor(() => {
        const locationSelect = screen.getByDisplayValue('Factory A');
        expect(locationSelect).toBeInTheDocument();
      });

      // Select assignee
      const assigneeSelect = screen.getByRole('combobox', { name: /assignee/i });
      fireEvent.mouseDown(assigneeSelect);
      
      await waitFor(() => {
        expect(screen.getByText('John Smith')).toBeInTheDocument();
      });
      
      const assigneeOption = screen.getByText('John Smith');
      fireEvent.click(assigneeOption);

      // Set scheduled date
      const dateInput = screen.getByLabelText(/scheduled date/i);
      await userEvent.type(dateInput, '2024-12-31');

      // Submit the form
      const submitButton = screen.getByRole('button', { name: /create task/i });
      await userEvent.click(submitButton);

      // Verify onSave was called with correct data
      await waitFor(() => {
        expect(mockOnSave).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Maintenance Task Test',
            machine: 'machine1',
            location: 'FACTORY_A',
            assignee: 'emp1',
            scheduledDate: new Date('2024-12-31')
          })
        );
      });
    });

    test('handles equipment loading errors gracefully', async () => {
      mockUseEquipmentWithCache.mockReturnValue({
        data: [],
        loading: false,
        error: 'Network connection failed',
        searchTerm: '',
        setSearchTerm: jest.fn(),
        refetch: jest.fn(),
        clearCache: jest.fn(),
        isFromCache: false,
        lastUpdated: null
      });

      render(
        <TestWrapper>
          <TaskModal {...defaultProps} />
        </TestWrapper>
      );

      // Should show error message with retry option
      expect(screen.getByText(/Equipment loading failed/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /retry loading/i })).toBeInTheDocument();

      // User should still be able to type equipment manually
      const equipmentInput = screen.getByLabelText(/equipment/i);
      await userEvent.type(equipmentInput, 'Manual Equipment Entry');
      
      expect(equipmentInput).toHaveValue('Manual Equipment Entry');
    });
  });

  describe('File Upload and Attachment Management End-to-End', () => {
    test('uploads files and manages attachments', async () => {
      const mockOnSave = jest.fn();
      
      render(
        <TestWrapper>
          <TaskModal {...defaultProps} onSave={mockOnSave} />
        </TestWrapper>
      );

      // Create mock files
      const file1 = createMockFile('document.pdf', 1024 * 1024, 'application/pdf');
      const file2 = createMockFile('image.jpg', 512 * 1024, 'image/jpeg');

      // Simulate file drop
      const onDrop = mockUseDropzone.mock.calls[0][0].onDrop;
      
      act(() => {
        onDrop([file1, file2], []);
      });

      // Wait for files to be processed
      await waitFor(() => {
        expect(screen.getByText('document.pdf')).toBeInTheDocument();
        expect(screen.getByText('image.jpg')).toBeInTheDocument();
      });

      // Fill required fields
      await userEvent.type(screen.getByLabelText(/title/i), 'Task with Files');
      
      const equipmentInput = screen.getByLabelText(/equipment/i);
      await userEvent.click(equipmentInput);
      await waitFor(() => {
        expect(screen.getByText('Conveyor Belt A1')).toBeInTheDocument();
      });
      
      const equipmentOption = screen.getByText('Conveyor Belt A1');
      await userEvent.click(equipmentOption);

      const assigneeSelect = screen.getByRole('combobox', { name: /assignee/i });
      fireEvent.mouseDown(assigneeSelect);
      await waitFor(() => {
        expect(screen.getByText('John Smith')).toBeInTheDocument();
      });
      
      const assigneeOption = screen.getByText('John Smith');
      fireEvent.click(assigneeOption);

      await userEvent.type(screen.getByLabelText(/scheduled date/i), '2024-12-31');

      // Submit form
      const submitButton = screen.getByRole('button', { name: /create task/i });
      await userEvent.click(submitButton);

      // Verify files are included in save data
      await waitFor(() => {
        expect(mockOnSave).toHaveBeenCalledWith(
          expect.objectContaining({
            attachments: expect.arrayContaining([
              expect.objectContaining({ name: 'document.pdf' }),
              expect.objectContaining({ name: 'image.jpg' })
            ])
          })
        );
      });
    });

    test('validates file types and sizes', async () => {
      render(
        <TestWrapper>
          <TaskModal {...defaultProps} />
        </TestWrapper>
      );

      // Create invalid files
      const largeFile = createMockFile('large.pdf', 20 * 1024 * 1024, 'application/pdf'); // 20MB
      const invalidFile = createMockFile('malware.exe', 1024, 'application/x-executable');

      // Simulate file drop with invalid files
      const onDrop = mockUseDropzone.mock.calls[0][0].onDrop;
      
      act(() => {
        onDrop([largeFile, invalidFile], []);
      });

      // Should show validation errors
      await waitFor(() => {
        expect(screen.getByText(/File "large.pdf" is too large/)).toBeInTheDocument();
        expect(screen.getByText(/File "malware.exe" has an unsupported format/)).toBeInTheDocument();
      });
    });
  });

  describe('Form Validation and Error Display Scenarios', () => {
    test('displays validation errors for required fields', async () => {
      render(
        <TestWrapper>
          <TaskModal {...defaultProps} />
        </TestWrapper>
      );

      // Try to submit without filling required fields
      const submitButton = screen.getByRole('button', { name: /create task/i });
      await userEvent.click(submitButton);

      // Should show validation summary
      await waitFor(() => {
        expect(screen.getByText(/Please fix the following errors/)).toBeInTheDocument();
        expect(screen.getByText(/Title: Title is required/)).toBeInTheDocument();
        expect(screen.getByText(/Assignee: Assignee is required/)).toBeInTheDocument();
        expect(screen.getByText(/Machine: Machine selection is required/)).toBeInTheDocument();
      });
    });

    test('prevents submission with validation errors', async () => {
      const mockOnSave = jest.fn();
      
      render(
        <TestWrapper>
          <TaskModal {...defaultProps} onSave={mockOnSave} />
        </TestWrapper>
      );

      // Fill only title, leave other required fields empty
      await userEvent.type(screen.getByLabelText(/title/i), 'Test Task');

      // Try to submit
      const submitButton = screen.getByRole('button', { name: /create task/i });
      await userEvent.click(submitButton);

      // Should not call onSave due to validation errors
      await waitFor(() => {
        expect(mockOnSave).not.toHaveBeenCalled();
      });
    });
  });

  describe('Equipment Auto-Population and Location Updates', () => {
    test('auto-populates location when equipment is selected', async () => {
      render(
        <TestWrapper>
          <TaskModal {...defaultProps} />
        </TestWrapper>
      );

      // Select equipment
      const equipmentInput = screen.getByLabelText(/equipment/i);
      await userEvent.click(equipmentInput);

      await waitFor(() => {
        expect(screen.getByText('Conveyor Belt A1')).toBeInTheDocument();
      });

      const equipmentOption = screen.getByText('Conveyor Belt A1');
      await userEvent.click(equipmentOption);

      // Location should be auto-populated
      await waitFor(() => {
        const locationSelect = screen.getByDisplayValue('Factory A');
        expect(locationSelect).toBeInTheDocument();
      });
    });

    test('loads additional equipment details on selection', async () => {
      render(
        <TestWrapper>
          <TaskModal {...defaultProps} />
        </TestWrapper>
      );

      // Select equipment
      const equipmentInput = screen.getByLabelText(/equipment/i);
      await userEvent.click(equipmentInput);

      await waitFor(() => {
        expect(screen.getByText('Conveyor Belt A1')).toBeInTheDocument();
      });

      const equipmentOption = screen.getByText('Conveyor Belt A1');
      await userEvent.click(equipmentOption);

      // Should call API to get detailed equipment info
      await waitFor(() => {
        expect(mockGmaoApi.getEquipmentById).toHaveBeenCalledWith('machine1');
      });

      // Should display equipment details
      await waitFor(() => {
        expect(screen.getByText(/Equipment Details/)).toBeInTheDocument();
        expect(screen.getByText('operational')).toBeInTheDocument();
      });
    });
  });

  describe('Task Submission with All Enhanced Data', () => {
    test('handles task editing mode correctly', async () => {
      const existingTask: TaskProps = {
        id: 'task1',
        title: 'Existing Task',
        description: 'Existing description',
        status: TaskStatus.UPCOMING,
        priority: Priority.STANDARD,
        type: TaskType.MAINTENANCE,
        assignee: 'emp1',
        machine: 'machine1',
        location: 'FACTORY_A',
        scheduledDate: new Date('2024-06-15'),
        dueDate: new Date('2024-06-20'),
        estimatedDuration: 90,
        isUrgent: false,
        attachments: [{
          id: 'file1',
          name: 'existing.pdf',
          size: 1024,
          type: 'application/pdf',
          uploadedAt: new Date()
        }],
        machineDetails: mockEquipment[0]
      };

      const mockOnSave = jest.fn();

      render(
        <TestWrapper>
          <TaskModal {...defaultProps} mode="edit" task={existingTask} onSave={mockOnSave} />
        </TestWrapper>
      );

      // Verify form is pre-populated
      expect(screen.getByDisplayValue('Existing Task')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Existing description')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Conveyor Belt A1 (CB001)')).toBeInTheDocument();
      expect(screen.getByText('existing.pdf')).toBeInTheDocument();

      // Modify title
      const titleInput = screen.getByLabelText(/title/i);
      await userEvent.clear(titleInput);
      await userEvent.type(titleInput, 'Modified Task');

      // Submit
      const submitButton = screen.getByRole('button', { name: /save/i });
      await userEvent.click(submitButton);

      // Verify modified data is saved
      await waitFor(() => {
        expect(mockOnSave).toHaveBeenCalledWith(
          expect.objectContaining({
            id: 'task1',
            title: 'Modified Task'
          })
        );
      });
    });
  });

  describe('Equipment Caching Integration', () => {
    test('displays cache status indicators', async () => {
      mockUseEquipmentWithCache.mockReturnValue({
        data: mockEquipment,
        loading: false,
        error: null,
        searchTerm: '',
        setSearchTerm: jest.fn(),
        refetch: jest.fn(),
        clearCache: jest.fn(),
        isFromCache: true,
        lastUpdated: new Date('2024-01-01T10:00:00Z')
      });

      render(
        <TestWrapper>
          <TaskModal {...defaultProps} />
        </TestWrapper>
      );

      // Should show cache indicator
      expect(screen.getByText('Cached')).toBeInTheDocument();
    });

    test('handles cache refresh functionality', async () => {
      const mockRefetch = jest.fn();
      const mockClearCache = jest.fn();

      mockUseEquipmentWithCache.mockReturnValue({
        data: [],
        loading: false,
        error: 'Connection failed',
        searchTerm: '',
        setSearchTerm: jest.fn(),
        refetch: mockRefetch,
        clearCache: mockClearCache,
        isFromCache: false,
        lastUpdated: null
      });

      render(
        <TestWrapper>
          <TaskModal {...defaultProps} />
        </TestWrapper>
      );

      // Click retry button
      const retryButton = screen.getByRole('button', { name: /retry/i });
      await userEvent.click(retryButton);

      expect(mockRefetch).toHaveBeenCalled();

      // Click clear cache button
      const clearCacheButton = screen.getByRole('button', { name: /clear cache/i });
      await userEvent.click(clearCacheButton);

      expect(mockClearCache).toHaveBeenCalled();
    });
  });
});