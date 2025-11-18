import {
  EquipmentValidationService,
  equipmentValidationService,
  validateEquipmentForm,
  validateEquipmentField,
  DEFAULT_EQUIPMENT_FILE_CONFIG,
  EquipmentValidationErrorType
} from '../equipmentValidation';
import {
  EquipmentFormData,
  EquipmentStatus,
  EquipmentCriticality,
  MaintenanceIntervalUnit,
  MaintenanceType,
  Priority,
  EquipmentFileCategory,
  EquipmentFile
} from '../../types';

// Mock equipment form data for testing
const createMockEquipmentFormData = (overrides: Partial<EquipmentFormData> = {}): EquipmentFormData => ({
  name: 'Test Equipment',
  code: 'TEST-001',
  type: 'Machine',
  location: 'Factory Floor A',
  status: EquipmentStatus.OPERATIONAL,
  priority: Priority.STANDARD,
  criticality: EquipmentCriticality.MEDIUM,
  maintenanceIntervalUnit: MaintenanceIntervalUnit.DAYS,
  maintenanceInterval: 30, // Add this to make the form valid
  images: [],
  documents: [],
  anomaliesPossibles: [],
  ...overrides
});

const createMockEquipmentFile = (overrides: Partial<EquipmentFile> = {}): EquipmentFile => ({
  id: 'file-1',
  name: 'test-image.jpg',
  size: 1024 * 1024, // 1MB
  type: 'image/jpeg',
  category: EquipmentFileCategory.PHOTO,
  url: 'http://example.com/test-image.jpg',
  ...overrides
});

describe('EquipmentValidationService', () => {
  let validationService: EquipmentValidationService;

  beforeEach(() => {
    validationService = new EquipmentValidationService();
  });

  describe('Required Fields Validation', () => {
    it('should validate required fields successfully', async () => {
      const formData = createMockEquipmentFormData();
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.isValid).toBe(true);
      expect(Object.keys(result.errors)).toHaveLength(0);
    });

    it('should fail validation when name is missing', async () => {
      const formData = createMockEquipmentFormData({ name: '' });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.isValid).toBe(false);
      expect(result.errors.name).toBe('Equipment name is required');
      expect(result.fieldValidation.name.isValid).toBe(false);
    });

    it('should fail validation when code is missing', async () => {
      const formData = createMockEquipmentFormData({ code: '' });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.isValid).toBe(false);
      expect(result.errors.code).toBe('Equipment code is required');
    });

    it('should fail validation when type is missing', async () => {
      const formData = createMockEquipmentFormData({ type: '' });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.isValid).toBe(false);
      expect(result.errors.type).toBe('Equipment type is required');
    });

    it('should fail validation when location is missing', async () => {
      const formData = createMockEquipmentFormData({ location: '' });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.isValid).toBe(false);
      expect(result.errors.location).toBe('Equipment location is required');
    });
  });

  describe('Format Validation', () => {
    it('should validate equipment name format', async () => {
      const invalidNames = [
        'A', // too short
        'A'.repeat(101), // too long
        'Test@Equipment', // invalid characters
        'Test#Equipment' // invalid characters
      ];

      for (const name of invalidNames) {
        const formData = createMockEquipmentFormData({ name });
        const result = await validationService.validateEquipmentForm(formData);
        expect(result.isValid).toBe(false);
        expect(result.errors.name).toBeDefined();
      }
    });

    it('should validate equipment code format', async () => {
      const invalidCodes = [
        'A', // too short
        'A'.repeat(51), // too long
        'test-001', // lowercase not allowed
        'TEST@001', // invalid characters
        'TEST 001' // spaces not allowed
      ];

      for (const code of invalidCodes) {
        const formData = createMockEquipmentFormData({ code });
        const result = await validationService.validateEquipmentForm(formData);
        expect(result.isValid).toBe(false);
        expect(result.errors.code).toBeDefined();
      }
    });

    it('should validate serial number format', async () => {
      const validSerialNumbers = ['ABC123', 'SN-001', 'MODEL.V1.0', 'SN_123/456'];
      const invalidSerialNumbers = ['SN@123', 'SN 123', 'A'.repeat(101)];

      for (const serialNumber of validSerialNumbers) {
        const formData = createMockEquipmentFormData({ serialNumber });
        const result = await validationService.validateEquipmentForm(formData);
        expect(result.errors.serialNumber).toBeUndefined();
      }

      for (const serialNumber of invalidSerialNumbers) {
        const formData = createMockEquipmentFormData({ serialNumber });
        const result = await validationService.validateEquipmentForm(formData);
        expect(result.errors.serialNumber).toBeDefined();
      }
    });

    it('should validate manufacturer and model format', async () => {
      const validManufacturer = 'Siemens AG & Co.';
      const invalidManufacturer = 'Siemens@Company';

      const validModel = 'Model-123/V2.0';
      const invalidModel = 'Model@123';

      const validFormData = createMockEquipmentFormData({ 
        manufacturer: validManufacturer, 
        model: validModel 
      });
      const validResult = await validationService.validateEquipmentForm(validFormData);
      expect(validResult.errors.manufacturer).toBeUndefined();
      expect(validResult.errors.model).toBeUndefined();

      const invalidFormData = createMockEquipmentFormData({ 
        manufacturer: invalidManufacturer, 
        model: invalidModel 
      });
      const invalidResult = await validationService.validateEquipmentForm(invalidFormData);
      expect(invalidResult.errors.manufacturer).toBeDefined();
      expect(invalidResult.errors.model).toBeDefined();
    });
  });

  describe('Date Validation', () => {
    it('should validate installation date is not in future', async () => {
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 1);

      const formData = createMockEquipmentFormData({ installationDate: futureDate });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.isValid).toBe(false);
      expect(result.errors.installationDate).toBe('Installation date cannot be in the future');
    });

    it('should validate warranty expiry is after installation date', async () => {
      const installationDate = new Date('2023-01-01');
      const warrantyExpiry = new Date('2022-12-31'); // Before installation

      const formData = createMockEquipmentFormData({ 
        installationDate, 
        warrantyExpiry 
      });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.isValid).toBe(false);
      expect(result.errors.warrantyExpiry).toBe('Warranty expiry must be after installation date');
    });

    it('should validate last maintenance date is not in future', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 1);

      const formData = createMockEquipmentFormData({ lastMaintenanceDate: futureDate });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.isValid).toBe(false);
      expect(result.errors.lastMaintenanceDate).toBe('Last maintenance date cannot be in the future');
    });

    it('should validate next maintenance date is in future', async () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);

      const formData = createMockEquipmentFormData({ nextMaintenanceDate: pastDate });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.isValid).toBe(false);
      expect(result.errors.nextMaintenanceDate).toBe('Next maintenance date must be in the future');
    });

    it('should warn about expiring warranty', async () => {
      const soonExpiringWarranty = new Date();
      soonExpiringWarranty.setDate(soonExpiringWarranty.getDate() + 15); // 15 days from now

      const formData = createMockEquipmentFormData({ warrantyExpiry: soonExpiringWarranty });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.isValid).toBe(true);
      expect(result.warnings.warrantyExpiry).toBe('Equipment warranty expires within 30 days');
    });
  });

  describe('Maintenance Configuration Validation', () => {
    it('should require maintenance interval unit when interval is provided', async () => {
      const formData = createMockEquipmentFormData({ 
        maintenanceInterval: 30,
        maintenanceIntervalUnit: undefined as any
      });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.isValid).toBe(false);
      expect(result.errors.maintenanceIntervalUnit).toBe('Maintenance interval unit is required when interval is specified');
    });

    it('should require maintenance interval when unit is provided', async () => {
      const formData = createMockEquipmentFormData({ 
        maintenanceInterval: undefined,
        maintenanceIntervalUnit: MaintenanceIntervalUnit.DAYS
      });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.isValid).toBe(false);
      expect(result.errors.maintenanceInterval).toBe('Maintenance interval is required when unit is specified');
    });

    it('should warn about frequent maintenance intervals', async () => {
      const formData = createMockEquipmentFormData({ 
        maintenanceInterval: 5,
        maintenanceIntervalUnit: MaintenanceIntervalUnit.DAYS
      });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.isValid).toBe(true);
      expect(result.warnings.maintenanceInterval).toBe('Maintenance interval less than 7 days may be too frequent');
    });

    it('should validate maintenance interval bounds', async () => {
      const invalidIntervals = [0, -1, 36501];

      for (const interval of invalidIntervals) {
        const formData = createMockEquipmentFormData({ 
          maintenanceInterval: interval,
          maintenanceIntervalUnit: MaintenanceIntervalUnit.DAYS
        });
        const result = await validationService.validateEquipmentForm(formData);
        expect(result.isValid).toBe(false);
        expect(result.errors.maintenanceInterval).toBeDefined();
      }
    });
  });

  describe('File Upload Validation', () => {
    it('should validate image files successfully', async () => {
      const validImages = [
        createMockEquipmentFile({ 
          name: 'image1.jpg', 
          type: 'image/jpeg', 
          size: 5 * 1024 * 1024 // 5MB
        }),
        createMockEquipmentFile({ 
          name: 'image2.png', 
          type: 'image/png', 
          size: 3 * 1024 * 1024 // 3MB
        })
      ];

      const formData = createMockEquipmentFormData({ images: validImages });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.errors.images).toBeUndefined();
    });

    it('should fail validation for oversized image files', async () => {
      const oversizedImage = createMockEquipmentFile({ 
        name: 'large-image.jpg', 
        type: 'image/jpeg', 
        size: 15 * 1024 * 1024 // 15MB (exceeds 10MB limit)
      });

      const formData = createMockEquipmentFormData({ images: [oversizedImage] });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.isValid).toBe(false);
      expect(result.errors.images).toContain('exceeds maximum size of 10MB');
    });

    it('should fail validation for unsupported image file types', async () => {
      const unsupportedImage = createMockEquipmentFile({ 
        name: 'image.bmp', 
        type: 'image/bmp', 
        size: 1024 * 1024
      });

      const formData = createMockEquipmentFormData({ images: [unsupportedImage] });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.isValid).toBe(false);
      expect(result.errors.images).toContain('is not supported');
    });

    it('should fail validation for too many image files', async () => {
      const tooManyImages = Array.from({ length: 25 }, (_, i) => 
        createMockEquipmentFile({ 
          id: `image-${i}`,
          name: `image${i}.jpg`, 
          type: 'image/jpeg' 
        })
      );

      const formData = createMockEquipmentFormData({ images: tooManyImages });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.isValid).toBe(false);
      expect(result.errors.images).toBe('Maximum 20 images allowed');
    });

    it('should validate document files successfully', async () => {
      const validDocuments = [
        createMockEquipmentFile({ 
          name: 'manual.pdf', 
          type: 'application/pdf', 
          size: 10 * 1024 * 1024, // 10MB
          category: EquipmentFileCategory.MANUAL
        }),
        createMockEquipmentFile({ 
          name: 'specs.docx', 
          type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 
          size: 5 * 1024 * 1024, // 5MB
          category: EquipmentFileCategory.CERTIFICATE
        })
      ];

      const formData = createMockEquipmentFormData({ documents: validDocuments });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.errors.documents).toBeUndefined();
    });

    it('should warn about many uploaded files', async () => {
      const manyImages = Array.from({ length: 15 }, (_, i) => 
        createMockEquipmentFile({ 
          id: `image-${i}`,
          name: `image${i}.jpg`, 
          type: 'image/jpeg' 
        })
      );

      const formData = createMockEquipmentFormData({ images: manyImages });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.isValid).toBe(true);
      expect(result.warnings.images).toContain('Consider organizing them into categories');
    });
  });

  describe('Business Rule Validation', () => {
    it('should validate asset value bounds', async () => {
      const negativeValue = createMockEquipmentFormData({ assetValue: -100 });
      const result1 = await validationService.validateEquipmentForm(negativeValue);
      expect(result1.isValid).toBe(false);
      expect(result1.errors.assetValue).toBe('Asset value cannot be negative');

      const tooLargeValue = createMockEquipmentFormData({ assetValue: 1000000000 });
      const result2 = await validationService.validateEquipmentForm(tooLargeValue);
      expect(result2.isValid).toBe(false);
      expect(result2.errors.assetValue).toBe('Asset value is too large');
    });

    it('should warn about high asset values', async () => {
      const formData = createMockEquipmentFormData({ assetValue: 2000000 });
      const result = await validationService.validateField('assetValue', 2000000, formData);

      expect(result.isValid).toBe(true);
      expect(result.warning).toBe('High asset value equipment may require additional approval processes');
    });

    it('should warn about critical equipment', async () => {
      const formData = createMockEquipmentFormData({ criticality: EquipmentCriticality.CRITICAL });
      const result = await validationService.validateField('criticality', EquipmentCriticality.CRITICAL, formData);

      expect(result.isValid).toBe(true);
      expect(result.warning).toBe('Critical equipment requires enhanced monitoring and maintenance procedures');
    });

    it('should validate anomalies list', async () => {
      const tooManyAnomalies = Array.from({ length: 25 }, (_, i) => `Anomaly ${i}`);
      const formData = createMockEquipmentFormData({ anomaliesPossibles: tooManyAnomalies });
      const result = await validationService.validateEquipmentForm(formData);

      expect(result.isValid).toBe(false);
      expect(result.errors.anomaliesPossibles).toBe('Maximum 20 possible anomalies allowed');
    });
  });

  describe('Individual Field Validation', () => {
    it('should validate individual fields correctly', async () => {
      const formData = createMockEquipmentFormData();

      const nameResult = await validationService.validateField('name', 'Valid Equipment Name', formData);
      expect(nameResult.isValid).toBe(true);

      const codeResult = await validationService.validateField('code', 'VALID-CODE-123', formData);
      expect(codeResult.isValid).toBe(true);

      const invalidNameResult = await validationService.validateField('name', '', formData);
      expect(invalidNameResult.isValid).toBe(false);
      expect(invalidNameResult.error).toBe('Equipment name is required');
    });
  });

  describe('Utility Methods', () => {
    it('should format file sizes correctly', () => {
      expect(EquipmentValidationService.formatFileSize(0)).toBe('0 Bytes');
      expect(EquipmentValidationService.formatFileSize(1024)).toBe('1 KB');
      expect(EquipmentValidationService.formatFileSize(1024 * 1024)).toBe('1 MB');
      expect(EquipmentValidationService.formatFileSize(1024 * 1024 * 1024)).toBe('1 GB');
    });

    it('should check supported file types', () => {
      expect(validationService.isImageTypeSupported('image/jpeg')).toBe(true);
      expect(validationService.isImageTypeSupported('image/bmp')).toBe(false);
      
      expect(validationService.isDocumentTypeSupported('application/pdf')).toBe(true);
      expect(validationService.isDocumentTypeSupported('application/zip')).toBe(false);
    });

    it('should get supported file types strings', () => {
      const imageTypes = validationService.getSupportedImageTypesString();
      expect(imageTypes).toContain('JPEG');
      expect(imageTypes).toContain('PNG');

      const documentTypes = validationService.getSupportedDocumentTypesString();
      expect(documentTypes).toContain('PDF');
      expect(documentTypes).toContain('DOC');
    });
  });

  describe('Equipment Code Validation', () => {
    it('should validate equipment code uniqueness', () => {
      const existingCodes = ['EXISTING-001', 'EXISTING-002'];

      const uniqueResult = validationService.validateEquipmentCode('NEW-001', existingCodes);
      expect(uniqueResult.isValid).toBe(true);

      const duplicateResult = validationService.validateEquipmentCode('EXISTING-001', existingCodes);
      expect(duplicateResult.isValid).toBe(false);
      expect(duplicateResult.error).toBe('Equipment code already exists');
    });

    it('should warn about code length', () => {
      const shortCodeResult = validationService.validateEquipmentCode('AB');
      expect(shortCodeResult.isValid).toBe(true);
      expect(shortCodeResult.warning).toBe('Short codes may be difficult to distinguish');

      const longCodeResult = validationService.validateEquipmentCode('VERY-LONG-EQUIPMENT-CODE-123');
      expect(longCodeResult.isValid).toBe(true);
      expect(longCodeResult.warning).toBe('Long codes may be difficult to use in practice');
    });
  });

  describe('Serial Number Validation', () => {
    it('should validate serial number format', () => {
      const validResult = validationService.validateSerialNumber('SN-123/ABC');
      expect(validResult.isValid).toBe(true);

      const invalidResult = validationService.validateSerialNumber('SN@123');
      expect(invalidResult.isValid).toBe(false);
      expect(invalidResult.error).toBe('Serial number contains invalid characters');

      const emptyResult = validationService.validateSerialNumber('');
      expect(emptyResult.isValid).toBe(true); // Serial number is optional
    });
  });
});

describe('Exported Functions', () => {
  it('should export validateEquipmentForm function', async () => {
    const formData = createMockEquipmentFormData();
    const result = await validateEquipmentForm(formData);
    expect(result.isValid).toBe(true);
  });

  it('should export validateEquipmentField function', async () => {
    const formData = createMockEquipmentFormData();
    const result = await validateEquipmentField('name', 'Test Equipment', formData);
    expect(result.isValid).toBe(true);
  });

  it('should export default configuration', () => {
    expect(DEFAULT_EQUIPMENT_FILE_CONFIG.images.maxFileSize).toBe(10 * 1024 * 1024);
    expect(DEFAULT_EQUIPMENT_FILE_CONFIG.documents.maxFileSize).toBe(50 * 1024 * 1024);
  });
});