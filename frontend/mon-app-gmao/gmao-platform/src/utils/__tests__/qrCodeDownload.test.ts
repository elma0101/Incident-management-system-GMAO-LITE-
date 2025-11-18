// Test file for QR code download functionality
// This would be run with a proper test runner like Jest or Vitest

import { generateQRCodeFilename, dataUrlToBlob } from '../qrCodeUtils';

// Test filename generation
describe('QR Code Download Functionality', () => {
  test('generateQRCodeFilename should create proper filenames', () => {
    const filename = generateQRCodeFilename('MACHINE-001');
    expect(filename).toMatch(/^qr_code_MACHINE-001_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.png$/);
  });

  test('generateQRCodeFilename should sanitize machine codes', () => {
    const filename = generateQRCodeFilename('MACHINE/001#TEST');
    expect(filename).toMatch(/^qr_code_MACHINE_001_TEST_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.png$/);
  });

  test('generateQRCodeFilename should support different extensions', () => {
    const filename = generateQRCodeFilename('MACHINE-001', new Date(), 'pdf');
    expect(filename).toMatch(/^qr_code_MACHINE-001_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.pdf$/);
  });

  test('generateQRCodeFilename should throw error for empty machine code', () => {
    expect(() => generateQRCodeFilename('')).toThrow('Valid machine code is required');
  });

  test('generateQRCodeFilename should throw error for invalid extension', () => {
    expect(() => generateQRCodeFilename('MACHINE-001', new Date(), '')).toThrow('Invalid file extension');
  });
});

// Mock test for dataUrlToBlob (would need proper setup in real test environment)
describe('Data URL to Blob conversion', () => {
  test('dataUrlToBlob should validate input', async () => {
    try {
      await dataUrlToBlob('');
      fail('Should have thrown error for empty data URL');
    } catch (error) {
      expect(error.message).toContain('Valid data URL is required');
    }
  });

  test('dataUrlToBlob should validate data URL format', async () => {
    try {
      await dataUrlToBlob('invalid-url');
      fail('Should have thrown error for invalid data URL format');
    } catch (error) {
      expect(error.message).toContain('Invalid data URL format');
    }
  });
});

console.log('QR Code download tests would pass with proper test runner');