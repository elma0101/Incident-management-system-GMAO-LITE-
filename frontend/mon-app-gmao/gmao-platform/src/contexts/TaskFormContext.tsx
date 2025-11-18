// Task Form Context for GMAO Platform
// Manages task form state, validation, and provides form actions

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { TaskFormData, FormValidationState, FileAttachment, TaskProps, Priority, TaskType } from '../types';
import { validateTaskForm, validateTaskField } from '../services/formValidation';

interface TaskFormContextType {
  // State
  formData: TaskFormData;
  validationState: FormValidationState;
  isSubmitting: boolean;
  isDirty: boolean;

  // Actions
  updateField: (field: keyof TaskFormData, value: any) => void;
  updateFiles: (files: FileAttachment[]) => void;
  validateForm: () => boolean;
  validateField: (field: keyof TaskFormData) => void;
  resetForm: (initialData?: Partial<TaskFormData>) => void;
  initializeForm: (task?: TaskProps) => void;
  setSubmitting: (submitting: boolean) => void;
  clearValidation: () => void;
  markAsDirty: () => void;
  markAsClean: () => void;
}

const TaskFormContext = createContext<TaskFormContextType | null>(null);

interface TaskFormProviderProps {
  children: ReactNode;
  initialData?: Partial<TaskFormData>;
}

// Default form data
const getDefaultFormData = (): TaskFormData => ({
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
  estimatedDuration: 60, // Default 1 hour
  workInstructions: '',
  safetyRequirements: [],
  requiredTools: [],
  materialsUsed: [],
  notes: ''
});

// Default validation state
const getDefaultValidationState = (): FormValidationState => ({
  errors: {},
  warnings: {},
  isValid: true,
  isDirty: false
});

export const TaskFormProvider: React.FC<TaskFormProviderProps> = ({ 
  children, 
  initialData 
}) => {
  const [formData, setFormData] = useState<TaskFormData>(() => ({
    ...getDefaultFormData(),
    ...initialData
  }));
  
  const [validationState, setValidationState] = useState<FormValidationState>(
    getDefaultValidationState()
  );
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Update a single form field
  const updateField = useCallback((field: keyof TaskFormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Mark form as dirty
    if (!isDirty) {
      setIsDirty(true);
    }
    
    // Validate the field immediately for real-time feedback
    const fieldError = validateTaskField(field, value, formData);
    setValidationState(prev => ({
      ...prev,
      errors: {
        ...prev.errors,
        [field]: fieldError || ''
      },
      isDirty: true
    }));
  }, [formData, isDirty]);

  // Update files specifically
  const updateFiles = useCallback((files: FileAttachment[]) => {
    updateField('attachments', files);
  }, [updateField]);

  // Validate entire form
  const validateForm = useCallback((): boolean => {
    const validation = validateTaskForm(formData);
    setValidationState(validation);
    return validation.isValid;
  }, [formData]);

  // Validate a specific field
  const validateField = useCallback((field: keyof TaskFormData) => {
    const fieldError = validateTaskField(field, formData[field], formData);
    setValidationState(prev => ({
      ...prev,
      errors: {
        ...prev.errors,
        [field]: fieldError || ''
      }
    }));
  }, [formData]);

  // Reset form to default or provided data
  const resetForm = useCallback((initialData?: Partial<TaskFormData>) => {
    const newFormData = {
      ...getDefaultFormData(),
      ...initialData
    };
    
    setFormData(newFormData);
    setValidationState(getDefaultValidationState());
    setIsDirty(false);
    setIsSubmitting(false);
  }, []);

  // Initialize form from existing task
  const initializeForm = useCallback((task?: TaskProps) => {
    if (task) {
      const formData: TaskFormData = {
        title: task.title,
        description: task.description,
        location: task.location,
        machine: task.machine,
        assignee: task.assignee,
        scheduledDate: task.scheduledDate.toISOString().split('T')[0], // Convert to date string
        priority: task.priority,
        type: task.type,
        isUrgent: task.isUrgent,
        attachments: task.attachments || [],
        estimatedDuration: task.estimatedDuration,
        workInstructions: task.workInstructions || '',
        safetyRequirements: task.safetyRequirements || [],
        requiredTools: task.requiredTools || [],
        materialsUsed: task.materialsUsed || [],
        notes: task.notes || ''
      };
      
      setFormData(formData);
    } else {
      resetForm();
    }
  }, [resetForm]);

  // Set submitting state
  const setSubmitting = useCallback((submitting: boolean) => {
    setIsSubmitting(submitting);
  }, []);

  // Clear all validation errors
  const clearValidation = useCallback(() => {
    setValidationState(getDefaultValidationState());
  }, []);

  // Mark form as dirty (has unsaved changes)
  const markAsDirty = useCallback(() => {
    setIsDirty(true);
    setValidationState(prev => ({
      ...prev,
      isDirty: true
    }));
  }, []);

  // Mark form as clean (no unsaved changes)
  const markAsClean = useCallback(() => {
    setIsDirty(false);
    setValidationState(prev => ({
      ...prev,
      isDirty: false
    }));
  }, []);

  const value: TaskFormContextType = {
    formData,
    validationState,
    isSubmitting,
    isDirty,
    updateField,
    updateFiles,
    validateForm,
    validateField,
    resetForm,
    initializeForm,
    setSubmitting,
    clearValidation,
    markAsDirty,
    markAsClean
  };

  return (
    <TaskFormContext.Provider value={value}>
      {children}
    </TaskFormContext.Provider>
  );
};

// Custom hook to use task form context
export const useTaskForm = (): TaskFormContextType => {
  const context = useContext(TaskFormContext);
  if (!context) {
    throw new Error('useTaskForm must be used within a TaskFormProvider');
  }
  return context;
};

// HOC for components that need task form context
export const withTaskForm = <P extends object>(
  Component: React.ComponentType<P>
): React.FC<P & { initialData?: Partial<TaskFormData> }> => {
  return ({ initialData, ...props }: P & { initialData?: Partial<TaskFormData> }) => {
    return (
      <TaskFormProvider initialData={initialData}>
        <Component {...(props as P)} />
      </TaskFormProvider>
    );
  };
};