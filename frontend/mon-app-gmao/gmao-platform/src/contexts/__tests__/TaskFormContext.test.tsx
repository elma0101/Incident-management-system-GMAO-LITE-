import React from 'react';
import { renderHook, act, render } from '@testing-library/react';
import { TaskFormProvider, useTaskForm, withTaskForm } from '../TaskFormContext';
import { TaskFormData, TaskProps, Priority, TaskType, FileAttachment } from '../../types';

// Mock the validation service
jest.mock('../../services/formValidation', () => ({
  validateTaskForm: jest.fn(),
  validateTaskField: jest.fn()
}));

const mockValidateTaskForm = require('../../services/formValidation').validateTaskForm as jest.MockedFunction<any>;
const mockValidateTaskField = require('../../services/formValidation').validateTaskField as jest.MockedFunction<any>;

describe('TaskFormContext', () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <TaskFormProvider>{children}</TaskFormProvider>
  );

  beforeEach(() => {
    jest.clearAllMocks();
    mockValidateTaskForm.mockReturnValue({
      errors: {},
      warnings: {},
      isValid: true,
      isDirty: false
    });
    mockValidateTaskField.mockReturnValue(null);
  });

  describe('Provider Initialization', () => {
    test('initializes with default form data', () => {
      const { result } = renderHook(() => useTaskForm(), { wrapper });

      expect(result.current.formData.title).toBe('');
      expect(result.current.formData.description).toBe('');
      expect(result.current.formData.assignee).toBe('');
      expect(result.current.formData.machine).toBe('');
      expect(result.current.formData.priority).toBe(Priority.STANDARD);
      expect(result.current.formData.type).toBe(TaskType.MAINTENANCE);
      expect(result.current.formData.isUrgent).toBe(false);
      expect(result.current.formData.attachments).toEqual([]);
      expect(result.current.formData.estimatedDuration).toBe(60);
    });

    test('initializes with provided initial data', () => {
      const initialData = {
        title: 'Initial Task',
        assignee: 'John Doe'
      };

      const wrapperWithInitialData = ({ children }: { children: React.ReactNode }) => (
        <TaskFormProvider initialData={initialData}>{children}</TaskFormProvider>
      );

      const { result } = renderHook(() => useTaskForm(), { wrapper: wrapperWithInitialData });

      expect(result.current.formData.title).toBe('Initial Task');
      expect(result.current.formData.assignee).toBe('John Doe');
      expect(result.current.formData.description).toBe(''); // Default value
    });

    test('initializes validation state correctly', () => {
      const { result } = renderHook(() => useTaskForm(), { wrapper });

      expect(result.current.validationState.errors).toEqual({});
      expect(result.current.validationState.warnings).toEqual({});
      expect(result.current.validationState.isValid).toBe(true);
      expect(result.current.validationState.isDirty).toBe(false);
      expect(result.current.isSubmitting).toBe(false);
      expect(result.current.isDirty).toBe(false);
    });
  });

  describe('Field Updates', () => {
    test('updates single field correctly', () => {
      const { result } = renderHook(() => useTaskForm(), { wrapper });

      act(() => {
        result.current.updateField('title', 'New Task Title');
      });

      expect(result.current.formData.title).toBe('New Task Title');
      expect(result.current.isDirty).toBe(true);
    });

    test('updates multiple fields correctly', () => {
      const { result } = renderHook(() => useTaskForm(), { wrapper });

      act(() => {
        result.current.updateField('title', 'Task Title');
      });

      act(() => {
        result.current.updateField('assignee', 'Jane Doe');
      });

      expect(result.current.formData.title).toBe('Task Title');
      expect(result.current.formData.assignee).toBe('Jane Doe');
    });

    test('validates field on update', () => {
      mockValidateTaskField.mockReturnValue('Title is required');

      const { result } = renderHook(() => useTaskForm(), { wrapper });

      act(() => {
        result.current.updateField('title', '');
      });

      expect(mockValidateTaskField).toHaveBeenCalledWith('title', '', expect.any(Object));
      expect(result.current.validationState.errors.title).toBe('Title is required');
    });

    test('clears field error when validation passes', () => {
      // First set an error
      mockValidateTaskField.mockReturnValue('Title is required');
      const { result } = renderHook(() => useTaskForm(), { wrapper });

      act(() => {
        result.current.updateField('title', '');
      });

      expect(result.current.validationState.errors.title).toBe('Title is required');

      // Then clear the error
      mockValidateTaskField.mockReturnValue(null);

      act(() => {
        result.current.updateField('title', 'Valid Title');
      });

      expect(result.current.validationState.errors.title).toBe('');
    });

    test('marks form as dirty only once', () => {
      const { result } = renderHook(() => useTaskForm(), { wrapper });

      expect(result.current.isDirty).toBe(false);

      act(() => {
        result.current.updateField('title', 'First Update');
      });

      expect(result.current.isDirty).toBe(true);

      act(() => {
        result.current.updateField('title', 'Second Update');
      });

      expect(result.current.isDirty).toBe(true); // Still dirty, not changed again
    });
  });

  describe('File Updates', () => {
    test('updates files using updateFiles method', () => {
      const { result } = renderHook(() => useTaskForm(), { wrapper });

      const files: FileAttachment[] = [
        {
          id: 'file-1',
          name: 'document.pdf',
          size: 1024,
          type: 'application/pdf',
          uploadedAt: new Date()
        }
      ];

      act(() => {
        result.current.updateFiles(files);
      });

      expect(result.current.formData.attachments).toEqual(files);
      expect(result.current.isDirty).toBe(true);
    });

    test('validates files when updated', () => {
      mockValidateTaskField.mockReturnValue('File too large');

      const { result } = renderHook(() => useTaskForm(), { wrapper });

      const files: FileAttachment[] = [
        {
          id: 'file-1',
          name: 'large.pdf',
          size: 20 * 1024 * 1024, // 20MB
          type: 'application/pdf',
          uploadedAt: new Date()
        }
      ];

      act(() => {
        result.current.updateFiles(files);
      });

      expect(mockValidateTaskField).toHaveBeenCalledWith('attachments', files, expect.any(Object));
      expect(result.current.validationState.errors.attachments).toBe('File too large');
    });
  });

  describe('Form Validation', () => {
    test('validates entire form', () => {
      mockValidateTaskForm.mockReturnValue({
        errors: { title: 'Title is required' },
        warnings: {},
        isValid: false,
        isDirty: true
      });

      const { result } = renderHook(() => useTaskForm(), { wrapper });

      let isValid: boolean;
      act(() => {
        isValid = result.current.validateForm();
      });

      expect(mockValidateTaskForm).toHaveBeenCalledWith(result.current.formData);
      expect(isValid!).toBe(false);
      expect(result.current.validationState.errors.title).toBe('Title is required');
      expect(result.current.validationState.isValid).toBe(false);
    });

    test('validates single field', () => {
      mockValidateTaskField.mockReturnValue('Invalid title');

      const { result } = renderHook(() => useTaskForm(), { wrapper });

      act(() => {
        result.current.validateField('title');
      });

      expect(mockValidateTaskField).toHaveBeenCalledWith('title', '', expect.any(Object));
      expect(result.current.validationState.errors.title).toBe('Invalid title');
    });

    test('clears validation errors', () => {
      // Set some errors first
      mockValidateTaskForm.mockReturnValue({
        errors: { title: 'Title is required' },
        warnings: {},
        isValid: false,
        isDirty: true
      });

      const { result } = renderHook(() => useTaskForm(), { wrapper });

      act(() => {
        result.current.validateForm();
      });

      expect(result.current.validationState.errors.title).toBe('Title is required');

      act(() => {
        result.current.clearValidation();
      });

      expect(result.current.validationState.errors).toEqual({});
      expect(result.current.validationState.warnings).toEqual({});
      expect(result.current.validationState.isValid).toBe(true);
      expect(result.current.validationState.isDirty).toBe(false);
    });
  });

  describe('Form Reset', () => {
    test('resets form to default values', () => {
      const { result } = renderHook(() => useTaskForm(), { wrapper });

      // Make some changes
      act(() => {
        result.current.updateField('title', 'Test Title');
        result.current.updateField('assignee', 'John Doe');
        result.current.setSubmitting(true);
      });

      expect(result.current.formData.title).toBe('Test Title');
      expect(result.current.isDirty).toBe(true);
      expect(result.current.isSubmitting).toBe(true);

      act(() => {
        result.current.resetForm();
      });

      expect(result.current.formData.title).toBe('');
      expect(result.current.formData.assignee).toBe('');
      expect(result.current.isDirty).toBe(false);
      expect(result.current.isSubmitting).toBe(false);
      expect(result.current.validationState.errors).toEqual({});
    });

    test('resets form with provided initial data', () => {
      const { result } = renderHook(() => useTaskForm(), { wrapper });

      const resetData = {
        title: 'Reset Title',
        assignee: 'Reset Assignee'
      };

      act(() => {
        result.current.resetForm(resetData);
      });

      expect(result.current.formData.title).toBe('Reset Title');
      expect(result.current.formData.assignee).toBe('Reset Assignee');
      expect(result.current.formData.description).toBe(''); // Default value
    });
  });

  describe('Form Initialization from Task', () => {
    test('initializes form from existing task', () => {
      const existingTask: TaskProps = {
        id: 'task-1',
        title: 'Existing Task',
        description: 'Task description',
        status: 'pending',
        priority: Priority.HIGH,
        type: TaskType.REPAIR,
        assignee: 'John Doe',
        machine: 'Machine-001',
        location: 'Factory Floor A',
        scheduledDate: new Date('2024-06-01'),
        estimatedDuration: 120,
        isUrgent: true,
        attachments: [
          {
            id: 'file-1',
            name: 'manual.pdf',
            size: 1024,
            type: 'application/pdf',
            uploadedAt: new Date()
          }
        ],
        workInstructions: 'Follow safety protocol',
        safetyRequirements: ['Safety glasses', 'Gloves'],
        requiredTools: ['Wrench', 'Screwdriver'],
        materialsUsed: [
          {
            materialId: 'mat-1',
            materialName: 'Oil Filter',
            quantity: 2,
            unit: 'pieces',
            warehouseId: 'wh-1',
            warehouseName: 'Main Warehouse'
          }
        ],
        notes: 'Check oil levels'
      };

      const { result } = renderHook(() => useTaskForm(), { wrapper });

      act(() => {
        result.current.initializeForm(existingTask);
      });

      expect(result.current.formData.title).toBe('Existing Task');
      expect(result.current.formData.description).toBe('Task description');
      expect(result.current.formData.priority).toBe(Priority.HIGH);
      expect(result.current.formData.type).toBe(TaskType.REPAIR);
      expect(result.current.formData.assignee).toBe('John Doe');
      expect(result.current.formData.machine).toBe('Machine-001');
      expect(result.current.formData.location).toBe('Factory Floor A');
      expect(result.current.formData.scheduledDate).toBe('2024-06-01');
      expect(result.current.formData.estimatedDuration).toBe(120);
      expect(result.current.formData.isUrgent).toBe(true);
      expect(result.current.formData.attachments).toEqual(existingTask.attachments);
      expect(result.current.formData.workInstructions).toBe('Follow safety protocol');
      expect(result.current.formData.safetyRequirements).toEqual(['Safety glasses', 'Gloves']);
      expect(result.current.formData.requiredTools).toEqual(['Wrench', 'Screwdriver']);
      expect(result.current.formData.materialsUsed).toEqual(existingTask.materialsUsed);
      expect(result.current.formData.notes).toBe('Check oil levels');
    });

    test('initializes form to default when no task provided', () => {
      const { result } = renderHook(() => useTaskForm(), { wrapper });

      // First set some data
      act(() => {
        result.current.updateField('title', 'Some Title');
      });

      expect(result.current.formData.title).toBe('Some Title');

      // Then initialize with no task
      act(() => {
        result.current.initializeForm();
      });

      expect(result.current.formData.title).toBe('');
      expect(result.current.formData.priority).toBe(Priority.STANDARD);
      expect(result.current.formData.type).toBe(TaskType.MAINTENANCE);
    });
  });

  describe('Submitting State', () => {
    test('sets and clears submitting state', () => {
      const { result } = renderHook(() => useTaskForm(), { wrapper });

      expect(result.current.isSubmitting).toBe(false);

      act(() => {
        result.current.setSubmitting(true);
      });

      expect(result.current.isSubmitting).toBe(true);

      act(() => {
        result.current.setSubmitting(false);
      });

      expect(result.current.isSubmitting).toBe(false);
    });
  });

  describe('Dirty State Management', () => {
    test('marks form as dirty manually', () => {
      const { result } = renderHook(() => useTaskForm(), { wrapper });

      expect(result.current.isDirty).toBe(false);

      act(() => {
        result.current.markAsDirty();
      });

      expect(result.current.isDirty).toBe(true);
      expect(result.current.validationState.isDirty).toBe(true);
    });

    test('marks form as clean manually', () => {
      const { result } = renderHook(() => useTaskForm(), { wrapper });

      // First make it dirty
      act(() => {
        result.current.updateField('title', 'Test');
      });

      expect(result.current.isDirty).toBe(true);

      act(() => {
        result.current.markAsClean();
      });

      expect(result.current.isDirty).toBe(false);
      expect(result.current.validationState.isDirty).toBe(false);
    });
  });

  describe('Error Handling', () => {
    test('throws error when useTaskForm is used outside provider', () => {
      // Suppress console.error for this test
      const originalError = console.error;
      console.error = jest.fn();

      expect(() => {
        renderHook(() => useTaskForm());
      }).toThrow('useTaskForm must be used within a TaskFormProvider');

      console.error = originalError;
    });
  });

  describe('HOC withTaskForm', () => {
    test('wraps component with TaskFormProvider', () => {
      const TestComponent = ({ testProp }: { testProp: string }) => {
        const { formData } = useTaskForm();
        return <div>{testProp} - {formData.title}</div>;
      };

      const WrappedComponent = withTaskForm(TestComponent);

      const { container } = render(
        <WrappedComponent testProp="test" initialData={{ title: 'HOC Test' }} />
      );

      expect(container).toHaveTextContent('test - HOC Test');
    });

    test('passes through props correctly', () => {
      const TestComponent = ({ testProp, customProp }: { testProp: string; customProp: number }) => {
        return <div>{testProp} - {customProp}</div>;
      };

      const WrappedComponent = withTaskForm(TestComponent);

      const { container } = render(
        <WrappedComponent testProp="test" customProp={42} />
      );

      expect(container).toHaveTextContent('test - 42');
    });
  });

  describe('Complex Scenarios', () => {
    test('handles multiple field updates with validation', () => {
      mockValidateTaskField
        .mockReturnValueOnce('Title is required')
        .mockReturnValueOnce(null)
        .mockReturnValueOnce('Assignee is required')
        .mockReturnValueOnce(null);

      const { result } = renderHook(() => useTaskForm(), { wrapper });

      act(() => {
        result.current.updateField('title', '');
      });

      expect(result.current.validationState.errors.title).toBe('Title is required');

      act(() => {
        result.current.updateField('title', 'Valid Title');
      });

      expect(result.current.validationState.errors.title).toBe('');

      act(() => {
        result.current.updateField('assignee', '');
      });

      expect(result.current.validationState.errors.assignee).toBe('Assignee is required');

      act(() => {
        result.current.updateField('assignee', 'John Doe');
      });

      expect(result.current.validationState.errors.assignee).toBe('');
    });

    test('maintains form state through multiple operations', () => {
      const { result } = renderHook(() => useTaskForm(), { wrapper });

      // Update multiple fields
      act(() => {
        result.current.updateField('title', 'Test Task');
        result.current.updateField('assignee', 'John Doe');
        result.current.updateField('estimatedDuration', 180);
      });

      // Validate form
      act(() => {
        result.current.validateForm();
      });

      // Set submitting
      act(() => {
        result.current.setSubmitting(true);
      });

      // Verify all state is maintained
      expect(result.current.formData.title).toBe('Test Task');
      expect(result.current.formData.assignee).toBe('John Doe');
      expect(result.current.formData.estimatedDuration).toBe(180);
      expect(result.current.isDirty).toBe(true);
      expect(result.current.isSubmitting).toBe(true);

      // Reset and verify clean state
      act(() => {
        result.current.resetForm();
      });

      expect(result.current.formData.title).toBe('');
      expect(result.current.formData.assignee).toBe('');
      expect(result.current.formData.estimatedDuration).toBe(60);
      expect(result.current.isDirty).toBe(false);
      expect(result.current.isSubmitting).toBe(false);
    });
  });
});

