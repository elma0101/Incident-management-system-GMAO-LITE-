import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import {
  Box,
  Typography,
  IconButton,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  LinearProgress,
  Alert,
  Chip,
  Paper,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Grid,
  Card,
  CardMedia,
  CardContent,
  CardActions,
  Badge,
  Tabs,
  Tab,
  Divider
} from '@mui/material';
import {
  CloudUpload,
  Delete,
  Image,
  PictureAsPdf,
  Description,
  InsertDriveFile,
  Error as ErrorIcon,
  Visibility,
  Star,
  StarBorder,
  Edit,
  Download,
  PhotoLibrary,
  Folder
} from '@mui/icons-material';
import { EquipmentFile, EquipmentFileCategory } from '../../types';
import FilePreview from '../common/FilePreview';

interface ImageUploadManagerProps {
  equipmentId?: string;
  images: EquipmentFile[];
  documents: EquipmentFile[];
  onImagesChange: (images: EquipmentFile[]) => void;
  onDocumentsChange: (documents: EquipmentFile[]) => void;
  maxImages?: number;
  maxDocuments?: number;
  maxFileSize?: number; // in bytes
  disabled?: boolean;
  error?: string;
}

interface FileEditDialogProps {
  file: EquipmentFile | null;
  open: boolean;
  onClose: () => void;
  onSave: (file: EquipmentFile) => void;
}

const FileEditDialog: React.FC<FileEditDialogProps> = ({
  file,
  open,
  onClose,
  onSave
}) => {
  const [category, setCategory] = useState<EquipmentFileCategory>(
    file?.category || EquipmentFileCategory.PHOTO
  );
  const [description, setDescription] = useState(file?.description || '');

  const handleSave = () => {
    if (file) {
      onSave({
        ...file,
        category,
        description
      });
    }
    onClose();
  };

  const getCategoryLabel = (cat: EquipmentFileCategory): string => {
    switch (cat) {
      case EquipmentFileCategory.PHOTO:
        return 'Photo';
      case EquipmentFileCategory.MANUAL:
        return 'Manual';
      case EquipmentFileCategory.SCHEMATIC:
        return 'Schematic';
      case EquipmentFileCategory.CERTIFICATE:
        return 'Certificate';
      case EquipmentFileCategory.OTHER:
        return 'Other';
      default:
        return 'Unknown';
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Edit File Details</DialogTitle>
      <DialogContent>
        <Stack spacing={3} sx={{ mt: 1 }}>
          <TextField
            label="File Name"
            value={file?.name || ''}
            disabled
            fullWidth
          />
          
          <FormControl fullWidth>
            <InputLabel id="category-select-label">Category</InputLabel>
            <Select
              labelId="category-select-label"
              value={category}
              label="Category"
              onChange={(e) => setCategory(e.target.value as EquipmentFileCategory)}
            >
              {Object.values(EquipmentFileCategory).map((cat) => (
                <MenuItem key={cat} value={cat}>
                  {getCategoryLabel(cat)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            multiline
            rows={3}
            fullWidth
            placeholder="Add a description for this file..."
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} variant="contained">
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
};

const ImageUploadManager: React.FC<ImageUploadManagerProps> = ({
  equipmentId,
  images,
  documents,
  onImagesChange,
  onDocumentsChange,
  maxImages = 20,
  maxDocuments = 10,
  maxFileSize = 10 * 1024 * 1024, // 10MB
  disabled = false,
  error
}) => {
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [previewFile, setPreviewFile] = useState<EquipmentFile | null>(null);
  const [editFile, setEditFile] = useState<EquipmentFile | null>(null);
  const [activeTab, setActiveTab] = useState(0);

  // Accepted file types
  const imageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  const documentTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ];

  const validateFile = (file: File, isImage: boolean): string | null => {
    const currentFiles = isImage ? images : documents;
    const maxFiles = isImage ? maxImages : maxDocuments;
    const acceptedTypes = isImage ? imageTypes : documentTypes;

    if (file.size > maxFileSize) {
      return `File "${file.name}" is too large. Maximum size is ${formatFileSize(maxFileSize)}.`;
    }
    
    if (!acceptedTypes.includes(file.type)) {
      const typeLabel = isImage ? 'images' : 'documents';
      return `File "${file.name}" has an unsupported format for ${typeLabel}.`;
    }
    
    if (currentFiles.length >= maxFiles) {
      const typeLabel = isImage ? 'images' : 'documents';
      return `Maximum number of ${typeLabel} (${maxFiles}) reached.`;
    }
    
    // Check for duplicate files
    if (currentFiles.some(existingFile => 
      existingFile.name === file.name && existingFile.size === file.size
    )) {
      return `File "${file.name}" is already uploaded.`;
    }
    
    return null;
  };

  const createEquipmentFile = (file: File, isImage: boolean): EquipmentFile => {
    return {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: file.name,
      size: file.size,
      type: file.type,
      uploadProgress: 0,
      uploadedAt: new Date(),
      equipmentId,
      category: isImage ? EquipmentFileCategory.PHOTO : EquipmentFileCategory.OTHER,
      isMainImage: false
    };
  };

  const simulateUpload = (
    file: EquipmentFile, 
    isImage: boolean,
    onProgress: (file: EquipmentFile) => void
  ) => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 30;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        onProgress({
          ...file,
          uploadProgress: 100,
          url: `uploads/${equipmentId || 'temp'}/${file.id}/${file.name}`
        });
      } else {
        onProgress({
          ...file,
          uploadProgress: Math.round(progress)
        });
      }
    }, 200);
  };

  const onDrop = useCallback((acceptedFiles: File[], rejectedFiles: any[]) => {
    const errors: string[] = [];
    const newImages: EquipmentFile[] = [];
    const newDocuments: EquipmentFile[] = [];

    // Handle rejected files
    rejectedFiles.forEach(({ file, errors: fileErrors }) => {
      fileErrors.forEach((error: any) => {
        if (error.code === 'file-too-large') {
          errors.push(`File "${file.name}" is too large. Maximum size is ${formatFileSize(maxFileSize)}.`);
        } else if (error.code === 'file-invalid-type') {
          errors.push(`File "${file.name}" has an unsupported format.`);
        } else {
          errors.push(`File "${file.name}": ${error.message}`);
        }
      });
    });

    // Process accepted files
    acceptedFiles.forEach((file) => {
      const isImage = imageTypes.includes(file.type);
      const validationError = validateFile(file, isImage);
      
      if (validationError) {
        errors.push(validationError);
        return;
      }

      const equipmentFile = createEquipmentFile(file, isImage);

      // Create preview for images
      if (isImage) {
        const reader = new FileReader();
        reader.onload = (e) => {
          equipmentFile.preview = e.target?.result as string;
          // Update the file in the list with preview
          const updatedImages = [...images, ...newImages];
          const fileIndex = updatedImages.findIndex(f => f.id === equipmentFile.id);
          if (fileIndex !== -1) {
            updatedImages[fileIndex] = equipmentFile;
            onImagesChange(updatedImages);
          }
        };
        reader.readAsDataURL(file);
        newImages.push(equipmentFile);
      } else {
        newDocuments.push(equipmentFile);
      }

      // Simulate upload progress
      simulateUpload(equipmentFile, isImage, (updatedFile) => {
        if (isImage) {
          const updatedImages = [...images, ...newImages];
          const fileIndex = updatedImages.findIndex(f => f.id === updatedFile.id);
          if (fileIndex !== -1) {
            updatedImages[fileIndex] = updatedFile;
            onImagesChange(updatedImages);
          }
        } else {
          const updatedDocuments = [...documents, ...newDocuments];
          const fileIndex = updatedDocuments.findIndex(f => f.id === updatedFile.id);
          if (fileIndex !== -1) {
            updatedDocuments[fileIndex] = updatedFile;
            onDocumentsChange(updatedDocuments);
          }
        }
      });
    });

    // Update file lists
    if (newImages.length > 0) {
      onImagesChange([...images, ...newImages]);
    }
    if (newDocuments.length > 0) {
      onDocumentsChange([...documents, ...newDocuments]);
    }

    setUploadErrors(errors);
  }, [images, documents, onImagesChange, onDocumentsChange, maxImages, maxDocuments, maxFileSize, equipmentId]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      ...imageTypes.reduce((acc, type) => ({ ...acc, [type]: [] }), {}),
      ...documentTypes.reduce((acc, type) => ({ ...acc, [type]: [] }), {})
    },
    maxSize: maxFileSize,
    disabled,
    multiple: true
  });

  const removeFile = (fileId: string, isImage: boolean) => {
    if (isImage) {
      const updatedImages = images.filter(file => file.id !== fileId);
      onImagesChange(updatedImages);
    } else {
      const updatedDocuments = documents.filter(file => file.id !== fileId);
      onDocumentsChange(updatedDocuments);
    }
  };

  const setMainImage = (fileId: string) => {
    const updatedImages = images.map(img => ({
      ...img,
      isMainImage: img.id === fileId
    }));
    onImagesChange(updatedImages);
  };

  const handleEditFile = (file: EquipmentFile) => {
    setEditFile(file);
  };

  const handleSaveFileEdit = (updatedFile: EquipmentFile) => {
    const isImage = imageTypes.includes(updatedFile.type);
    
    if (isImage) {
      const updatedImages = images.map(img => 
        img.id === updatedFile.id ? updatedFile : img
      );
      onImagesChange(updatedImages);
    } else {
      const updatedDocuments = documents.map(doc => 
        doc.id === updatedFile.id ? updatedFile : doc
      );
      onDocumentsChange(updatedDocuments);
    }
    setEditFile(null);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    const size = bytes / Math.pow(k, i);
    return (size % 1 === 0 ? size.toString() : size.toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (fileType: string) => {
    if (fileType.startsWith('image/')) {
      return <Image color="primary" />;
    } else if (fileType === 'application/pdf') {
      return <PictureAsPdf color="error" />;
    } else if (fileType.includes('word') || fileType === 'text/plain') {
      return <Description color="info" />;
    }
    return <InsertDriveFile />;
  };

  const getCategoryColor = (category: EquipmentFileCategory) => {
    switch (category) {
      case EquipmentFileCategory.PHOTO:
        return 'primary';
      case EquipmentFileCategory.MANUAL:
        return 'secondary';
      case EquipmentFileCategory.SCHEMATIC:
        return 'info';
      case EquipmentFileCategory.CERTIFICATE:
        return 'success';
      default:
        return 'default';
    }
  };

  const getCategoryLabel = (category: EquipmentFileCategory): string => {
    switch (category) {
      case EquipmentFileCategory.PHOTO:
        return 'Photo';
      case EquipmentFileCategory.MANUAL:
        return 'Manual';
      case EquipmentFileCategory.SCHEMATIC:
        return 'Schematic';
      case EquipmentFileCategory.CERTIFICATE:
        return 'Certificate';
      case EquipmentFileCategory.OTHER:
        return 'Other';
      default:
        return 'Unknown';
    }
  };

  const renderImageGallery = () => (
    <Box>
      {images.length === 0 ? (
        <Typography variant="body2" color="text.secondary" textAlign="center" py={4}>
          No images uploaded yet
        </Typography>
      ) : (
        <Grid container spacing={2}>
          {images.map((image) => (
            <Grid item xs={12} sm={6} md={4} key={image.id}>
              <Card>
                <Box sx={{ position: 'relative' }}>
                  {image.isMainImage && (
                    <Badge
                      badgeContent={<Star sx={{ fontSize: 16 }} />}
                      color="warning"
                      sx={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        zIndex: 1
                      }}
                    />
                  )}
                  <CardMedia
                    component="img"
                    height="140"
                    image={image.preview || image.url || '/placeholder-image.png'}
                    alt={image.name}
                    sx={{ 
                      cursor: 'pointer',
                      objectFit: 'cover'
                    }}
                    onClick={() => setPreviewFile(image)}
                  />
                  {image.uploadProgress !== undefined && image.uploadProgress < 100 && (
                    <LinearProgress
                      variant="determinate"
                      value={image.uploadProgress}
                      sx={{
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        right: 0
                      }}
                    />
                  )}
                </Box>
                <CardContent sx={{ pb: 1 }}>
                  <Typography variant="body2" noWrap title={image.name}>
                    {image.name}
                  </Typography>
                  <Stack direction="row" spacing={1} mt={1}>
                    <Chip
                      size="small"
                      label={getCategoryLabel(image.category)}
                      color={getCategoryColor(image.category)}
                      variant="outlined"
                    />
                    <Chip
                      size="small"
                      label={formatFileSize(image.size)}
                      variant="outlined"
                    />
                  </Stack>
                  {image.description && (
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                      {image.description}
                    </Typography>
                  )}
                </CardContent>
                <CardActions sx={{ pt: 0, justifyContent: 'space-between' }}>
                  <Stack direction="row" spacing={0.5}>
                    <IconButton
                      size="small"
                      onClick={() => setPreviewFile(image)}
                      title="Preview"
                    >
                      <Visibility />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleEditFile(image)}
                      title="Edit details"
                    >
                      <Edit />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => setMainImage(image.id)}
                      title={image.isMainImage ? "Main image" : "Set as main image"}
                      color={image.isMainImage ? "warning" : "default"}
                    >
                      {image.isMainImage ? <Star /> : <StarBorder />}
                    </IconButton>
                  </Stack>
                  <IconButton
                    size="small"
                    onClick={() => removeFile(image.id, true)}
                    color="error"
                    title="Delete"
                  >
                    <Delete />
                  </IconButton>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );

  const renderDocumentList = () => (
    <Box>
      {documents.length === 0 ? (
        <Typography variant="body2" color="text.secondary" textAlign="center" py={4}>
          No documents uploaded yet
        </Typography>
      ) : (
        <List>
          {documents.map((document) => (
            <ListItem
              key={document.id}
              sx={{
                border: '1px solid',
                borderColor: 'grey.200',
                borderRadius: 1,
                mb: 1,
                bgcolor: 'background.paper'
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', mr: 2 }}>
                {getFileIcon(document.type)}
              </Box>
              <ListItemText
                primary={
                  <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                    <Typography variant="body2" noWrap>
                      {document.name}
                    </Typography>
                    <Chip
                      size="small"
                      label={getCategoryLabel(document.category)}
                      color={getCategoryColor(document.category)}
                      variant="outlined"
                    />
                    <Chip
                      size="small"
                      label={formatFileSize(document.size)}
                      variant="outlined"
                    />
                    {document.uploadProgress !== undefined && document.uploadProgress < 100 && (
                      <Chip
                        size="small"
                        label={`${document.uploadProgress}%`}
                        color="primary"
                        variant="outlined"
                      />
                    )}
                    {document.error && (
                      <Chip
                        size="small"
                        label="Error"
                        color="error"
                        icon={<ErrorIcon />}
                      />
                    )}
                  </Stack>
                }
                secondary={
                  <Box>
                    {document.description && (
                      <Typography variant="caption" color="text.secondary">
                        {document.description}
                      </Typography>
                    )}
                    {document.uploadProgress !== undefined && document.uploadProgress < 100 && (
                      <LinearProgress
                        variant="determinate"
                        value={document.uploadProgress}
                        sx={{ mt: 1 }}
                      />
                    )}
                  </Box>
                }
              />
              <ListItemSecondaryAction>
                <Stack direction="row" spacing={0.5}>
                  <IconButton
                    size="small"
                    onClick={() => setPreviewFile(document)}
                    title="Preview"
                  >
                    <Visibility />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={() => handleEditFile(document)}
                    title="Edit details"
                  >
                    <Edit />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={() => removeFile(document.id, false)}
                    color="error"
                    title="Delete"
                  >
                    <Delete />
                  </IconButton>
                </Stack>
              </ListItemSecondaryAction>
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );

  return (
    <Box>
      {/* Upload Area */}
      <Paper
        {...getRootProps()}
        sx={{
          border: '2px dashed',
          borderColor: isDragActive ? 'primary.main' : 'grey.300',
          borderRadius: 2,
          p: 3,
          textAlign: 'center',
          cursor: disabled ? 'not-allowed' : 'pointer',
          bgcolor: isDragActive ? 'action.hover' : 'background.paper',
          opacity: disabled ? 0.6 : 1,
          transition: 'all 0.2s ease-in-out',
          '&:hover': {
            borderColor: disabled ? 'grey.300' : 'primary.main',
            bgcolor: disabled ? 'background.paper' : 'action.hover'
          }
        }}
      >
        <input {...getInputProps()} />
        <CloudUpload sx={{ fontSize: 48, color: 'grey.400', mb: 2 }} />
        <Typography variant="h6" gutterBottom>
          {isDragActive ? 'Drop files here' : 'Drag & drop images and documents'}
        </Typography>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          or click to select files
        </Typography>
        <Stack direction="row" spacing={2} justifyContent="center" mt={2}>
          <Chip
            icon={<PhotoLibrary />}
            label={`Images (${images.length}/${maxImages})`}
            variant="outlined"
            color="primary"
          />
          <Chip
            icon={<Folder />}
            label={`Documents (${documents.length}/${maxDocuments})`}
            variant="outlined"
            color="secondary"
          />
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
          Supported: JPG, PNG, GIF, PDF, DOC, TXT • Max size: {formatFileSize(maxFileSize)}
        </Typography>
      </Paper>

      {/* Error Messages */}
      {(error || uploadErrors.length > 0) && (
        <Box mt={2}>
          {error && (
            <Alert severity="error" sx={{ mb: 1 }}>
              {error}
            </Alert>
          )}
          {uploadErrors.map((errorMsg, index) => (
            <Alert key={index} severity="error" sx={{ mb: 1 }}>
              {errorMsg}
            </Alert>
          ))}
        </Box>
      )}

      {/* File Tabs */}
      {(images.length > 0 || documents.length > 0) && (
        <Box mt={3}>
          <Tabs
            value={activeTab}
            onChange={(_, newValue) => setActiveTab(newValue)}
            sx={{ borderBottom: 1, borderColor: 'divider' }}
          >
            <Tab
              label={
                <Stack direction="row" spacing={1} alignItems="center">
                  <PhotoLibrary />
                  <span>Images ({images.length})</span>
                </Stack>
              }
            />
            <Tab
              label={
                <Stack direction="row" spacing={1} alignItems="center">
                  <Folder />
                  <span>Documents ({documents.length})</span>
                </Stack>
              }
            />
          </Tabs>

          <Box sx={{ mt: 2 }}>
            {activeTab === 0 && renderImageGallery()}
            {activeTab === 1 && renderDocumentList()}
          </Box>
        </Box>
      )}

      {/* File Preview Dialog */}
      {previewFile && (
        <FilePreview
          file={previewFile}
          open={!!previewFile}
          onClose={() => setPreviewFile(null)}
        />
      )}

      {/* File Edit Dialog */}
      <FileEditDialog
        file={editFile}
        open={!!editFile}
        onClose={() => setEditFile(null)}
        onSave={handleSaveFileEdit}
      />
    </Box>
  );
};

export default ImageUploadManager;