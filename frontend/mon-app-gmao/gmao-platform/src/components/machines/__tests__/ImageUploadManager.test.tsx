import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import ImageUploadManager from '../ImageUploadManager';
import { EquipmentFile, EquipmentFileCategory } from '../../../types';

// Mock react-dropzone
jest.mock('react-dropzone', () => ({
  useDropzone: jest.fn()
}));

// Mock FilePreview component
jest.mock('../../common/FilePreview', () => {
  return function MockFilePreview({ open, onClose }: any) {
    return open ? (
      <div data-testid="file-preview-modal">
        <button onClick={onClose}>Close Preview</button>
      </div>
    ) : null;
  };
});

const mockUseDropzone = require('react-dropzone').useDropzone as jest.Mock;

describe('ImageUploadManager', () => {
  const mockOnImagesChange = jest.fn();
  const mockOnDocumentsChange = jest.fn();

  const defaultProps = {
    equipmentId: 'test-equipment-1',
    images: [],
    documents: [],
    onImagesChange: mockOnImagesChange,
    onDocumentsChange: mockOnDocumentsChange
  };

  const mockImageFile: EquipmentFile = {
    id: 'img-1',
    name: 'test-image.jpg',
    size: 1024000,
    type: 'image/jpeg',
    uploadProgress: 100,
    url: 'test-url',
    uploadedAt: new Date(),
    category: EquipmentFileCategory.PHOTO,
    isMainImage: false,
    equipmentId: 'test-equipment-1'
  };

  const mockDocumentFile: EquipmentFile = {
    id: 'doc-1',
    name: 'test-document.pdf',
    size: 2048000,
    type: 'application/pdf',
    uploadProgress: 100,
    url: 'test-url',
    uploadedAt: new Date(),
    category: EquipmentFileCategory.MANUAL,
    isMainImage: false,
    equipmentId: 'test-equipment-1'
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Default mock implementation for useDropzone
    mockUseDropzone.mockReturnValue({
      getRootProps: () => ({ 'data-testid': 'dropzone' }),
      getInputProps: () => ({ 'data-testid': 'file-input' }),
      isDragActive: false
    });
  });

  it('renders upload area correctly', () => {
    render(<ImageUploadManager {...defaultProps} />);
    
    expect(screen.getByTestId('dropzone')).toBeInTheDocument();
    expect(screen.getByText('Drag & drop images and documents')).toBeInTheDocument();
    expect(screen.getByText('or click to select files')).toBeInTheDocument();
    expect(screen.getByText('Images (0/20)')).toBeInTheDocument();
    expect(screen.getByText('Documents (0/10)')).toBeInTheDocument();
  });

  it('displays uploaded images in gallery view', () => {
    const propsWithImages = {
      ...defaultProps,
      images: [mockImageFile]
    };

    render(<ImageUploadManager {...propsWithImages} />);
    
    // Should show the tabs
    expect(screen.getByText('Images (1)')).toBeInTheDocument();
    expect(screen.getByText('Documents (0)')).toBeInTheDocument();
    
    // Should show the image
    expect(screen.getByText('test-image.jpg')).toBeInTheDocument();
    expect(screen.getByText('Photo')).toBeInTheDocument();
    expect(screen.getByText(/1000(\.\d+)?\s*KB/)).toBeInTheDocument();
  });

  it('displays uploaded documents in list view', async () => {
    const propsWithDocuments = {
      ...defaultProps,
      documents: [mockDocumentFile]
    };

    render(<ImageUploadManager {...propsWithDocuments} />);
    
    // Click on Documents tab
    const documentsTab = screen.getByText('Documents (1)');
    await userEvent.click(documentsTab);
    
    // Should show the document
    expect(screen.getByText('test-document.pdf')).toBeInTheDocument();
    expect(screen.getByText('Manual')).toBeInTheDocument();
    // Check for file size - should be around 2MB (2048000 bytes = 2MB)
    expect(screen.getByText(/2\s*MB/i)).toBeInTheDocument();
  });

  it('allows setting main image', async () => {
    const propsWithImages = {
      ...defaultProps,
      images: [mockImageFile]
    };

    render(<ImageUploadManager {...propsWithImages} />);
    
    // Find and click the star button to set as main image
    const starButton = screen.getByTitle('Set as main image');
    await userEvent.click(starButton);
    
    expect(mockOnImagesChange).toHaveBeenCalledWith([
      {
        ...mockImageFile,
        isMainImage: true
      }
    ]);
  });

  it('allows removing files', async () => {
    const propsWithImages = {
      ...defaultProps,
      images: [mockImageFile]
    };

    render(<ImageUploadManager {...propsWithImages} />);
    
    // Find and click the delete button
    const deleteButton = screen.getByTitle('Delete');
    await userEvent.click(deleteButton);
    
    expect(mockOnImagesChange).toHaveBeenCalledWith([]);
  });

  it('opens file preview when clicking on image', async () => {
    const propsWithImages = {
      ...defaultProps,
      images: [mockImageFile]
    };

    render(<ImageUploadManager {...propsWithImages} />);
    
    // Click on the preview button
    const previewButton = screen.getByTitle('Preview');
    await userEvent.click(previewButton);
    
    // Should open the preview modal
    expect(screen.getByTestId('file-preview-modal')).toBeInTheDocument();
  });

  it('opens edit dialog when clicking edit button', async () => {
    const propsWithImages = {
      ...defaultProps,
      images: [mockImageFile]
    };

    render(<ImageUploadManager {...propsWithImages} />);
    
    // Click on the edit button
    const editButton = screen.getByTitle('Edit details');
    await userEvent.click(editButton);
    
    // Should open the edit dialog
    expect(screen.getByText('Edit File Details')).toBeInTheDocument();
    expect(screen.getByDisplayValue('test-image.jpg')).toBeInTheDocument();
  });

  it('saves file edits correctly', async () => {
    const propsWithImages = {
      ...defaultProps,
      images: [mockImageFile]
    };

    render(<ImageUploadManager {...propsWithImages} />);
    
    // Open edit dialog
    const editButton = screen.getByTitle('Edit details');
    await userEvent.click(editButton);
    
    // Should show the edit dialog
    expect(screen.getByText('Edit File Details')).toBeInTheDocument();
    
    // Save changes without modifications first
    const saveButton = screen.getByText('Save');
    await userEvent.click(saveButton);
    
    // Should call onImagesChange with the same file (no changes)
    expect(mockOnImagesChange).toHaveBeenCalled();
  }, 10000);

  it('shows error messages', () => {
    const propsWithError = {
      ...defaultProps,
      error: 'Upload failed'
    };

    render(<ImageUploadManager {...propsWithError} />);
    
    expect(screen.getByText('Upload failed')).toBeInTheDocument();
  });

  it('respects file limits', () => {
    const propsWithLimits = {
      ...defaultProps,
      maxImages: 5,
      maxDocuments: 3
    };

    render(<ImageUploadManager {...propsWithLimits} />);
    
    expect(screen.getByText('Images (0/5)')).toBeInTheDocument();
    expect(screen.getByText('Documents (0/3)')).toBeInTheDocument();
  });

  it('handles disabled state', () => {
    const propsDisabled = {
      ...defaultProps,
      disabled: true
    };

    render(<ImageUploadManager {...propsDisabled} />);
    
    const dropzone = screen.getByTestId('dropzone');
    expect(dropzone).toHaveStyle({ opacity: '0.6' });
  });

  it('shows upload progress', () => {
    const imageWithProgress: EquipmentFile = {
      ...mockImageFile,
      uploadProgress: 50
    };

    const propsWithProgress = {
      ...defaultProps,
      images: [imageWithProgress]
    };

    render(<ImageUploadManager {...propsWithProgress} />);
    
    // Should show progress indicator
    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toBeInTheDocument();
    expect(progressBar).toHaveAttribute('aria-valuenow', '50');
  });

  it('categorizes files correctly', () => {
    const imageFile: EquipmentFile = {
      ...mockImageFile,
      category: EquipmentFileCategory.PHOTO
    };

    const manualFile: EquipmentFile = {
      ...mockDocumentFile,
      category: EquipmentFileCategory.MANUAL
    };

    const propsWithFiles = {
      ...defaultProps,
      images: [imageFile],
      documents: [manualFile]
    };

    render(<ImageUploadManager {...propsWithFiles} />);
    
    // Check image category
    expect(screen.getByText('Photo')).toBeInTheDocument();
    
    // Switch to documents tab and check document category
    const documentsTab = screen.getByText('Documents (1)');
    fireEvent.click(documentsTab);
    
    expect(screen.getByText('Manual')).toBeInTheDocument();
  });

  it('handles file size formatting correctly', () => {
    const largeFile: EquipmentFile = {
      ...mockImageFile,
      size: 5242880 // 5MB
    };

    const propsWithLargeFile = {
      ...defaultProps,
      images: [largeFile]
    };

    render(<ImageUploadManager {...propsWithLargeFile} />);
    
    expect(screen.getByText(/5(\.\d+)?\s*MB/)).toBeInTheDocument();
  });

  it('shows empty states correctly', () => {
    render(<ImageUploadManager {...defaultProps} />);
    
    // Should not show tabs when no files
    expect(screen.queryByText('Images (0)')).not.toBeInTheDocument();
    expect(screen.queryByText('Documents (0)')).not.toBeInTheDocument();
  });

  it('handles main image badge correctly', () => {
    const mainImage: EquipmentFile = {
      ...mockImageFile,
      isMainImage: true
    };

    const propsWithMainImage = {
      ...defaultProps,
      images: [mainImage]
    };

    render(<ImageUploadManager {...propsWithMainImage} />);
    
    // Should show star icon for main image
    expect(screen.getByTitle('Main image')).toBeInTheDocument();
  });
});