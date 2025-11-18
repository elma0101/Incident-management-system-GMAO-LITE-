import React, { useState } from 'react';
import { Box, Typography, Button, Paper } from '@mui/material';
import FileUpload from '../FileUpload';
import FilePreview from '../FilePreview';
import { FileAttachment } from '../../../types';

/**
 * Demo component to test FileUpload functionality
 * This is for testing purposes and can be removed in production
 */
const FileUploadDemo: React.FC = () => {
  const [files, setFiles] = useState<FileAttachment[]>([]);
  const [previewFile, setPreviewFile] = useState<FileAttachment | null>(null);

  const handleFilesChange = (newFiles: FileAttachment[]) => {
    setFiles(newFiles);
    console.log('Files updated:', newFiles);
  };

  const handleFilePreview = (file: FileAttachment) => {
    setPreviewFile(file);
  };

  const handleDownload = (file: FileAttachment) => {
    console.log('Downloading file:', file.name);
    // In a real implementation, this would trigger the actual download
  };

  const clearAllFiles = () => {
    setFiles([]);
  };

  return (
    <Box sx={{ p: 3, maxWidth: 800, mx: 'auto' }}>
      <Typography variant="h4" gutterBottom>
        FileUpload Component Demo
      </Typography>
      
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Upload Files
        </Typography>
        <FileUpload
          files={files}
          onFilesChange={handleFilesChange}
          maxFiles={5}
          maxFileSize={10 * 1024 * 1024} // 10MB
        />
      </Paper>

      {files.length > 0 && (
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            File Actions
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            {files.map((file) => (
              <Button
                key={file.id}
                variant="outlined"
                onClick={() => handleFilePreview(file)}
                size="small"
              >
                Preview {file.name}
              </Button>
            ))}
            <Button
              variant="contained"
              color="error"
              onClick={clearAllFiles}
              size="small"
            >
              Clear All Files
            </Button>
          </Box>
        </Paper>
      )}

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Current Files State
        </Typography>
        <pre style={{ fontSize: '12px', overflow: 'auto' }}>
          {JSON.stringify(files, null, 2)}
        </pre>
      </Paper>

      {/* File Preview Dialog */}
      {previewFile && (
        <FilePreview
          file={previewFile}
          open={!!previewFile}
          onClose={() => setPreviewFile(null)}
          onDownload={handleDownload}
        />
      )}
    </Box>
  );
};

export default FileUploadDemo;