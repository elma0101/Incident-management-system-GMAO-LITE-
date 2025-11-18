# Design Document

## Overview

The QR code generation feature will enable users to create and manage QR codes for machines in the GMAO platform. The feature will integrate seamlessly with the existing machines page and provide both frontend UI components and backend API endpoints for QR code generation, storage, and retrieval.

The QR codes will contain machine identification data in JSON format and will be stored as image files on the backend with database references. The implementation will use the `qrcode` library for generation and provide a modal-based UI for displaying and downloading QR codes.

## Architecture

### Frontend Architecture

The frontend implementation will consist of:

1. **QR Code Button Component**: A reusable button component that can be integrated into the machines table
2. **QR Code Modal Component**: A modal dialog for displaying generated QR codes with download options
3. **QR Code Service**: A service layer for handling QR code generation and API communication
4. **Integration with Machines Page**: Modification of the existing DataTable to include QR code actions

### Backend Architecture

The backend will extend the existing FastAPI structure with:

1. **QR Code Endpoints**: New API endpoints for generating, retrieving, and managing QR codes
2. **File Storage**: Integration with the existing file storage system for QR code images
3. **Database Schema**: Extension of the equipment table to include QR code references
4. **QR Code Generation Service**: Server-side QR code generation using Python libraries

### Data Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as API
    participant D as Database
    participant S as Storage

    U->>F: Click "Generate QR Code"
    F->>A: POST /equipment/{id}/qr-code
    A->>D: Check if QR code exists
    alt QR code exists
        D->>A: Return existing QR code URL
    else QR code doesn't exist
        A->>A: Generate QR code image
        A->>S: Save QR code image
        A->>D: Save QR code reference
        D->>A: Return new QR code URL
    end
    A->>F: Return QR code data
    F->>U: Display QR code modal
    U->>F: Download QR code
    F->>A: GET /equipment/{id}/qr-code/download
    A->>S: Retrieve QR code file
    A->>F: Return file blob
    F->>U: Download file
```

## Components and Interfaces

### Frontend Components

#### QRCodeButton Component
```typescript
interface QRCodeButtonProps {
  machineId: string;
  machineCode: string;
  machineName: string;
  onQRCodeGenerated?: (qrCodeUrl: string) => void;
}
```

#### QRCodeModal Component
```typescript
interface QRCodeModalProps {
  open: boolean;
  onClose: () => void;
  qrCodeData: QRCodeData;
  machineInfo: {
    id: string;
    code: string;
    name: string;
  };
}

interface QRCodeData {
  id: string;
  machineId: string;
  qrCodeUrl: string;
  qrCodeContent: string;
  createdAt: string;
  downloadUrl: string;
}
```

### Backend Interfaces

#### QR Code API Endpoints
```python
# Generate or retrieve QR code for equipment
POST /api/v1/equipment/{equipment_id}/qr-code
GET /api/v1/equipment/{equipment_id}/qr-code

# Download QR code file
GET /api/v1/equipment/{equipment_id}/qr-code/download

# QR code data models
class QRCodeResponse(BaseModel):
    id: str
    equipment_id: str
    qr_code_url: str
    qr_code_content: str
    created_at: datetime
    download_url: str

class QRCodeContent(BaseModel):
    machine_id: str
    machine_code: str
    machine_name: str
    machine_url: str
    generated_at: str
```

## Data Models

### Frontend QR Code Data Structure
```typescript
interface QRCodeData {
  id: string;
  machineId: string;
  qrCodeUrl: string;
  qrCodeContent: string;
  createdAt: string;
  downloadUrl: string;
}

interface QRCodeContent {
  machine_id: string;
  machine_code: string;
  machine_name: string;
  machine_url: string;
  generated_at: string;
  platform: string;
}
```

### Backend Database Schema Extension
```sql
-- Add QR code reference to equipment table
ALTER TABLE equipment ADD COLUMN qr_code_id VARCHAR(255) NULL;
ALTER TABLE equipment ADD COLUMN qr_code_url VARCHAR(500) NULL;
ALTER TABLE equipment ADD COLUMN qr_code_created_at TIMESTAMP NULL;

-- Optional: Create dedicated QR codes table for better normalization
CREATE TABLE qr_codes (
    id VARCHAR(255) PRIMARY KEY,
    equipment_id VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    content_json TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE
);
```

## Error Handling

### Frontend Error Handling
- Network errors during QR code generation
- Invalid machine data
- File download failures
- Modal display errors

### Backend Error Handling
- Equipment not found (404)
- QR code generation failures (500)
- File storage errors (500)
- Invalid request data (400)

### Error Response Format
```typescript
interface APIError {
  error: string;
  message: string;
  details?: any;
}
```

## Testing Strategy

### Frontend Testing
1. **Unit Tests**
   - QRCodeButton component rendering and click handling
   - QRCodeModal component display and download functionality
   - QR code service API calls and error handling

2. **Integration Tests**
   - QR code generation flow from machines page
   - Modal opening and closing behavior
   - File download functionality

3. **E2E Tests**
   - Complete QR code generation workflow
   - QR code scanning validation
   - Cross-browser compatibility

### Backend Testing
1. **Unit Tests**
   - QR code generation logic
   - File storage operations
   - Database operations

2. **API Tests**
   - QR code endpoint responses
   - Error handling scenarios
   - Authentication and authorization

3. **Integration Tests**
   - End-to-end QR code generation and retrieval
   - File storage integration
   - Database consistency

### QR Code Content Validation
- Verify QR codes contain correct machine information
- Test QR code scannability with standard mobile devices
- Validate JSON structure in QR code content
- Test URL accessibility from QR codes

## Implementation Dependencies

### Frontend Dependencies
- `qrcode.js` or `qrcode-generator`: For client-side QR code generation (optional)
- `file-saver`: For downloading QR code files
- Existing MUI components for modal and buttons

### Backend Dependencies
- `qrcode`: Python library for QR code generation
- `Pillow`: For image processing and manipulation
- Existing FastAPI and SQLAlchemy setup

### File Storage
- Integration with existing file storage system
- Support for PNG image format
- Proper file naming convention: `qr_code_{machine_code}_{timestamp}.png`

## Security Considerations

1. **Access Control**: QR code generation should respect existing authentication and authorization
2. **File Storage**: QR code images should be stored securely with proper access controls
3. **Content Validation**: QR code content should be validated to prevent injection attacks
4. **Rate Limiting**: Implement rate limiting for QR code generation to prevent abuse

## Performance Considerations

1. **Caching**: Cache generated QR codes to avoid regeneration
2. **File Size**: Optimize QR code image size for storage and download efficiency
3. **Lazy Loading**: Load QR codes only when requested
4. **Batch Operations**: Support bulk QR code generation for multiple machines