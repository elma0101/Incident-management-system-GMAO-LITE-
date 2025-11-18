import * as yup from 'yup';
import { 
  EquipmentFormData, 
  EquipmentFile, 
  EquipmentStatus, 
  EquipmentCriticality, 
  MaintenanceIntervalUnit, 
  MaintenanceType,
  Priority,
  EquipmentFileCategory,
  EquipmentValidationResult
} from '../types';

// Validation error types specific to equipment
export enum EquipmentValidationErrorType {
  REQUIRED = 'required',
  INVALID_FORMAT = 'invalid_format',
  INVALID_DATE = 'invalid_date',
  FUTURE_DATE_ERROR = 'future_date_error',
  PAST_DATE_WARNING = 'past_date_warning',
  INVALID_CODE_FORMAT = 'invalid_code_format',
  INVALID_SERIAL_NUMBER = 'invalid_serial_number',
  INVALID_MAINTENANCE_INTERVAL = 'invalid_maintenance_interval',
  WARRANTY_DATE_INVALID = 'warranty_date_invalid',
  FILE_TOO_LARGE = 'file_too_large',
  UNSUPPORTED_FILE_TYPE = 'unsupported_file_type',
  TOO_MANY_FILES = 'too_many_files',
  INVALID_ASSET_VALUE = 'invalid_asset_value',
  INVALID_MAINTENANCE_CONFIG = 'invalid_maintenance_config'
}

// File validation configuration for equipment files
export interface EquipmentFileValidationConfig {
  images: {
    maxFileSize: number; // in bytes
    allowedTypes: string[];
    maxFiles: number;
  };
  documents: {
    maxFileSize: number; // in bytes
    allowedTypes: string[];
    maxFiles: number;
  };
}

// Default file validation configuration
export const DEFAULT_EQUIPMENT_FILE_CONFIG: EquipmentFileValidationConfig = {
  images: {
    maxFileSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp'
    ],
    maxFiles: 20
  },
  documents: {
    maxFileSize: 50 * 1024 * 1024, // 50MB
    allowedTypes: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'text/csv'
    ],
    maxFiles: 50
  }
};

/**
 * Equipment validation schema using Yup
 */
export const equipmentValidationSchema = yup.object().shape({
  // Basic Information - Required fields
  name: yup
    .string()
    .required('Equipment name is required')
    .test('name-format', 'Equipment name must be at least 2 characters', function(value) {
      if (!value) return true; // Let required handle empty values
      return value.length >= 2;
    })
    .test('name-length', 'Equipment name must not exceed 100 characters', function(value) {
      if (!value) return true;
      return value.length <= 100;
    })
    .test('name-chars', 'Equipment name contains invalid characters', function(value) {
      if (!value) return true;
      return /^[a-zA-Z0-9\s\-_\.]+$/.test(value);
    }),

  code: yup
    .string()
    .required('Equipment code is required')
    .test('code-format', 'Equipment code must be at least 2 characters', function(value) {
      if (!value) return true; // Let required handle empty values
      return value.length >= 2;
    })
    .test('code-length', 'Equipment code must not exceed 50 characters', function(value) {
      if (!value) return true;
      return value.length <= 50;
    })
    .test('code-chars', 'Equipment code must contain only uppercase letters, numbers, hyphens, and underscores', function(value) {
      if (!value) return true;
      return /^[A-Z0-9\-_]+$/.test(value);
    }),

  type: yup
    .string()
    .required('Equipment type is required')
    .test('type-format', 'Equipment type must be at least 2 characters', function(value) {
      if (!value) return true; // Let required handle empty values
      return value.length >= 2;
    })
    .test('type-length', 'Equipment type must not exceed 50 characters', function(value) {
      if (!value) return true;
      return value.length <= 50;
    }),

  location: yup
    .string()
    .required('Equipment location is required'),

  // Optional basic fields
  description: yup
    .string()
    .max(1000, 'Description must not exceed 1000 characters'),

  locationPath: yup
    .string()
    .max(500, 'Location path must not exceed 500 characters'),

  // Technical Specifications
  manufacturer: yup
    .string()
    .max(100, 'Manufacturer name must not exceed 100 characters')
    .matches(/^[a-zA-Z0-9\s\-_\.&]+$/, 'Manufacturer name contains invalid characters'),

  model: yup
    .string()
    .max(100, 'Model must not exceed 100 characters')
    .matches(/^[a-zA-Z0-9\s\-_\.\/]+$/, 'Model contains invalid characters'),

  serialNumber: yup
    .string()
    .max(100, 'Serial number must not exceed 100 characters')
    .matches(/^[a-zA-Z0-9\-_\.\/]+$/, 'Serial number contains invalid characters'),

  installationDate: yup
    .date()
    .nullable()
    .max(new Date(), 'Installation date cannot be in the future')
    .test('reasonable-date', 'Installation date seems unreasonable', function(value) {
      if (!value) return true;
      const hundredYearsAgo = new Date();
      hundredYearsAgo.setFullYear(hundredYearsAgo.getFullYear() - 100);
      return value >= hundredYearsAgo;
    }),

  warrantyExpiry: yup
    .date()
    .nullable()
    .test('warranty-after-installation', 'Warranty expiry must be after installation date', function(value) {
      if (!value || !this.parent.installationDate) return true;
      return new Date(value) >= new Date(this.parent.installationDate);
    }),

  // Maintenance Configuration
  maintenanceInterval: yup
    .number()
    .nullable()
    .min(1, 'Maintenance interval must be at least 1')
    .max(36500, 'Maintenance interval cannot exceed 36500 (100 years in days)')
    .integer('Maintenance interval must be a whole number'),

  maintenanceIntervalUnit: yup
    .string()
    .oneOf(Object.values(MaintenanceIntervalUnit), 'Invalid maintenance interval unit'),

  lastMaintenanceDate: yup
    .date()
    .nullable()
    .max(new Date(), 'Last maintenance date cannot be in the future')
    .test('after-installation', 'Last maintenance date must be after installation date', function(value) {
      if (!value || !this.parent.installationDate) return true;
      return value >= this.parent.installationDate;
    }),

  nextMaintenanceDate: yup
    .date()
    .nullable()
    .min(new Date(), 'Next maintenance date must be in the future')
    .test('after-last-maintenance', 'Next maintenance date must be after last maintenance date', function(value) {
      if (!value || !this.parent.lastMaintenanceDate) return true;
      return value >= this.parent.lastMaintenanceDate;
    }),

  maintenanceType: yup
    .string()
    .nullable()
    .oneOf(Object.values(MaintenanceType), 'Invalid maintenance type'),

  // Status and Classification
  status: yup
    .string()
    .required('Equipment status is required')
    .oneOf(Object.values(EquipmentStatus), 'Invalid equipment status'),

  priority: yup
    .string()
    .required('Equipment priority is required')
    .oneOf(Object.values(Priority), 'Invalid priority level'),

  criticality: yup
    .string()
    .required('Equipment criticality is required')
    .oneOf(Object.values(EquipmentCriticality), 'Invalid criticality level'),

  // Financial
  costCenter: yup
    .string()
    .max(50, 'Cost center must not exceed 50 characters')
    .matches(/^[a-zA-Z0-9\-_]+$/, 'Cost center contains invalid characters'),

  assetValue: yup
    .number()
    .nullable()
    .min(0, 'Asset value cannot be negative')
    .max(999999999.99, 'Asset value is too large'),

  notes: yup
    .string()
    .max(2000, 'Notes must not exceed 2000 characters'),

  // Documentation arrays
  images: yup
    .array()
    .of(yup.mixed())
    .max(DEFAULT_EQUIPMENT_FILE_CONFIG.images.maxFiles, `Maximum ${DEFAULT_EQUIPMENT_FILE_CONFIG.images.maxFiles} images allowed`),

  documents: yup
    .array()
    .of(yup.mixed())
    .max(DEFAULT_EQUIPMENT_FILE_CONFIG.documents.maxFiles, `Maximum ${DEFAULT_EQUIPMENT_FILE_CONFIG.documents.maxFiles} documents allowed`),

  anomaliesPossibles: yup
    .array()
    .of(yup.string().max(200, 'Each anomaly description must not exceed 200 characters'))
    .max(20, 'Maximum 20 possible anomalies allowed')
});

/**
 * EquipmentValidationService class for comprehensive equipment form validation
 */
export class EquipmentValidationService {
  private fileConfig: EquipmentFileValidationConfig;

  constructor(fileConfig: EquipmentFileValidationConfig = DEFAULT_EQUIPMENT_FILE_CONFIG) {
    this.fileConfig = fileConfig;
  }

  /**
   * Validates the entire equipment form and returns detailed validation result
   */
  async validateEquipmentForm(formData: EquipmentFormData): Promise<EquipmentValidationResult> {
    const errors: Record<string, string> = {};
    const warnings: Record<string, string> = {};
    const fieldValidation: Record<string, { isValid: boolean; error?: string; warning?: string }> = {};

    try {
      // Validate using Yup schema
      await equipmentValidationSchema.validate(formData, { abortEarly: false });
    } catch (validationError) {
      if (validationError instanceof yup.ValidationError) {
        validationError.inner.forEach((error) => {
          if (error.path) {
            errors[error.path] = error.message;
            fieldValidation[error.path] = {
              isValid: false,
              error: error.message
            };
          }
        });
      }
    }

    // Additional business rule validations (run even if schema validation fails)
    this.validateMaintenanceConfiguration(formData, errors, warnings, fieldValidation);
    this.validateDateConsistency(formData, errors, warnings, fieldValidation);
    this.validateFileUploads(formData, errors, warnings, fieldValidation);

    // Set field validation for valid fields and add warnings to valid fields
    Object.keys(formData).forEach(field => {
      if (!fieldValidation[field]) {
        const warning = this.getFieldWarning(field as keyof EquipmentFormData, formData[field as keyof EquipmentFormData], formData);
        fieldValidation[field] = { 
          isValid: true,
          warning
        };
        if (warning) {
          warnings[field] = warning;
        }
      } else if (fieldValidation[field].isValid && !fieldValidation[field].warning) {
        const warning = this.getFieldWarning(field as keyof EquipmentFormData, formData[field as keyof EquipmentFormData], formData);
        if (warning) {
          fieldValidation[field].warning = warning;
          warnings[field] = warning;
        }
      }
    });

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
      warnings,
      fieldValidation
    };
  }

  /**
   * Validates a single field value
   */
  async validateField(field: keyof EquipmentFormData, value: any, formData: EquipmentFormData): Promise<{ isValid: boolean; error?: string; warning?: string }> {
    try {
      // Create a partial schema for the specific field
      const fieldSchema = (equipmentValidationSchema as any).fields[field];
      if (fieldSchema) {
        await fieldSchema.validate(value);
      }

      // Additional field-specific validations
      const warning = this.getFieldWarning(field, value, formData);
      
      return {
        isValid: true,
        warning
      };
    } catch (error) {
      if (error instanceof yup.ValidationError) {
        return {
          isValid: false,
          error: error.message
        };
      }
      return { isValid: true };
    }
  }

  /**
   * Validates maintenance configuration consistency
   */
  private validateMaintenanceConfiguration(
    formData: EquipmentFormData, 
    errors: Record<string, string>, 
    warnings: Record<string, string>,
    fieldValidation: Record<string, { isValid: boolean; error?: string; warning?: string }>
  ): void {
    // Check if maintenance interval is provided without unit
    if (formData.maintenanceInterval && !formData.maintenanceIntervalUnit) {
      errors.maintenanceIntervalUnit = 'Maintenance interval unit is required when interval is specified';
      fieldValidation.maintenanceIntervalUnit = {
        isValid: false,
        error: 'Maintenance interval unit is required when interval is specified'
      };
    }

    // Check if maintenance interval unit is provided without interval
    if (formData.maintenanceIntervalUnit && !formData.maintenanceInterval) {
      errors.maintenanceInterval = 'Maintenance interval is required when unit is specified';
      fieldValidation.maintenanceInterval = {
        isValid: false,
        error: 'Maintenance interval is required when unit is specified'
      };
    }

    // Validate reasonable maintenance intervals
    if (formData.maintenanceInterval && formData.maintenanceIntervalUnit) {
      const interval = formData.maintenanceInterval;
      const unit = formData.maintenanceIntervalUnit;

      if (unit === MaintenanceIntervalUnit.DAYS && interval < 7) {
        warnings.maintenanceInterval = 'Maintenance interval less than 7 days may be too frequent';
        fieldValidation.maintenanceInterval = {
          isValid: true,
          warning: 'Maintenance interval less than 7 days may be too frequent'
        };
      }

      if (unit === MaintenanceIntervalUnit.HOURS && interval < 24) {
        warnings.maintenanceInterval = 'Maintenance interval less than 24 hours may be too frequent';
        fieldValidation.maintenanceInterval = {
          isValid: true,
          warning: 'Maintenance interval less than 24 hours may be too frequent'
        };
      }

      if (unit === MaintenanceIntervalUnit.CYCLES && interval < 10) {
        warnings.maintenanceInterval = 'Maintenance interval less than 10 cycles may be too frequent';
        fieldValidation.maintenanceInterval = {
          isValid: true,
          warning: 'Maintenance interval less than 10 cycles may be too frequent'
        };
      }
    }
  }

  /**
   * Validates date consistency across related fields
   */
  private validateDateConsistency(
    formData: EquipmentFormData, 
    errors: Record<string, string>, 
    warnings: Record<string, string>,
    fieldValidation: Record<string, { isValid: boolean; error?: string; warning?: string }>
  ): void {
    const now = new Date();
    
    // Warranty expiry warnings (only if no existing error)
    if (formData.warrantyExpiry && !errors.warrantyExpiry) {
      const warrantyDate = new Date(formData.warrantyExpiry);
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(now.getDate() + 30);

      if (warrantyDate < now) {
        warnings.warrantyExpiry = 'Equipment warranty has expired';
        if (!fieldValidation.warrantyExpiry || fieldValidation.warrantyExpiry.isValid) {
          fieldValidation.warrantyExpiry = {
            isValid: true,
            warning: 'Equipment warranty has expired'
          };
        }
      } else if (warrantyDate <= thirtyDaysFromNow) {
        warnings.warrantyExpiry = 'Equipment warranty expires within 30 days';
        if (!fieldValidation.warrantyExpiry || fieldValidation.warrantyExpiry.isValid) {
          fieldValidation.warrantyExpiry = {
            isValid: true,
            warning: 'Equipment warranty expires within 30 days'
          };
        }
      }
    }

    // Next maintenance date warnings (only if no existing error)
    if (formData.nextMaintenanceDate && !errors.nextMaintenanceDate) {
      const nextMaintenanceDate = new Date(formData.nextMaintenanceDate);
      const sevenDaysFromNow = new Date();
      sevenDaysFromNow.setDate(now.getDate() + 7);

      if (nextMaintenanceDate <= sevenDaysFromNow) {
        warnings.nextMaintenanceDate = 'Next maintenance is due within 7 days';
        if (!fieldValidation.nextMaintenanceDate || fieldValidation.nextMaintenanceDate.isValid) {
          fieldValidation.nextMaintenanceDate = {
            isValid: true,
            warning: 'Next maintenance is due within 7 days'
          };
        }
      }
    }
  }

  /**
   * Validates file uploads for images and documents
   */
  private validateFileUploads(
    formData: EquipmentFormData, 
    errors: Record<string, string>, 
    warnings: Record<string, string>,
    fieldValidation: Record<string, { isValid: boolean; error?: string; warning?: string }>
  ): void {
    // Validate images (only if no existing error)
    if (formData.images && formData.images.length > 0 && !errors.images) {
      const imageValidation = this.validateEquipmentFiles(formData.images, 'images');
      if (imageValidation.error) {
        errors.images = imageValidation.error;
        fieldValidation.images = {
          isValid: false,
          error: imageValidation.error
        };
      } else if (imageValidation.warning) {
        warnings.images = imageValidation.warning;
        if (!fieldValidation.images || fieldValidation.images.isValid) {
          fieldValidation.images = {
            isValid: true,
            warning: imageValidation.warning
          };
        }
      }
    }

    // Validate documents (only if no existing error)
    if (formData.documents && formData.documents.length > 0 && !errors.documents) {
      const documentValidation = this.validateEquipmentFiles(formData.documents, 'documents');
      if (documentValidation.error) {
        errors.documents = documentValidation.error;
        fieldValidation.documents = {
          isValid: false,
          error: documentValidation.error
        };
      } else if (documentValidation.warning) {
        warnings.documents = documentValidation.warning;
        if (!fieldValidation.documents || fieldValidation.documents.isValid) {
          fieldValidation.documents = {
            isValid: true,
            warning: documentValidation.warning
          };
        }
      }
    }
  }

  /**
   * Validates equipment files (images or documents)
   */
  private validateEquipmentFiles(files: EquipmentFile[], fileType: 'images' | 'documents'): { error?: string; warning?: string } {
    const config = this.fileConfig[fileType];

    // Check maximum number of files
    if (files.length > config.maxFiles) {
      return {
        error: `Maximum ${config.maxFiles} ${fileType} allowed`
      };
    }

    // Validate each file
    for (const file of files) {
      const fileError = this.validateSingleEquipmentFile(file, config);
      if (fileError) {
        return { error: fileError };
      }
    }

    // Check for warnings
    if (fileType === 'images' && files.length > 10) {
      return {
        warning: `You have uploaded ${files.length} images. Consider organizing them into categories.`
      };
    }

    if (fileType === 'documents' && files.length > 20) {
      return {
        warning: `You have uploaded ${files.length} documents. Consider organizing them by type.`
      };
    }

    return {};
  }

  /**
   * Validates a single equipment file
   */
  private validateSingleEquipmentFile(file: EquipmentFile, config: { maxFileSize: number; allowedTypes: string[] }): string | null {
    // Check file size
    if (file.size > config.maxFileSize) {
      const maxSizeMB = config.maxFileSize / (1024 * 1024);
      return `File "${file.name}" exceeds maximum size of ${maxSizeMB}MB`;
    }

    // Check file type
    if (!config.allowedTypes.includes(file.type)) {
      return `File type "${file.type}" is not supported for file "${file.name}"`;
    }

    // Check for file errors
    if (file.error) {
      return `Error with file "${file.name}": ${file.error}`;
    }

    // Validate file category
    if (file.category && !Object.values(EquipmentFileCategory).includes(file.category)) {
      return `Invalid file category "${file.category}" for file "${file.name}"`;
    }

    return null;
  }

  /**
   * Gets field-specific warnings
   */
  private getFieldWarning(field: keyof EquipmentFormData, value: any, formData: EquipmentFormData): string | undefined {
    switch (field) {
      case 'code':
        if (value && typeof value === 'string' && value.length > 20) {
          return 'Long equipment codes may be difficult to use in practice';
        }
        break;

      case 'assetValue':
        if (value && typeof value === 'number' && value > 1000000) {
          return 'High asset value equipment may require additional approval processes';
        }
        break;

      case 'criticality':
        if (value === EquipmentCriticality.CRITICAL) {
          return 'Critical equipment requires enhanced monitoring and maintenance procedures';
        }
        break;

      case 'maintenanceInterval':
        if (formData.maintenanceIntervalUnit === MaintenanceIntervalUnit.DAYS && value && value > 365) {
          return 'Maintenance intervals over 1 year may be too infrequent for optimal equipment care';
        }
        break;
    }

    return undefined;
  }

  /**
   * Utility method to get human-readable file size
   */
  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Utility method to check if file type is supported for images
   */
  isImageTypeSupported(fileType: string): boolean {
    return this.fileConfig.images.allowedTypes.includes(fileType);
  }

  /**
   * Utility method to check if file type is supported for documents
   */
  isDocumentTypeSupported(fileType: string): boolean {
    return this.fileConfig.documents.allowedTypes.includes(fileType);
  }

  /**
   * Utility method to get supported image types as human-readable string
   */
  getSupportedImageTypesString(): string {
    const typeMap: Record<string, string> = {
      'image/jpeg': 'JPEG',
      'image/jpg': 'JPG',
      'image/png': 'PNG',
      'image/gif': 'GIF',
      'image/webp': 'WebP'
    };

    return this.fileConfig.images.allowedTypes
      .map(type => typeMap[type] || type)
      .join(', ');
  }

  /**
   * Utility method to get supported document types as human-readable string
   */
  getSupportedDocumentTypesString(): string {
    const typeMap: Record<string, string> = {
      'application/pdf': 'PDF',
      'application/msword': 'DOC',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
      'application/vnd.ms-excel': 'XLS',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'XLSX',
      'text/plain': 'TXT',
      'text/csv': 'CSV'
    };

    return this.fileConfig.documents.allowedTypes
      .map(type => typeMap[type] || type)
      .join(', ');
  }

  /**
   * Validates equipment code format and uniqueness
   */
  validateEquipmentCode(code: string, existingCodes: string[] = []): { isValid: boolean; error?: string; warning?: string } {
    // Basic format validation
    if (!code || code.trim().length === 0) {
      return { isValid: false, error: 'Equipment code is required' };
    }

    if (!/^[A-Z0-9\-_]+$/.test(code)) {
      return { 
        isValid: false, 
        error: 'Equipment code must contain only uppercase letters, numbers, hyphens, and underscores' 
      };
    }

    // Check uniqueness
    if (existingCodes.includes(code)) {
      return { isValid: false, error: 'Equipment code already exists' };
    }

    // Warnings for best practices
    if (code.length < 3) {
      return { isValid: true, warning: 'Short codes may be difficult to distinguish' };
    }

    if (code.length > 15) {
      return { isValid: true, warning: 'Long codes may be difficult to use in practice' };
    }

    return { isValid: true };
  }

  /**
   * Validates serial number format
   */
  validateSerialNumber(serialNumber: string): { isValid: boolean; error?: string; warning?: string } {
    if (!serialNumber) {
      return { isValid: true }; // Serial number is optional
    }

    if (serialNumber.length > 100) {
      return { isValid: false, error: 'Serial number must not exceed 100 characters' };
    }

    if (!/^[a-zA-Z0-9\-_\.\/]+$/.test(serialNumber)) {
      return { 
        isValid: false, 
        error: 'Serial number contains invalid characters' 
      };
    }

    return { isValid: true };
  }
}

// Export a default instance
export const equipmentValidationService = new EquipmentValidationService();

// Export utility functions for use in contexts and components
export const validateEquipmentForm = async (formData: EquipmentFormData): Promise<EquipmentValidationResult> => {
  return equipmentValidationService.validateEquipmentForm(formData);
};

export const validateEquipmentField = async (
  field: keyof EquipmentFormData, 
  value: any, 
  formData: EquipmentFormData
): Promise<{ isValid: boolean; error?: string; warning?: string }> => {
  return equipmentValidationService.validateField(field, value, formData);
};

export const formatEquipmentErrorMessage = (type: EquipmentValidationErrorType, message: string): string => {
  return message;
};

export const formatEquipmentWarningMessage = (type: EquipmentValidationErrorType, message: string): string => {
  return `Warning: ${message}`;
};