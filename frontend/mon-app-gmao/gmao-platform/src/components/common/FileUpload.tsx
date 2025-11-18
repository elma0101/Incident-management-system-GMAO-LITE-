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
  Stack
} from '@mui/material';
import {
  CloudUpload,
  Delete,
  InsertDriveFile,
  Image,
  PictureAsPdf,
  Description,
  Error as ErrorIcon
} from '@mui/icons-material';
import { FileAttachment } from '../../types';

interface FileUploadProps {
  files: FileAttachment[];
  onFilesChange: (files: FileAttachment[]) => void;
  maxFiles?: number;
  maxFileSize?: number; // in bytes
  acceptedTypes?: string[];
  disabled?: boolean;
  error?: string;
}

const FileUpload: React.FC<FileUploadProps> = ({
  files,
  onFilesChange,
  maxFiles = 10,
  maxFileSize = 10 * 1024 * 1024, // 10MB
  acceptedTypes = [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/gif',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ],
  disabled = false,
  error
}) => {
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);

  const validateFile = (file: File): string | null => {
    if (file.size > maxFileSize) {
      return `File "${file.name}" is too large. Maximum size is ${formatFileSize(maxFileSize)}.`;
    }
    
    if (!acceptedTypes.includes(file.type)) {
      return `File "${file.name}" has an unsupported format. Supported formats: PDF, images, documents.`;
    }
    
    if (files.length >= maxFiles) {
      return `Maximum number of files (${maxFiles}) reached.`;
    }
    
    // Check for duplicate files
    if (files.some(existingFile => existingFile.name === file.name && existingFile.size === file.size)) {
      return `File "${file.name}" is already uploaded.`;
    }
    
    return null;
  };

  const onDrop = useCallback((acceptedFiles: File[], rejectedFiles: any[]) => {
    const errors: string[] = [];
    const newFiles: FileAttachment[] = [];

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
      const validationError = validateFile(file);
      if (validationError) {
        errors.push(validationError);
        return;
      }

      const fileAttachment: FileAttachment = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: file.name,
        size: file.size,
        type: file.type,
        uploadProgress: 0,
        uploadedAt: new Date()
      };

      // Create preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          fileAttachment.preview = e.target?.result as string;
          // Update the file in the list with preview
          onFilesChange([...files, ...newFiles, fileAttachment]);
        };
        reader.readAsDataURL(file);
      }

      newFiles.push(fileAttachment);

      // Simulate upload progress
      simulateUpload(fileAttachment, (updatedFile) => {
        const updatedFiles = [...files, ...newFiles];
        const fileIndex = updatedFiles.findIndex(f => f.id === updatedFile.id);
        if (fileIndex !== -1) {
          updatedFiles[fileIndex] = updatedFile;
          onFilesChange(updatedFiles);
        }
      });
    });

    if (newFiles.length > 0) {
      onFilesChange([...files, ...newFiles]);
    }

    setUploadErrors(errors);
  }, [files, onFilesChange, maxFiles, maxFileSize, acceptedTypes]);

  const simulateUpload = (file: FileAttachment, onProgress: (file: FileAttachment) => void) => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 30;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        onProgress({
          ...file,
          uploadProgress: 100,
          url: `uploads/${file.id}/${file.name}` // Simulated URL
        });
      } else {
        onProgress({
          ...file,
          uploadProgress: Math.round(progress)
        });
      }
    }, 200);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: acceptedTypes.reduce((acc, type) => {
      acc[type] = [];
      return acc;
    }, {} as Record<string, string[]>),
    maxSize: maxFileSize,
    disabled,
    multiple: true
  });

  const removeFile = (fileId: string) => {
    const updatedFiles = files.filter(file => file.id !== fileId);
    onFilesChange(updatedFiles);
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

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getUploadStatusColor = (file: FileAttachment) => {
    if (file.error) return 'error';
    if (file.uploadProgress === 100) return 'success';
    if (file.uploadProgress !== undefined && file.uploadProgress > 0) return 'primary';
    return 'default';
  };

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
          {isDragActive ? 'Drop files here' : 'Drag & drop files here'}
        </Typography>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          or click to select files
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Supported formats: PDF, Images, Documents • Max size: {formatFileSize(maxFileSize)} • Max files: {maxFiles}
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

      {/* File List */}
      {files.length > 0 && (
        <Box mt={2}>
          <Typography variant="subtitle2" gutterBottom>
            Uploaded Files ({files.length}/{maxFiles})
          </Typography>
          <List>
            {files.map((file) => (
              <ListItem
                key={file.id}
                sx={{
                  border: '1px solid',
                  borderColor: 'grey.200',
                  borderRadius: 1,
                  mb: 1,
                  bgcolor: 'background.paper'
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', mr: 2 }}>
                  {file.preview ? (
                    <Box
                      component="img"
                      src={file.preview}
                      alt={file.name}
                      sx={{
                        width: 40,
                        height: 40,
                        objectFit: 'cover',
                        borderRadius: 1
                      }}
                    />
                  ) : (
                    getFileIcon(file.type)
                  )}
                </Box>
                <ListItemText
                  primary={
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="body2" noWrap>
                        {file.name}
                      </Typography>
                      <Chip
                        size="small"
                        label={formatFileSize(file.size)}
                        variant="outlined"
                      />
                      {file.uploadProgress !== undefined && (
                        <Chip
                          size="small"
                          label={
                            file.uploadProgress === 100
                              ? 'Uploaded'
                              : `${file.uploadProgress}%`
                          }
                          color={getUploadStatusColor(file)}
                          variant={file.uploadProgress === 100 ? 'filled' : 'outlined'}
                        />
                      )}
                      {file.error && (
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
                    file.uploadProgress !== undefined && file.uploadProgress < 100 && (
                      <LinearProgress
                        variant="determinate"
                        value={file.uploadProgress}
                        sx={{ mt: 1 }}
                      />
                    )
                  }
                />
                <ListItemSecondaryAction>
                  <IconButton
                    edge="end"
                    onClick={() => removeFile(file.id)}
                    size="small"
                    color="error"
                  >
                    <Delete />
                  </IconButton>
                </ListItemSecondaryAction>
              </ListItem>
            ))}
          </List>
        </Box>
      )}
    </Box>
  );
};

export default FileUpload;