import { QRCodeContent, MachineProps } from '../types';
import * as QRCode from 'qrcode';

/**
 * Generates QR code content JSON for a machine
 * 
 * @param machine - Machine data containing ID, code, name, and other details
 * @param baseUrl - Base URL of the application (optional, defaults to current origin)
 * @returns QRCodeContent object with machine information and metadata
 * @throws Error if machine data is invalid
 */
export function generateQRCodeContent(
  machine: MachineProps, 
  baseUrl?: string
): QRCodeContent {
  // Validate required machine data
  if (!machine) {
    throw new Error('Machine data is required to generate QR code content');
  }
  
  if (!machine.id) {
    throw new Error('Machine ID is required to generate QR code content');
  }
  
  if (!machine.code) {
    throw new Error('Machine code is required to generate QR code content');
  }
  
  if (!machine.name) {
    throw new Error('Machine name is required to generate QR code content');
  }
  
  // Use provided baseUrl or default to current window location origin
  const appBaseUrl = baseUrl || (typeof window !== 'undefined' ? window.location.origin : '');
  
  // Validate URL format
  if (appBaseUrl && !appBaseUrl.startsWith('http')) {
    throw new Error('Invalid base URL format');
  }
  
  // Generate direct URL to machine details page
  const machineUrl = `${appBaseUrl}/machines/${encodeURIComponent(machine.id)}`;
  
  // Generate timestamp in ISO format
  const generatedAt = new Date().toISOString();
  
  // Create QR code content object
  const qrCodeContent: QRCodeContent = {
    machine_id: machine.id,
    machine_code: machine.code,
    machine_name: machine.name,
    machine_url: machineUrl,
    generated_at: generatedAt,
    platform: 'GMAO Platform'
  };
  
  // Validate the generated content
  if (!validateQRCodeContent(qrCodeContent)) {
    throw new Error('Generated QR code content is invalid');
  }
  
  return qrCodeContent;
}

/**
 * Converts QR code content object to JSON string for QR code generation
 * 
 * @param qrCodeContent - QR code content object
 * @returns JSON string representation of the QR code content
 * @throws Error if content is invalid or too large
 */
export function qrCodeContentToString(qrCodeContent: QRCodeContent): string {
  if (!qrCodeContent) {
    throw new Error('QR code content is required');
  }
  
  if (!validateQRCodeContent(qrCodeContent)) {
    throw new Error('QR code content is invalid');
  }
  
  try {
    const jsonString = JSON.stringify(qrCodeContent, null, 2);
    
    // Check if the content is too large for QR code (approximate limit)
    if (jsonString.length > 2000) {
      throw new Error('QR code content is too large. Consider reducing the amount of data.');
    }
    
    return jsonString;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to convert QR code content to string');
  }
}

/**
 * Validates QR code content to ensure all required fields are present
 * 
 * @param qrCodeContent - QR code content object to validate
 * @returns boolean indicating if the content is valid
 */
export function validateQRCodeContent(qrCodeContent: QRCodeContent): boolean {
  const requiredFields: (keyof QRCodeContent)[] = [
    'machine_id',
    'machine_code', 
    'machine_name',
    'machine_url',
    'generated_at',
    'platform'
  ];
  
  return requiredFields.every(field => {
    const value = qrCodeContent[field];
    return value !== undefined && value !== null && value !== '';
  });
}

/**
 * Parses QR code content from JSON string
 * 
 * @param jsonString - JSON string containing QR code content
 * @returns Parsed QRCodeContent object or null if parsing fails
 */
export function parseQRCodeContent(jsonString: string): QRCodeContent | null {
  try {
    const parsed = JSON.parse(jsonString) as QRCodeContent;
    
    // Validate the parsed content
    if (validateQRCodeContent(parsed)) {
      return parsed;
    }
    
    return null;
  } catch (error) {
    console.error('Failed to parse QR code content:', error);
    return null;
  }
}

/**
 * Generates a filename for QR code download based on machine code and timestamp
 * 
 * @param machineCode - Machine code to include in filename
 * @param timestamp - Optional timestamp (defaults to current time)
 * @param fileExtension - File extension (defaults to 'png')
 * @returns Formatted filename for QR code download
 * @throws Error if machine code is invalid
 */
export function generateQRCodeFilename(
  machineCode: string, 
  timestamp?: Date, 
  fileExtension: string = 'png'
): string {
  if (!machineCode || typeof machineCode !== 'string') {
    throw new Error('Valid machine code is required for filename generation');
  }
  
  // Sanitize machine code for filename (remove invalid characters)
  const sanitizedCode = machineCode.replace(/[^a-zA-Z0-9_-]/g, '_');
  
  if (sanitizedCode.length === 0) {
    throw new Error('Machine code contains no valid characters for filename');
  }
  
  // Validate and sanitize file extension
  const sanitizedExtension = fileExtension.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  if (!sanitizedExtension) {
    throw new Error('Invalid file extension provided');
  }
  
  const date = timestamp || new Date();
  
  try {
    const dateString = date.toISOString().split('T')[0]; // YYYY-MM-DD format
    const timeString = date.toTimeString().split(' ')[0].replace(/:/g, '-'); // HH-MM-SS format
    
    return `qr_code_${sanitizedCode}_${dateString}_${timeString}.${sanitizedExtension}`;
  } catch (error) {
    // Fallback to simple timestamp if date formatting fails
    const fallbackTimestamp = Date.now();
    return `qr_code_${sanitizedCode}_${fallbackTimestamp}.${sanitizedExtension}`;
  }
}

/**
 * Downloads a blob as a file with proper error handling and user feedback
 * 
 * @param blob - The blob to download
 * @param filename - The filename for the download
 * @param onSuccess - Optional success callback
 * @param onError - Optional error callback
 * @throws Error if download fails
 */
export async function downloadBlobAsFile(
  blob: Blob,
  filename: string,
  onSuccess?: (filename: string) => void,
  onError?: (error: Error) => void
): Promise<void> {
  try {
    // Validate inputs
    if (!blob || !(blob instanceof Blob)) {
      throw new Error('Invalid blob provided for download');
    }
    
    if (!filename || typeof filename !== 'string') {
      throw new Error('Valid filename is required for download');
    }
    
    // Check if blob has content
    if (blob.size === 0) {
      throw new Error('Cannot download empty file');
    }
    
    // Validate blob type for QR codes
    const validTypes = ['image/png', 'image/jpeg', 'application/pdf', 'application/octet-stream'];
    if (!validTypes.includes(blob.type) && blob.type !== '') {
      console.warn(`Unexpected blob type: ${blob.type}. Proceeding with download.`);
    }
    
    // Import file-saver dynamically to handle potential import issues
    const { saveAs } = await import('file-saver');
    
    // Perform the download
    saveAs(blob, filename);
    
    // Call success callback if provided
    if (onSuccess) {
      onSuccess(filename);
    }
    
  } catch (error) {
    const downloadError = error instanceof Error 
      ? error 
      : new Error('Unknown error occurred during file download');
    
    console.error('File download failed:', downloadError);
    
    // Call error callback if provided
    if (onError) {
      onError(downloadError);
    } else {
      // Re-throw if no error handler provided
      throw downloadError;
    }
  }
}

/**
 * Converts a data URL to a blob with proper error handling
 * 
 * @param dataUrl - The data URL to convert
 * @returns Promise that resolves to a Blob
 * @throws Error if conversion fails
 */
export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  try {
    if (!dataUrl || typeof dataUrl !== 'string') {
      throw new Error('Valid data URL is required');
    }
    
    if (!dataUrl.startsWith('data:')) {
      throw new Error('Invalid data URL format');
    }
    
    const response = await fetch(dataUrl);
    
    if (!response.ok) {
      throw new Error(`Failed to convert data URL: ${response.status} ${response.statusText}`);
    }
    
    const blob = await response.blob();
    
    if (blob.size === 0) {
      throw new Error('Converted blob is empty');
    }
    
    return blob;
    
  } catch (error) {
    console.error('Data URL to blob conversion failed:', error);
    throw error instanceof Error 
      ? error 
      : new Error('Unknown error occurred during data URL conversion');
  }
}

/**
 * Validates QR code generation parameters
 * 
 * @param content - QR code content string
 * @param options - QR code generation options
 * @returns boolean indicating if parameters are valid
 */
export function validateQRCodeGenerationParams(
  content: string, 
  options?: any
): { isValid: boolean; error?: string } {
  if (!content || typeof content !== 'string') {
    return { isValid: false, error: 'QR code content must be a non-empty string' };
  }
  
  if (content.length === 0) {
    return { isValid: false, error: 'QR code content cannot be empty' };
  }
  
  if (content.length > 2000) {
    return { isValid: false, error: 'QR code content is too large (max 2000 characters)' };
  }
  
  // Validate options if provided
  if (options) {
    if (options.width && (typeof options.width !== 'number' || options.width < 50 || options.width > 1000)) {
      return { isValid: false, error: 'QR code width must be between 50 and 1000 pixels' };
    }
    
    if (options.margin && (typeof options.margin !== 'number' || options.margin < 0 || options.margin > 10)) {
      return { isValid: false, error: 'QR code margin must be between 0 and 10' };
    }
  }
  
  return { isValid: true };
}

/**
 * Safely generates QR code with error handling
 * 
 * @param content - QR code content string
 * @param options - QR code generation options
 * @returns Promise that resolves to QR code data URL or rejects with error
 */
export async function safeGenerateQRCode(
  content: string, 
  options: Partial<{
    width: number;
    margin: number;
    errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
    rendererOpts?: { quality?: number };
  }> = {}
): Promise<string> {
  // Validate parameters
  const validation = validateQRCodeGenerationParams(content, options);
  if (!validation.isValid) {
    throw new Error(validation.error);
  }
  
  // Default options with error correction
  const defaultOptions = {
    width: options.width || 300,
    margin: options.margin || 2,
    color: {
      dark: '#000000',
      light: '#FFFFFF'
    },
    errorCorrectionLevel: (options.errorCorrectionLevel || 'M') as 'M',
    rendererOpts: options.rendererOpts
  };
  
  try {
    const result = await QRCode.toDataURL(content, defaultOptions);
    return result;
  } catch (error) {
    console.error('QR code generation failed:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('too large') || error.message.includes('size')) {
        throw new Error('QR code content is too large to generate');
      } else if (error.message.includes('invalid') || error.message.includes('format')) {
        throw new Error('Invalid QR code content format');
      } else {
        throw new Error(`QR code generation failed: ${error.message}`);
      }
    }
    
    throw new Error('Unknown error occurred during QR code generation');
  }
}