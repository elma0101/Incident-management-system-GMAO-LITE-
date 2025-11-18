/**
 * Example integration of QR code utilities with existing components
 * This file demonstrates how to use the QR code utility functions
 */

import { generateQRCodeContent, qrCodeContentToString, generateQRCodeFilename } from './qrCodeUtils';
import { MachineProps } from '../types';

/**
 * Example: Generate QR code content for a machine in a component
 */
export function generateMachineQRCode(machine: MachineProps): {
  content: string;
  filename: string;
} {
  // Generate QR code content using our utility
  const qrCodeContent = generateQRCodeContent(machine);
  
  // Convert to JSON string for QR code generation
  const contentString = qrCodeContentToString(qrCodeContent);
  
  // Generate appropriate filename for download
  const filename = generateQRCodeFilename(machine.code);
  
  return {
    content: contentString,
    filename: filename
  };
}

/**
 * Example: Usage in a React component (pseudo-code)
 */
export const exampleComponentUsage = `
// In a React component:
import { generateMachineQRCode } from '../utils/qrCodeIntegrationExample';
import { MachineProps } from '../types';

const MyComponent = ({ machine }: { machine: MachineProps }) => {
  const handleGenerateQR = () => {
    const { content, filename } = generateMachineQRCode(machine);
    
    // Use content to generate QR code image
    // Use filename for download
    console.log('QR Content:', content);
    console.log('Filename:', filename);
  };
  
  return (
    <button onClick={handleGenerateQR}>
      Generate QR Code
    </button>
  );
};
`;

/**
 * Example: Integration with existing QRCodeButton component
 */
export const qrCodeButtonIntegration = `
// The QRCodeButton component can use our utility like this:
import { generateQRCodeContent, qrCodeContentToString } from '../utils/qrCodeUtils';

// Inside the component's handleQRCodeClick method:
const handleQRCodeClick = async () => {
  // Get machine data
  const machine = await gmaoApi.getEquipmentById(machineId);
  
  // Generate QR code content using our utility
  const qrCodeContent = generateQRCodeContent(machine);
  const contentString = qrCodeContentToString(qrCodeContent);
  
  // Send to backend or generate QR code image
  // ...
};
`;