# Design Document

## Overview

The Task Creation & Management Forms enhancement will improve the existing TaskModal component by integrating dynamic equipment loading, comprehensive form validation, and file attachment capabilities. The design builds upon the current implementation while adding new components and services to support the enhanced functionality.

The solution will maintain the existing modal structure while adding new components for equipment selection, file uploads, and validation feedback. The backend integration will leverage existing API endpoints and add new file upload capabilities.

## Architecture

### Frontend Architecture

The enhanced task management system will consist of:

1. **Enhanced TaskModal Component**: Updated with dynamic equipment loading and validation
2. **EquipmentSelector Component**: Autocomplete dropdown with search and filtering
3. **FileUpload Component**: Drag-and-drop file upload with preview and management
4. **FormValidation Service**: Centralized validation logic and error handling
5. **TaskFormProvider**: Context provider for form state management

### Component Hierarchy

```mermaid
graph TD
    A[TaskModal] --> B[TaskFormProvider]
    B --> C[BasicInfoSection]
    B --> D[EquipmentSelector]
    B --> E[AssigneeSelector]
    B --> F[FileUpload]
    B --> G[ValidationSummary]
    
    D --> H[EquipmentAutocomplete]
    F --> I[FileDropzone]
    F --> J[FileList]
    F --> K[FilePreview]
```

### Data Flow

```mermaid
sequenceDiagram
    participant U as User
    participant TM as TaskModal
    participant ES as EquipmentSelector
    participant API as GMAO API
    participant FU as FileUpload
    participant FS as File Storage

    U->>TM: Open task creation
    TM->>ES: Initialize equipment selector
    ES->>API: Fetch equipment list
    API->>ES: Return equipment data
    ES->>U: Display equipment options
    
    U->>ES: Search/select equipment
    ES->>TM: Update form data
    TM->>TM: Auto-populate location
    
    U->>FU: Upload files
    FU->>FS: Store files temporarily
    FS->>FU: Return file references
    
    U->>TM: Submit form
    TM->>TM: Validate form data
    TM->>API: Create task with attachments
    API->>FS: Move files to permanent storage
    API->>TM: Return task data
```

## Components and Interfaces

### Enhanced TaskModal Component

```typescript
interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  task?: TaskProps | null;
  onSave: (task: Partial<TaskProps>) => void;
  mode: 'create' | 'edit' | 'view';
}

interface TaskFormData {
  title: string;
  description: string;
  location: string;
  machine: string;
  assignee: string;
  scheduledDate: string;
  priority: Priority;
  type: TaskType;
  isUrgent: boolean;
  attachments: FileAttachment[];
  estimatedDuration: number;
}

interface FormValidationState {
  errors: Record<string, string>;
  warnings: Record<string, string>;
  isValid: boolean;
  isDirty: boolean;
}
```

### EquipmentSelector Component

```typescript
interface EquipmentSelectorProps {
  value: string;
  onChange: (equipment: MachineProps | null) => void;
  disabled?: boolean;
  required?: boolean;
  error?: string;
}

interface EquipmentOption {
  id: string;
  name: string;
  code: string;
  location: string;
  status: string;
  type: string;
  isAvailable: boolean;
}
```

### FileUpload Component

```typescript
interface FileUploadProps {
  files: FileAttachment[];
  onFilesChange: (files: FileAttachment[]) => void;
  maxFiles?: number;
  maxFileSize?: number;
  acceptedTypes?: string[];
  disabled?: boolean;
}

interface FileAttachment {
  id: string;
  name: string;
  size: number;
  type: string;
  url?: string;
  uploadProgress?: number;
  error?: string;
  preview?: string;
}
```

### FormValidation Service

```typescript
interface ValidationRule {
  field: string;
  validator: (value: any, formData: TaskFormData) => string | null;
  required?: boolean;
}

interface ValidationService {
  validateField(field: string, value: any, formData: TaskFormData): string | null;
  validateForm(formData: TaskFormData): FormValidationState;
  getFieldError(field: string, errors: Record<string, string>): string | null;
}
```

## Data Models

### Enhanced Task Data Structure

```typescript
interface TaskProps {
  // Existing fields
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  type: TaskType;
  assignee: string;
  machine: string;
  location: string;
  scheduledDate: Date;
  dueDate?: Date;
  estimatedDuration: number;
  isUrgent: boolean;
  
  // Enhanced fields
  attachments: FileAttachment[];
  machineDetails?: MachineProps;
  assigneeDetails?: EmployeeProps;
  workInstructions?: string;
  safetyRequirements?: string[];
  requiredTools?: string[];
  materialsUsed?: MaterialUsage[];
  notes?: string;
}

interface MaterialUsage {
  materialId: string;
  materialName: string;
  quantity: number;
  unit: string;
  warehouseId: string;
  warehouseName: string;
}
```

### File Storage Structure

```typescript
interface FileStorageMetadata {
  taskId: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: Date;
  uploadedBy: string;
  storagePath: string;
  isTemporary: boolean;
}
```

## Error Handling

### Form Validation Errors

```typescript
enum ValidationErrorType {
  REQUIRED = 'required',
  INVALID_FORMAT = 'invalid_format',
  INVALID_DATE = 'invalid_date',
  FILE_TOO_LARGE = 'file_too_large',
  UNSUPPORTED_FILE_TYPE = 'unsupported_file_type',
  NETWORK_ERROR = 'network_error'
}

interface ValidationError {
  field: string;
  type: ValidationErrorType;
  message: string;
  value?: any;
}
```

### File Upload Error Handling

- File size validation (max 10MB per file)
- File type validation (PDF, images, documents)
- Network error handling with retry mechanism
- Duplicate file detection
- Storage quota validation

### API Error Handling

- Equipment loading failures with fallback options
- Task creation/update failures with data preservation
- File upload failures with cleanup
- Network timeout handling

## Testing Strategy

### Frontend Testing

1. **Unit Tests**
   - EquipmentSelector component with mock API data
   - FileUpload component with various file types and sizes
   - FormValidation service with different validation scenarios
   - TaskModal component state management

2. **Integration Tests**
   - Equipment loading and selection workflow
   - File upload and attachment management
   - Form validation and submission process
   - Error handling and recovery scenarios

3. **E2E Tests**
   - Complete task creation workflow with equipment selection
   - File attachment and download functionality
   - Form validation and error display
   - Cross-browser compatibility testing

### Backend Testing

1. **API Tests**
   - Equipment endpoint performance with large datasets
   - File upload endpoint with various file types
   - Task creation with attachments
   - Error response handling

2. **File Storage Tests**
   - File upload and storage operations
   - File cleanup for failed operations
   - Storage quota and permissions
   - File retrieval and download

## Implementation Dependencies

### Frontend Dependencies

```json
{
  "react-dropzone": "^14.2.3",
  "react-hook-form": "^7.48.2",
  "yup": "^1.4.0",
  "@hookform/resolvers": "^3.3.2",
  "file-saver": "^2.0.5"
}
```

### New API Endpoints

```typescript
// File upload endpoints
POST /api/v1/files/upload
GET /api/v1/files/{fileId}
DELETE /api/v1/files/{fileId}

// Enhanced task endpoints
POST /api/v1/tasks (with file attachments)
PUT /api/v1/tasks/{taskId} (with file management)
GET /api/v1/tasks/{taskId}/attachments
```

### File Storage Configuration

- Maximum file size: 10MB per file
- Supported formats: PDF, DOC, DOCX, JPG, PNG, GIF
- Storage location: `/uploads/tasks/{taskId}/`
- Temporary storage: `/uploads/temp/` (cleaned up after 24 hours)

## Security Considerations

1. **File Upload Security**
   - File type validation on both client and server
   - Virus scanning for uploaded files
   - Secure file storage with access controls
   - File size and quota limitations

2. **Access Control**
   - Task creation permissions based on user roles
   - Equipment access restrictions
   - File download permissions
   - Audit logging for file operations

3. **Data Validation**
   - Input sanitization for all form fields
   - SQL injection prevention
   - XSS protection for file names and descriptions
   - CSRF protection for form submissions

## Performance Considerations

1. **Equipment Loading**
   - Implement pagination for large equipment lists
   - Add search debouncing to reduce API calls
   - Cache equipment data with appropriate TTL
   - Lazy loading for equipment details

2. **File Upload**
   - Chunked upload for large files
   - Progress indicators for upload status
   - Concurrent upload limitations
   - Client-side file compression for images

3. **Form Performance**
   - Debounced validation to reduce computation
   - Memoized components to prevent unnecessary re-renders
   - Optimistic updates for better user experience
   - Form state persistence during navigation

## Accessibility Considerations

1. **Form Accessibility**
   - Proper ARIA labels for all form controls
   - Keyboard navigation support
   - Screen reader compatibility
   - High contrast mode support

2. **File Upload Accessibility**
   - Alternative text for file previews
   - Keyboard-accessible file selection
   - Clear error announcements
   - Progress indication for screen readers