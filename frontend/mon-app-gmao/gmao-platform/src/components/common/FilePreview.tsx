import React from 'react';
import {
  Box,
  Typography,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Stack,
  Chip
} from '@mui/material';
import {
  Close,
  Download,
  Image,
  PictureAsPdf,
  Description,
  InsertDriveFile
} from '@mui/icons-material';
import { FileAttachment } from '../../types';

interface FilePreviewProps {
  file: FileAttachment;
  open: boolean;
  onClose: () => void;
  onDownload?: (file: FileAttachment) => void;
}

const FilePreview: React.FC<FilePreviewProps> = ({
  file,
  open,
  onClose,
  onDownload
}) => {
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (fileType: string, size: 'small' | 'large' = 'large') => {
    const iconSize = size === 'large' ? { fontSize: 64 } : {};
    
    if (fileType.startsWith('image/')) {
      return <Image color="primary" sx={iconSize} />;
    } else if (fileType === 'application/pdf') {
      return <PictureAsPdf color="error" sx={iconSize} />;
    } else if (fileType.includes('word') || fileType === 'text/plain') {
      return <Description color="info" sx={iconSize} />;
    }
    return <InsertDriveFile sx={iconSize} />;
  };

  const handleDownload = () => {
    if (onDownload) {
      onDownload(file);
    } else if (file.url) {
      // Default download behavior
      const link = document.createElement('a');
      link.href = file.url;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const renderPreviewContent = () => {
    if (file.type.startsWith('image/') && (file.preview || file.url)) {
      return (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: 300,
            maxHeight: 500,
            overflow: 'hidden'
          }}
        >
          <Box
            component="img"
            src={file.preview || file.url}
            alt={file.name}
            sx={{
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: 'contain',
              borderRadius: 1
            }}
          />
        </Box>
      );
    }

    // For non-image files, show file icon and info
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: 200,
          textAlign: 'center'
        }}
      >
        {getFileIcon(file.type, 'large')}
        <Typography variant="h6" sx={{ mt: 2, mb: 1 }}>
          {file.name}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Preview not available for this file type
        </Typography>
      </Box>
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { minHeight: 400 }
      }}
    >
      <DialogTitle>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="h6" component="div" noWrap>
            File Preview
          </Typography>
          <IconButton onClick={onClose} size="small">
            <Close />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent>
        {/* File Info */}
        <Box sx={{ mb: 2 }}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
            {getFileIcon(file.type, 'small')}
            <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
              {file.name}
            </Typography>
            <Chip
              size="small"
              label={formatFileSize(file.size)}
              variant="outlined"
            />
            <Chip
              size="small"
              label={file.type}
              variant="outlined"
              color="primary"
            />
            {file.uploadedAt && (
              <Chip
                size="small"
                label={`Uploaded: ${file.uploadedAt.toLocaleDateString()}`}
                variant="outlined"
                color="secondary"
              />
            )}
          </Stack>
        </Box>

        {/* Preview Content */}
        {renderPreviewContent()}

        {/* Error Message */}
        {file.error && (
          <Box sx={{ mt: 2 }}>
            <Typography color="error" variant="body2">
              Error: {file.error}
            </Typography>
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>
          Close
        </Button>
        {(file.url || file.preview) && (
          <Button
            onClick={handleDownload}
            variant="contained"
            startIcon={<Download />}
          >
            Download
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default FilePreview;