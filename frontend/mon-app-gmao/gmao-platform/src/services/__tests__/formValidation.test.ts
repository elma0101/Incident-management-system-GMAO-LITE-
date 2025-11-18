import {
  ValidationService,
  ValidationErrorType,
  validateTaskForm,
  validateTaskField,
  DEFAULT_FILE_CONFIG
} from '../formValidation';
import { TaskFormData, FileAttachment, Priority, TaskType } from '../../types';

describe('ValidationService', () => {
  let validationService: ValidationService;

  beforeEach(() => {
    validationService = new ValidationService();
  });

  describe('Constructor and Configuration', () => {
    test('creates instance with default file configuration', () => {
      const service = new ValidationService();
      expect(service).toBeInstanceOf(ValidationService);
    });

    test('creates instance with custom file configuration', () => {
      const customConfig = {
        maxFileSize: 5 * 1024 * 1024, // 5MB
        allowedTypes: ['application/pdf'],
        maxFiles: 5
      };
      const service = new ValidationService(customConfig);
      expect(service).toBeInstanceOf(ValidationService);
    });

    test('uses default configuration when none provided', () => {
      expect(DEFAULT_FILE_CONFIG.maxFileSize).toBe(10 * 1024 * 1024);
      expect(DEFAULT_FILE_CONFIG.allowedTypes).toContain('application/pdf');
      expect(DEFAULT_FILE_CONFIG.maxFiles).toBe(10);
    });
  });

  describe('Title Validation', () => {
    const mockFormData: TaskFormData = {
      title: '',
      description: '',
      location: '',
      machine: '',
      assignee: '',
      scheduledDate: '',
      priority: Priority.STANDARD,
      type: TaskType.MAINTENANCE,
      isUrgent: false,
      attachments: [],
      estimatedDuration: 60
    };

    test('validates required title', () => {
      const result = validationService.validateField('title', '', mockFormData);
      expect(result).toBe('Title is required');
    });

    test('validates title minimum length', () => {
      const result = validationService.validateField('title', 'ab', mockFormData);
      expect(result).toBe('Title must be at least 3 characters long');
    });

    test('validates title maximum length', () => {
      const longTitle = 'a'.repeat(101);
      const result = validationService.validateField('title', longTitle, mockFormData);
      expect(result).toBe('Title must not exceed 100 characters');
    });

    test('accepts valid title', () => {
      const result = validationService.validateField('title', 'Valid Task Title', mockFormData);
      expect(result).toBeNull();
    });

    test('trims whitespace in title validation', () => {
      const result = validationService.validateField('title', '   Valid Title   ', mockFormData);
      expect(result).toBeNull();
    });
  });

  describe('Assignee Validation', () => {
    const mockFormData: TaskFormData = {
      title: 'Test Task',
      description: '',
      location: '',
      machine: '',
      assignee: '',
      scheduledDate: '',
      priority: Priority.STANDARD,
      type: TaskType.MAINTENANCE,
      isUrgent: false,
      attachments: [],
      estimatedDuration: 60
    };

    test('validates required assignee', () => {
      const result = validationService.validateField('assignee', '', mockFormData);
      expect(result).toBe('Assignee is required');
    });

    test('validates assignee with only whitespace', () => {
      const result = validationService.validateField('assignee', '   ', mockFormData);
      expect(result).toBe('Assignee is required');
    });

    test('accepts valid assignee', () => {
      const result = validationService.validateField('assignee', 'John Doe', mockFormData);
      expect(result).toBeNull();
    });
  });

  describe('Machine Validation', () => {
    const mockFormData: TaskFormData = {
      title: 'Test Task',
      description: '',
      location: '',
      machine: '',
      assignee: 'John Doe',
      scheduledDate: '',
      priority: Priority.STANDARD,
      type: TaskType.MAINTENANCE,
      isUrgent: false,
      attachments: [],
      estimatedDuration: 60
    };

    test('validates required machine', () => {
      const result = validationService.validateField('machine', '', mockFormData);
      expect(result).toBe('Machine selection is required');
    });

    test('accepts valid machine', () => {
      const result = validationService.validateField('machine', 'Machine-001', mockFormData);
      expect(result).toBeNull();
    });
  });

  describe('Scheduled Date Validation', () => {
    const mockFormData: TaskFormData = {
      title: 'Test Task',
      description: '',
      location: '',
      machine: 'Machine-001',
      assignee: 'John Doe',
      scheduledDate: '',
      priority: Priority.STANDARD,
      type: TaskType.MAINTENANCE,
      isUrgent: false,
      attachments: [],
      estimatedDuration: 60
    };

    test('validates required scheduled date', () => {
      const result = validationService.validateField('scheduledDate', '', mockFormData);
      expect(result).toBe('Scheduled date is required');
    });

    test('validates invalid date format', () => {
      const result = validationService.validateField('scheduledDate', 'invalid-date', mockFormData);
      expect(result).toBe('Please enter a valid date');
    });

    test('warns about past dates', () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 5); // 5 days ago
      const result = validationService.validateField('scheduledDate', pastDate.toISOString(), mockFormData);
      expect(result).toContain('Warning: Scheduled date is');
      expect(result).toContain('days in the past');
    });

    test('accepts future dates', () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 5); // 5 days from now
      const result = validationService.validateField('scheduledDate', futureDate.toISOString(), mockFormData);
      expect(result).toBeNull();
    });

    test('handles single day past date warning', () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const result = validationService.validateField('scheduledDate', yesterday.toISOString(), mockFormData);
      expect(result).toContain('Warning: Scheduled date is 1 day in the past');
    });
  });

  describe('Estimated Duration Validation', () => {
    const mockFormData: TaskFormData = {
      title: 'Test Task',
      description: '',
      location: '',
      machine: 'Machine-001',
      assignee: 'John Doe',
      scheduledDate: new Date().toISOString(),
      priority: Priority.STANDARD,
      type: TaskType.MAINTENANCE,
      isUrgent: false,
      attachments: [],
      estimatedDuration: 0
    };

    test('validates duration greater than zero', () => {
      const result = validationService.validateField('estimatedDuration', 0, mockFormData);
      expect(result).toBe('Duration must be greater than 0');
    });

    test('validates negative duration', () => {
      const result = validationService.validateField('estimatedDuration', -30, mockFormData);
      expect(result).toBe('Duration must be greater than 0');
    });

    test('validates maximum duration', () => {
      const result = validationService.validateField('estimatedDuration', 500, mockFormData); // > 8 hours
      expect(result).toBe('Duration cannot exceed 8 hours (480 minutes)');
    });

    test('accepts valid duration', () => {
      const result = validationService.validateField('estimatedDuration', 120, mockFormData);
      expect(result).toBeNull();
    });

    test('accepts undefined duration', () => {
      const result = validationService.validateField('estimatedDuration', undefined, mockFormData);
      expect(result).toBeNull();
    });
  });

  describe('Description Validation', () => {
    const mockFormData: TaskFormData = {
      title: 'Test Task',
      description: '',
      location: '',
      machine: 'Machine-001',
      assignee: 'John Doe',
      scheduledDate: new Date().toISOString(),
      priority: Priority.STANDARD,
      type: TaskType.MAINTENANCE,
      isUrgent: false,
      attachments: [],
      estimatedDuration: 60
    };

    test('accepts empty description', () => {
      const result = validationService.validateField('description', '', mockFormData);
      expect(result).toBeNull();
    });

    test('validates description maximum length', () => {
      const longDescription = 'a'.repeat(1001);
      const result = validationService.validateField('description', longDescription, mockFormData);
      expect(result).toBe('Description must not exceed 1000 characters');
    });

    test('accepts valid description', () => {
      const result = validationService.validateField('description', 'Valid description', mockFormData);
      expect(result).toBeNull();
    });
  });

  describe('File Attachments Validation', () => {
    const mockFormData: TaskFormData = {
      title: 'Test Task',
      description: '',
      location: '',
      machine: 'Machine-001',
      assignee: 'John Doe',
      scheduledDate: new Date().toISOString(),
      priority: Priority.STANDARD,
      type: TaskType.MAINTENANCE,
      isUrgent: false,
      attachments: [],
      estimatedDuration: 60
    };

    test('accepts empty attachments', () => {
      const result = validationService.validateField('attachments', [], mockFormData);
      expect(result).toBeNull();
    });

    test('validates maximum number of files', () => {
      const tooManyFiles: FileAttachment[] = Array.from({ length: 11 }, (_, i) => ({
        id: `file-${i}`,
        name: `file-${i}.pdf`,
        size: 1024,
        type: 'application/pdf',
        uploadedAt: new Date()
      }));

      const result = validationService.validateField('attachments', tooManyFiles, mockFormData);
      expect(result).toBe('Maximum 10 files allowed');
    });

    test('validates file size', () => {
      const largeFile: FileAttachment = {
        id: 'file-1',
        name: 'large.pdf',
        size: 15 * 1024 * 1024, // 15MB
        type: 'application/pdf',
        uploadedAt: new Date()
      };

      const result = validationService.validateField('attachments', [largeFile], mockFormData);
      expect(result).toContain('File "large.pdf" exceeds maximum size of 10MB');
    });

    test('validates file type', () => {
      const invalidFile: FileAttachment = {
        id: 'file-1',
        name: 'script.exe',
        size: 1024,
        type: 'application/x-executable',
        uploadedAt: new Date()
      };

      const result = validationService.validateField('attachments', [invalidFile], mockFormData);
      expect(result).toContain('File type "application/x-executable" is not supported');
    });

    test('validates file with error', () => {
      const errorFile: FileAttachment = {
        id: 'file-1',
        name: 'corrupted.pdf',
        size: 1024,
        type: 'application/pdf',
        error: 'File is corrupted',
        uploadedAt: new Date()
      };

      const result = validationService.validateField('attachments', [errorFile], mockFormData);
      expect(result).toContain('Error with file "corrupted.pdf": File is corrupted');
    });

    test('accepts valid attachments', () => {
      const validFiles: FileAttachment[] = [
        {
          id: 'file-1',
          name: 'document.pdf',
          size: 1024 * 1024, // 1MB
          type: 'application/pdf',
          uploadedAt: new Date()
        },
        {
          id: 'file-2',
          name: 'image.jpg',
          size: 512 * 1024, // 512KB
          type: 'image/jpeg',
          uploadedAt: new Date()
        }
      ];

      const result = validationService.validateField('attachments', validFiles, mockFormData);
      expect(result).toBeNull();
    });
  });

  describe('Form Validation', () => {
    test('validates complete valid form', () => {
      const validFormData: TaskFormData = {
        title: 'Valid Task Title',
        description: 'Task description',
        location: 'Factory Floor A',
        machine: 'Machine-001',
        assignee: 'John Doe',
        scheduledDate: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
        priority: Priority.STANDARD,
        type: TaskType.MAINTENANCE,
        isUrgent: false,
        attachments: [],
        estimatedDuration: 120
      };

      const result = validationService.validateForm(validFormData);
      expect(result.isValid).toBe(true);
      expect(Object.keys(result.errors)).toHaveLength(0);
    });

    test('validates form with multiple errors', () => {
      const invalidFormData: TaskFormData = {
        title: '', // Required
        description: '',
        location: '',
        machine: '', // Required
        assignee: '', // Required
        scheduledDate: '', // Required
        priority: Priority.STANDARD,
        type: TaskType.MAINTENANCE,
        isUrgent: false,
        attachments: [],
        estimatedDuration: -30 // Invalid
      };

      const result = validationService.validateForm(invalidFormData);
      expect(result.isValid).toBe(false);
      expect(result.errors.title).toBe('Title is required');
      expect(result.errors.machine).toBe('Machine selection is required');
      expect(result.errors.assignee).toBe('Assignee is required');
      expect(result.errors.scheduledDate).toBe('Scheduled date is required');
      expect(result.errors.estimatedDuration).toBe('Duration must be greater than 0');
    });

    test('validates form with warnings', () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1); // Yesterday

      const formDataWithWarnings: TaskFormData = {
        title: 'Valid Task Title',
        description: '',
        location: '',
        machine: 'Machine-001',
        assignee: 'John Doe',
        scheduledDate: pastDate.toISOString(),
        priority: Priority.STANDARD,
        type: TaskType.MAINTENANCE,
        isUrgent: false,
        attachments: [],
        estimatedDuration: 60
      };

      const result = validationService.validateForm(formDataWithWarnings);
      expect(result.isValid).toBe(true); // Warnings don't make form invalid
      expect(result.warnings.scheduledDate).toContain('Warning: Scheduled date is');
    });

    test('detects dirty form state', () => {
      const dirtyFormData: TaskFormData = {
        title: 'Some title',
        description: '',
        location: '',
        machine: '',
        assignee: '',
        scheduledDate: '',
        priority: Priority.STANDARD,
        type: TaskType.MAINTENANCE,
        isUrgent: false,
        attachments: [],
        estimatedDuration: 60
      };

      const result = validationService.validateForm(dirtyFormData);
      expect(result.isDirty).toBe(true);
    });

    test('detects clean form state', () => {
      const cleanFormData: TaskFormData = {
        title: '',
        description: '',
        location: '',
        machine: '',
        assignee: '',
        scheduledDate: '',
        priority: Priority.STANDARD,
        type: TaskType.MAINTENANCE,
        isUrgent: false,
        attachments: [],
        estimatedDuration: 0
      };

      const result = validationService.validateForm(cleanFormData);
      expect(result.isDirty).toBe(false);
    });
  });

  describe('Utility Methods', () => {
    test('getFieldError returns correct error', () => {
      const errors = { title: 'Title is required', assignee: 'Assignee is required' };
      
      expect(validationService.getFieldError('title', errors)).toBe('Title is required');
      expect(validationService.getFieldError('description', errors)).toBeNull();
    });

    test('getFieldWarning returns correct warning', () => {
      const warnings = { scheduledDate: 'Warning: Date is in the past' };
      
      expect(validationService.getFieldWarning('scheduledDate', warnings)).toBe('Warning: Date is in the past');
      expect(validationService.getFieldWarning('title', warnings)).toBeNull();
    });

    test('isFileTypeSupported checks file types correctly', () => {
      expect(validationService.isFileTypeSupported('application/pdf')).toBe(true);
      expect(validationService.isFileTypeSupported('image/jpeg')).toBe(true);
      expect(validationService.isFileTypeSupported('application/x-executable')).toBe(false);
    });

    test('getSupportedFileTypesString returns readable format', () => {
      const result = validationService.getSupportedFileTypesString();
      expect(result).toContain('PDF');
      expect(result).toContain('JPEG');
      expect(result).toContain('PNG');
    });
  });

  describe('Static Utility Functions', () => {
    test('formatFileSize formats bytes correctly', () => {
      expect(ValidationService.formatFileSize(0)).toBe('0 Bytes');
      expect(ValidationService.formatFileSize(1024)).toBe('1 KB');
      expect(ValidationService.formatFileSize(1024 * 1024)).toBe('1 MB');
      expect(ValidationService.formatFileSize(1024 * 1024 * 1024)).toBe('1 GB');
      expect(ValidationService.formatFileSize(1536)).toBe('1.5 KB');
    });
  });

  describe('Exported Functions', () => {
    test('validateTaskForm function works correctly', () => {
      const formData: TaskFormData = {
        title: 'Test Task',
        description: '',
        location: '',
        machine: 'Machine-001',
        assignee: 'John Doe',
        scheduledDate: new Date().toISOString(),
        priority: Priority.STANDARD,
        type: TaskType.MAINTENANCE,
        isUrgent: false,
        attachments: [],
        estimatedDuration: 60
      };

      const result = validateTaskForm(formData);
      expect(result.isValid).toBe(true);
    });

    test('validateTaskField function works correctly', () => {
      const formData: TaskFormData = {
        title: '',
        description: '',
        location: '',
        machine: '',
        assignee: '',
        scheduledDate: '',
        priority: Priority.STANDARD,
        type: TaskType.MAINTENANCE,
        isUrgent: false,
        attachments: [],
        estimatedDuration: 60
      };

      const result = validateTaskField('title', '', formData);
      expect(result).toBe('Title is required');
    });
  });

  describe('Custom File Configuration', () => {
    test('uses custom file size limit', () => {
      const customService = new ValidationService({
        maxFileSize: 5 * 1024 * 1024, // 5MB
        allowedTypes: ['application/pdf'],
        maxFiles: 5
      });

      const largeFile: FileAttachment = {
        id: 'file-1',
        name: 'large.pdf',
        size: 8 * 1024 * 1024, // 8MB
        type: 'application/pdf',
        uploadedAt: new Date()
      };

      const mockFormData: TaskFormData = {
        title: 'Test',
        description: '',
        location: '',
        machine: 'Machine-001',
        assignee: 'John Doe',
        scheduledDate: new Date().toISOString(),
        priority: Priority.STANDARD,
        type: TaskType.MAINTENANCE,
        isUrgent: false,
        attachments: [largeFile],
        estimatedDuration: 60
      };

      const result = customService.validateField('attachments', [largeFile], mockFormData);
      expect(result).toContain('exceeds maximum size of 5MB');
    });

    test('uses custom allowed file types', () => {
      const customService = new ValidationService({
        maxFileSize: 10 * 1024 * 1024,
        allowedTypes: ['application/pdf'], // Only PDF allowed
        maxFiles: 10
      });

      const imageFile: FileAttachment = {
        id: 'file-1',
        name: 'image.jpg',
        size: 1024,
        type: 'image/jpeg',
        uploadedAt: new Date()
      };

      const mockFormData: TaskFormData = {
        title: 'Test',
        description: '',
        location: '',
        machine: 'Machine-001',
        assignee: 'John Doe',
        scheduledDate: new Date().toISOString(),
        priority: Priority.STANDARD,
        type: TaskType.MAINTENANCE,
        isUrgent: false,
        attachments: [imageFile],
        estimatedDuration: 60
      };

      const result = customService.validateField('attachments', [imageFile], mockFormData);
      expect(result).toContain('is not supported');
    });
  });
});