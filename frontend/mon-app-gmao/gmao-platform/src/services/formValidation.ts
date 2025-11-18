import { TaskFormData, FormValidationState, FileAttachment } from '../types';

// Validation error types
export enum ValidationErrorType {
  REQUIRED = 'required',
  INVALID_FORMAT = 'invalid_format',
  INVALID_DATE = 'invalid_date',
  PAST_DATE_WARNING = 'past_date_warning',
  FILE_TOO_LARGE = 'file_too_large',
  UNSUPPORTED_FILE_TYPE = 'unsupported_file_type',
  INVALID_DURATION = 'invalid_duration',
  INVALID_EMAIL = 'invalid_email'
}

// Validation rule interface
export interface ValidationRule {
  field: string;
  validator: (value: any, formData: TaskFormData) => string | null;
  required?: boolean;
  type?: ValidationErrorType;
}

// File validation configuration
export interface FileValidationConfig {
  maxFileSize: number; // in bytes
  allowedTypes: string[];
  maxFiles?: number;
}

// Default file validation configuration
export const DEFAULT_FILE_CONFIG: FileValidationConfig = {
  maxFileSize: 10 * 1024 * 1024, // 10MB
  allowedTypes: [
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ],
  maxFiles: 10
};

/**
 * ValidationService class for comprehensive form validation
 */
export class ValidationService {
  private fileConfig: FileValidationConfig;

  constructor(fileConfig: FileValidationConfig = DEFAULT_FILE_CONFIG) {
    this.fileConfig = fileConfig;
  }

  /**
   * Validates a single field value
   */
  validateField(field: string, value: any, _formData: TaskFormData): string | null {
    switch (field) {
      case 'title':
        return this.validateTitle(value);
      case 'assignee':
        return this.validateAssignee(value);
      case 'scheduledDate':
        return this.validateScheduledDate(value);
      case 'estimatedDuration':
        return this.validateEstimatedDuration(value);
      case 'attachments':
        return this.validateAttachments(value);
      case 'description':
        return this.validateDescription(value);
      case 'machine':
        return this.validateMachine(value);
      default:
        return null;
    }
  }

  /**
   * Validates the entire form and returns validation state
   */
  validateForm(formData: TaskFormData): FormValidationState {
    const errors: Record<string, string> = {};
    const warnings: Record<string, string> = {};

    // Validate required fields
    const titleError = this.validateTitle(formData.title);
    if (titleError) errors.title = titleError;

    const assigneeError = this.validateAssignee(formData.assignee);
    if (assigneeError) errors.assignee = assigneeError;

    const scheduledDateError = this.validateScheduledDate(formData.scheduledDate);
    if (scheduledDateError) {
      if (scheduledDateError.toLowerCase().includes('warning')) {
        warnings.scheduledDate = scheduledDateError;
      } else {
        errors.scheduledDate = scheduledDateError;
      }
    }

    const machineError = this.validateMachine(formData.machine);
    if (machineError) errors.machine = machineError;

    // Validate optional fields
    const durationError = this.validateEstimatedDuration(formData.estimatedDuration);
    if (durationError) errors.estimatedDuration = durationError;

    const attachmentsError = this.validateAttachments(formData.attachments);
    if (attachmentsError) errors.attachments = attachmentsError;

    const descriptionError = this.validateDescription(formData.description);
    if (descriptionError) errors.description = descriptionError;

    // Check if form is dirty (has any values)
    const isDirty = this.isFormDirty(formData);

    return {
      errors,
      warnings,
      isValid: Object.keys(errors).length === 0,
      isDirty
    };
  }

  /**
   * Gets formatted error message for a specific field
   */
  getFieldError(field: string, errors: Record<string, string>): string | null {
    return errors[field] || null;
  }

  /**
   * Gets formatted warning message for a specific field
   */
  getFieldWarning(field: string, warnings: Record<string, string>): string | null {
    return warnings[field] || null;
  }

  // Private validation methods

  private validateTitle(title: string): string | null {
    if (!title || title.trim().length === 0) {
      return this.formatErrorMessage(ValidationErrorType.REQUIRED, 'Title is required');
    }
    if (title.trim().length < 3) {
      return this.formatErrorMessage(ValidationErrorType.INVALID_FORMAT, 'Title must be at least 3 characters long');
    }
    if (title.trim().length > 100) {
      return this.formatErrorMessage(ValidationErrorType.INVALID_FORMAT, 'Title must not exceed 100 characters');
    }
    return null;
  }

  private validateAssignee(assignee: string): string | null {
    if (!assignee || assignee.trim().length === 0) {
      return this.formatErrorMessage(ValidationErrorType.REQUIRED, 'Assignee is required');
    }
    return null;
  }

  private validateMachine(machine: string): string | null {
    if (!machine || machine.trim().length === 0) {
      return this.formatErrorMessage(ValidationErrorType.REQUIRED, 'Machine selection is required');
    }
    return null;
  }

  private validateScheduledDate(scheduledDate: string): string | null {
    if (!scheduledDate || scheduledDate.trim().length === 0) {
      return this.formatErrorMessage(ValidationErrorType.REQUIRED, 'Scheduled date is required');
    }

    const date = new Date(scheduledDate);
    const now = new Date();
    
    // Check if date is valid
    if (isNaN(date.getTime())) {
      return this.formatErrorMessage(ValidationErrorType.INVALID_DATE, 'Please enter a valid date');
    }

    // Check if date is in the past (warning, not error)
    if (date < now) {
      const daysDiff = Math.ceil((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
      return this.formatWarningMessage(ValidationErrorType.PAST_DATE_WARNING, 
        `Scheduled date is ${daysDiff} day${daysDiff > 1 ? 's' : ''} in the past`);
    }

    return null;
  }

  private validateEstimatedDuration(duration: number): string | null {
    if (duration !== undefined && duration !== null) {
      if (duration <= 0) {
        return this.formatErrorMessage(ValidationErrorType.INVALID_DURATION, 'Duration must be greater than 0');
      }
      if (duration > 480) { // 8 hours in minutes
        return this.formatErrorMessage(ValidationErrorType.INVALID_DURATION, 'Duration cannot exceed 8 hours (480 minutes)');
      }
    }
    return null;
  }

  private validateDescription(description: string): string | null {
    if (description && description.length > 1000) {
      return this.formatErrorMessage(ValidationErrorType.INVALID_FORMAT, 'Description must not exceed 1000 characters');
    }
    return null;
  }

  private validateAttachments(attachments: FileAttachment[]): string | null {
    if (!attachments || attachments.length === 0) {
      return null; // Attachments are optional
    }

    // Check maximum number of files
    if (this.fileConfig.maxFiles && attachments.length > this.fileConfig.maxFiles) {
      return this.formatErrorMessage(ValidationErrorType.INVALID_FORMAT, 
        `Maximum ${this.fileConfig.maxFiles} files allowed`);
    }

    // Validate each file
    for (const file of attachments) {
      const fileError = this.validateSingleFile(file);
      if (fileError) {
        return fileError;
      }
    }

    return null;
  }

  private validateSingleFile(file: FileAttachment): string | null {
    // Check file size
    if (file.size > this.fileConfig.maxFileSize) {
      const maxSizeMB = this.fileConfig.maxFileSize / (1024 * 1024);
      return this.formatErrorMessage(ValidationErrorType.FILE_TOO_LARGE, 
        `File "${file.name}" exceeds maximum size of ${maxSizeMB}MB`);
    }

    // Check file type
    if (!this.fileConfig.allowedTypes.includes(file.type)) {
      return this.formatErrorMessage(ValidationErrorType.UNSUPPORTED_FILE_TYPE, 
        `File type "${file.type}" is not supported for file "${file.name}"`);
    }

    // Check for file errors
    if (file.error) {
      return this.formatErrorMessage(ValidationErrorType.INVALID_FORMAT, 
        `Error with file "${file.name}": ${file.error}`);
    }

    return null;
  }

  private isFormDirty(formData: TaskFormData): boolean {
    return !!(
      formData.title?.trim() ||
      formData.description?.trim() ||
      formData.assignee?.trim() ||
      formData.machine?.trim() ||
      formData.scheduledDate?.trim() ||
      formData.location?.trim() ||
      formData.estimatedDuration > 0 ||
      formData.attachments?.length > 0 ||
      formData.workInstructions?.trim() ||
      formData.notes?.trim() ||
      (formData.safetyRequirements && formData.safetyRequirements.length > 0) ||
      (formData.requiredTools && formData.requiredTools.length > 0) ||
      (formData.materialsUsed && formData.materialsUsed.length > 0)
    );
  }

  /**
   * Formats error messages with consistent structure
   */
  private formatErrorMessage(_type: ValidationErrorType, message: string): string {
    return message;
  }

  /**
   * Formats warning messages with consistent structure
   */
  private formatWarningMessage(_type: ValidationErrorType, message: string): string {
    return `Warning: ${message}`;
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
   * Utility method to check if file type is supported
   */
  isFileTypeSupported(fileType: string): boolean {
    return this.fileConfig.allowedTypes.includes(fileType);
  }

  /**
   * Utility method to get supported file types as human-readable string
   */
  getSupportedFileTypesString(): string {
    const typeMap: Record<string, string> = {
      'application/pdf': 'PDF',
      'image/jpeg': 'JPEG',
      'image/jpg': 'JPG',
      'image/png': 'PNG',
      'image/gif': 'GIF',
      'application/msword': 'DOC',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
      'text/plain': 'TXT'
    };

    return this.fileConfig.allowedTypes
      .map(type => typeMap[type] || type)
      .join(', ');
  }
}

// Export a default instance
export const validationService = new ValidationService();

// Export utility functions for use in contexts and components
export const validateTaskForm = (formData: TaskFormData): FormValidationState => {
  return validationService.validateForm(formData);
};

export const validateTaskField = (field: keyof TaskFormData, value: any, formData: TaskFormData): string | null => {
  return validationService.validateField(field, value, formData);
};

export const formatErrorMessage = (_type: ValidationErrorType, message: string): string => {
  return message;
};

export const formatWarningMessage = (_type: ValidationErrorType, message: string): string => {
  return `Warning: ${message}`;
};