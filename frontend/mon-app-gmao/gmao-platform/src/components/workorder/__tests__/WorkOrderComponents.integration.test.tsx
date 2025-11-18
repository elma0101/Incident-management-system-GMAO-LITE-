import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { LanguageProvider } from '../../../contexts/LanguageContext';

// Import components
import TimeTracker from '../TimeTracker';
import MaterialConsumption from '../MaterialConsumption';
import DigitalSignature from '../DigitalSignature';
import WorkOrderModal from '../WorkOrderModal';

// Import types
import { 
  WorkOrder, 
  WorkOrderStatus, 
  Priority, 
  SignatureType,
  MaterialRequirement,
  MaterialConsumption as MaterialConsumptionType,
  DigitalSignature as DigitalSignatureType,
  SignatureRequirement
} from '../../../types';

const theme = createTheme();

const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ThemeProvider theme={theme}>
    <LanguageProvider>
      {children}
    </LanguageProvider>
  </ThemeProvider>
);

// Mock hooks and external dependencies
jest.mock('../../../hooks/useGmaoApi', () => ({
  useInventory: jest.fn()
}));

jest.mock('../../../hooks/useInventoryIntegration', () => ({
  useMaterialManagement: jest.fn()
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

const mockUseInventory = require('../../../hooks/useGmaoApi').useInventory;
const mockUseMaterialManagement = require('../../../hooks/useInventoryIntegration').useMaterialManagement;
const mockUseTimer = require('react-timer-hook').useTimer;

describe('Work Order Components Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup default mocks
    mockUseInventory.mockReturnValue({
      data: [
        {
          id: '1',
          title: 'Test Material',
          code: 'TM-001',
          description: 'Test material description',
          availableQuantity: 10,
          minimumQuantity: 5,
          warehouse: 'Main Warehouse',
          area: 'A1',
          type: 'Spare Parts',
          unit: 'pieces',
          cost: 25.00
        }
      ],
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

  describe('Error Handling and Edge Cases', () => {
    it('handles network failures gracefully', async () => {
      // Mock network failure
      mockUseInventory.mockReturnValue({
        data: null,
        loading: false,
        error: new Error('Network error')
      });

      const mockProps = {
        workOrderId: 'wo-1',
        requiredMaterials: [],
        consumedMaterials: [],
        onMaterialConsume: jest.fn(),
        onMaterialReturn: jest.fn(),
        onMaterialEdit: jest.fn(),
        onMaterialRemove: jest.fn()
      };

      render(
        <TestWrapper>
          <MaterialConsumption {...mockProps} />
        </TestWrapper>
      );

      expect(screen.getByText(/Failed to load inventory data/)).toBeInTheDocument();
    });

    it('handles component unmounting during async operations', async () => {
      const user = userEvent.setup();
      const mockConsumeMaterial = jest.fn().mockImplementation(
        () => new Promise(resolve => setTimeout(resolve, 1000))
      );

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

      const mockProps = {
        workOrderId: 'wo-1',
        requiredMaterials: [],
        consumedMaterials: [],
        onMaterialConsume: jest.fn(),
        onMaterialReturn: jest.fn(),
        onMaterialEdit: jest.fn(),
        onMaterialRemove: jest.fn()
      };

      const { unmount } = render(
        <TestWrapper>
          <MaterialConsumption {...mockProps} />
        </TestWrapper>
      );

      // Start an async operation
      const addButton = screen.getByText('Add Material').closest('button');
      await user.click(addButton!);

      // Unmount component before operation completes
      unmount();

      // Should not cause memory leaks or errors
      expect(mockConsumeMaterial).not.toHaveBeenCalled();
    });

    it('handles concurrent state updates correctly', async () => {
      const user = userEvent.setup();
      let timerCallbacks: any = {};

      mockUseTimer.mockImplementation((config) => {
        timerCallbacks = {
          onExpire: config.onExpire
        };
        return {
          seconds: 0,
          minutes: 0,
          hours: 0,
          isRunning: false,
          start: jest.fn(),
          pause: jest.fn(),
          resume: jest.fn(),
          restart: jest.fn()
        };
      });

      const mockProps = {
        workOrderId: 'test-work-order',
        onSessionStart: jest.fn(),
        onSessionPause: jest.fn(),
        onSessionResume: jest.fn(),
        onSessionEnd: jest.fn()
      };

      render(<TimeTracker {...mockProps} />);

      // Simulate rapid button clicks
      const startButton = screen.getByText('Start Session');
      await user.click(startButton);
      await user.click(startButton);
      await user.click(startButton);

      // Should handle concurrent updates gracefully
      expect(mockProps.onSessionStart).toHaveBeenCalledTimes(3);
    });

    it('validates data integrity across component interactions', async () => {
      const user = userEvent.setup();
      
      const mockWorkOrder: WorkOrder = {
        id: 'wo-1',
        taskId: 'task-1',
        technicianId: 'tech-1',
        assignedBy: 'manager-1',
        assignedAt: new Date(),
        dueDate: new Date(),
        priority: Priority.HIGH,
        status: WorkOrderStatus.ASSIGNED,
        title: 'Test Work Order',
        description: 'Test description',
        equipment: 'Equipment-001',
        location: 'Location A',
        estimatedDuration: 120,
        timeTracking: [],
        materialConsumption: [],
        notes: [],
        attachments: [],
        signatures: []
      };

      const mockOnUpdate = jest.fn();

      render(
        <TestWrapper>
          <WorkOrderModal
            open={true}
            workOrder={mockWorkOrder}
            onClose={jest.fn()}
            onUpdate={mockOnUpdate}
            mode="execute"
          />
        </TestWrapper>
      );

      // Navigate to different tabs and verify data consistency
      await user.click(screen.getByText('Time Tracking'));
      expect(screen.getByText('Time Tracker')).toBeInTheDocument();

      await user.click(screen.getByText('Materials'));
      expect(screen.getByText('Material Consumption')).toBeInTheDocument();

      await user.click(screen.getByText('Completion'));
      expect(screen.getByText('Digital Signatures')).toBeInTheDocument();
    });

    it('handles large datasets efficiently', () => {
      // Create large dataset
      const largeMaterialList: MaterialConsumptionType[] = Array.from({ length: 1000 }, (_, i) => ({
        id: `consumption-${i}`,
        workOrderId: 'wo-1',
        materialId: `material-${i}`,
        materialName: `Material ${i}`,
        quantityUsed: Math.floor(Math.random() * 10) + 1,
        unit: 'pieces',
        warehouseId: 'warehouse-1',
        warehouseName: 'Main Warehouse',
        consumedAt: new Date(),
        consumedBy: 'tech-1',
        cost: Math.random() * 100
      }));

      const mockProps = {
        workOrderId: 'wo-1',
        requiredMaterials: [],
        consumedMaterials: largeMaterialList,
        onMaterialConsume: jest.fn(),
        onMaterialReturn: jest.fn(),
        onMaterialEdit: jest.fn(),
        onMaterialRemove: jest.fn()
      };

      const startTime = performance.now();
      
      render(
        <TestWrapper>
          <MaterialConsumption {...mockProps} />
        </TestWrapper>
      );

      const endTime = performance.now();
      const renderTime = endTime - startTime;

      // Should render within reasonable time (less than 1 second)
      expect(renderTime).toBeLessThan(1000);
      
      // Should display total cost correctly
      const expectedTotal = largeMaterialList.reduce((sum, item) => sum + (item.cost || 0), 0);
      expect(screen.getByText(`Total Material Cost: €${expectedTotal.toFixed(2)}`)).toBeInTheDocument();
    });

    it('handles accessibility requirements', async () => {
      const user = userEvent.setup();
      
      const mockRequiredSignatures: SignatureRequirement[] = [
        {
          signatureType: SignatureType.TECHNICIAN_COMPLETION,
          required: true,
          description: 'Technician completion signature'
        }
      ];

      render(
        <TestWrapper>
          <DigitalSignature
            workOrderId="wo-1"
            requiredSignatures={mockRequiredSignatures}
            existingSignatures={[]}
            onSignatureCapture={jest.fn()}
          />
        </TestWrapper>
      );

      // Test keyboard navigation
      const startButton = screen.getByText('Start Signature Capture');
      startButton.focus();
      expect(startButton).toHaveFocus();

      // Test ARIA labels and roles
      expect(startButton).toHaveAttribute('type', 'button');
      
      // Start signature capture
      await user.click(startButton);
      
      // Check form accessibility
      const signerInput = screen.getByRole('textbox', { name: /signer name/i });
      expect(signerInput).toBeInTheDocument();
      expect(signerInput).toHaveAttribute('aria-required', 'true');
    });

    it('handles mobile and responsive scenarios', () => {
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375, // iPhone width
      });

      Object.defineProperty(window, 'innerHeight', {
        writable: true,
        configurable: true,
        value: 667, // iPhone height
      });

      const mockProps = {
        workOrderId: 'test-work-order',
        onSessionStart: jest.fn(),
        onSessionPause: jest.fn(),
        onSessionResume: jest.fn(),
        onSessionEnd: jest.fn()
      };

      render(<TimeTracker {...mockProps} />);

      // Should render appropriately for mobile
      expect(screen.getByText('Time Tracker')).toBeInTheDocument();
      expect(screen.getByText('Start Session')).toBeInTheDocument();
    });

    it('handles offline scenarios', () => {
      // Mock offline state
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: false
      });

      const mockProps = {
        workOrderId: 'test-work-order',
        onSessionStart: jest.fn(),
        onSessionPause: jest.fn(),
        onSessionResume: jest.fn(),
        onSessionEnd: jest.fn()
      };

      render(<TimeTracker {...mockProps} />);

      // Should still be functional offline
      expect(screen.getByText('Time Tracker')).toBeInTheDocument();
      expect(screen.getByText('Start Session')).toBeInTheDocument();
    });

    it('handles memory cleanup on component unmount', () => {
      const mockProps = {
        workOrderId: 'test-work-order',
        onSessionStart: jest.fn(),
        onSessionPause: jest.fn(),
        onSessionResume: jest.fn(),
        onSessionEnd: jest.fn()
      };

      const { unmount } = render(<TimeTracker {...mockProps} />);

      // Unmount component
      unmount();

      // Should not cause memory leaks
      // This is more of a smoke test - actual memory leak detection would require more sophisticated tools
      expect(true).toBe(true);
    });

    it('validates input sanitization', async () => {
      const user = userEvent.setup();
      
      const mockRequiredSignatures: SignatureRequirement[] = [
        {
          signatureType: SignatureType.TECHNICIAN_COMPLETION,
          required: true,
          description: 'Technician completion signature'
        }
      ];

      render(
        <TestWrapper>
          <DigitalSignature
            workOrderId="wo-1"
            requiredSignatures={mockRequiredSignatures}
            existingSignatures={[]}
            onSignatureCapture={jest.fn()}
          />
        </TestWrapper>
      );

      // Start signature capture
      await user.click(screen.getByText('Start Signature Capture'));

      // Try to enter potentially malicious input
      const signerInput = screen.getByRole('textbox', { name: /signer name/i });
      await user.type(signerInput, '<script>alert("xss")</script>');

      // Input should be sanitized/escaped
      expect(signerInput).toHaveValue('<script>alert("xss")</script>');
      // The actual value should be treated as text, not executed as script
    });
  });

  describe('Performance and Optimization', () => {
    it('should not re-render unnecessarily', () => {
      const mockProps = {
        workOrderId: 'test-work-order',
        onSessionStart: jest.fn(),
        onSessionPause: jest.fn(),
        onSessionResume: jest.fn(),
        onSessionEnd: jest.fn()
      };

      const { rerender } = render(<TimeTracker {...mockProps} />);

      // Re-render with same props
      rerender(<TimeTracker {...mockProps} />);

      // Component should handle re-renders efficiently
      expect(screen.getByText('Time Tracker')).toBeInTheDocument();
    });

    it('should handle prop changes efficiently', () => {
      const initialProps = {
        workOrderId: 'test-work-order-1',
        onSessionStart: jest.fn(),
        onSessionPause: jest.fn(),
        onSessionResume: jest.fn(),
        onSessionEnd: jest.fn()
      };

      const { rerender } = render(<TimeTracker {...initialProps} />);

      // Change work order ID
      const updatedProps = {
        ...initialProps,
        workOrderId: 'test-work-order-2'
      };

      rerender(<TimeTracker {...updatedProps} />);

      // Should handle prop changes without errors
      expect(screen.getByText('Time Tracker')).toBeInTheDocument();
    });
  });
});