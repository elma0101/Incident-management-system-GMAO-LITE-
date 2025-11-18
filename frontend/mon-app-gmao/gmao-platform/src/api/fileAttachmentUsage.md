# File Attachment API Usage Guide

This document explains how to use the new file attachment functionality integrated into the GMAO API.

## Overview

The file attachment system allows users to:
- Upload files during task creation/editing
- Associate files with tasks
- Download and manage task attachments
- Validate files before upload
- Handle upload errors and retries

## Key Features

### 1. File Upload with Progress Tracking

```typescript
import { uploadFile, FileUploadProgress } from '../api/gmaoApi';

const handleFileUpload = async (file: File) => {
  try {
    const attachment = await uploadFile(file, (progress: FileUploadProgress) => {
      console.log(`Upload progress: ${progress.percentage}%`);
    });
    console.log('File uploaded:', attachment);
  } catch (error) {
    console.error('Upload failed:', error.message);
  }
};
```

### 2. Multiple File Upload

```typescript
import { uploadMultipleFiles } from '../api/gmaoApi';

const handleMultipleFiles = async (files: File[]) => {
  try {
    const attachments = await uploadMultipleFiles(
      files,
      (fileId, progress) => console.log(`${fileId}: ${progress.percentage}%`),
      (attachment) => console.log('File completed:', attachment.name)
    );
    console.log('All files uploaded:', attachments);
  } catch (error) {
    console.error('Upload failed:', error.message);
  }
};
```

### 3. File Validation

```typescript
import { validateFile, getDefaultAllowedFileTypes } from '../api/gmaoApi';

const handleFileSelection = (file: File) => {
  const allowedTypes = getDefaultAllowedFileTypes();
  const maxSize = 10 * 1024 * 1024; // 10MB
  
  const validationError = validateFile(file, maxSize, allowedTypes);
  if (validationError) {
    alert(`File validation failed: ${validationError}`);
    return;
  }
  
  // File is valid, proceed with upload
  handleFileUpload(file);
};
```

### 4. Task Creation with Attachments

```typescript
import { gmaoApi } from '../api/gmaoApi';
import { TaskProps, FileAttachment } from '../types';

const createTaskWithAttachments = async (taskData: Partial<TaskProps>, files: File[]) => {
  try {
    // First upload files to temporary storage
    const attachments: FileAttachment[] = [];
    for (const file of files) {
      const attachment = await gmaoApi.uploadTemporaryFile(file);
      attachments.push(attachment);
    }
    
    // Create task with attachments
    const taskWithAttachments = {
      ...taskData,
      attachments: attachments
    };
    
    const createdTask = await gmaoApi.createTask(taskWithAttachments);
    console.log('Task created with attachments:', createdTask);
    
    return createdTask;
  } catch (error) {
    console.error('Task creation failed:', error.message);
    throw error;
  }
};
```

### 5. File Download

```typescript
import { downloadFile } from '../api/gmaoApi';

const handleFileDownload = async (fileId: string, filename: string) => {
  try {
    const blob = await downloadFile(fileId, filename);
    
    // Create download link
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Download failed:', error.message);
  }
};
```

### 6. File Upload with Retry

```typescript
import { uploadFileWithRetry } from '../api/gmaoApi';

const handleFileUploadWithRetry = async (file: File) => {
  try {
    const attachment = await uploadFileWithRetry(
      file,
      3, // max retries
      (progress) => console.log(`Progress: ${progress.percentage}%`),
      (attempt, error) => console.log(`Retry attempt ${attempt}: ${error.message}`)
    );
    console.log('File uploaded successfully:', attachment);
  } catch (error) {
    console.error('Upload failed after retries:', error.message);
  }
};
```

## File Validation Rules

### Default Allowed File Types
- **Images**: JPEG, PNG, GIF, WebP
- **Documents**: PDF, Word (.doc, .docx), Excel (.xls, .xlsx), PowerPoint (.ppt, .pptx)
- **Text**: Plain text, CSV
- **Archives**: ZIP, RAR

### Size Limits
- Default maximum file size: 10MB
- Can be customized per upload

### Custom Validation
```typescript
const customValidation = (file: File) => {
  const allowedTypes = ['.pdf', '.jpg', '.png'];
  const maxSize = 5 * 1024 * 1024; // 5MB
  
  return validateFile(file, maxSize, allowedTypes);
};
```

## Error Handling

### Common Error Types
1. **File Too Large**: File exceeds size limit
2. **Unsupported File Type**: File type not allowed
3. **Network Error**: Connection issues during upload
4. **Authentication Error**: Invalid or expired token
5. **Server Error**: Backend processing issues

### Error Handling Example
```typescript
const handleUploadError = (error: Error) => {
  if (error.message.includes('File too large')) {
    // Handle size error
    showError('Please select a smaller file (max 10MB)');
  } else if (error.message.includes('not allowed')) {
    // Handle type error
    showError('File type not supported. Please use PDF, images, or documents.');
  } else if (error.message.includes('Network error')) {
    // Handle network error
    showError('Upload failed due to network issues. Please try again.');
  } else {
    // Generic error
    showError('Upload failed. Please try again.');
  }
};
```

## Integration with TaskModal

The file attachment functionality is designed to integrate seamlessly with the existing TaskModal component:

```typescript
// In TaskModal component
const [attachments, setAttachments] = useState<FileAttachment[]>([]);

const handleFilesSelected = async (files: File[]) => {
  try {
    const uploadedFiles = await uploadMultipleFiles(files);
    setAttachments(prev => [...prev, ...uploadedFiles]);
  } catch (error) {
    handleUploadError(error);
  }
};

const handleTaskSave = async (taskData: Partial<TaskProps>) => {
  const taskWithAttachments = {
    ...taskData,
    attachments: attachments
  };
  
  await gmaoApi.createTask(taskWithAttachments);
};
```

## Backend API Endpoints

The file attachment system expects the following backend endpoints:

- `POST /api/v1/files/upload` - Upload file to temporary storage
- `GET /api/v1/files/{fileId}` - Get file metadata
- `GET /api/v1/files/{fileId}/download` - Download file
- `DELETE /api/v1/files/{fileId}` - Delete file
- `POST /api/v1/tasks/{taskId}/attachments` - Associate files with task
- `GET /api/v1/tasks/{taskId}/attachments` - Get task attachments
- `DELETE /api/v1/tasks/{taskId}/attachments/{fileId}` - Remove file from task
- `POST /api/v1/files/cleanup-temporary` - Cleanup temporary files

## Security Considerations

1. **File Type Validation**: Always validate file types on both client and server
2. **Size Limits**: Enforce reasonable file size limits
3. **Authentication**: All file operations require valid authentication
4. **Virus Scanning**: Consider implementing server-side virus scanning
5. **Access Control**: Ensure users can only access their own files

## Performance Tips

1. **Chunked Upload**: For large files, consider implementing chunked upload
2. **Progress Feedback**: Always provide upload progress to users
3. **Retry Logic**: Implement retry with exponential backoff for reliability
4. **Cleanup**: Regularly clean up temporary files
5. **Caching**: Cache file metadata for better performance