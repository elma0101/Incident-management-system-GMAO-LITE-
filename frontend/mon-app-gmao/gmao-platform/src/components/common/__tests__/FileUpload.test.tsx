import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FileUpload from '../FileUpload';
import { FileAttachment } from '../../../types';

// Mock react-dropzone
jest.mock('react-dropzone', () => ({
  useDropzone: jest.fn()
}));

const mockUseDropzone = require('react-dropzone').useDropzone as jest.MockedFunction<any>;

// Helper function to create mock files
const createMockFile = (name: string, size: number, type: string): File => {
  const file = new File(['mock content'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

describe('FileUpload', () => {
  const defaultProps = {
    files: [],
    onFilesChange: jest.fn(),
    maxFiles: 10,
    maxFileSize: 10 * 1024 * 1024, // 10MB
    acceptedTypes: [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/gif',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ],
    disabled: false
  };

  const mockDropzoneProps = {
    getRootProps: jest.fn(() => ({ 'data-testid': 'dropzone' })),
    getInputProps: jest.fn(() => ({ 'data-testid': 'file-input' })),
    isDragActive: false
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseDropzone.mockReturnValue(mockDropzoneProps);
  });

  afterEach(() => {
    // Reset mock calls after each test
    mockUseDropzone.mockClear();
  });

  describe('Basic Rendering', () => {
    test('renders upload area with default text', () => {
      render(<FileUpload {...defaultProps} />);
      
      expect(screen.getByText('Drag & drop files here')).toBeInTheDocument();
      expect(screen.getByText('or click to select files')).toBeInTheDocument();
      expect(screen.getByText(/Supported formats: PDF, Images, Documents/)).toBeInTheDocument();
      expect(screen.getByText(/Max size: 10 MB/)).toBeInTheDocument();
      expect(screen.getByText(/Max files: 10/)).toBeInTheDocument();
    });

    test('renders with drag active state', () => {
      mockUseDropzone.mockReturnValue({
        ...mockDropzoneProps,
        isDragActive: true
      });

      render(<FileUpload {...defaultProps} />);
      
      expect(screen.getByText('Drop files here')).toBeInTheDocument();
    });

    test('renders as disabled when disabled prop is true', () => {
      render(<FileUpload {...defaultProps} disabled={true} />);
      
      const dropzone = screen.getByTestId('dropzone');
      expect(dropzone).toHaveStyle({ cursor: 'not-allowed', opacity: '0.6' });
    });

    test('displays error message when error prop is provided', () => {
      render(<FileUpload {...defaultProps} error="Upload failed" />);
      
      expect(screen.getByText('Upload failed')).toBeInTheDocument();
    });
  });

  describe('File Validation', () => {
    test('validates file size correctly', () => {
      const largeFile = createMockFile('large.pdf', 20 * 1024 * 1024, 'application/pdf'); // 20MB
      
      render(<FileUpload {...defaultProps} />);
      
      const onDrop = mockUseDropzone.mock.calls[0][0].onDrop;
      
      act(() => {
        onDrop([largeFile], []);
      });
      
      expect(screen.getByText(/File "large.pdf" is too large/)).toBeInTheDocument();
    });

    test('validates file type correctly', () => {
      const invalidFile = createMockFile('malware.exe', 1024, 'application/x-executable');
      
      render(<FileUpload {...defaultProps} />);
      
      const onDrop = mockUseDropzone.mock.calls[0][0].onDrop;
      
      act(() => {
        onDrop([invalidFile], []);
      });
      
      expect(screen.getByText(/File "malware.exe" has an unsupported format/)).toBeInTheDocument();
    });

    test('validates maximum file count', () => {
      const existingFiles: FileAttachment[] = Array.from({ length: 10 }, (_, i) => ({
        id: `file-${i}`,
        name: `file-${i}.pdf`,
        size: 1024,
        type: 'application/pdf',
        uploadProgress: 100,
        uploadedAt: new Date()
      }));

      const newFile = createMockFile('new.pdf', 1024, 'application/pdf');
      
      render(<FileUpload {...defaultProps} files={existingFiles} />);
      
      const onDrop = mockUseDropzone.mock.calls[0][0].onDrop;
      
      act(() => {
        onDrop([newFile], []);
      });
      
      expect(screen.getByText(/Maximum number of files \(10\) reached/)).toBeInTheDocument();
    });

    test('detects duplicate files', () => {
      const existingFiles: FileAttachment[] = [{
        id: 'file-1',
        name: 'document.pdf',
        size: 1024,
        type: 'application/pdf',
        uploadProgress: 100,
        uploadedAt: new Date()
      }];

      const duplicateFile = createMockFile('document.pdf', 1024, 'application/pdf');
      
      render(<FileUpload {...defaultProps} files={existingFiles} />);
      
      const onDrop = mockUseDropzone.mock.calls[0][0].onDrop;
      
      act(() => {
        onDrop([duplicateFile], []);
      });
      
      expect(screen.getByText(/File "document.pdf" is already uploaded/)).toBeInTheDocument();
    });

    test('accepts valid files', () => {
      const validFile = createMockFile('document.pdf', 1024, 'application/pdf');
      const mockOnFilesChange = jest.fn();
      
      render(<FileUpload {...defaultProps} onFilesChange={mockOnFilesChange} />);
      
      const onDrop = mockUseDropzone.mock.calls[0][0].onDrop;
      
      act(() => {
        onDrop([validFile], []);
      });
      
      expect(mockOnFilesChange).toHaveBeenCalled();
      const calledFiles = mockOnFilesChange.mock.calls[0][0];
      expect(calledFiles).toHaveLength(1);
      expect(calledFiles[0].name).toBe('document.pdf');
    });
  });

  describe('File List Display', () => {
    const mockFiles: FileAttachment[] = [
      {
        id: 'file-1',
        name: 'document.pdf',
        size: 1024 * 1024, // 1MB
        type: 'application/pdf',
        uploadProgress: 100,
        uploadedAt: new Date()
      },
      {
        id: 'file-2',
        name: 'image.jpg',
        size: 512 * 1024, // 512KB
        type: 'image/jpeg',
        uploadProgress: 50,
        preview: 'data:image/jpeg;base64,mock-preview',
        uploadedAt: new Date()
      },
      {
        id: 'file-3',
        name: 'failed.txt',
        size: 1024,
        type: 'text/plain',
        error: 'Upload failed',
        uploadedAt: new Date()
      }
    ];

    test('displays uploaded files list', () => {
      render(<FileUpload {...defaultProps} files={mockFiles} />);
      
      expect(screen.getByText('Uploaded Files (3/10)')).toBeInTheDocument();
      expect(screen.getByText('document.pdf')).toBeInTheDocument();
      expect(screen.getByText('image.jpg')).toBeInTheDocument();
      expect(screen.getByText('failed.txt')).toBeInTheDocument();
    });

    test('displays file sizes correctly', () => {
      render(<FileUpload {...defaultProps} files={mockFiles} />);
      
      expect(screen.getByText('1 MB')).toBeInTheDocument();
      expect(screen.getByText('512 KB')).toBeInTheDocument();
      expect(screen.getByText('1 KB')).toBeInTheDocument();
    });

    test('displays upload progress', () => {
      render(<FileUpload {...defaultProps} files={mockFiles} />);
      
      expect(screen.getByText('Uploaded')).toBeInTheDocument(); // 100% progress
      expect(screen.getByText('50%')).toBeInTheDocument(); // 50% progress
    });

    test('displays error status for failed uploads', () => {
      render(<FileUpload {...defaultProps} files={mockFiles} />);
      
      expect(screen.getByText('Error')).toBeInTheDocument();
    });

    test('displays image preview when available', () => {
      render(<FileUpload {...defaultProps} files={mockFiles} />);
      
      const previewImage = screen.getByAltText('image.jpg');
      expect(previewImage).toBeInTheDocument();
      expect(previewImage).toHaveAttribute('src', 'data:image/jpeg;base64,mock-preview');
    });

    test('displays appropriate file icons for different types', () => {
      render(<FileUpload {...defaultProps} files={mockFiles} />);
      
      // PDF should have PictureAsPdf icon (we can't test the actual icon, but we can test the structure)
      const fileItems = screen.getAllByRole('listitem');
      expect(fileItems).toHaveLength(3);
    });
  });

  describe('File Removal', () => {
    test('removes file when delete button is clicked', async () => {
      const mockFiles: FileAttachment[] = [{
        id: 'file-1',
        name: 'document.pdf',
        size: 1024,
        type: 'application/pdf',
        uploadProgress: 100,
        uploadedAt: new Date()
      }];

      const mockOnFilesChange = jest.fn();
      
      render(<FileUpload {...defaultProps} files={mockFiles} onFilesChange={mockOnFilesChange} />);
      
      const deleteButton = screen.getByTestId('DeleteIcon').closest('button');
      await userEvent.click(deleteButton!);
      
      expect(mockOnFilesChange).toHaveBeenCalledWith([]);
    });

    test('removes correct file when multiple files exist', async () => {
      const mockFiles: FileAttachment[] = [
        {
          id: 'file-1',
          name: 'document1.pdf',
          size: 1024,
          type: 'application/pdf',
          uploadProgress: 100,
          uploadedAt: new Date()
        },
        {
          id: 'file-2',
          name: 'document2.pdf',
          size: 1024,
          type: 'application/pdf',
          uploadProgress: 100,
          uploadedAt: new Date()
        }
      ];

      const mockOnFilesChange = jest.fn();
      
      render(<FileUpload {...defaultProps} files={mockFiles} onFilesChange={mockOnFilesChange} />);
      
      const deleteButtons = screen.getAllByTestId('DeleteIcon');
      await userEvent.click(deleteButtons[0].closest('button')!); // Remove first file
      
      expect(mockOnFilesChange).toHaveBeenCalledWith([mockFiles[1]]);
    });
  });

  describe('File Size Formatting', () => {
    test('formats file sizes correctly', () => {
      const files: FileAttachment[] = [
        {
          id: 'file-1',
          name: 'small.txt',
          size: 0,
          type: 'text/plain',
          uploadedAt: new Date()
        },
        {
          id: 'file-2',
          name: 'medium.txt',
          size: 1536, // 1.5 KB
          type: 'text/plain',
          uploadedAt: new Date()
        },
        {
          id: 'file-3',
          name: 'large.txt',
          size: 1024 * 1024 * 2.5, // 2.5 MB
          type: 'text/plain',
          uploadedAt: new Date()
        }
      ];

      render(<FileUpload {...defaultProps} files={files} />);
      
      expect(screen.getByText('0 Bytes')).toBeInTheDocument();
      expect(screen.getByText('1.5 KB')).toBeInTheDocument();
      expect(screen.getByText('2.5 MB')).toBeInTheDocument();
    });
  });

  describe('Dropzone Configuration', () => {
    test('configures dropzone with correct props', () => {
      render(<FileUpload {...defaultProps} />);
      
      expect(mockUseDropzone).toHaveBeenCalledWith({
        onDrop: expect.any(Function),
        accept: {
          'application/pdf': [],
          'image/jpeg': [],
          'image/png': [],
          'image/gif': [],
          'application/msword': [],
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [],
          'text/plain': []
        },
        maxSize: 10 * 1024 * 1024,
        disabled: false,
        multiple: true
      });
    });

    test('configures dropzone as disabled when disabled prop is true', () => {
      render(<FileUpload {...defaultProps} disabled={true} />);
      
      expect(mockUseDropzone).toHaveBeenCalledWith(
        expect.objectContaining({
          disabled: true
        })
      );
    });

    test('configures dropzone with custom file size limit', () => {
      const customMaxSize = 5 * 1024 * 1024; // 5MB
      render(<FileUpload {...defaultProps} maxFileSize={customMaxSize} />);
      
      expect(mockUseDropzone).toHaveBeenCalledWith(
        expect.objectContaining({
          maxSize: customMaxSize
        })
      );
    });
  });

  describe('Upload Progress Simulation', () => {
    test('simulates upload progress for new files', async () => {
      const validFile = createMockFile('document.pdf', 1024, 'application/pdf');
      const mockOnFilesChange = jest.fn();
      
      render(<FileUpload {...defaultProps} onFilesChange={mockOnFilesChange} />);
      
      // Get the onDrop function after render
      const onDrop = mockUseDropzone.mock.calls[0][0].onDrop;
      
      act(() => {
        onDrop([validFile], []);
      });
      
      // Initial call with 0% progress
      expect(mockOnFilesChange).toHaveBeenCalled();
      
      // Wait for progress updates
      await waitFor(() => {
        const calls = mockOnFilesChange.mock.calls;
        const lastCall = calls[calls.length - 1];
        const file = lastCall[0][0];
        expect(file.uploadProgress).toBe(100);
      }, { timeout: 3000 });
    });
  });

  describe('Error Handling', () => {
    test('handles rejected files from dropzone', () => {
      const rejectedFile = {
        file: createMockFile('large.pdf', 20 * 1024 * 1024, 'application/pdf'),
        errors: [{ code: 'file-too-large', message: 'File is too large' }]
      };
      
      render(<FileUpload {...defaultProps} />);
      
      const onDrop = mockUseDropzone.mock.calls[0][0].onDrop;
      
      act(() => {
        onDrop([], [rejectedFile]);
      });
      
      expect(screen.getByText(/File "large.pdf" is too large/)).toBeInTheDocument();
    });

    test('handles invalid file type errors from dropzone', () => {
      const rejectedFile = {
        file: createMockFile('script.js', 1024, 'application/javascript'),
        errors: [{ code: 'file-invalid-type', message: 'File type not accepted' }]
      };
      
      render(<FileUpload {...defaultProps} />);
      
      const onDrop = mockUseDropzone.mock.calls[0][0].onDrop;
      
      act(() => {
        onDrop([], [rejectedFile]);
      });
      
      expect(screen.getByText(/File "script.js" has an unsupported format/)).toBeInTheDocument();
    });

    test('displays multiple error messages', () => {
      const rejectedFiles = [
        {
          file: createMockFile('large.pdf', 20 * 1024 * 1024, 'application/pdf'),
          errors: [{ code: 'file-too-large', message: 'File is too large' }]
        },
        {
          file: createMockFile('script.js', 1024, 'application/javascript'),
          errors: [{ code: 'file-invalid-type', message: 'File type not accepted' }]
        }
      ];
      
      render(<FileUpload {...defaultProps} />);
      
      const onDrop = mockUseDropzone.mock.calls[0][0].onDrop;
      
      act(() => {
        onDrop([], rejectedFiles);
      });
      
      expect(screen.getByText(/File "large.pdf" is too large/)).toBeInTheDocument();
      expect(screen.getByText(/File "script.js" has an unsupported format/)).toBeInTheDocument();
    });
  });

  describe('Custom Configuration', () => {
    test('respects custom maxFiles limit', () => {
      render(<FileUpload {...defaultProps} maxFiles={5} />);
      
      expect(screen.getByText(/Max files: 5/)).toBeInTheDocument();
    });

    test('respects custom acceptedTypes', () => {
      const customTypes = ['image/jpeg', 'image/png'];
      render(<FileUpload {...defaultProps} acceptedTypes={customTypes} />);
      
      expect(mockUseDropzone).toHaveBeenCalledWith(
        expect.objectContaining({
          accept: {
            'image/jpeg': [],
            'image/png': []
          }
        })
      );
    });
  });
});