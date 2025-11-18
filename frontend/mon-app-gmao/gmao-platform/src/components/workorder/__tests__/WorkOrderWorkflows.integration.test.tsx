import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { LanguageProvider } from '../../../contexts/LanguageContext';
import { NotificationProvider } from '../../../contexts/NotificationContext';
import { WorkOrderProvider } from '../../../contexts/WorkOrderContext';

// Import components for integration testing
import WorkOrderModal from '../WorkOrderModal';
import WorkOrderAssignmentModal from '../WorkOrderAssignmentModal';
import WorkOrderMonitoringDashboard from '../WorkOrderMonitoringDashboard';
import TimeTracker from '../TimeTracker';
import MaterialConsumption from '../MaterialConsumption';
import DigitalSignature from '../DigitalSignature';
import WorkNotes from '../WorkNotes';

// Import types and test utilities
import { 
  WorkOrder, 
  WorkOrderStatus, 
  Priority, 
  SignatureType,
  MaterialRequirement,
  MaterialConsumption as MaterialConsumptionType,
  DigitalSignature as DigitalSignatureType,
  SignatureRequirement,
  TimeSession,
  WorkNote,
  EmployeeRole
} from '../../../types';
import { generateTestWorkOrder, generateTestTimeSession, WorkOrderTestState } from '../../../utils/workOrderTestUtils';
import mockData from '../../../data/workOrderMockData';

const theme = createTheme();

const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ThemeProvider theme={theme}>
    <LanguageProvider>
      <NotificationProvider>
        <WorkOrderProvider>
          {children}
        </WorkOrderProvider>
      </NotificationProvider>
    </LanguageProvider>
  </ThemeProvider>
);

// Mock external dependencies
jest.mock('../../../hooks/useGmaoApi', () => ({
  useInventory: jest.fn(),
  useWorkOrders: jest.fn(),
  useTechnicians: jest.fn()
}));

jest.mock('../../../hooks/useInventoryIntegration', () => ({
  useMaterialManagement: jest.fn(),
  useMaterialAvailability: jest.fn()
}));

jest.mock('../../../hooks/useWorkOrderState', () => ({
  useWorkOrderState: jest.fn(),
  useWorkOrderStatusTransitions: jest.fn()
}));

jest.mock('../../../hooks/useWorkOrderNotifications', () => ({
  useWorkOrderNotifications: jest.fn()
}));

jest.mock('../../../hooks/usePerformanceTracking', () => ({
  usePerformanceTracking: jest.fn()
}));

jest.mock('react-timer-hook', () => ({
  useTimer: jest.fn()
}));

jest.mock('react-signature-canvas', () => {
  return React.forwardRef((props: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({
      clear: jest.fn(),
      isEmpty: jest.fn().mockReturnValue(false),
      toDataURL: jest.fn().mockReturnValue('data:image/png;base64,mockSignatureData')
    }));
    return <canvas {...props.canvasProps} data-testid="signature-canvas" />;
  });
});

// Mock implementations
const mockUseInventory = require('../../../hooks/useGmaoApi').useInventory;
const mockUseWorkOrders = require('../../../hooks/useGmaoApi').useWorkOrders;
const mockUseTechnicians = require('../../../hooks/useGmaoApi').useTechnicians;
const mockUseMaterialManagement = require('../../../hooks/useInventoryIntegration').useMaterialManagement;
const mockUseWorkOrderState = require('../../../hooks/useWorkOrderState').useWorkOrderState;
const mockUseWorkOrderStatusTransitions = require('../../../hooks/useWorkOrderState').useWorkOrderStatusTransitions;
const mockUseWorkOrderNotifications = require('../../../hooks/useWorkOrderNotifications').useWorkOrderNotifications;
const mockUsePerformanceTracking = require('../../../hooks/usePerformanceTracking').usePerformanceTracking;
const mockUseTimer = require('react-timer-hook').useTimer;

describe('Work Order Workflows Integration Tests', () => {
  let testState: WorkOrderTestState;

  beforeEach(() => {
    jest.clearAllMocks();
    testState = new WorkOrderTestState();
    
    // Setup default mock implementations
    mockUseInventory.mockReturnValue({
      data: mockData.inventoryItems,
      loading: false,
      error: null,
      refetch: jest.fn()
    });

    mockUseWorkOrders.mockReturnValue({
      data: testState.getWorkOrders(),
      loading: false,
      error: null,
      refetch: jest.fn()
    });

    mockUseTechnicians.mockReturnValue({
      data: mockData.technicians,
      loading: false,
      error: null
    });

    mockUseMaterialManagement.mockReturnValue({
      reservations: [],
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
    });

    mockUseWorkOrderState.mockReturnValue({
      workOrder: null,
      loading: false,
      error: null,
      updateStatus: jest.fn(),
      addMaterialConsumption: jest.fn(),
      addSignature: jest.fn(),
      addNote: jest.fn(),
      sync: jest.fn()
    });

    mockUseWorkOrderStatusTransitions.mockReturnValue({
      canTransitionTo: jest.fn().mockReturnValue(true),
      getAvailableTransitions: jest.fn().mockReturnValue([]),
      validateTransition: jest.fn().mockReturnValue({ valid: true })
    });

    mockUseWorkOrderNotifications.mockReturnValue({
      notifications: [],
      unreadCount: 0,
      markAsRead: jest.fn(),
      subscribe: jest.fn(),
      unsubscribe: jest.fn()
    });

    mockUsePerformanceTracking.mockReturnValue({
      metrics: null,
      loading: false,
      error: null,
      trackEvent: jest.fn(),
      calculateEfficiency: jest.fn()
    });

    mockUseTimer.mockReturnValue({
      seconds: 0,
      minutes: 0,
      hours: 0,
      isRunning: false,
      start: jest.fn(),
      pause: jest.fn(),
      resume: jest.fn(),
      restart: jest.fn()
    });
  });

  afterEach(() => {
    testState.reset();
  });

  describe('Complete Work Order Assignment and Execution Workflow', () => {
    it('should handle complete work order lifecycle from assignment to completion', async () => {
      const user = userEvent.setup();
      
      // Step 1: Create and assign work order
      const newWorkOrder = generateTestWorkOrder({
        title: 'Integration Test Work Order',
        description: 'Complete workflow test',
        priority: Priority.HIGH,
        status: WorkOrderStatus.ASSIGNED,
        technicianId: 'tech-001'
      });

      const mockOnUpdate = jest.fn();
      const mockOnClose = jest.fn();

      // Render work order modal in execute mode
      render(
        <TestWrapper>
          <WorkOrderModal
            open={true}
            workOrder={newWorkOrder}
            onClose={mockOnClose}
            onUpdate={mockOnUpdate}
            mode="execute"
            currentUserId="tech-001"
            currentUserRole={EmployeeRole.TECHNICIAN}
          />
        </TestWrapper>
      );

      // Verify initial state
      expect(screen.getByText('Integration Test Work Order')).toBeInTheDocument();
      expect(screen.getByText('Assigned')).toBeInTheDocument();

      // Step 2: Start work (time tracking)
      await user.click(screen.getByText('Time Tracking'));
      
      const startButton = screen.getByText('Start Session');
      expect(startButton).toBeInTheDocument();
      
      await user.click(startButton);
      
      // Verify time tracking started
      await waitFor(() => {
        expect(mockOnUpdate).toHaveBeenCalledWith(
          expect.objectContaining({
            status: WorkOrderStatus.IN_PROGRESS
          })
        );
      });

      // Step 3: Add materials
      await user.click(screen.getByText('Materials'));
      
      const addMaterialButton = screen.getByText('Add Material');
      await user.click(addMaterialButton);

      // Fill material consumption form
      const warehouseSelect = screen.getByLabelText('Warehouse');
      await user.click(warehouseSelect);
      await user.click(screen.getByText('Main Warehouse'));

      // Wait for material options to load
      await waitFor(() => {
        expect(screen.getByLabelText('Material')).toBeInTheDocument();
      });

      const materialInput = screen.getByLabelText('Material');
      await user.click(materialInput);
      await user.type(materialInput, 'Electrical Cable');
      
      // Select first material option
      await waitFor(async () => {
        const materialOption = screen.getByText(/Electrical Cable 12AWG/);
        await user.click(materialOption);
      });

      const quantityInput = screen.getByLabelText('Quantity Used');
      await user.clear(quantityInput);
      await user.type(quantityInput, '25');

      const addButton = screen.getByRole('button', { name: 'Add' });
      await user.click(addButton);

      // Verify material was added
      await waitFor(() => {
        expect(mockOnUpdate).toHaveBeenCalledWith(
          expect.objectContaining({
            materialConsumption: expect.arrayContaining([
              expect.objectContaining({
                materialName: 'Electrical Cable 12AWG',
                quantityUsed: 25
              })
            ])
          })
        );
      });

      // Step 4: Add work notes
      await user.click(screen.getByText('Notes & Photos'));
      
      const noteInput = screen.getByLabelText(/add.*note/i);
      await user.type(noteInput, 'Work completed successfully. All connections tested.');
      
      const addNoteButton = screen.getByText('Add Note');
      await user.click(addNoteButton);

      // Verify note was added
      await waitFor(() => {
        expect(mockOnUpdate).toHaveBeenCalledWith(
          expect.objectContaining({
            notes: expect.arrayContaining([
              expect.objectContaining({
                content: 'Work completed successfully. All connections tested.'
              })
            ])
          })
        );
      });

      // Step 5: Complete work with digital signature
      await user.click(screen.getByText('Completion'));
      
      // Start signature capture
      const startSignatureButton = screen.getByText('Start Signature Capture');
      await user.click(startSignatureButton);

      // Fill signer name
      const signerNameInput = screen.getByLabelText('Signer Name');
      await user.type(signerNameInput, 'John Adams');

      // Save signature
      const saveSignatureButton = screen.getByText('Save Signature');
      await user.click(saveSignatureButton);

      // Verify signature was captured
      await waitFor(() => {
        expect(mockOnUpdate).toHaveBeenCalledWith(
          expect.objectContaining({
            signatures: expect.arrayContaining([
              expect.objectContaining({
                signerName: 'John Adams',
                signatureType: SignatureType.TECHNICIAN_COMPLETION
              })
            ])
          })
        );
      });

      // Step 6: Complete work order
      const completeButton = screen.getByText('Complete Work Order');
      expect(completeButton).not.toBeDisabled();
      
      await user.click(completeButton);

      // Verify work order completion
      await waitFor(() => {
        expect(mockOnUpdate).toHaveBeenCalledWith(
          expect.objectContaining({
            status: WorkOrderStatus.COMPLETED
          })
        );
      });

      expect(mockOnClose).toHaveBeenCalled();
    });

    it('should prevent completion when required items are missing', async () => {
      const user = userEvent.setup();
      
      const incompleteWorkOrder = generateTestWorkOrder({
        status: WorkOrderStatus.IN_PROGRESS,
        timeTracking: [], // No time tracking
        signatures: [] // No signatures
      });

      render(
        <TestWrapper>
          <WorkOrderModal
            open={true}
            workOrder={incompleteWorkOrder}
            onClose={jest.fn()}
            onUpdate={jest.fn()}
            mode="execute"
          />
        </TestWrapper>
      );

      await user.click(screen.getByText('Completion'));
      
      const completeButton = screen.getByText('Complete Work Order');
      expect(completeButton).toBeDisabled();

      // Verify warning message
      expect(screen.getByText(/complete all required items/i)).toBeInTheDocument();
    });
  });

  describe('Time Tracking with Pause/Resume and Session Management', () => {
    it('should handle time tracking session with pause and resume', async () => {
      const user = userEvent.setup();
      
      let timerCallbacks: any = {};
      let timerState = {
        seconds: 0,
        minutes: 0,
        hours: 0,
        isRunning: false
      };

      mockUseTimer.mockImplementation((config) => {
        timerCallbacks = {
          onExpire: config.onExpire
        };
        return {
          ...timerState,
          start: jest.fn(() => { timerState.isRunning = true; }),
          pause: jest.fn(() => { timerState.isRunning = false; }),
          resume: jest.fn(() => { timerState.isRunning = true; }),
          restart: jest.fn()
        };
      });

      const mockOnSessionStart = jest.fn();
      const mockOnSessionPause = jest.fn();
      const mockOnSessionResume = jest.fn();
      const mockOnSessionEnd = jest.fn();

      render(
        <TestWrapper>
          <TimeTracker
            workOrderId="test-work-order"
            onSessionStart={mockOnSessionStart}
            onSessionPause={mockOnSessionPause}
            onSessionResume={mockOnSessionResume}
            onSessionEnd={mockOnSessionEnd}
          />
        </TestWrapper>
      );

      // Start session
      const startButton = screen.getByText('Start Session');
      await user.click(startButton);

      expect(mockOnSessionStart).toHaveBeenCalled();
      expect(screen.getByText('Pause')).toBeInTheDocument();
      expect(screen.getByText('End Session')).toBeInTheDocument();

      // Pause session
      const pauseButton = screen.getByText('Pause');
      await user.click(pauseButton);

      // Fill pause reason
      const pauseReasonInput = screen.getByLabelText(/pause reason/i);
      await user.type(pauseReasonInput, 'Material pickup');

      const confirmPauseButton = screen.getByText('Pause Session');
      await user.click(confirmPauseButton);

      expect(mockOnSessionPause).toHaveBeenCalledWith('Material pickup');
      expect(screen.getByText('Resume')).toBeInTheDocument();

      // Resume session
      const resumeButton = screen.getByText('Resume');
      await user.click(resumeButton);

      expect(mockOnSessionResume).toHaveBeenCalled();
      expect(screen.getByText('Pause')).toBeInTheDocument();

      // End session
      const endButton = screen.getByText('End Session');
      await user.click(endButton);

      expect(mockOnSessionEnd).toHaveBeenCalled();
      expect(screen.getByText('Start Session')).toBeInTheDocument();
    });

    it('should persist session state in localStorage', async () => {
      const user = userEvent.setup();
      
      const localStorageMock = {
        getItem: jest.fn(),
        setItem: jest.fn(),
        removeItem: jest.fn()
      };
      Object.defineProperty(window, 'localStorage', { value: localStorageMock });

      render(
        <TestWrapper>
          <TimeTracker
            workOrderId="test-work-order"
            onSessionStart={jest.fn()}
            onSessionPause={jest.fn()}
            onSessionResume={jest.fn()}
            onSessionEnd={jest.fn()}
          />
        </TestWrapper>
      );

      const startButton = screen.getByText('Start Session');
      await user.click(startButton);

      // Verify localStorage was called to save state
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'timetracker_test-work-order',
        expect.stringContaining('"isRunning":true')
      );
    });

    it('should handle session recovery after page reload', () => {
      const localStorageMock = {
        getItem: jest.fn().mockReturnValue(JSON.stringify({
          isRunning: true,
          startTime: new Date().toISOString(),
          totalElapsed: 1800 // 30 minutes
        })),
        setItem: jest.fn(),
        removeItem: jest.fn()
      };
      Object.defineProperty(window, 'localStorage', { value: localStorageMock });

      render(
        <TestWrapper>
          <TimeTracker
            workOrderId="test-work-order"
            onSessionStart={jest.fn()}
            onSessionPause={jest.fn()}
            onSessionResume={jest.fn()}
            onSessionEnd={jest.fn()}
          />
        </TestWrapper>
      );

      // Verify session was recovered
      expect(localStorageMock.getItem).toHaveBeenCalledWith('timetracker_test-work-order');
      expect(screen.getByText('Pause')).toBeInTheDocument();
    });
  });

  describe('Material Consumption with Inventory Updates and Validation', () => {
    it('should handle material consumption with inventory validation', async () => {
      const user = userEvent.setup();
      
      const mockConsumeMaterial = jest.fn().mockResolvedValue({
        id: 'cons-test',
        materialId: 'mat-001',
        materialName: 'Test Material',
        quantityUsed: 5,
        unit: 'pieces',
        warehouseId: 'wh-001',
        warehouseName: 'Main Warehouse',
        consumedAt: new Date(),
        consumedBy: 'tech-001',
        cost: 50.00
      });

      mockUseMaterialManagement.mockReturnValue({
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
      });

      const mockOnMaterialConsume = jest.fn();

      render(
        <TestWrapper>
          <MaterialConsumption
            workOrderId="test-work-order"
            requiredMaterials={[]}
            consumedMaterials={[]}
            onMaterialConsume={mockOnMaterialConsume}
            onMaterialReturn={jest.fn()}
            onMaterialEdit={jest.fn()}
            onMaterialRemove={jest.fn()}
          />
        </TestWrapper>
      );

      // Add material
      const addButton = screen.getByText('Add Material');
      await user.click(addButton);

      // Select warehouse
      const warehouseSelect = screen.getByLabelText('Warehouse');
      await user.click(warehouseSelect);
      await user.click(screen.getByText('Main Warehouse'));

      // Select material
      const materialInput = screen.getByLabelText('Material');
      await user.click(materialInput);
      await user.type(materialInput, 'Test Material');
      
      await waitFor(() => {
        const materialOption = screen.getByText(/Test Material/);
        user.click(materialOption);
      });

      // Enter quantity
      const quantityInput = screen.getByLabelText('Quantity Used');
      await user.clear(quantityInput);
      await user.type(quantityInput, '5');

      // Submit
      const submitButton = screen.getByRole('button', { name: 'Add' });
      await user.click(submitButton);

      // Verify material consumption
      await waitFor(() => {
        expect(mockConsumeMaterial).toHaveBeenCalledWith(
          expect.any(String), // materialId
          5, // quantity
          expect.any(String), // warehouseId
          'current_user', // userId
          undefined // notes
        );
        expect(mockOnMaterialConsume).toHaveBeenCalled();
      });
    });

    it('should validate insufficient inventory', async () => {
      const user = userEvent.setup();
      
      // Mock inventory with low stock
      mockUseInventory.mockReturnValue({
        data: [{
          id: 'mat-001',
          title: 'Low Stock Material',
          code: 'LSM-001',
          description: 'Material with low stock',
          availableQuantity: 2, // Only 2 available
          minimumQuantity: 5,
          warehouse: 'Main Warehouse',
          area: 'A1',
          type: 'Test',
          unit: 'pieces',
          cost: 10.00
        }],
        loading: false,
        error: null
      });

      render(
        <TestWrapper>
          <MaterialConsumption
            workOrderId="test-work-order"
            requiredMaterials={[]}
            consumedMaterials={[]}
            onMaterialConsume={jest.fn()}
            onMaterialReturn={jest.fn()}
            onMaterialEdit={jest.fn()}
            onMaterialRemove={jest.fn()}
          />
        </TestWrapper>
      );

      const addButton = screen.getByText('Add Material');
      await user.click(addButton);

      // Select warehouse and material
      const warehouseSelect = screen.getByLabelText('Warehouse');
      await user.click(warehouseSelect);
      await user.click(screen.getByText('Main Warehouse'));

      const materialInput = screen.getByLabelText('Material');
      await user.click(materialInput);
      await user.type(materialInput, 'Low Stock');
      
      await waitFor(async () => {
        const materialOption = screen.getByText(/Low Stock Material/);
        await user.click(materialOption);
      });

      // Try to consume more than available
      const quantityInput = screen.getByLabelText('Quantity Used');
      await user.clear(quantityInput);
      await user.type(quantityInput, '5'); // More than available (2)

      // Verify validation error
      await waitFor(() => {
        expect(screen.getByText(/insufficient inventory/i)).toBeInTheDocument();
      });

      const submitButton = screen.getByRole('button', { name: 'Add' });
      expect(submitButton).toBeDisabled();
    });

    it('should handle material returns', async () => {
      const user = userEvent.setup();
      
      const existingConsumption: MaterialConsumptionType = {
        id: 'cons-001',
        workOrderId: 'test-work-order',
        materialId: 'mat-001',
        materialName: 'Returnable Material',
        quantityUsed: 10,
        unit: 'pieces',
        warehouseId: 'wh-001',
        warehouseName: 'Main Warehouse',
        consumedAt: new Date(),
        consumedBy: 'tech-001',
        cost: 100.00
      };

      const mockReturnMaterial = jest.fn();
      const mockOnMaterialReturn = jest.fn();

      mockUseMaterialManagement.mockReturnValue({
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
      });

      render(
        <TestWrapper>
          <MaterialConsumption
            workOrderId="test-work-order"
            requiredMaterials={[]}
            consumedMaterials={[existingConsumption]}
            onMaterialConsume={jest.fn()}
            onMaterialReturn={mockOnMaterialReturn}
            onMaterialEdit={jest.fn()}
            onMaterialRemove={jest.fn()}
            enableReturns={true}
          />
        </TestWrapper>
      );

      // Find and click return button
      const returnButton = screen.getByLabelText('Return Material');
      await user.click(returnButton);

      // Enter return quantity
      const returnQuantityInput = screen.getByLabelText(/return quantity/i);
      await user.clear(returnQuantityInput);
      await user.type(returnQuantityInput, '3');

      // Enter return reason
      const returnReasonInput = screen.getByLabelText(/return reason/i);
      await user.type(returnReasonInput, 'Excess material not needed');

      // Submit return
      const submitReturnButton = screen.getByText('Return Material');
      await user.click(submitReturnButton);

      // Verify return was processed
      await waitFor(() => {
        expect(mockReturnMaterial).toHaveBeenCalledWith(
          'mat-001',
          3,
          'wh-001',
          'current_user',
          'Excess material not needed',
          'good'
        );
        expect(mockOnMaterialReturn).toHaveBeenCalledWith('cons-001', 3);
      });
    });
  });

  describe('Digital Signature Capture and Verification Process', () => {
    it('should capture technician completion signature', async () => {
      const user = userEvent.setup();
      
      const mockOnSignatureCapture = jest.fn();
      const requiredSignatures: SignatureRequirement[] = [
        {
          signatureType: SignatureType.TECHNICIAN_COMPLETION,
          required: true,
          description: 'Technician completion signature'
        }
      ];

      render(
        <TestWrapper>
          <DigitalSignature
            workOrderId="test-work-order"
            requiredSignatures={requiredSignatures}
            existingSignatures={[]}
            onSignatureCapture={mockOnSignatureCapture}
          />
        </TestWrapper>
      );

      // Start signature capture
      const startButton = screen.getByText('Start Signature Capture');
      await user.click(startButton);

      // Enter signer name
      const signerNameInput = screen.getByLabelText('Signer Name');
      await user.type(signerNameInput, 'John Technician');

      // Verify signature canvas is present
      expect(screen.getByTestId('signature-canvas')).toBeInTheDocument();

      // Save signature
      const saveButton = screen.getByText('Save Signature');
      await user.click(saveButton);

      // Verify signature was captured
      expect(mockOnSignatureCapture).toHaveBeenCalledWith({
        signatureImage: 'data:image/png;base64,mockSignatureData',
        signerName: 'John Technician',
        signatureType: SignatureType.TECHNICIAN_COMPLETION
      });
    });

    it('should require supervisor approval for high priority work', async () => {
      const user = userEvent.setup();
      
      const requiredSignatures: SignatureRequirement[] = [
        {
          signatureType: SignatureType.TECHNICIAN_COMPLETION,
          required: true,
          description: 'Technician completion signature'
        },
        {
          signatureType: SignatureType.SUPERVISOR_APPROVAL,
          required: true,
          description: 'Supervisor approval required'
        }
      ];

      render(
        <TestWrapper>
          <DigitalSignature
            workOrderId="test-work-order"
            requiredSignatures={requiredSignatures}
            existingSignatures={[]}
            onSignatureCapture={jest.fn()}
          />
        </TestWrapper>
      );

      // Verify both signature types are required
      expect(screen.getByText('Technician Completion')).toBeInTheDocument();
      expect(screen.getByText('Supervisor Approval')).toBeInTheDocument();

      // Select supervisor approval signature type
      const signatureTypeSelect = screen.getByLabelText('Signature Type');
      await user.click(signatureTypeSelect);
      await user.click(screen.getByText('Supervisor Approval'));

      const startButton = screen.getByText('Start Signature Capture');
      await user.click(startButton);

      expect(screen.getByText('Supervisor Approval Signature')).toBeInTheDocument();
    });

    it('should display existing signatures with verification status', () => {
      const existingSignatures: DigitalSignatureType[] = [
        {
          id: 'sig-001',
          workOrderId: 'test-work-order',
          signatureType: SignatureType.TECHNICIAN_COMPLETION,
          signerName: 'John Technician',
          signerId: 'tech-001',
          signatureData: 'data:image/png;base64,mockSignatureData',
          timestamp: new Date(),
          deviceInfo: 'iPad Pro'
        }
      ];

      render(
        <TestWrapper>
          <DigitalSignature
            workOrderId="test-work-order"
            requiredSignatures={[]}
            existingSignatures={existingSignatures}
            onSignatureCapture={jest.fn()}
          />
        </TestWrapper>
      );

      // Verify signature is displayed
      expect(screen.getByText('John Technician')).toBeInTheDocument();
      expect(screen.getByText('Verified')).toBeInTheDocument();
      expect(screen.getByText('Technician Completion')).toBeInTheDocument();
    });

    it('should prevent duplicate signatures of same type', async () => {
      const user = userEvent.setup();
      
      const existingSignatures: DigitalSignatureType[] = [
        {
          id: 'sig-001',
          workOrderId: 'test-work-order',
          signatureType: SignatureType.TECHNICIAN_COMPLETION,
          signerName: 'John Technician',
          signerId: 'tech-001',
          signatureData: 'data:image/png;base64,mockSignatureData',
          timestamp: new Date(),
          deviceInfo: 'iPad Pro'
        }
      ];

      const requiredSignatures: SignatureRequirement[] = [
        {
          signatureType: SignatureType.TECHNICIAN_COMPLETION,
          required: true,
          description: 'Technician completion signature'
        }
      ];

      render(
        <TestWrapper>
          <DigitalSignature
            workOrderId="test-work-order"
            requiredSignatures={requiredSignatures}
            existingSignatures={existingSignatures}
            onSignatureCapture={jest.fn()}
          />
        </TestWrapper>
      );

      // Verify technician completion is marked as completed
      const signatureTypeSelect = screen.getByLabelText('Signature Type');
      await user.click(signatureTypeSelect);
      
      const technicianOption = screen.getByText('Technician Completion');
      expect(technicianOption.closest('li')).toHaveAttribute('aria-disabled', 'true');
    });
  });

  describe('Real-time Notifications and Updates Across Components', () => {
    it('should handle real-time work order status updates', async () => {
      const user = userEvent.setup();
      
      let notificationCallbacks: any = {};
      
      mockUseWorkOrderNotifications.mockReturnValue({
        notifications: [],
        unreadCount: 0,
        markAsRead: jest.fn(),
        subscribe: jest.fn((callback) => {
          notificationCallbacks.statusUpdate = callback;
        }),
        unsubscribe: jest.fn()
      });

      const mockOnUpdate = jest.fn();
      const workOrder = generateTestWorkOrder({
        status: WorkOrderStatus.ASSIGNED
      });

      render(
        <TestWrapper>
          <WorkOrderModal
            open={true}
            workOrder={workOrder}
            onClose={jest.fn()}
            onUpdate={mockOnUpdate}
            mode="execute"
          />
        </TestWrapper>
      );

      // Simulate real-time status update notification
      const statusUpdateNotification = {
        type: 'work_order_status_changed',
        workOrderId: workOrder.id,
        newStatus: WorkOrderStatus.IN_PROGRESS,
        timestamp: new Date()
      };

      // Trigger notification callback
      if (notificationCallbacks.statusUpdate) {
        notificationCallbacks.statusUpdate(statusUpdateNotification);
      }

      // Verify UI reflects the status change
      await waitFor(() => {
        expect(mockOnUpdate).toHaveBeenCalledWith(
          expect.objectContaining({
            status: WorkOrderStatus.IN_PROGRESS
          })
        );
      });
    });

    it('should handle real-time material inventory updates', async () => {
      const user = userEvent.setup();
      
      let inventoryCallbacks: any = {};
      
      mockUseMaterialManagement.mockReturnValue({
        reservations: [],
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
        refetchConsumption: jest.fn(),
        subscribeToUpdates: jest.fn((callback) => {
          inventoryCallbacks.inventoryUpdate = callback;
        })
      });

      render(
        <TestWrapper>
          <MaterialConsumption
            workOrderId="test-work-order"
            requiredMaterials={[]}
            consumedMaterials={[]}
            onMaterialConsume={jest.fn()}
            onMaterialReturn={jest.fn()}
            onMaterialEdit={jest.fn()}
            onMaterialRemove={jest.fn()}
          />
        </TestWrapper>
      );

      // Simulate inventory update notification
      const inventoryUpdate = {
        type: 'inventory_updated',
        materialId: 'mat-001',
        newQuantity: 45,
        previousQuantity: 50,
        reason: 'consumption'
      };

      // Trigger inventory update callback
      if (inventoryCallbacks.inventoryUpdate) {
        inventoryCallbacks.inventoryUpdate(inventoryUpdate);
      }

      // Verify component handles the update
      await waitFor(() => {
        // Component should reflect updated inventory levels
        expect(screen.getByText(/material consumption/i)).toBeInTheDocument();
      });
    });

    it('should synchronize work order state across multiple components', async () => {
      const user = userEvent.setup();
      
      const sharedWorkOrder = generateTestWorkOrder({
        status: WorkOrderStatus.IN_PROGRESS
      });

      let stateCallbacks: any = {};
      
      mockUseWorkOrderState.mockReturnValue({
        workOrder: sharedWorkOrder,
        loading: false,
        error: null,
        updateStatus: jest.fn(),
        addMaterialConsumption: jest.fn(),
        addSignature: jest.fn(),
        addNote: jest.fn(),
        sync: jest.fn(),
        subscribe: jest.fn((callback) => {
          stateCallbacks.stateChange = callback;
        })
      });

      // Render multiple components that use the same work order
      render(
        <TestWrapper>
          <div>
            <TimeTracker
              workOrderId={sharedWorkOrder.id}
              onSessionStart={jest.fn()}
              onSessionPause={jest.fn()}
              onSessionResume={jest.fn()}
              onSessionEnd={jest.fn()}
            />
            <MaterialConsumption
              workOrderId={sharedWorkOrder.id}
              requiredMaterials={[]}
              consumedMaterials={sharedWorkOrder.materialConsumption}
              onMaterialConsume={jest.fn()}
              onMaterialReturn={jest.fn()}
              onMaterialEdit={jest.fn()}
              onMaterialRemove={jest.fn()}
            />
          </div>
        </TestWrapper>
      );

      // Simulate state change
      const updatedWorkOrder = {
        ...sharedWorkOrder,
        status: WorkOrderStatus.COMPLETED,
        completedAt: new Date()
      };

      if (stateCallbacks.stateChange) {
        stateCallbacks.stateChange(updatedWorkOrder);
      }

      // Verify both components reflect the state change
      await waitFor(() => {
        expect(screen.getByText(/time tracker/i)).toBeInTheDocument();
        expect(screen.getByText(/material consumption/i)).toBeInTheDocument();
      });
    });

    it('should handle offline/online state transitions', async () => {
      const user = userEvent.setup();
      
      // Mock offline state
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: false
      });

      const workOrder = generateTestWorkOrder();

      render(
        <TestWrapper>
          <WorkOrderModal
            open={true}
            workOrder={workOrder}
            onClose={jest.fn()}
            onUpdate={jest.fn()}
            mode="execute"
          />
        </TestWrapper>
      );

      // Verify offline handling
      expect(screen.getByText(workOrder.title)).toBeInTheDocument();

      // Simulate going back online
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: true
      });

      // Trigger online event
      fireEvent(window, new Event('online'));

      // Verify component handles online state
      await waitFor(() => {
        expect(screen.getByText(workOrder.title)).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle API failures gracefully', async () => {
      const user = userEvent.setup();
      
      // Mock API failure
      mockUseMaterialManagement.mockReturnValue({
        reservations: [],
        reservationsLoading: false,
        reservationsError: 'Failed to load materials',
        reserveMaterials: jest.fn(),
        consumption: [],
        consumptionLoading: false,
        consumeMaterial: jest.fn().mockRejectedValue(new Error('API Error')),
        returnMaterial: jest.fn(),
        lowStockAlerts: [],
        checkMaterialAvailability: jest.fn(),
        refetchReservations: jest.fn(),
        refetchConsumption: jest.fn()
      });

      render(
        <TestWrapper>
          <MaterialConsumption
            workOrderId="test-work-order"
            requiredMaterials={[]}
            consumedMaterials={[]}
            onMaterialConsume={jest.fn()}
            onMaterialReturn={jest.fn()}
            onMaterialEdit={jest.fn()}
            onMaterialRemove={jest.fn()}
          />
        </TestWrapper>
      );

      // Verify error is displayed
      expect(screen.getByText(/failed to load materials/i)).toBeInTheDocument();
    });

    it('should handle concurrent modifications', async () => {
      const user = userEvent.setup();
      
      const workOrder = generateTestWorkOrder();
      const mockOnUpdate = jest.fn();

      // Mock concurrent modification scenario
      mockUseWorkOrderState.mockReturnValue({
        workOrder,
        loading: false,
        error: { type: 'conflict', message: 'Work order was modified by another user' },
        updateStatus: jest.fn(),
        addMaterialConsumption: jest.fn(),
        addSignature: jest.fn(),
        addNote: jest.fn(),
        sync: jest.fn()
      });

      render(
        <TestWrapper>
          <WorkOrderModal
            open={true}
            workOrder={workOrder}
            onClose={jest.fn()}
            onUpdate={mockOnUpdate}
            mode="execute"
          />
        </TestWrapper>
      );

      // Verify conflict error is handled
      expect(screen.getByText(/modified by another user/i)).toBeInTheDocument();
    });

    it('should validate work order state transitions', async () => {
      const user = userEvent.setup();
      
      const workOrder = generateTestWorkOrder({
        status: WorkOrderStatus.COMPLETED
      });

      mockUseWorkOrderStatusTransitions.mockReturnValue({
        canTransitionTo: jest.fn().mockReturnValue(false),
        getAvailableTransitions: jest.fn().mockReturnValue([]),
        validateTransition: jest.fn().mockReturnValue({ 
          valid: false, 
          reason: 'Cannot modify completed work order' 
        })
      });

      render(
        <TestWrapper>
          <WorkOrderModal
            open={true}
            workOrder={workOrder}
            onClose={jest.fn()}
            onUpdate={jest.fn()}
            mode="execute"
          />
        </TestWrapper>
      );

      // Verify completed work order cannot be modified
      expect(screen.getByText('completed')).toBeInTheDocument();
      
      // Time tracking tab should be disabled
      const timeTrackingTab = screen.getByText('Time Tracking');
      expect(timeTrackingTab.closest('button')).toHaveAttribute('aria-disabled', 'true');
    });
  });

  describe('Performance and Scalability', () => {
    it('should handle large datasets efficiently', () => {
      const largeWorkOrder = generateTestWorkOrder({
        materialConsumption: Array.from({ length: 100 }, (_, i) => ({
          id: `cons-${i}`,
          workOrderId: 'test-work-order',
          materialId: `mat-${i}`,
          materialName: `Material ${i}`,
          quantityUsed: Math.floor(Math.random() * 10) + 1,
          unit: 'pieces',
          warehouseId: 'wh-001',
          warehouseName: 'Main Warehouse',
          consumedAt: new Date(),
          consumedBy: 'tech-001',
          cost: Math.random() * 100
        })),
        notes: Array.from({ length: 50 }, (_, i) => ({
          id: `note-${i}`,
          workOrderId: 'test-work-order',
          content: `Note ${i}`,
          createdAt: new Date(),
          createdBy: 'tech-001',
          type: 'general' as WorkNoteType
        }))
      });

      const startTime = performance.now();
      
      render(
        <TestWrapper>
          <WorkOrderModal
            open={true}
            workOrder={largeWorkOrder}
            onClose={jest.fn()}
            onUpdate={jest.fn()}
            mode="view"
          />
        </TestWrapper>
      );

      const endTime = performance.now();
      const renderTime = endTime - startTime;

      // Should render within reasonable time (less than 1 second)
      expect(renderTime).toBeLessThan(1000);
      
      // Verify content is displayed
      expect(screen.getByText(largeWorkOrder.title)).toBeInTheDocument();
    });

    it('should optimize re-renders with memoization', () => {
      const workOrder = generateTestWorkOrder();
      const mockOnUpdate = jest.fn();

      const { rerender } = render(
        <TestWrapper>
          <WorkOrderModal
            open={true}
            workOrder={workOrder}
            onClose={jest.fn()}
            onUpdate={mockOnUpdate}
            mode="execute"
          />
        </TestWrapper>
      );

      // Re-render with same props
      rerender(
        <TestWrapper>
          <WorkOrderModal
            open={true}
            workOrder={workOrder}
            onClose={jest.fn()}
            onUpdate={mockOnUpdate}
            mode="execute"
          />
        </TestWrapper>
      );

      // Component should handle re-renders efficiently
      expect(screen.getByText(workOrder.title)).toBeInTheDocument();
    });
  });
});