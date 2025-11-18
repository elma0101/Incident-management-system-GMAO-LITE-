import { 
  generateQRCodeContent, 
  qrCodeContentToString, 
  validateQRCodeContent, 
  parseQRCodeContent,
  generateQRCodeFilename 
} from './qrCodeUtils';
import { MachineProps } from '../types';

// Demo function to test QR code utility functions
export function demonstrateQRCodeUtils() {
  console.log('=== QR Code Utils Demonstration ===');
  
  // Mock machine data for demonstration
  const mockMachine: MachineProps = {
    id: 'machine-123',
    code: 'MC001',
    name: 'Test Machine',
    type: 'Pump',
    location: 'Building A',
    status: 'active',
    downtime: 0,
    maintenanceTasks: 2
  };

  // 1. Generate QR code content
  console.log('\n1. Generating QR code content:');
  const qrCodeContent = generateQRCodeContent(mockMachine, 'https://gmao.example.com');
  console.log('Generated content:', qrCodeContent);

  // 2. Convert to JSON string
  console.log('\n2. Converting to JSON string:');
  const jsonString = qrCodeContentToString(qrCodeContent);
  console.log('JSON string:', jsonString);

  // 3. Validate QR code content
  console.log('\n3. Validating QR code content:');
  const isValid = validateQRCodeContent(qrCodeContent);
  console.log('Is valid:', isValid);

  // 4. Parse QR code content from JSON
  console.log('\n4. Parsing QR code content from JSON:');
  const parsedContent = parseQRCodeContent(jsonString);
  console.log('Parsed content:', parsedContent);
  console.log('Parsing successful:', parsedContent !== null);

  // 5. Generate filename
  console.log('\n5. Generating QR code filename:');
  const filename = generateQRCodeFilename(mockMachine.code);
  console.log('Generated filename:', filename);

  // 6. Test with custom timestamp
  const customTimestamp = new Date('2025-02-09T10:30:45.000Z');
  const customFilename = generateQRCodeFilename(mockMachine.code, customTimestamp);
  console.log('Custom timestamp filename:', customFilename);

  console.log('\n=== Demonstration Complete ===');
  
  return {
    qrCodeContent,
    jsonString,
    isValid,
    parsedContent,
    filename,
    customFilename
  };
}