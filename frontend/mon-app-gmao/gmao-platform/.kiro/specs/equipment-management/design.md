# Design Document

## Overview

The Equipment Creation & Management system will enhance the existing MachinesPage with comprehensive CRUD operations while preserving all current functionality including location hierarchy, filtering, QR code generation, and equipment selection. The design builds upon the existing infrastructure and adds new components for equipment forms, image management, maintenance scheduling, and detailed equipment views.

## Architecture

### Frontend Architecture

The equipment management system will consist of:

1. **Enhanced MachinesPage**: Maintains current functionality while adding creation/editing capabilities
2. **EquipmentModal**: Comprehensive form for creating and editing equipment
3. **EquipmentDetailPage**: Detailed view with full equipment information and actions
4. **ImageUploadManager**: Component for handling equipment photos and documentation
5. **MaintenanceScheduler**: Automatic preventive maintenance planning
6. **EquipmentStatusManager**: Lifecycle state management

### Component Hierarchy

```mermaid
graph TD
    A[MachinesPage] --> B[DataTable - Existing]
    A --> C[LocationTree - Existing]
    A --> D[QRCodeButton - Existing]
    A --> E[EquipmentModal - New]
    
    E --> F[BasicInfoSection]
    E --> G[TechnicalSpecsSection]
    E --> H[LocationSelector - Enhanced]
    E --> I[ImageUploadManager]
    E --> J[MaintenanceConfigSection]
    
    K[EquipmentDetailPage] --> L[EquipmentHeader]
    K --> M[TechnicalSpecs]
    K --> N[MaintenanceHistory]
    K --> O[ImageGallery]
    K --> P[QuickActions]
    
    I --> Q[ImageDropzone]
    I --> R[DocumentUpload]
    I --> S[FilePreview]
```

### Data Flow

```mermaid
sequenceDiagram
    participant U as User
    participant MP as MachinesPage
    participant EM as EquipmentModal
    participant API as GMAO API
    participant MS as MaintenanceScheduler
    participant DB as Database

    U->>MP: Click "Create Equipment"
    MP->>EM: Open modal
    U->>EM: Fill equipment form
    U->>EM: Upload images/docs
    EM->>API: Create equipment
    API->>DB: Save equipment data
    API->>MS: Schedule maintenance
    MS->>DB: Create maintenance tasks
    API->>MP: Return created equipment
    MP->>MP: Refresh equipment list
```

## Components and Interfaces

### Enhanced MachinesPage Component

```typescript
interface MachinesPageProps {
  // Maintains existing props for backward compatibility
}

interface EquipmentAction {
  type: 'create' | 'edit' | 'view' | 'delete';
  equipment?: MachineProps;
}

// Preserves existing functionality while adding new features
interface EnhancedMachinesPageState {
  // Existing state
  selectedLocation: string;
  expanded: Record<string, boolean>;
  filters: FilterState;
  qrCodeModalOpen: boolean;
  
  // New state
  equipmentModalOpen: boolean;
  equipmentAction: EquipmentAction | null;
  selectedEquipment: MachineProps | null;
}
```

### EquipmentModal Component

```typescript
interface EquipmentModalProps {
  open: boolean;
  onClose: () => void;
  equipment?: MachineProps | null;
  mode: 'create' | 'edit' | 'view';
  onSave: (equipment: Partial<MachineProps>) => void;
}

interface EquipmentFormData {
  // Basic Information
  name: string;
  code: string;
  type: string;
  description?: string;
  
  // Location (preserves existing hierarchy)
  location: string;
  locationPath?: string;
  
  // Technical Specifications
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  installationDate?: Date;
  warrantyExpiry?: Date;
  
  // Maintenance Configuration
  maintenanceInterval?: number;
  maintenanceIntervalUnit: 'days' | 'hours' | 'cycles';
  lastMaintenanceDate?: Date;
  nextMaintenanceDate?: Date;
  
  // Status and Classification
  status: EquipmentStatus;
  priority: Priority;
  criticality: 'low' | 'medium' | 'high' | 'critical';
  
  // Documentation
  images: FileAttachment[];
  documents: FileAttachment[];
  anomaliesPossibles: string[];
  
  // Financial
  costCenter?: string;
  assetValue?: number;
  notes?: string;
}
```

### EquipmentDetailPage Component

```typescript
interface EquipmentDetailPageProps {
  equipmentId: string;
}

interface EquipmentDetailData {
  equipment: MachineProps;
  maintenanceHistory: MaintenanceRecord[];
  activeTasks: TaskProps[];
  alerts: EquipmentAlert[];
  images: FileAttachment[];
  documents: FileAttachment[];
  qrCode?: QRCodeData;
}

interface MaintenanceRecord {
  id: string;
  date: Date;
  type: 'preventive' | 'corrective' | 'emergency';
  description: string;
  technician: string;
  duration: number;
  cost?: number;
  partsUsed: MaterialUsage[];
  notes?: string;
}

interface EquipmentAlert {
  id: string;
  type: 'maintenance_due' | 'warranty_expiring' | 'anomaly_detected' | 'performance_degraded';
  severity: 'info' | 'warning' | 'error' | 'critical';
  message: string;
  createdAt: Date;
  acknowledged: boolean;
}
```

### ImageUploadManager Component

```typescript
interface ImageUploadManagerProps {
  equipmentId?: string;
  images: FileAttachment[];
  documents: FileAttachment[];
  onImagesChange: (images: FileAttachment[]) => void;
  onDocumentsChange: (documents: FileAttachment[]) => void;
  maxImages?: number;
  maxDocuments?: number;
  disabled?: boolean;
}

interface EquipmentFile extends FileAttachment {
  category: 'photo' | 'manual' | 'schematic' | 'certificate' | 'other';
  description?: string;
  isMainImage?: boolean;
}
```

### MaintenanceScheduler Service

```typescript
interface MaintenanceSchedulerConfig {
  equipmentId: string;
  intervalDays?: number;
  intervalHours?: number;
  intervalCycles?: number;
  lastMaintenanceDate?: Date;
  maintenanceType: 'calendar' | 'usage' | 'condition';
}

interface ScheduledMaintenance {
  id: string;
  equipmentId: string;
  scheduledDate: Date;
  type: 'preventive';
  priority: Priority;
  estimatedDuration: number;
  description: string;
  requiredSkills: string[];
  requiredTools: string[];
  autoGenerated: boolean;
}
```

## Data Models

### Enhanced Equipment Data Structure

```typescript
interface MachineProps {
  // Existing fields (preserved for compatibility)
  id: string;
  name: string;
  code: string;
  type: string;
  location: string;
  status: string;
  priority?: Priority;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  installationDate?: Date;
  warrantyExpiry?: Date;
  lastMaintenance?: Date;
  nextMaintenance?: Date;
  efficiency?: number;
  alerts?: string[];
  downtime: number;
  maintenanceTasks: number;
  
  // Enhanced fields
  description?: string;
  locationPath?: string;
  criticality?: 'low' | 'medium' | 'high' | 'critical';
  costCenter?: string;
  assetValue?: number;
  
  // Maintenance Configuration
  maintenanceInterval?: number;
  maintenanceIntervalUnit?: 'days' | 'hours' | 'cycles';
  maintenanceType?: 'calendar' | 'usage' | 'condition';
  
  // Documentation
  images?: FileAttachment[];
  documents?: FileAttachment[];
  mainImage?: string;
  anomaliesPossibles?: string[];
  troubleshootingGuide?: string;
  
  // Performance Metrics
  mtbf?: number; // Mean Time Between Failures
  mttr?: number; // Mean Time To Repair
  availabilityRate?: number;
  performanceScore?: number;
  
  // Audit Trail
  createdAt?: Date;
  createdBy?: string;
  updatedAt?: Date;
  updatedBy?: string;
  version?: number;
}
```

### Equipment Status Enumeration

```typescript
enum EquipmentStatus {
  OPERATIONAL = 'operational',
  MAINTENANCE = 'maintenance',
  BREAKDOWN = 'breakdown',
  STANDBY = 'standby',
  DECOMMISSIONED = 'decommissioned',
  TESTING = 'testing'
}
```

## Error Handling

### Form Validation Errors

- Required field validation (name, type, location)
- Format validation (serial numbers, dates, codes)
- Business rule validation (warranty dates, maintenance intervals)
- File upload validation (size, type, quantity limits)

### Image Upload Error Handling

- File size validation (max 10MB per image)
- File type validation (JPG, PNG, GIF for images; PDF, DOC for documents)
- Storage quota validation
- Network error handling with retry mechanism

### Maintenance Scheduling Errors

- Invalid interval configuration
- Conflicting maintenance schedules
- Equipment availability conflicts
- Technician assignment failures

## Testing Strategy

### Frontend Testing

1. **Unit Tests**
   - EquipmentModal form validation and submission
   - ImageUploadManager file handling and preview
   - MaintenanceScheduler calculation logic
   - EquipmentDetailPage data display and actions

2. **Integration Tests**
   - Equipment creation workflow with image uploads
   - Equipment editing with location changes
   - Maintenance scheduling integration
   - Equipment detail page with all data sources

3. **E2E Tests**
   - Complete equipment lifecycle (create → edit → maintain → decommission)
   - Image upload and document management
   - Maintenance scheduling and task creation
   - Equipment search and filtering

### Backend Testing

1. **API Tests**
   - Equipment CRUD operations with validation
   - File upload and storage operations
   - Maintenance scheduling automation
   - Equipment status transitions

2. **Database Tests**
   - Equipment data integrity and relationships
   - File storage and cleanup operations
   - Maintenance schedule calculations
   - Audit trail functionality

## Implementation Dependencies

### Frontend Dependencies

```json
{
  "react-dropzone": "^14.2.3",
  "react-image-gallery": "^1.3.0",
  "date-fns": "^2.30.0",
  "react-hook-form": "^7.48.2",
  "yup": "^1.4.0"
}
```

### New API Endpoints

```typescript
// Equipment management
POST /api/v1/equipment
PUT /api/v1/equipment/{id}
GET /api/v1/equipment/{id}/detail
DELETE /api/v1/equipment/{id}

// Equipment images and documents
POST /api/v1/equipment/{id}/images
GET /api/v1/equipment/{id}/images
DELETE /api/v1/equipment/{id}/images/{imageId}
POST /api/v1/equipment/{id}/documents
GET /api/v1/equipment/{id}/documents

// Maintenance scheduling
POST /api/v1/equipment/{id}/maintenance-schedule
GET /api/v1/equipment/{id}/maintenance-history
PUT /api/v1/equipment/{id}/maintenance-config

// Equipment status management
PUT /api/v1/equipment/{id}/status
GET /api/v1/equipment/{id}/alerts
POST /api/v1/equipment/{id}/alerts/{alertId}/acknowledge
```

## Security Considerations

1. **File Upload Security**
   - File type validation and sanitization
   - Virus scanning for uploaded files
   - Secure file storage with access controls
   - File size and quota limitations

2. **Access Control**
   - Role-based equipment management permissions
   - Equipment modification audit logging
   - Sensitive data protection (costs, specifications)
   - Location-based access restrictions

3. **Data Integrity**
   - Equipment data validation and sanitization
   - Maintenance schedule integrity checks
   - Audit trail for all modifications
   - Backup and recovery procedures

## Performance Considerations

1. **Image and Document Management**
   - Image compression and optimization
   - Lazy loading for equipment galleries
   - CDN integration for file delivery
   - Thumbnail generation for quick previews

2. **Equipment List Performance**
   - Pagination for large equipment lists
   - Search indexing for quick filtering
   - Caching of frequently accessed data
   - Optimized database queries

3. **Maintenance Scheduling**
   - Batch processing for schedule calculations
   - Background job processing for automation
   - Efficient date range queries
   - Notification throttling and batching

## Integration with Existing Features

### Location Hierarchy Integration

- Preserves existing location tree structure and navigation
- Maintains location filtering and search functionality
- Integrates with location-based equipment organization
- Supports location path display and breadcrumbs

### QR Code Integration

- Maintains existing QR code generation functionality
- Integrates QR codes with equipment detail pages
- Supports QR code printing and sharing
- Links QR codes to enhanced equipment information

### Task Management Integration

- Links equipment to existing task creation workflow
- Maintains equipment selection in task forms
- Integrates maintenance scheduling with task system
- Preserves equipment-task relationships

This design ensures that all new equipment management features integrate seamlessly with your existing system while providing comprehensive equipment lifecycle management capabilities.