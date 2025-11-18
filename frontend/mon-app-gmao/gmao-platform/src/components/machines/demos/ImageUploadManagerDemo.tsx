import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Container,
  Divider,
  Button,
  Alert
} from '@mui/material';
import { EquipmentFile, EquipmentFileCategory } from '../../../types';
import ImageUploadManager from '../ImageUploadManager';

const ImageUploadManagerDemo: React.FC = () => {
  const [images, setImages] = useState<EquipmentFile[]>([]);
  const [documents, setDocuments] = useState<EquipmentFile[]>([]);
  const [error, setError] = useState<string>('');

  // Sample initial files for demonstration
  const sampleImages: EquipmentFile[] = [
    {
      id: 'sample-img-1',
      name: 'equipment-front-view.jpg',
      size: 2048000,
      type: 'image/jpeg',
      uploadProgress: 100,
      url: 'https://via.placeholder.com/400x300/0066cc/ffffff?text=Equipment+Front',
      uploadedAt: new Date('2024-01-15'),
      category: EquipmentFileCategory.PHOTO,
      isMainImage: true,
      equipmentId: 'demo-equipment-1',
      description: 'Front view of the equipment showing main control panel'
    },
    {
      id: 'sample-img-2',
      name: 'equipment-side-view.jpg',
      size: 1856000,
      type: 'image/jpeg',
      uploadProgress: 100,
      url: 'https://via.placeholder.com/400x300/009900/ffffff?text=Equipment+Side',
      uploadedAt: new Date('2024-01-15'),
      category: EquipmentFileCategory.PHOTO,
      isMainImage: false,
      equipmentId: 'demo-equipment-1',
      description: 'Side view showing access panels and connections'
    }
  ];

  const sampleDocuments: EquipmentFile[] = [
    {
      id: 'sample-doc-1',
      name: 'equipment-manual.pdf',
      size: 5242880,
      type: 'application/pdf',
      uploadProgress: 100,
      url: '#',
      uploadedAt: new Date('2024-01-10'),
      category: EquipmentFileCategory.MANUAL,
      isMainImage: false,
      equipmentId: 'demo-equipment-1',
      description: 'Complete operation and maintenance manual'
    },
    {
      id: 'sample-doc-2',
      name: 'wiring-diagram.pdf',
      size: 1048576,
      type: 'application/pdf',
      uploadProgress: 100,
      url: '#',
      uploadedAt: new Date('2024-01-12'),
      category: EquipmentFileCategory.SCHEMATIC,
      isMainImage: false,
      equipmentId: 'demo-equipment-1',
      description: 'Electrical wiring and connection diagram'
    },
    {
      id: 'sample-doc-3',
      name: 'safety-certificate.pdf',
      size: 512000,
      type: 'application/pdf',
      uploadProgress: 100,
      url: '#',
      uploadedAt: new Date('2024-01-08'),
      category: EquipmentFileCategory.CERTIFICATE,
      isMainImage: false,
      equipmentId: 'demo-equipment-1',
      description: 'Safety compliance certificate'
    }
  ];

  const loadSampleData = () => {
    setImages(sampleImages);
    setDocuments(sampleDocuments);
    setError('');
  };

  const clearAllFiles = () => {
    setImages([]);
    setDocuments([]);
    setError('');
  };

  const simulateError = () => {
    setError('Simulated upload error: Network connection failed');
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        ImageUploadManager Demo
      </Typography>
      
      <Typography variant="body1" color="text.secondary" paragraph>
        This demo showcases the ImageUploadManager component with all its features:
        drag-and-drop upload, image gallery, document management, file categorization,
        and main image selection.
      </Typography>

      <Box sx={{ mb: 3 }}>
        <Button 
          variant="outlined" 
          onClick={loadSampleData}
          sx={{ mr: 2 }}
        >
          Load Sample Data
        </Button>
        <Button 
          variant="outlined" 
          onClick={clearAllFiles}
          sx={{ mr: 2 }}
        >
          Clear All Files
        </Button>
        <Button 
          variant="outlined" 
          color="error"
          onClick={simulateError}
        >
          Simulate Error
        </Button>
      </Box>

      <Divider sx={{ mb: 3 }} />

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Equipment File Manager
        </Typography>
        
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Equipment ID: demo-equipment-1
        </Typography>

        <ImageUploadManager
          equipmentId="demo-equipment-1"
          images={images}
          documents={documents}
          onImagesChange={setImages}
          onDocumentsChange={setDocuments}
          maxImages={10}
          maxDocuments={5}
          error={error}
        />
      </Paper>

      <Box sx={{ mt: 4 }}>
        <Typography variant="h6" gutterBottom>
          Features Demonstrated:
        </Typography>
        <Box component="ul" sx={{ pl: 3 }}>
          <Typography component="li" variant="body2" sx={{ mb: 1 }}>
            <strong>Drag & Drop Upload:</strong> Drop files directly onto the upload area
          </Typography>
          <Typography component="li" variant="body2" sx={{ mb: 1 }}>
            <strong>File Type Support:</strong> Images (JPG, PNG, GIF) and Documents (PDF, DOC, TXT)
          </Typography>
          <Typography component="li" variant="body2" sx={{ mb: 1 }}>
            <strong>Image Gallery:</strong> Visual grid layout with thumbnails and previews
          </Typography>
          <Typography component="li" variant="body2" sx={{ mb: 1 }}>
            <strong>Document List:</strong> Organized list view for non-image files
          </Typography>
          <Typography component="li" variant="body2" sx={{ mb: 1 }}>
            <strong>File Categorization:</strong> Organize files by type (Photo, Manual, Schematic, Certificate)
          </Typography>
          <Typography component="li" variant="body2" sx={{ mb: 1 }}>
            <strong>Main Image Selection:</strong> Set a primary image for equipment
          </Typography>
          <Typography component="li" variant="body2" sx={{ mb: 1 }}>
            <strong>File Management:</strong> Edit details, preview, and delete files
          </Typography>
          <Typography component="li" variant="body2" sx={{ mb: 1 }}>
            <strong>Upload Progress:</strong> Visual progress indicators during upload
          </Typography>
          <Typography component="li" variant="body2" sx={{ mb: 1 }}>
            <strong>Error Handling:</strong> Validation and error display
          </Typography>
          <Typography component="li" variant="body2" sx={{ mb: 1 }}>
            <strong>File Limits:</strong> Configurable maximum file counts and sizes
          </Typography>
        </Box>
      </Box>

      {/* Current State Display */}
      <Box sx={{ mt: 4 }}>
        <Typography variant="h6" gutterBottom>
          Current State:
        </Typography>
        <Paper sx={{ p: 2, bgcolor: 'grey.50' }}>
          <Typography variant="body2">
            <strong>Images:</strong> {images.length} files
          </Typography>
          <Typography variant="body2">
            <strong>Documents:</strong> {documents.length} files
          </Typography>
          <Typography variant="body2">
            <strong>Main Image:</strong> {images.find(img => img.isMainImage)?.name || 'None selected'}
          </Typography>
          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}
        </Paper>
      </Box>
    </Container>
  );
};

export default ImageUploadManagerDemo;