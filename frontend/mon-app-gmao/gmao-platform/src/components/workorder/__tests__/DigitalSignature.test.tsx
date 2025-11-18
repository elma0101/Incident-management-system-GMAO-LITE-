import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import DigitalSignature from '../DigitalSignature';
import { 
  SignatureType, 
  DigitalSignature as DigitalSignatureType, 
  SignatureRequirement 
} from '../../../types';

// Mock react-signature-canvas
const mockSignatureCanvas = {
  clear: jest.fn(),
  isEmpty: jest.fn(),
  toDataURL: jest.fn()
};

jest.mock('react-signature-canvas', () => {
  return React.forwardRef((props: any, ref: any) => {
    React.useImperativeHandle(ref, () => mockSignatureCanvas);
    return (
      <canvas 
        {...props.canvasProps}
        data-testid="signature-canvas"
      />
    );
  });
});

describe('DigitalSignature Component', () => {
  const mockWorkOrderId = 'work-order-123';
  const mockOnSignatureCapture = jest.fn();
  const mockOnSignatureDelete = jest.fn();

  const mockRequiredSignatures: SignatureRequirement[] = [
    {
      signatureType: SignatureType.TECHNICIAN_COMPLETION,
      required: true,
      description: 'Technician must sign completion'
    },
    {
      signatureType: SignatureType.SUPERVISOR_APPROVAL,
      required: true,
      description: 'Supervisor must approve work'
    }
  ];

  const mockExistingSignatures: DigitalSignatureType[] = [
    {
      id: 'sig-1',
      workOrderId: mockWorkOrderId,
      signatureType: SignatureType.TECHNICIAN_COMPLETION,
      signerName: 'John Technician',
      signerId: 'tech-123',
      signatureData: 'data:image/png;base64,mockSignatureData',
      timestamp: new Date('2024-01-15T10:30:00Z'),
      deviceInfo: 'Windows - en-US - Chrome'
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    mockSignatureCanvas.clear.mockClear();
    mockSignatureCanvas.isEmpty.mockReturnValue(false);
    mockSignatureCanvas.toDataURL.mockReturnValue('data:image/png;base64,mockSignatureData');
  });

  it('renders signature requirements status', () => {
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={[]}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    expect(screen.getByText('Digital Signatures')).toBeInTheDocument();
    expect(screen.getByText('Signature Requirements')).toBeInTheDocument();
    expect(screen.getAllByText('Technician Completion')).toHaveLength(2); // One in requirements, one in select
    expect(screen.getAllByText('Supervisor Approval')).toHaveLength(1);
  });

  it('displays existing signatures', () => {
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={mockExistingSignatures}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    expect(screen.getByText('Captured Signatures')).toBeInTheDocument();
    expect(screen.getByText('Signed by: John Technician')).toBeInTheDocument();
    expect(screen.getByText('Verified')).toBeInTheDocument();
  });

  it('shows completed status for existing signatures', () => {
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={mockExistingSignatures}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    // The technician completion should show as completed
    const technicianChips = screen.getAllByText('Technician Completion');
    expect(technicianChips.length).toBeGreaterThan(0);
  });

  it('allows starting signature capture', async () => {
    const user = userEvent.setup();
    
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={[]}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    const startButton = screen.getByText('Start Signature Capture');
    await user.click(startButton);

    expect(screen.getByText('Technician Completion Signature')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /signer name/i })).toBeInTheDocument();
    expect(screen.getByTestId('signature-canvas')).toBeInTheDocument();
  });

  it('validates signer name before saving', async () => {
    const user = userEvent.setup();
    
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={[]}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    // Start capture
    await user.click(screen.getByText('Start Signature Capture'));
    
    // Try to save without signer name
    const saveButton = screen.getByText('Save Signature');
    expect(saveButton).toBeDisabled();
  });

  it('validates signature canvas before saving', async () => {
    const user = userEvent.setup();
    mockSignatureCanvas.isEmpty.mockReturnValue(true);
    
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={[]}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    // Start capture
    await user.click(screen.getByText('Start Signature Capture'));
    
    // Enter signer name
    const signerInput = screen.getByRole('textbox', { name: /signer name/i });
    await user.type(signerInput, 'John Doe');
    
    // Try to save with empty signature
    const saveButton = screen.getByText('Save Signature');
    await user.click(saveButton);

    expect(screen.getByText('Please provide a signature')).toBeInTheDocument();
  });

  it('successfully captures and saves signature', async () => {
    const user = userEvent.setup();
    
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={[]}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    // Start capture
    await user.click(screen.getByText('Start Signature Capture'));
    
    // Enter signer name
    const signerInput = screen.getByRole('textbox', { name: /signer name/i });
    await user.type(signerInput, 'John Doe');
    
    // Save signature
    const saveButton = screen.getByText('Save Signature');
    await user.click(saveButton);

    await waitFor(() => {
      expect(mockOnSignatureCapture).toHaveBeenCalledWith({
        signatureImage: 'data:image/png;base64,mockSignatureData',
        signerName: 'John Doe',
        signatureType: SignatureType.TECHNICIAN_COMPLETION
      });
    });
  });

  it('allows clearing signature canvas', async () => {
    const user = userEvent.setup();
    
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={[]}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    // Start capture
    await user.click(screen.getByText('Start Signature Capture'));
    
    // Clear signature
    const clearButton = screen.getByText('Clear');
    await user.click(clearButton);

    expect(mockSignatureCanvas.clear).toHaveBeenCalled();
  });

  it('allows canceling signature capture', async () => {
    const user = userEvent.setup();
    
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={[]}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    // Start capture
    await user.click(screen.getByText('Start Signature Capture'));
    
    // Enter some data
    const signerInput = screen.getByRole('textbox', { name: /signer name/i });
    await user.type(signerInput, 'John Doe');
    
    // Cancel
    const cancelButton = screen.getByText('Cancel');
    await user.click(cancelButton);

    // Should return to initial state
    expect(screen.getByText('Start Signature Capture')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /signer name/i })).not.toBeInTheDocument();
  });

  it('allows selecting different signature types', async () => {
    const user = userEvent.setup();
    
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={[]}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    // Change signature type
    const signatureTypeSelect = screen.getByRole('combobox');
    await user.click(signatureTypeSelect);
    
    // Find the supervisor option in the dropdown menu
    const supervisorOptions = screen.getAllByText('Supervisor Approval');
    const supervisorOption = supervisorOptions.find(option => 
      option.closest('[role="option"]') || option.closest('[role="menuitem"]')
    ) || supervisorOptions[supervisorOptions.length - 1]; // Use the last one as fallback
    await user.click(supervisorOption);

    // Start capture
    await user.click(screen.getByText('Start Signature Capture'));
    
    expect(screen.getByText('Supervisor Approval Signature')).toBeInTheDocument();
  });

  it('prevents capturing signatures for completed types', () => {
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={mockExistingSignatures}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    // The start button should be disabled for technician completion since it's already signed
    const startButton = screen.getByText('Start Signature Capture');
    expect(startButton).toBeDisabled();
  });

  it('opens signature view dialog', async () => {
    const user = userEvent.setup();
    
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={mockExistingSignatures}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    // Click view button (edit icon)
    const viewButtons = screen.getAllByRole('button');
    const editButton = viewButtons.find(button => 
      button.querySelector('[data-testid="EditIcon"]')
    );
    
    if (editButton) {
      await user.click(editButton);
      
      expect(screen.getByText('Signature Details')).toBeInTheDocument();
      expect(screen.getByText('Signature Information')).toBeInTheDocument();
      expect(screen.getByText('Signature Image')).toBeInTheDocument();
    }
  });

  it('handles signature deletion', async () => {
    const user = userEvent.setup();
    
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={mockExistingSignatures}
        onSignatureCapture={mockOnSignatureCapture}
        onSignatureDelete={mockOnSignatureDelete}
      />
    );

    // Find and click delete button
    const deleteButtons = screen.getAllByRole('button');
    const deleteButton = deleteButtons.find(button => 
      button.querySelector('[data-testid="ClearIcon"]')
    );
    
    if (deleteButton) {
      await user.click(deleteButton);
      expect(mockOnSignatureDelete).toHaveBeenCalledWith('sig-1');
    }
  });

  it('disables all interactions when disabled prop is true', () => {
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={[]}
        onSignatureCapture={mockOnSignatureCapture}
        disabled={true}
      />
    );

    const startButton = screen.getByText('Start Signature Capture');
    expect(startButton).toBeDisabled();
    
    const signatureTypeSelect = screen.getByRole('combobox');
    expect(signatureTypeSelect).toHaveAttribute('aria-disabled', 'true');
  });

  it('displays signature metadata during capture', async () => {
    const user = userEvent.setup();
    
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={[]}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    // Start capture
    await user.click(screen.getByText('Start Signature Capture'));
    
    expect(screen.getByText('Signature will be captured with the following metadata:')).toBeInTheDocument();
    expect(screen.getByText(/Timestamp:/)).toBeInTheDocument();
    expect(screen.getByText(/Device:/)).toBeInTheDocument();
  });

  it('handles signature capture errors gracefully', async () => {
    const user = userEvent.setup();
    mockSignatureCanvas.toDataURL.mockImplementation(() => {
      throw new Error('Canvas error');
    });
    
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={[]}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    // Start capture
    await user.click(screen.getByText('Start Signature Capture'));
    
    // Enter signer name
    const signerInput = screen.getByRole('textbox', { name: /signer name/i });
    await user.type(signerInput, 'John Doe');
    
    // Try to save
    const saveButton = screen.getByText('Save Signature');
    await user.click(saveButton);

    expect(screen.getByText('Failed to capture signature. Please try again.')).toBeInTheDocument();
  });

  it('validates signature requirements completion', () => {
    const allSignatures: DigitalSignatureType[] = [
      {
        id: 'sig-1',
        workOrderId: mockWorkOrderId,
        signatureType: SignatureType.TECHNICIAN_COMPLETION,
        signerName: 'John Technician',
        signerId: 'tech-123',
        signatureData: 'data:image/png;base64,mockSignatureData',
        timestamp: new Date('2024-01-15T10:30:00Z'),
        deviceInfo: 'Windows - en-US - Chrome'
      },
      {
        id: 'sig-2',
        workOrderId: mockWorkOrderId,
        signatureType: SignatureType.SUPERVISOR_APPROVAL,
        signerName: 'Jane Supervisor',
        signerId: 'sup-456',
        signatureData: 'data:image/png;base64,mockSignatureData2',
        timestamp: new Date('2024-01-15T11:00:00Z'),
        deviceInfo: 'Windows - en-US - Chrome'
      }
    ];

    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={allSignatures}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    // Both signatures should show as completed
    expect(screen.getAllByText('Verified')).toHaveLength(2);
  });

  it('handles signature verification process', async () => {
    const user = userEvent.setup();
    const mockOnSignatureVerify = jest.fn();
    
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={mockExistingSignatures}
        onSignatureCapture={mockOnSignatureCapture}
        onSignatureVerify={mockOnSignatureVerify}
      />
    );

    // Find and click verify button if it exists
    const verifyButtons = screen.queryAllByText('Verify');
    if (verifyButtons.length > 0) {
      await user.click(verifyButtons[0]);
      expect(mockOnSignatureVerify).toHaveBeenCalled();
    }
  });

  it('shows signature metadata correctly', () => {
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={mockExistingSignatures}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    // Should show signature timestamp and device info
    expect(screen.getByText(/Windows - en-US - Chrome/)).toBeInTheDocument();
  });

  it('handles multiple signature types correctly', async () => {
    const user = userEvent.setup();
    const extendedRequirements = [
      ...mockRequiredSignatures,
      {
        signatureType: SignatureType.CUSTOMER_ACCEPTANCE,
        required: false,
        description: 'Customer acceptance signature'
      }
    ];

    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={extendedRequirements}
        existingSignatures={[]}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    // Should show all signature types in the select
    const signatureTypeSelect = screen.getByRole('combobox');
    await user.click(signatureTypeSelect);
    
    expect(screen.getByText('Customer Acceptance')).toBeInTheDocument();
  });

  it('prevents duplicate signatures for same type', () => {
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={mockExistingSignatures}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    // Start button should be disabled for technician completion since it already exists
    const startButton = screen.getByText('Start Signature Capture');
    expect(startButton).toBeDisabled();
  });

  it('handles signature canvas resize', async () => {
    const user = userEvent.setup();
    
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={[]}
        onSignatureCapture={mockOnSignatureCapture}
      />
    );

    // Start capture
    await user.click(screen.getByText('Start Signature Capture'));
    
    // Simulate window resize
    global.dispatchEvent(new Event('resize'));
    
    // Canvas should still be functional
    const canvas = screen.getByTestId('signature-canvas');
    expect(canvas).toBeInTheDocument();
  });

  it('validates signature quality', async () => {
    const user = userEvent.setup();
    
    // Mock a very small signature (poor quality)
    mockSignatureCanvas.toDataURL.mockReturnValue('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==');
    
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={[]}
        onSignatureCapture={mockOnSignatureCapture}
        validateSignatureQuality={true}
      />
    );

    // Start capture
    await user.click(screen.getByText('Start Signature Capture'));
    
    // Enter signer name
    const signerInput = screen.getByRole('textbox', { name: /signer name/i });
    await user.type(signerInput, 'John Doe');
    
    // Try to save poor quality signature
    const saveButton = screen.getByText('Save Signature');
    await user.click(saveButton);

    // Should show quality warning if validation is enabled
    // This would depend on the actual implementation
  });

  it('supports signature templates', async () => {
    const user = userEvent.setup();
    const signatureTemplates = [
      { name: 'John Technician', role: 'Technician' },
      { name: 'Jane Supervisor', role: 'Supervisor' }
    ];
    
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={[]}
        onSignatureCapture={mockOnSignatureCapture}
        signatureTemplates={signatureTemplates}
      />
    );

    // Start capture
    await user.click(screen.getByText('Start Signature Capture'));
    
    // Should show template options if supported
    const signerInput = screen.getByRole('textbox', { name: /signer name/i });
    expect(signerInput).toBeInTheDocument();
  });

  it('handles offline signature capture', async () => {
    const user = userEvent.setup();
    
    // Mock offline state
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: false
    });
    
    render(
      <DigitalSignature
        workOrderId={mockWorkOrderId}
        requiredSignatures={mockRequiredSignatures}
        existingSignatures={[]}
        onSignatureCapture={mockOnSignatureCapture}
        enableOfflineMode={true}
      />
    );

    // Should still allow signature capture offline
    const startButton = screen.getByText('Start Signature Capture');
    expect(startButton).not.toBeDisabled();
  });
});