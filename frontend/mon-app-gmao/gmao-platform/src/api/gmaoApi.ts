// GMAO Platform API Client
// Connects React frontend to FastAPI backend

import { 
  TaskProps, 
  MachineProps, 
  EmployeeProps,
  TaskStatus,
  TaskType,
  Priority,
  EmployeeRole,
  LocationNode,
  QRCodeData,
  QRCodeResponse,
  FileAttachment,
  MaterialUsage,
  WorkOrder,
  WorkOrderStatus,
  TimeSession,
  MaterialConsumption,
  DigitalSignature,
  SignatureData,
  SignatureType,
  WorkNote,
  WorkNoteType,
  MaintenanceSchedulerConfig,
  ScheduledMaintenance,
  MaintenanceRecord,
  EquipmentAlert,
  EquipmentDetailData,
  EquipmentFile,
  EquipmentSearchFilters,
  DateRange
} from '../types';
import { generateQRCodeContent, qrCodeContentToString } from '../utils/qrCodeUtils';

// API Configuration
const API_BASE_URL = process.env.NODE_ENV === 'production' ? 'http://localhost:8000' : '';
const API_VERSION = '/api/v1';

// Authentication interfaces
export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: {
    id: string;
    username: string;
    email?: string;
    full_name: string;
    role: string;
    is_active: boolean;
  };
}

export interface UserProfile {
  id: string;
  username: string;
  email?: string;
  full_name: string;
  role: string;
  department?: string;
  position?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// File storage interfaces
export interface FileStorageMetadata {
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

export interface FileValidationError {
  field: string;
  message: string;
  code: 'FILE_TOO_LARGE' | 'UNSUPPORTED_FILE_TYPE' | 'INVALID_FILE' | 'UPLOAD_FAILED';
}

// Enhanced task operation error interfaces
export interface TaskValidationError {
  field: string;
  message: string;
  code: 'REQUIRED_FIELD' | 'INVALID_FORMAT' | 'INVALID_LENGTH' | 'INVALID_VALUE' | 'BUSINESS_RULE_VIOLATION';
}

export interface TaskOperationError {
  operation: 'CREATE' | 'UPDATE' | 'DELETE' | 'FILE_ATTACHMENT' | 'MATERIAL_UPDATE';
  taskId?: string;
  message: string;
  details?: any;
  validationErrors?: TaskValidationError[];
}

// File upload interfaces
export interface FileUploadResponse {
  id: string;
  filename: string;
  original_name: string;
  size: number;
  mime_type: string;
  upload_path: string;
  is_temporary: boolean;
  uploaded_at: string;
  expires_at?: string;
}

export interface FileUploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

// API Client Class
class GMAOApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
    this.loadTokenFromStorage();
    
    // Check API availability on startup
    this.healthCheck().catch(error => {
      console.error('API Health check failed:', error);
      console.log('Please ensure the backend server is running at:', this.baseUrl);
    });
  }

  // Token management
  private loadTokenFromStorage() {
    this.token = localStorage.getItem('gmao_access_token');
  }

  private saveTokenToStorage(token: string) {
    this.token = token;
    localStorage.setItem('gmao_access_token', token);
  }

  private removeTokenFromStorage() {
    this.token = null;
    localStorage.removeItem('gmao_access_token');
    localStorage.removeItem('gmao_refresh_token');
    localStorage.removeItem('gmao_user');
  }

  public setToken(token: string) {
    this.saveTokenToStorage(token);
  }

  public getToken(): string | null {
    return this.token;
  }

  public isAuthenticated(): boolean {
    return !!this.token;
  }

  // Generic request method
  private async request<T>(
    endpoint: string, 
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${API_VERSION}${endpoint}`;
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...options.headers as Record<string, string>,
    };

    // Add authentication header if token exists
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    
    const config: RequestInit = {
      credentials: 'include',  // Include credentials for cross-origin requests
      mode: 'cors',
      headers,
      ...options,
    };

    try {
      console.log(`Making request to: ${url}`, config);
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch (e) {
          errorData = { message: errorText || `HTTP ${response.status}: ${response.statusText}` };
        }
        console.error('Response error:', errorData);
        
        // Handle specific error cases
        if (response.status === 403) {
          throw new Error('Authentication required. Please log in.');
        }
        if (response.status === 500 && errorText.includes('Equipment not found')) {
          throw new Error('Equipment not found. Please check the name or reference.');
        }
        throw new Error(errorData.detail || errorData.message || 'Request failed. Please try again.');
      }

      const data = await response.json();
      console.log('Response data:', data);
      return data;
    } catch (error) {
      console.error(`API Request failed: ${url}`, {
        error,
        config,
        headers: config.headers
      });
      throw error;
    }
  }

  // ========================================
  // AUTHENTICATION METHODS
  // ========================================

  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const response = await this.request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });

    // Save tokens and user data
    this.saveTokenToStorage(response.access_token);
    localStorage.setItem('gmao_refresh_token', response.refresh_token);
    localStorage.setItem('gmao_user', JSON.stringify(response.user));

    return response;
  }

  async logout(): Promise<void> {
    try {
      // Call logout endpoint if authenticated
      if (this.isAuthenticated()) {
        await this.request<void>('/auth/logout', { method: 'POST' });
      }
    } catch (error) {
      // Continue with logout even if API call fails
      console.warn('Logout API call failed:', error);
    } finally {
      // Always clear local storage
      this.removeTokenFromStorage();
    }
  }

  async getCurrentUser(): Promise<UserProfile> {
    return this.request<UserProfile>('/auth/me');
  }

  async refreshToken(): Promise<string> {
    const refreshToken = localStorage.getItem('gmao_refresh_token');
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await this.request<{ access_token: string; expires_in: number }>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    this.saveTokenToStorage(response.access_token);
    return response.access_token;
  }

  async updateProfile(updates: Partial<UserProfile>): Promise<UserProfile> {
    const response = await this.request<UserProfile>('/auth/me', {
      method: 'PUT',
      body: JSON.stringify(updates),
    });

    // Update stored user data
    localStorage.setItem('gmao_user', JSON.stringify(response));
    return response;
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await this.request<void>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
      }),
    });
  }

  // Get stored user data
  getStoredUser(): UserProfile | null {
    const userData = localStorage.getItem('gmao_user');
    return userData ? JSON.parse(userData) : null;
  }

  // Health Check
  async healthCheck() {
    return this.request<{
      status: string;
      timestamp: string;
      database: {
        equipment_count: number;
        tasks_count: number;
        employees_count: number;
        inventory_count: number;
        locations_count: number;
      };
    }>('/health', { method: 'GET' });
  }

  // ========================================
  // EQUIPMENT ENDPOINTS
  // ========================================

  async getEquipment(search?: string): Promise<MachineProps[]> {
    const params = new URLSearchParams();
    if (search) {
      params.append('search', search);
    }
    const endpoint = `/equipment${search ? `?${params.toString()}` : ''}`;
    const data = await this.request<any[]>(endpoint);
    return data.map(this.transformEquipmentToMachine);
  }

  async getEquipmentById(id: string): Promise<MachineProps> {
    const data = await this.request<any>(`/equipment/${id}`);
    return this.transformEquipmentToMachine(data);
  }

  async getEquipmentByName(name: string): Promise<MachineProps | null> {
    const results = await this.getEquipment(name);
    return results.length > 0 ? results[0] : null;
  }

  async createEquipment(equipment: Partial<MachineProps>): Promise<MachineProps> {
    const payload = this.transformMachineToEquipment(equipment);
    const data = await this.request<any>('/equipment', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return this.transformEquipmentToMachine(data);
  }

  async updateEquipment(id: string, equipment: Partial<MachineProps>): Promise<MachineProps> {
    const payload = this.transformMachineToEquipment(equipment);
    const data = await this.request<any>(`/equipment/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    
    return this.transformEquipmentToMachine(data);
  }

  async deleteEquipment(id: string): Promise<void> {
    await this.request<void>(`/equipment/${id}`, {
      method: 'DELETE',
    });
  }

  async exportEquipmentToCsv(): Promise<Blob> {
    const url = `${this.baseUrl}${API_VERSION}/equipment/export/csv`;
    
    const headers: Record<string, string> = {
      'Accept': 'text/csv',
    };

    // Add authentication header if token exists
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    
    const response = await fetch(url, {
      method: 'GET',
      headers,
      credentials: 'include',
      mode: 'cors',
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return response.blob();
  }

  // Legacy equipment endpoint (for backward compatibility)
  async getLegacyEquipement(): Promise<any[]> {
    return this.request<any[]>('/equipements');
  }

  async getLegacyEquipementByGuid(guid: string): Promise<any> {
    return this.request<any>(`/equipements/${guid}`);
  }

  // ========================================
  // MAINTENANCE SCHEDULING ENDPOINTS
  // ========================================

  async scheduleMaintenanceForEquipment(equipmentId: string, config: {
    intervalDays?: number;
    intervalHours?: number;
    intervalCycles?: number;
    maintenanceType: string;
    priority: string;
    estimatedDuration: number;
    leadTimeDays?: number;
  }): Promise<any> {
    return this.request<any>(`/equipment/${equipmentId}/maintenance-schedule`, {
      method: 'POST',
      body: JSON.stringify(config),
    });
  }

  async getEquipmentMaintenanceSchedule(equipmentId: string): Promise<any[]> {
    return this.request<any[]>(`/equipment/${equipmentId}/maintenance-schedule`);
  }

  async updateMaintenanceSchedule(equipmentId: string, scheduleId: string, updates: any): Promise<any> {
    return this.request<any>(`/equipment/${equipmentId}/maintenance-schedule/${scheduleId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deleteMaintenanceSchedule(equipmentId: string, scheduleId: string): Promise<void> {
    await this.request<void>(`/equipment/${equipmentId}/maintenance-schedule/${scheduleId}`, {
      method: 'DELETE',
    });
  }

  async getMaintenanceHistory(equipmentId: string): Promise<any[]> {
    return this.request<any[]>(`/equipment/${equipmentId}/maintenance-history`);
  }

  async addMaintenanceRecord(equipmentId: string, record: {
    date: string;
    type: string;
    description: string;
    technician: string;
    duration: number;
    cost?: number;
    notes?: string;
  }): Promise<any> {
    return this.request<any>(`/equipment/${equipmentId}/maintenance-history`, {
      method: 'POST',
      body: JSON.stringify(record),
    });
  }

  async updateMaintenanceRecord(equipmentId: string, recordId: string, updates: any): Promise<any> {
    return this.request<any>(`/equipment/${equipmentId}/maintenance-history/${recordId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async getOverdueMaintenanceEquipment(): Promise<any[]> {
    return this.request<any[]>('/maintenance/overdue');
  }

  async generateMaintenanceTask(equipmentId: string, config: {
    scheduledDate: string;
    priority: string;
    estimatedDuration: number;
    description?: string;
    assigneeId?: string;
  }): Promise<any> {
    return this.request<any>('/maintenance/generate-task', {
      method: 'POST',
      body: JSON.stringify({
        equipment_id: equipmentId,
        ...config,
      }),
    });
  }

  async completeMaintenanceTask(taskId: string, completionData: {
    completedAt: string;
    actualDuration: number;
    notes?: string;
    partsUsed?: any[];
    nextMaintenanceDate?: string;
  }): Promise<any> {
    return this.request<any>(`/maintenance/tasks/${taskId}/complete`, {
      method: 'POST',
      body: JSON.stringify(completionData),
    });
  }

  async getMaintenanceAlerts(): Promise<any[]> {
    return this.request<any[]>('/maintenance/alerts');
  }

  async acknowledgeMaintenanceAlert(alertId: string): Promise<void> {
    await this.request<void>(`/maintenance/alerts/${alertId}/acknowledge`, {
      method: 'POST',
    });
  }

  async getMaintenanceMetrics(equipmentId?: string, startDate?: string, endDate?: string): Promise<any> {
    const params = new URLSearchParams();
    if (equipmentId) params.append('equipment_id', equipmentId);
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    
    const endpoint = `/maintenance/metrics${params.toString() ? `?${params.toString()}` : ''}`;
    return this.request<any>(endpoint);
  }

  // ========================================
  // TASKS ENDPOINTS
  // ========================================

  async getTasks(): Promise<TaskProps[]> {
    const data = await this.request<any[]>('/tasks');
    return data.map(this.transformApiTaskToTaskProps);
  }

  async getTaskById(id: string): Promise<TaskProps> {
    const data = await this.request<any>(`/tasks/${id}`);
    return this.transformApiTaskToTaskProps(data);
  }

  async createTask(task: Partial<TaskProps>): Promise<TaskProps> {
    try {
      // Validate enhanced task data before sending to API
      this.validateTaskData(task);
      
      const payload = this.transformTaskPropsToApi(task);
      const data = await this.request<any>('/tasks', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      
      const createdTask = this.transformApiTaskToTaskProps(data);
      
      // Associate any temporary files with the created task
      if (task.attachments && task.attachments.length > 0) {
        const fileIds = task.attachments.map(file => file.id);
        try {
          const attachments = await this.associateFilesWithTask(createdTask.id, fileIds);
          createdTask.attachments = attachments;
        } catch (fileError) {
          console.warn('Failed to associate files with task:', fileError);
          // Task was created successfully, but file association failed
          // Attempt to rollback task creation if file association is critical
          try {
            await this.deleteTask(createdTask.id);
            throw new Error(`Task creation failed: Unable to attach files. ${fileError instanceof Error ? fileError.message : 'Unknown file error'}`);
          } catch (rollbackError) {
            console.error('Failed to rollback task creation after file association failure:', rollbackError);
            // Return task without attachments and let UI handle the error
            createdTask.attachments = [];
          }
        }
      }
      
      return createdTask;
    } catch (error) {
      // If task creation fails and we have temporary files, clean them up
      if (task.attachments && task.attachments.length > 0) {
        const fileIds = task.attachments.map(file => file.id);
        this.cleanupTemporaryFiles(fileIds).catch(cleanupError => {
          console.warn('Failed to cleanup temporary files after task creation failure:', cleanupError);
        });
      }
      
      // Enhance error message with context about enhanced fields
      if (error instanceof Error) {
        if (error.message.includes('materials') || error.message.includes('tools') || error.message.includes('instructions')) {
          throw new Error(`Task creation failed due to enhanced field validation: ${error.message}`);
        }
      }
      
      throw error;
    }
  }

  async updateTask(id: string, task: Partial<TaskProps>): Promise<TaskProps> {
    try {
      // Validate enhanced task data before sending to API
      this.validateTaskData(task);
      
      const payload = this.transformTaskPropsToApi(task);
      const data = await this.request<any>(`/tasks/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      
      const updatedTask = this.transformApiTaskToTaskProps(data);
      
      // Handle file attachments if provided
      if (task.attachments !== undefined) {
        try {
          // Get current attachments
          const currentAttachments = await this.getTaskAttachments(id).catch(() => []);
          const currentFileIds = currentAttachments.map(file => file.id);
          const newFileIds = task.attachments.map(file => file.id);
          
          // Find files to add (new temporary files)
          const filesToAdd = newFileIds.filter(fileId => !currentFileIds.includes(fileId));
          
          // Find files to remove (files that were removed from the task)
          const filesToRemove = currentFileIds.filter(fileId => !newFileIds.includes(fileId));
          
          // Associate new files
          if (filesToAdd.length > 0) {
            try {
              await this.associateFilesWithTask(id, filesToAdd);
            } catch (fileError) {
              console.warn('Failed to associate new files with task:', fileError);
              throw new Error(`Task update partially failed: Unable to attach new files. ${fileError instanceof Error ? fileError.message : 'Unknown file error'}`);
            }
          }
          
          // Remove files that are no longer needed
          const fileRemovalErrors: string[] = [];
          for (const fileId of filesToRemove) {
            try {
              await this.removeFileFromTask(id, fileId);
            } catch (fileError) {
              console.warn('Failed to remove file from task:', fileError);
              fileRemovalErrors.push(fileId);
            }
          }
          
          if (fileRemovalErrors.length > 0) {
            console.warn(`Failed to remove ${fileRemovalErrors.length} files from task ${id}`);
          }
          
          // Get updated attachments
          try {
            updatedTask.attachments = await this.getTaskAttachments(id);
          } catch (fileError) {
            console.warn('Failed to get updated task attachments:', fileError);
            updatedTask.attachments = task.attachments || [];
          }
        } catch (attachmentError) {
          console.error('File attachment handling failed during task update:', attachmentError);
          // Continue with task update but log the attachment error
          updatedTask.attachments = task.attachments || [];
        }
      }
      
      return updatedTask;
    } catch (error) {
      // Enhance error message with context about enhanced fields
      if (error instanceof Error) {
        if (error.message.includes('materials') || error.message.includes('tools') || error.message.includes('instructions')) {
          throw new Error(`Task update failed due to enhanced field validation: ${error.message}`);
        }
        if (error.message.includes('attachment') || error.message.includes('file')) {
          throw new Error(`Task update failed due to file attachment error: ${error.message}`);
        }
      }
      
      throw error;
    }
  }

  async deleteTask(id: string): Promise<void> {
    try {
      // Get task attachments before deletion for cleanup
      const attachments = await this.getTaskAttachments(id).catch(() => []);
      
      // Delete the task
      await this.request<void>(`/tasks/${id}`, {
        method: 'DELETE',
      });
      
      // Clean up associated files after successful task deletion
      if (attachments.length > 0) {
        const fileIds = attachments.map(file => file.id);
        this.cleanupTemporaryFiles(fileIds).catch(cleanupError => {
          console.warn('Failed to cleanup task files after deletion:', cleanupError);
        });
      }
    } catch (error) {
      throw new Error(`Failed to delete task: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get task with enhanced data including materials and tools
  async getTaskWithEnhancedData(id: string): Promise<TaskProps> {
    try {
      const task = await this.getTaskById(id);
      
      // Fetch additional enhanced data if available
      try {
        const [attachments, materials] = await Promise.all([
          this.getTaskAttachments(id).catch(() => []),
          this.getTaskMaterials(id).catch(() => [])
        ]);
        
        task.attachments = attachments;
        if (materials.length > 0) {
          task.materialsUsed = materials;
        }
      } catch (enhancedDataError) {
        console.warn('Failed to fetch enhanced task data:', enhancedDataError);
        // Return basic task data if enhanced data fetch fails
      }
      
      return task;
    } catch (error) {
      throw new Error(`Failed to get task with enhanced data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get materials used in a task
  async getTaskMaterials(taskId: string): Promise<MaterialUsage[]> {
    try {
      const response = await this.request<any[]>(`/tasks/${taskId}/materials`);
      
      return response.map(material => ({
        materialId: material.material_id || material.materialId,
        materialName: material.material_name || material.materialName,
        quantity: material.quantity || 0,
        unit: material.unit || 'units',
        warehouseId: material.warehouse_id || material.warehouseId || '',
        warehouseName: material.warehouse_name || material.warehouseName || ''
      }));
    } catch (error) {
      throw new Error(`Failed to get task materials: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Update materials used in a task
  async updateTaskMaterials(taskId: string, materials: MaterialUsage[]): Promise<MaterialUsage[]> {
    try {
      const payload = materials.map(material => ({
        material_id: material.materialId,
        material_name: material.materialName,
        quantity: material.quantity,
        unit: material.unit,
        warehouse_id: material.warehouseId,
        warehouse_name: material.warehouseName
      }));

      const response = await this.request<any[]>(`/tasks/${taskId}/materials`, {
        method: 'PUT',
        body: JSON.stringify({ materials: payload }),
      });

      return response.map(material => ({
        materialId: material.material_id || material.materialId,
        materialName: material.material_name || material.materialName,
        quantity: material.quantity || 0,
        unit: material.unit || 'units',
        warehouseId: material.warehouse_id || material.warehouseId || '',
        warehouseName: material.warehouse_name || material.warehouseName || ''
      }));
    } catch (error) {
      throw new Error(`Failed to update task materials: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Batch create tasks with enhanced data and file attachments
  async createTasksBatch(tasks: Partial<TaskProps>[]): Promise<{ 
    successful: TaskProps[], 
    failed: { task: Partial<TaskProps>, error: string }[] 
  }> {
    const successful: TaskProps[] = [];
    const failed: { task: Partial<TaskProps>, error: string }[] = [];

    for (const task of tasks) {
      try {
        const createdTask = await this.createTask(task);
        successful.push(createdTask);
      } catch (error) {
        failed.push({
          task,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    return { successful, failed };
  }

  // Validate task data with enhanced fields before operations
  async validateTaskForOperation(task: Partial<TaskProps>, operation: 'CREATE' | 'UPDATE'): Promise<TaskValidationError[]> {
    const errors: TaskValidationError[] = [];

    try {
      this.validateTaskData(task);
    } catch (error) {
      if (error instanceof Error) {
        // Parse validation error message and convert to structured errors
        const errorMessage = error.message.replace('Task validation failed: ', '');
        const errorParts = errorMessage.split(', ');
        
        errorParts.forEach(errorPart => {
          errors.push({
            field: 'general',
            message: errorPart,
            code: 'BUSINESS_RULE_VIOLATION'
          });
        });
      }
    }

    // Additional operation-specific validations
    if (operation === 'CREATE') {
      if (!task.title) {
        errors.push({
          field: 'title',
          message: 'Title is required for task creation',
          code: 'REQUIRED_FIELD'
        });
      }
      if (!task.assignee) {
        errors.push({
          field: 'assignee',
          message: 'Assignee is required for task creation',
          code: 'REQUIRED_FIELD'
        });
      }
    }

    return errors;
  }

  // ========================================
  // DEMANDES D'INTERVENTION ENDPOINTS
  // ========================================

  async listRequests(): Promise<any[]> {
    const res = await this.request<any>('/requests');
    // Support both plain array and { success, data } envelope
    if (Array.isArray(res)) return res;
    if (res && Array.isArray(res.data)) return res.data;
    return [];
  }

  async confirmRequest(reqId: string, body: {
    technician_id: string;
    priority?: 'standard' | 'high' | 'urgent';
    is_urgent?: boolean;
    estimated_duration?: number;
    work_instructions?: string;
    scheduled_date?: string; // ISO string
  }): Promise<{ success: boolean; data?: { task_id: string } }> {
    return this.request(`/requests/${reqId}/confirm`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async submitRequest(body: {
    equipment_reference?: string;
    equipment_name: string;
    symptoms: string;
    description?: string;
    sender_name?: string;
    sender_contact?: string;
    sender_department?: string;
  }): Promise<any> {
    return this.request(`/requests`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  // ========================================
  // EMPLOYEES ENDPOINTS
  // ========================================

  async getEmployees(): Promise<EmployeeProps[]> {
    const data = await this.request<any[]>('/employees');
    return data.map(this.transformApiEmployeeToEmployeeProps);
  }

  async getEmployeeById(id: string): Promise<EmployeeProps> {
    const data = await this.request<any>(`/employees/${id}`);
    return this.transformApiEmployeeToEmployeeProps(data);
  }

  async createEmployee(employee: Partial<EmployeeProps>): Promise<EmployeeProps> {
    const payload = this.transformEmployeePropsToApi(employee);
    const data = await this.request<any>('/employees', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return this.transformApiEmployeeToEmployeeProps(data);
  }

  async updateEmployee(id: string, employee: Partial<EmployeeProps>): Promise<EmployeeProps> {
    const payload = this.transformEmployeePropsToApi(employee);
    const data = await this.request<any>(`/employees/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return this.transformApiEmployeeToEmployeeProps(data);
  }

  async deleteEmployee(id: string): Promise<void> {
    await this.request<void>(`/employees/${id}`, {
      method: 'DELETE',
    });
  }

  // ========================================
  // INVENTORY ENDPOINTS
  // ========================================

  async getInventory(): Promise<any[]> {
    return this.request<any[]>('/inventory');
  }

  // Material inventory integration methods
  async checkMaterialAvailability(materialId: string, warehouseId: string): Promise<{
    available: boolean;
    currentQuantity: number;
    reservedQuantity: number;
    availableQuantity: number;
    minimumQuantity: number;
    unit: string;
  }> {
    return this.request<any>(`/inventory/${materialId}/availability`, {
      method: 'POST',
      body: JSON.stringify({ warehouse_id: warehouseId }),
    });
  }

  async reserveMaterial(materialId: string, quantity: number, warehouseId: string, workOrderId: string): Promise<{
    reservationId: string;
    materialId: string;
    quantity: number;
    warehouseId: string;
    workOrderId: string;
    reservedAt: string;
    expiresAt: string;
  }> {
    return this.request<any>(`/inventory/${materialId}/reserve`, {
      method: 'POST',
      body: JSON.stringify({
        quantity,
        warehouse_id: warehouseId,
        work_order_id: workOrderId,
      }),
    });
  }

  // ========================================
  // ENHANCED EQUIPMENT API METHODS
  // ========================================

  // Get comprehensive equipment detail with all related data
  async getEquipmentDetail(equipmentId: string): Promise<EquipmentDetailData> {
    try {
      const [equipment, maintenanceHistory, activeTasks, alerts, images, documents, qrCode] = await Promise.allSettled([
        this.getEquipmentById(equipmentId),
        this.getMaintenanceHistory(equipmentId),
        this.getEquipmentActiveTasks(equipmentId),
        this.getEquipmentAlerts(equipmentId),
        this.getEquipmentImages(equipmentId),
        this.getEquipmentDocuments(equipmentId),
        this.getEquipmentQRCode(equipmentId).catch(() => null)
      ]);

      return {
        equipment: equipment.status === 'fulfilled' ? equipment.value : {} as MachineProps,
        maintenanceHistory: maintenanceHistory.status === 'fulfilled' ? maintenanceHistory.value : [],
        activeTasks: activeTasks.status === 'fulfilled' ? activeTasks.value : [],
        alerts: alerts.status === 'fulfilled' ? alerts.value : [],
        images: images.status === 'fulfilled' ? images.value : [],
        documents: documents.status === 'fulfilled' ? documents.value : [],
        qrCode: qrCode.status === 'fulfilled' ? qrCode.value : undefined
      };
    } catch (error) {
      throw new Error(`Failed to get equipment detail: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Create equipment with comprehensive validation
  async createEquipmentWithValidation(equipment: Partial<MachineProps>): Promise<MachineProps> {
    try {
      // Validate equipment data before creation
      const validationErrors = await this.validateEquipmentData(equipment, 'CREATE');
      if (validationErrors.length > 0) {
        throw new Error(`Equipment validation failed: ${validationErrors.map(e => e.message).join(', ')}`);
      }

      // Create the equipment
      const createdEquipment = await this.createEquipment(equipment);

      // Handle image uploads if provided
      if (equipment.images && equipment.images.length > 0) {
        try {
          const uploadedImages = await this.uploadEquipmentImages(createdEquipment.id, equipment.images);
          createdEquipment.images = uploadedImages;
        } catch (imageError) {
          console.warn('Failed to upload equipment images:', imageError);
          // Equipment was created successfully, but image upload failed
        }
      }

      // Handle document uploads if provided
      if (equipment.documents && equipment.documents.length > 0) {
        try {
          const uploadedDocuments = await this.uploadEquipmentDocuments(createdEquipment.id, equipment.documents);
          createdEquipment.documents = uploadedDocuments;
        } catch (documentError) {
          console.warn('Failed to upload equipment documents:', documentError);
          // Equipment was created successfully, but document upload failed
        }
      }

      // Set up maintenance scheduling if configured
      if (equipment.maintenanceInterval && equipment.maintenanceIntervalUnit) {
        try {
          await this.setupMaintenanceScheduling(createdEquipment.id, {
            intervalDays: equipment.maintenanceIntervalUnit === 'days' ? equipment.maintenanceInterval : undefined,
            intervalHours: equipment.maintenanceIntervalUnit === 'hours' ? equipment.maintenanceInterval : undefined,
            intervalCycles: equipment.maintenanceIntervalUnit === 'cycles' ? equipment.maintenanceInterval : undefined,
            maintenanceType: equipment.maintenanceType || 'calendar',
            priority: equipment.priority || 'standard',
            estimatedDuration: 120, // Default 2 hours
          });
        } catch (schedulingError) {
          console.warn('Failed to setup maintenance scheduling:', schedulingError);
          // Equipment was created successfully, but scheduling setup failed
        }
      }

      return createdEquipment;
    } catch (error) {
      throw new Error(`Failed to create equipment: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Update equipment with comprehensive validation
  async updateEquipmentWithValidation(equipmentId: string, updates: Partial<MachineProps>): Promise<MachineProps> {
    try {
      // Validate equipment data before update
      const validationErrors = await this.validateEquipmentData(updates, 'UPDATE');
      if (validationErrors.length > 0) {
        throw new Error(`Equipment validation failed: ${validationErrors.map(e => e.message).join(', ')}`);
      }

      // Update the equipment
      const updatedEquipment = await this.updateEquipment(equipmentId, updates);

      // Handle image updates if provided
      if (updates.images !== undefined) {
        try {
          // Get current images
          const currentImages = await this.getEquipmentImages(equipmentId).catch(() => []);
          const currentImageIds = currentImages.map(img => img.id);
          const newImageIds = updates.images.map(img => img.id);

          // Find images to add and remove
          const imagesToAdd = updates.images.filter(img => !currentImageIds.includes(img.id));
          const imagesToRemove = currentImages.filter(img => !newImageIds.includes(img.id));

          // Upload new images
          if (imagesToAdd.length > 0) {
            await this.uploadEquipmentImages(equipmentId, imagesToAdd);
          }

          // Remove old images
          for (const image of imagesToRemove) {
            await this.deleteEquipmentImage(equipmentId, image.id).catch(console.warn);
          }

          // Get updated images
          updatedEquipment.images = await this.getEquipmentImages(equipmentId);
        } catch (imageError) {
          console.warn('Failed to update equipment images:', imageError);
        }
      }

      // Handle document updates if provided
      if (updates.documents !== undefined) {
        try {
          // Get current documents
          const currentDocuments = await this.getEquipmentDocuments(equipmentId).catch(() => []);
          const currentDocumentIds = currentDocuments.map(doc => doc.id);
          const newDocumentIds = updates.documents.map(doc => doc.id);

          // Find documents to add and remove
          const documentsToAdd = updates.documents.filter(doc => !currentDocumentIds.includes(doc.id));
          const documentsToRemove = currentDocuments.filter(doc => !newDocumentIds.includes(doc.id));

          // Upload new documents
          if (documentsToAdd.length > 0) {
            await this.uploadEquipmentDocuments(equipmentId, documentsToAdd);
          }

          // Remove old documents
          for (const document of documentsToRemove) {
            await this.deleteEquipmentDocument(equipmentId, document.id).catch(console.warn);
          }

          // Get updated documents
          updatedEquipment.documents = await this.getEquipmentDocuments(equipmentId);
        } catch (documentError) {
          console.warn('Failed to update equipment documents:', documentError);
        }
      }

      // Update maintenance scheduling if configuration changed
      if (updates.maintenanceInterval !== undefined || updates.maintenanceIntervalUnit !== undefined || updates.maintenanceType !== undefined) {
        try {
          await this.updateMaintenanceScheduling(equipmentId, {
            intervalDays: updates.maintenanceIntervalUnit === 'days' ? updates.maintenanceInterval : undefined,
            intervalHours: updates.maintenanceIntervalUnit === 'hours' ? updates.maintenanceInterval : undefined,
            intervalCycles: updates.maintenanceIntervalUnit === 'cycles' ? updates.maintenanceInterval : undefined,
            maintenanceType: updates.maintenanceType || 'calendar',
            priority: updates.priority || 'standard',
            estimatedDuration: 120, // Default 2 hours
          });
        } catch (schedulingError) {
          console.warn('Failed to update maintenance scheduling:', schedulingError);
        }
      }

      return updatedEquipment;
    } catch (error) {
      throw new Error(`Failed to update equipment: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // ========================================
  // EQUIPMENT IMAGE AND DOCUMENT METHODS
  // ========================================

  // Upload equipment images
  async uploadEquipmentImages(equipmentId: string, images: EquipmentFile[]): Promise<EquipmentFile[]> {
    const uploadedImages: EquipmentFile[] = [];

    for (const image of images) {
      try {
        // Convert file to FormData for upload
        const formData = new FormData();
        
        // Handle file upload - for now, we'll assume files are uploaded via URL
        if (image.url) {
          // If image has a URL, fetch and convert to blob
          const response = await fetch(image.url);
          const blob = await response.blob();
          formData.append('file', blob, image.name);
        } else {
          throw new Error('Image must have a url property for upload');
        }

        formData.append('category', image.category);
        formData.append('description', image.description || '');
        formData.append('is_main_image', image.isMainImage ? 'true' : 'false');

        const uploadResponse = await this.request<any>(`/equipment/${equipmentId}/images`, {
          method: 'POST',
          headers: {
            // Don't set Content-Type for FormData, let browser set it with boundary
          },
          body: formData,
        });

        uploadedImages.push({
          id: uploadResponse.id,
          name: uploadResponse.filename,
          size: uploadResponse.size,
          type: uploadResponse.mime_type,
          url: uploadResponse.url,
          category: image.category,
          description: image.description,
          isMainImage: image.isMainImage,
          equipmentId: equipmentId,
          uploadedAt: new Date(uploadResponse.uploaded_at),
        });
      } catch (error) {
        console.error(`Failed to upload image ${image.name}:`, error);
        throw new Error(`Failed to upload image ${image.name}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    return uploadedImages;
  }

  // Upload equipment documents
  async uploadEquipmentDocuments(equipmentId: string, documents: EquipmentFile[]): Promise<EquipmentFile[]> {
    const uploadedDocuments: EquipmentFile[] = [];

    for (const document of documents) {
      try {
        // Convert file to FormData for upload
        const formData = new FormData();
        
        // Handle file upload - for now, we'll assume files are uploaded via URL
        if (document.url) {
          // If document has a URL, fetch and convert to blob
          const response = await fetch(document.url);
          const blob = await response.blob();
          formData.append('file', blob, document.name);
        } else {
          throw new Error('Document must have a url property for upload');
        }

        formData.append('category', document.category);
        formData.append('description', document.description || '');

        const uploadResponse = await this.request<any>(`/equipment/${equipmentId}/documents`, {
          method: 'POST',
          headers: {
            // Don't set Content-Type for FormData, let browser set it with boundary
          },
          body: formData,
        });

        uploadedDocuments.push({
          id: uploadResponse.id,
          name: uploadResponse.filename,
          size: uploadResponse.size,
          type: uploadResponse.mime_type,
          url: uploadResponse.url,
          category: document.category,
          description: document.description,
          equipmentId: equipmentId,
          uploadedAt: new Date(uploadResponse.uploaded_at),
        });
      } catch (error) {
        console.error(`Failed to upload document ${document.name}:`, error);
        throw new Error(`Failed to upload document ${document.name}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    return uploadedDocuments;
  }

  // Get equipment images
  async getEquipmentImages(equipmentId: string): Promise<EquipmentFile[]> {
    try {
      const response = await this.request<any[]>(`/equipment/${equipmentId}/images`);
      
      return response.map(image => ({
        id: image.id,
        name: image.filename,
        size: image.size,
        type: image.mime_type,
        url: image.url,
        category: image.category || 'photo',
        description: image.description,
        isMainImage: image.is_main_image || false,
        equipmentId: equipmentId,
        uploadedAt: new Date(image.uploaded_at),
      }));
    } catch (error) {
      throw new Error(`Failed to get equipment images: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get equipment documents
  async getEquipmentDocuments(equipmentId: string): Promise<EquipmentFile[]> {
    try {
      const response = await this.request<any[]>(`/equipment/${equipmentId}/documents`);
      
      return response.map(document => ({
        id: document.id,
        name: document.filename,
        size: document.size,
        type: document.mime_type,
        url: document.url,
        category: document.category || 'other',
        description: document.description,
        equipmentId: equipmentId,
        uploadedAt: new Date(document.uploaded_at),
      }));
    } catch (error) {
      throw new Error(`Failed to get equipment documents: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Delete equipment image
  async deleteEquipmentImage(equipmentId: string, imageId: string): Promise<void> {
    try {
      await this.request<void>(`/equipment/${equipmentId}/images/${imageId}`, {
        method: 'DELETE',
      });
    } catch (error) {
      throw new Error(`Failed to delete equipment image: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Delete equipment document
  async deleteEquipmentDocument(equipmentId: string, documentId: string): Promise<void> {
    try {
      await this.request<void>(`/equipment/${equipmentId}/documents/${documentId}`, {
        method: 'DELETE',
      });
    } catch (error) {
      throw new Error(`Failed to delete equipment document: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Set main equipment image
  async setMainEquipmentImage(equipmentId: string, imageId: string): Promise<void> {
    try {
      await this.request<void>(`/equipment/${equipmentId}/images/${imageId}/set-main`, {
        method: 'POST',
      });
    } catch (error) {
      throw new Error(`Failed to set main equipment image: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // ========================================
  // EQUIPMENT MAINTENANCE SCHEDULING INTEGRATION
  // ========================================

  // Setup maintenance scheduling for equipment
  async setupMaintenanceScheduling(equipmentId: string, config: {
    intervalDays?: number;
    intervalHours?: number;
    intervalCycles?: number;
    maintenanceType: string;
    priority: string;
    estimatedDuration: number;
    leadTimeDays?: number;
  }): Promise<any> {
    try {
      return await this.scheduleMaintenanceForEquipment(equipmentId, config);
    } catch (error) {
      throw new Error(`Failed to setup maintenance scheduling: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Update maintenance scheduling configuration
  async updateMaintenanceScheduling(equipmentId: string, config: {
    intervalDays?: number;
    intervalHours?: number;
    intervalCycles?: number;
    maintenanceType: string;
    priority: string;
    estimatedDuration: number;
    leadTimeDays?: number;
  }): Promise<any> {
    try {
      // Get existing schedules
      const existingSchedules = await this.getEquipmentMaintenanceSchedule(equipmentId);
      
      // Update or create new schedule
      if (existingSchedules.length > 0) {
        // Update the first schedule (assuming one schedule per equipment)
        return await this.updateMaintenanceSchedule(equipmentId, existingSchedules[0].id, config);
      } else {
        // Create new schedule
        return await this.scheduleMaintenanceForEquipment(equipmentId, config);
      }
    } catch (error) {
      throw new Error(`Failed to update maintenance scheduling: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get equipment active tasks
  async getEquipmentActiveTasks(equipmentId: string): Promise<TaskProps[]> {
    try {
      const response = await this.request<any[]>(`/equipment/${equipmentId}/tasks`);
      return response.map(this.transformApiTaskToTaskProps);
    } catch (error) {
      throw new Error(`Failed to get equipment active tasks: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get equipment alerts
  async getEquipmentAlerts(equipmentId: string): Promise<EquipmentAlert[]> {
    try {
      const response = await this.request<any[]>(`/equipment/${equipmentId}/alerts`);
      
      return response.map(alert => ({
        id: alert.id,
        equipmentId: alert.equipment_id,
        type: alert.type,
        severity: alert.severity,
        message: alert.message,
        description: alert.description,
        createdAt: new Date(alert.created_at),
        acknowledged: alert.acknowledged || false,
        acknowledgedBy: alert.acknowledged_by,
        acknowledgedAt: alert.acknowledged_at ? new Date(alert.acknowledged_at) : undefined,
        resolvedAt: alert.resolved_at ? new Date(alert.resolved_at) : undefined,
        resolvedBy: alert.resolved_by,
        resolutionNotes: alert.resolution_notes,
        threshold: alert.threshold,
        actualValue: alert.actual_value,
        dueDate: alert.due_date ? new Date(alert.due_date) : undefined,
      }));
    } catch (error) {
      throw new Error(`Failed to get equipment alerts: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Acknowledge equipment alert
  async acknowledgeEquipmentAlert(equipmentId: string, alertId: string): Promise<void> {
    try {
      await this.request<void>(`/equipment/${equipmentId}/alerts/${alertId}/acknowledge`, {
        method: 'POST',
      });
    } catch (error) {
      throw new Error(`Failed to acknowledge equipment alert: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Resolve equipment alert
  async resolveEquipmentAlert(equipmentId: string, alertId: string, resolutionNotes?: string): Promise<void> {
    try {
      await this.request<void>(`/equipment/${equipmentId}/alerts/${alertId}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ resolution_notes: resolutionNotes }),
      });
    } catch (error) {
      throw new Error(`Failed to resolve equipment alert: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get equipment QR code
  async getEquipmentQRCode(equipmentId: string): Promise<QRCodeData | null> {
    try {
      const response = await this.request<any>(`/equipment/${equipmentId}/qr-code`);
      
      return {
        id: response.id,
        machineId: response.equipment_id,
        qrCodeUrl: response.qr_code_url,
        qrCodeContent: response.qr_code_content,
        createdAt: response.created_at,
        downloadUrl: response.download_url,
      };
    } catch (error) {
      // QR code might not exist, return null instead of throwing
      console.warn(`No QR code found for equipment ${equipmentId}:`, error);
      return null;
    }
  }

  // ========================================
  // EQUIPMENT VALIDATION METHODS
  // ========================================

  // Validate equipment data before operations
  async validateEquipmentData(equipment: Partial<MachineProps>, operation: 'CREATE' | 'UPDATE'): Promise<Array<{field: string, message: string, code: string}>> {
    const errors: Array<{field: string, message: string, code: string}> = [];

    // Required field validation for creation
    if (operation === 'CREATE') {
      if (!equipment.name || equipment.name.trim().length === 0) {
        errors.push({
          field: 'name',
          message: 'Equipment name is required',
          code: 'REQUIRED_FIELD'
        });
      }

      if (!equipment.type || equipment.type.trim().length === 0) {
        errors.push({
          field: 'type',
          message: 'Equipment type is required',
          code: 'REQUIRED_FIELD'
        });
      }

      if (!equipment.location || equipment.location.trim().length === 0) {
        errors.push({
          field: 'location',
          message: 'Equipment location is required',
          code: 'REQUIRED_FIELD'
        });
      }
    }

    // Format validation
    if (equipment.name && equipment.name.length > 100) {
      errors.push({
        field: 'name',
        message: 'Equipment name must be less than 100 characters',
        code: 'INVALID_LENGTH'
      });
    }

    if (equipment.code && equipment.code.length > 50) {
      errors.push({
        field: 'code',
        message: 'Equipment code must be less than 50 characters',
        code: 'INVALID_LENGTH'
      });
    }

    if (equipment.serialNumber && equipment.serialNumber.length > 100) {
      errors.push({
        field: 'serialNumber',
        message: 'Serial number must be less than 100 characters',
        code: 'INVALID_LENGTH'
      });
    }

    // Date validation
    if (equipment.installationDate && equipment.warrantyExpiry) {
      if (equipment.installationDate > equipment.warrantyExpiry) {
        errors.push({
          field: 'warrantyExpiry',
          message: 'Warranty expiry date must be after installation date',
          code: 'BUSINESS_RULE_VIOLATION'
        });
      }
    }

    if (equipment.warrantyExpiry && equipment.warrantyExpiry < new Date()) {
      // This is a warning, not an error
      console.warn('Warranty has already expired');
    }

    // Maintenance interval validation
    if (equipment.maintenanceInterval !== undefined) {
      if (equipment.maintenanceInterval <= 0) {
        errors.push({
          field: 'maintenanceInterval',
          message: 'Maintenance interval must be greater than 0',
          code: 'INVALID_VALUE'
        });
      }

      if (equipment.maintenanceInterval > 10000) {
        errors.push({
          field: 'maintenanceInterval',
          message: 'Maintenance interval seems too large (max 10000)',
          code: 'INVALID_VALUE'
        });
      }
    }

    // Asset value validation
    if (equipment.assetValue !== undefined && equipment.assetValue < 0) {
      errors.push({
        field: 'assetValue',
        message: 'Asset value cannot be negative',
        code: 'INVALID_VALUE'
      });
    }

    return errors;
  }

  // ========================================
  // EQUIPMENT SEARCH AND FILTERING
  // ========================================

  // Advanced equipment search with filters
  async searchEquipment(filters: EquipmentSearchFilters): Promise<MachineProps[]> {
    try {
      const params = new URLSearchParams();

      if (filters.searchTerm) {
        params.append('search', filters.searchTerm);
      }

      if (filters.location) {
        params.append('location', filters.location);
      }

      if (filters.status && filters.status.length > 0) {
        filters.status.forEach(status => params.append('status', status));
      }

      if (filters.type && filters.type.length > 0) {
        filters.type.forEach(type => params.append('type', type));
      }

      if (filters.manufacturer && filters.manufacturer.length > 0) {
        filters.manufacturer.forEach(manufacturer => params.append('manufacturer', manufacturer));
      }

      if (filters.criticality && filters.criticality.length > 0) {
        filters.criticality.forEach(criticality => params.append('criticality', criticality));
      }

      if (filters.maintenanceStatus && filters.maintenanceStatus.length > 0) {
        filters.maintenanceStatus.forEach(status => params.append('maintenance_status', status));
      }

      if (filters.warrantyStatus && filters.warrantyStatus.length > 0) {
        filters.warrantyStatus.forEach(status => params.append('warranty_status', status));
      }

      if (filters.hasAlerts !== undefined) {
        params.append('has_alerts', filters.hasAlerts.toString());
      }

      if (filters.sortBy) {
        params.append('sort_by', filters.sortBy);
      }

      if (filters.sortOrder) {
        params.append('sort_order', filters.sortOrder);
      }

      if (filters.dateRange) {
        params.append('date_from', filters.dateRange.startDate.toISOString());
        params.append('date_to', filters.dateRange.endDate.toISOString());
      }

      const endpoint = `/equipment${params.toString() ? `?${params.toString()}` : ''}`;
      const data = await this.request<any[]>(endpoint);
      return data.map(this.transformEquipmentToMachine);
    } catch (error) {
      throw new Error(`Failed to search equipment: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get equipment by multiple IDs
  async getEquipmentByIds(equipmentIds: string[]): Promise<MachineProps[]> {
    try {
      const response = await this.request<any[]>('/equipment/batch', {
        method: 'POST',
        body: JSON.stringify({ equipment_ids: equipmentIds }),
      });
      
      return response.map(this.transformEquipmentToMachine);
    } catch (error) {
      throw new Error(`Failed to get equipment by IDs: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }



  async releaseReservation(reservationId: string): Promise<void> {
    await this.request<void>(`/inventory/reservations/${reservationId}`, {
      method: 'DELETE',
    });
  }

  async consumeMaterialInTask(materialId: string, quantity: number, warehouseId: string, workOrderId: string, consumedBy: string, notes?: string): Promise<{
    consumptionId: string;
    materialId: string;
    quantity: number;
    warehouseId: string;
    workOrderId: string;
    consumedBy: string;
    consumedAt: string;
    cost: number;
    notes?: string;
  }> {
    return this.request<any>('/inventory/consumption', {
      method: 'POST',
      body: JSON.stringify({
        material_id: materialId,
        quantity,
        warehouse_id: warehouseId,
        work_order_id: workOrderId,
        consumed_by: consumedBy,
        notes,
      }),
    });
  }

  async returnMaterialFromTask(materialId: string, quantity: number, warehouseId: string, workOrderId: string, returnedBy: string, reason?: string): Promise<{
    returnId: string;
    materialId: string;
    quantity: number;
    warehouseId: string;
    workOrderId: string;
    returnedBy: string;
    returnedAt: string;
    reason?: string;
  }> {
    return this.request<any>('/inventory/returns', {
      method: 'POST',
      body: JSON.stringify({
        material_id: materialId,
        quantity,
        warehouse_id: warehouseId,
        work_order_id: workOrderId,
        returned_by: returnedBy,
        reason,
      }),
    });
  }

  async getWorkOrderMaterialReservations(workOrderId: string): Promise<any[]> {
    return this.request<any[]>(`/work-orders/${workOrderId}/reservations`);
  }

  async getWorkOrderMaterialConsumption(workOrderId: string): Promise<any[]> {
    return this.request<any[]>(`/work-orders/${workOrderId}/consumption`);
  }

  async updateInventoryLevels(materialId: string, warehouseId: string, adjustment: number, reason: string): Promise<{
    materialId: string;
    warehouseId: string;
    previousQuantity: number;
    newQuantity: number;
    adjustment: number;
    reason: string;
    updatedAt: string;
    updatedBy: string;
  }> {
    return this.request<any>(`/inventory/${materialId}/adjust`, {
      method: 'POST',
      body: JSON.stringify({
        warehouse_id: warehouseId,
        adjustment,
        reason,
      }),
    });
  }

  // ========================================
  // LOCATION ENDPOINTS
  // ========================================

  async getLocationsTree(): Promise<LocationNode[]> {
    return this.request<LocationNode[]>('/locations/tree');
  }

  async getLocationsFlat(): Promise<LocationNode[]> {
    return this.request<LocationNode[]>('/locations');
  }

  async getInventoryById(id: string): Promise<any> {
    return this.request<any>(`/inventory/${id}`);
  }

  async createInventoryItem(item: any): Promise<any> {
    return this.request<any>('/inventory', {
      method: 'POST',
      body: JSON.stringify(item),
    });
  }

  async updateInventoryItem(id: string, item: any): Promise<any> {
    return this.request<any>(`/inventory/${id}`, {
      method: 'PUT',
      body: JSON.stringify(item),
    });
  }

  async deleteInventoryItem(id: string): Promise<void> {
    await this.request<void>(`/inventory/${id}`, {
      method: 'DELETE',
    });
  }

  // ========================================
  // ANALYTICS ENDPOINTS
  // ========================================

  async getAnalytics(startDate?: string, endDate?: string): Promise<any> {
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    
    const queryString = params.toString();
    const endpoint = `/analytics/kpis${queryString ? `?${queryString}` : ''}`;
    
    return this.request<any>(endpoint);
  }



  // ========================================
  // QR CODE ENDPOINTS
  // ========================================

  async generateQRCode(equipmentId: string): Promise<QRCodeData> {
    try {
      // First, get the machine data to generate QR code content
      const machine = await this.getEquipmentById(equipmentId);
      
      // Generate QR code content using our utility
      const qrCodeContent = generateQRCodeContent(machine);
      const qrCodeContentString = qrCodeContentToString(qrCodeContent);
      
      // Try to send the generated content to the backend
      try {
        const response = await this.request<QRCodeResponse>(`/equipment/${equipmentId}/qr-code`, {
          method: 'POST',
          body: JSON.stringify({
            equipment_id: equipmentId,
            qr_code_content: qrCodeContentString
          }),
        });
        return this.transformQRCodeResponseToData(response);
      } catch (backendError) {
        console.warn('Backend QR code endpoint not available, generating frontend-only QR code:', backendError);
        
        // Fallback: Generate QR code data entirely on frontend
        const timestamp = new Date().toISOString();
        return {
          id: `qr_${equipmentId}_${Date.now()}`,
          machineId: equipmentId,
          qrCodeUrl: '', // Will be generated by the modal
          qrCodeContent: qrCodeContentString,
          createdAt: timestamp,
          downloadUrl: '' // Frontend will handle download directly
        };
      }
    } catch (error) {
      console.error('QR Code generation failed:', error);
      throw new Error(error instanceof Error ? error.message : 'Failed to generate QR code');
    }
  }

  async getQRCode(equipmentId: string): Promise<QRCodeData> {
    try {
      const response = await this.request<QRCodeResponse>(`/equipment/${equipmentId}/qr-code`, {
        method: 'GET',
      });
      return this.transformQRCodeResponseToData(response);
    } catch (error) {
      console.warn('Backend QR code endpoint not available, will generate new QR code:', error);
      // If backend is not available, fall back to generating a new QR code
      throw error; // Let the caller handle this by generating a new QR code
    }
  }

  async downloadQRCode(equipmentId: string, format: 'png' | 'pdf' = 'png'): Promise<Blob> {
    try {
      const url = `${this.baseUrl}${API_VERSION}/equipment/${equipmentId}/qr-code/download`;
      
      const headers: Record<string, string> = {
        'Accept': format === 'pdf' 
          ? 'application/pdf, image/png, */*' 
          : 'image/png, application/pdf, */*',
      };

      // Add authentication header if token exists
      if (this.token) {
        headers['Authorization'] = `Bearer ${this.token}`;
      }
      
      // Add format preference as query parameter
      const urlWithFormat = format === 'pdf' ? `${url}?format=pdf` : url;
      
      const response = await fetch(urlWithFormat, {
        method: 'GET',
        headers,
        credentials: 'include',
        mode: 'cors',
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = 'Failed to download QR code';
        
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.detail || errorData.message || errorMessage;
        } catch (e) {
          errorMessage = errorText || `HTTP ${response.status}: ${response.statusText}`;
        }
        
        // Provide more specific error messages
        if (response.status === 404) {
          errorMessage = 'QR code not found. Please generate it first.';
        } else if (response.status === 401 || response.status === 403) {
          errorMessage = 'Authentication required to download QR code.';
        } else if (response.status === 500) {
          errorMessage = 'Server error during QR code download. Please try again.';
        }
        
        console.error('QR Code download failed:', errorMessage);
        throw new Error(errorMessage);
      }
      
      const blob = await response.blob();
      
      // Validate blob content
      if (blob.size === 0) {
        throw new Error('Downloaded file is empty');
      }
      
      // Validate content type if specified
      if (format === 'pdf' && blob.type && !blob.type.includes('pdf')) {
        console.warn(`Expected PDF but received: ${blob.type}`);
      } else if (format === 'png' && blob.type && !blob.type.includes('image')) {
        console.warn(`Expected image but received: ${blob.type}`);
      }
      
      return blob;
    } catch (error) {
      console.error('QR Code download failed:', error);
      throw new Error(error instanceof Error ? error.message : 'Failed to download QR code');
    }
  }

  // ========================================
  // FILE ATTACHMENT ENDPOINTS
  // ========================================

  // Upload a file to temporary storage during form editing
  async uploadTemporaryFile(
    file: File, 
    onProgress?: (progress: FileUploadProgress) => void
  ): Promise<FileAttachment> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('is_temporary', 'true');

    try {
      const xhr = new XMLHttpRequest();
      
      return new Promise((resolve, reject) => {
        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable && onProgress) {
            const progress: FileUploadProgress = {
              loaded: event.loaded,
              total: event.total,
              percentage: Math.round((event.loaded / event.total) * 100)
            };
            onProgress(progress);
          }
        });

        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const response: FileUploadResponse = JSON.parse(xhr.responseText);
              const fileAttachment: FileAttachment = {
                id: response.id,
                name: response.original_name,
                size: response.size,
                type: response.mime_type,
                url: `${this.baseUrl}${API_VERSION}/files/${response.id}`,
                uploadedAt: new Date(response.uploaded_at),
                uploadProgress: 100
              };
              resolve(fileAttachment);
            } catch (error) {
              reject(new Error('Invalid response format'));
            }
          } else {
            let errorMessage = 'File upload failed';
            try {
              const errorData = JSON.parse(xhr.responseText);
              errorMessage = errorData.detail || errorData.message || errorMessage;
            } catch (e) {
              errorMessage = `HTTP ${xhr.status}: ${xhr.statusText}`;
            }
            reject(new Error(errorMessage));
          }
        });

        xhr.addEventListener('error', () => {
          reject(new Error('Network error during file upload'));
        });

        xhr.addEventListener('timeout', () => {
          reject(new Error('File upload timeout'));
        });

        xhr.open('POST', `${this.baseUrl}${API_VERSION}/files/upload`);
        
        // Add authentication header if token exists
        if (this.token) {
          xhr.setRequestHeader('Authorization', `Bearer ${this.token}`);
        }

        xhr.timeout = 300000; // 5 minutes timeout
        xhr.send(formData);
      });
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'File upload failed');
    }
  }

  // Upload multiple files with progress tracking
  async uploadMultipleFiles(
    files: File[],
    onProgress?: (fileId: string, progress: FileUploadProgress) => void,
    onFileComplete?: (fileAttachment: FileAttachment) => void
  ): Promise<FileAttachment[]> {
    const uploadPromises = files.map(file => 
      this.uploadTemporaryFile(file, (progress) => {
        if (onProgress) {
          onProgress(file.name, progress);
        }
      }).then(attachment => {
        if (onFileComplete) {
          onFileComplete(attachment);
        }
        return attachment;
      })
    );

    try {
      return await Promise.all(uploadPromises);
    } catch (error) {
      throw new Error(`Multiple file upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Associate temporary files with a task (move from temporary to permanent storage)
  async associateFilesWithTask(taskId: string, fileIds: string[]): Promise<FileAttachment[]> {
    try {
      const response = await this.request<FileUploadResponse[]>(`/tasks/${taskId}/attachments`, {
        method: 'POST',
        body: JSON.stringify({ file_ids: fileIds }),
      });

      return response.map(file => ({
        id: file.id,
        name: file.original_name,
        size: file.size,
        type: file.mime_type,
        url: `${this.baseUrl}${API_VERSION}/files/${file.id}`,
        uploadedAt: new Date(file.uploaded_at)
      }));
    } catch (error) {
      throw new Error(`Failed to associate files with task: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get task attachments
  async getTaskAttachments(taskId: string): Promise<FileAttachment[]> {
    try {
      const response = await this.request<FileUploadResponse[]>(`/tasks/${taskId}/attachments`);
      
      return response.map(file => ({
        id: file.id,
        name: file.original_name,
        size: file.size,
        type: file.mime_type,
        url: `${this.baseUrl}${API_VERSION}/files/${file.id}`,
        uploadedAt: new Date(file.uploaded_at)
      }));
    } catch (error) {
      throw new Error(`Failed to get task attachments: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Download a file attachment
  async downloadFile(fileId: string): Promise<Blob> {
    try {
      const url = `${this.baseUrl}${API_VERSION}/files/${fileId}/download`;
      
      const headers: Record<string, string> = {
        'Accept': '*/*',
      };

      // Add authentication header if token exists
      if (this.token) {
        headers['Authorization'] = `Bearer ${this.token}`;
      }
      
      const response = await fetch(url, {
        method: 'GET',
        headers,
        credentials: 'include',
        mode: 'cors',
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = 'Failed to download file';
        
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.detail || errorData.message || errorMessage;
        } catch (e) {
          errorMessage = errorText || `HTTP ${response.status}: ${response.statusText}`;
        }
        
        if (response.status === 404) {
          errorMessage = 'File not found or has been deleted.';
        } else if (response.status === 401 || response.status === 403) {
          errorMessage = 'Authentication required to download file.';
        }
        
        throw new Error(errorMessage);
      }
      
      const blob = await response.blob();
      
      if (blob.size === 0) {
        throw new Error('Downloaded file is empty');
      }
      
      return blob;
    } catch (error) {
      throw new Error(`File download failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Delete a file attachment
  async deleteFile(fileId: string): Promise<void> {
    try {
      await this.request<void>(`/files/${fileId}`, {
        method: 'DELETE',
      });
    } catch (error) {
      throw new Error(`Failed to delete file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Remove file from task (but keep file in storage)
  async removeFileFromTask(taskId: string, fileId: string): Promise<void> {
    try {
      await this.request<void>(`/tasks/${taskId}/attachments/${fileId}`, {
        method: 'DELETE',
      });
    } catch (error) {
      throw new Error(`Failed to remove file from task: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get file metadata
  async getFileMetadata(fileId: string): Promise<FileAttachment> {
    try {
      const response = await this.request<FileUploadResponse>(`/files/${fileId}/metadata`);
      
      return {
        id: response.id,
        name: response.original_name,
        size: response.size,
        type: response.mime_type,
        url: `${this.baseUrl}${API_VERSION}/files/${response.id}`,
        uploadedAt: new Date(response.uploaded_at)
      };
    } catch (error) {
      throw new Error(`Failed to get file metadata: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Cleanup temporary files (called periodically or on form cancel)
  async cleanupTemporaryFiles(fileIds: string[]): Promise<void> {
    try {
      await this.request<void>('/files/cleanup-temporary', {
        method: 'POST',
        body: JSON.stringify({ file_ids: fileIds }),
      });
    } catch (error) {
      console.warn('Failed to cleanup temporary files:', error);
      // Don't throw error as this is a cleanup operation
    }
  }

  // Retry file upload with exponential backoff
  async uploadFileWithRetry(
    file: File,
    maxRetries: number = 3,
    onProgress?: (progress: FileUploadProgress) => void,
    onRetry?: (attempt: number, error: Error) => void
  ): Promise<FileAttachment> {
    let lastError: Error = new Error('Upload failed');
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.uploadTemporaryFile(file, onProgress);
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Upload failed');
        
        if (onRetry) {
          onRetry(attempt, lastError);
        }
        
        // Don't retry on certain errors
        if (lastError.message.includes('File too large') || 
            lastError.message.includes('Unsupported file type') ||
            lastError.message.includes('Authentication required')) {
          throw lastError;
        }
        
        // Wait before retry with exponential backoff
        if (attempt < maxRetries) {
          const delay = Math.min(1000 * Math.pow(2, attempt - 1), 10000); // Max 10 seconds
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }
    
    throw new Error(`File upload failed after ${maxRetries} attempts: ${lastError.message}`);
  }

  // Validate file before upload
  validateFile(file: File, maxSize: number = 10 * 1024 * 1024, allowedTypes?: string[]): string | null {
    // Check file size (default 10MB)
    if (file.size > maxSize) {
      return `File size (${(file.size / 1024 / 1024).toFixed(2)}MB) exceeds maximum allowed size (${(maxSize / 1024 / 1024).toFixed(2)}MB)`;
    }
    
    // Check file type if specified
    if (allowedTypes && allowedTypes.length > 0) {
      const fileExtension = file.name.split('.').pop()?.toLowerCase();
      const mimeTypeCategory = file.type.split('/')[0];
      
      const isAllowedType = allowedTypes.some(type => {
        if (type.startsWith('.')) {
          return fileExtension === type.substring(1);
        }
        if (type.includes('/')) {
          return file.type === type;
        }
        return mimeTypeCategory === type || file.type.includes(type);
      });
      
      if (!isAllowedType) {
        return `File type "${file.type}" is not allowed. Allowed types: ${allowedTypes.join(', ')}`;
      }
    }
    
    return null; // File is valid
  }

  // Get default allowed file types for task attachments
  getDefaultAllowedFileTypes(): string[] {
    return [
      // Images
      'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
      // Documents
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      // Text files
      'text/plain', 'text/csv',
      // Archives
      'application/zip', 'application/x-rar-compressed'
    ];
  }

  // Format file size for display
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Check if file type is an image
  isImageFile(file: File): boolean {
    return file.type.startsWith('image/');
  }

  // Generate file preview URL for images
  generateFilePreview(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!this.isImageFile(file)) {
        reject(new Error('File is not an image'));
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          resolve(e.target.result as string);
        } else {
          reject(new Error('Failed to read file'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }

  // ========================================
  // TEST ENDPOINTS
  // ========================================

  async testCreate(data: { name: string }): Promise<any> {
    return this.request<any>('/test-create', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async testRead(): Promise<any[]> {
    return this.request<any[]>('/test-read');
  }

  // ========================================
  // TASK VALIDATION METHODS
  // ========================================

  // Validate enhanced task data before API operations
  private validateTaskData(task: Partial<TaskProps>): void {
    const errors: string[] = [];

    // Validate required fields
    if (!task.title || task.title.trim().length === 0) {
      errors.push('Task title is required');
    }

    if (task.title && task.title.length > 200) {
      errors.push('Task title must be less than 200 characters');
    }

    if (task.description && task.description.length > 2000) {
      errors.push('Task description must be less than 2000 characters');
    }

    // Validate work instructions
    if (task.workInstructions && task.workInstructions.length > 5000) {
      errors.push('Work instructions must be less than 5000 characters');
    }

    // Validate safety requirements
    if (task.safetyRequirements) {
      if (task.safetyRequirements.length > 20) {
        errors.push('Maximum 20 safety requirements allowed');
      }
      task.safetyRequirements.forEach((requirement, index) => {
        if (requirement.length > 200) {
          errors.push(`Safety requirement ${index + 1} must be less than 200 characters`);
        }
      });
    }

    // Validate required tools
    if (task.requiredTools) {
      if (task.requiredTools.length > 50) {
        errors.push('Maximum 50 required tools allowed');
      }
      task.requiredTools.forEach((tool, index) => {
        if (tool.length > 100) {
          errors.push(`Required tool ${index + 1} must be less than 100 characters`);
        }
      });
    }

    // Validate materials used
    if (task.materialsUsed) {
      if (task.materialsUsed.length > 100) {
        errors.push('Maximum 100 materials allowed per task');
      }
      task.materialsUsed.forEach((material, index) => {
        if (!material.materialId || material.materialId.trim().length === 0) {
          errors.push(`Material ${index + 1} must have a valid material ID`);
        }
        if (!material.materialName || material.materialName.trim().length === 0) {
          errors.push(`Material ${index + 1} must have a valid material name`);
        }
        if (material.quantity <= 0) {
          errors.push(`Material ${index + 1} quantity must be greater than 0`);
        }
        if (!material.unit || material.unit.trim().length === 0) {
          errors.push(`Material ${index + 1} must have a valid unit`);
        }
      });
    }

    // Validate file attachments
    if (task.attachments) {
      if (task.attachments.length > 20) {
        errors.push('Maximum 20 file attachments allowed per task');
      }
      
      const totalSize = task.attachments.reduce((sum, file) => sum + file.size, 0);
      const maxTotalSize = 100 * 1024 * 1024; // 100MB total
      if (totalSize > maxTotalSize) {
        errors.push(`Total attachment size (${this.formatFileSize(totalSize)}) exceeds maximum allowed (${this.formatFileSize(maxTotalSize)})`);
      }
    }

    // Validate estimated duration
    if (task.estimatedDuration !== undefined) {
      if (task.estimatedDuration < 1 || task.estimatedDuration > 480) { // 1 minute to 8 hours
        errors.push('Estimated duration must be between 1 and 480 minutes');
      }
    }

    // Validate dates
    if (task.scheduledDate && task.dueDate) {
      if (task.scheduledDate > task.dueDate) {
        errors.push('Scheduled date cannot be after due date');
      }
    }

    if (errors.length > 0) {
      throw new Error(`Task validation failed: ${errors.join(', ')}`);
    }
  }

  // ========================================
  // DATA TRANSFORMATION METHODS
  // ========================================

  // Transform backend Equipment to frontend MachineProps
  private transformEquipmentToMachine(equipment: any): MachineProps {
    return {
      id: equipment.id || equipment.guid,
      name: equipment.nom_equipement,
      type: equipment.type_equipement_coswin || equipment.type_ifc,
      // Prefer hierarchical code so prefix filtering by site/building/floor/wing works
      location: equipment.parent_geo?.code || equipment.location_code || equipment.parent_geo?.nom || 'Unknown',
      status: equipment.status || 'operational',
      lastMaintenance: equipment.last_maintenance_date ? new Date(equipment.last_maintenance_date) : new Date(),
      nextMaintenance: equipment.next_maintenance_date ? new Date(equipment.next_maintenance_date) : new Date(),
      efficiency: equipment.reliability_score || 85,
      alerts: equipment.anomalies_possibles || [],
      manufacturer: equipment.manufacturer || 'Unknown',
      model: equipment.model || 'Unknown',
      serialNumber: equipment.serial_number || 'Unknown',
      installationDate: equipment.installation_date ? new Date(equipment.installation_date) : new Date(),
      warrantyExpiry: equipment.warranty_expiry ? new Date(equipment.warranty_expiry) : new Date(),
      code: equipment.code || 'Unknown',
      downtime: equipment.downtime_hours || 0,
      maintenanceTasks: equipment.total_maintenance_tasks || 0
    };
  }

  // Transform frontend MachineProps to backend Equipment
  private transformMachineToEquipment(machine: Partial<MachineProps>): any {
    // Generate a new UUID for the guid if it's a new machine
    const guid = machine.id || crypto.randomUUID();
    
    return {
      guid: guid,
      nom_equipement: machine.name || 'New Equipment',
      code: machine.code,
      type_ifc: machine.type,
      type_equipement_coswin: machine.type,
      location_code: machine.location || 'BLD-A-F1-L-CVCD',
      manufacturer: machine.manufacturer,
      model: machine.model,
      serial_number: machine.serialNumber,
      installation_date: machine.installationDate?.toISOString().split('T')[0],
      warranty_expiry: machine.warrantyExpiry?.toISOString().split('T')[0],
      anomalies_possibles: machine.alerts || []
    };
  }

  // Transform backend Task to frontend TaskProps
  private transformApiTaskToTaskProps(task: any): TaskProps {
    // Transform attachments from API format to FileAttachment format
    const attachments: FileAttachment[] = (task.attachments || []).map((attachment: any) => ({
      id: attachment.id || attachment.file_id,
      name: attachment.original_name || attachment.filename || attachment.name,
      size: attachment.size || 0,
      type: attachment.mime_type || attachment.type || 'application/octet-stream',
      url: attachment.url || `${this.baseUrl}${API_VERSION}/files/${attachment.id || attachment.file_id}`,
      uploadedAt: attachment.uploaded_at ? new Date(attachment.uploaded_at) : undefined,
      uploadedBy: attachment.uploaded_by
    }));

    // Transform materials used from API format to MaterialUsage format
    const materialsUsed = (task.materials_used || []).map((material: any) => ({
      materialId: material.material_id || material.materialId,
      materialName: material.material_name || material.materialName,
      quantity: material.quantity || 0,
      unit: material.unit || 'units',
      warehouseId: material.warehouse_id || material.warehouseId || '',
      warehouseName: material.warehouse_name || material.warehouseName || ''
    }));

    return {
      id: task.id,
      title: task.title || 'Untitled Task',
      description: task.description || '',
      status: task.status as TaskStatus,
      priority: task.priority as Priority,
      type: task.type as TaskType,
      assignee: task.assignee_name || 'Unassigned',
      machine: task.equipment_name || 'No machine',
      location: task.location || 'Unknown',
      scheduledDate: task.scheduled_date ? new Date(task.scheduled_date) : new Date(),
      dueDate: task.due_date ? new Date(task.due_date) : undefined,
      estimatedDuration: task.estimated_duration || 60,
      isUrgent: task.is_urgent || false,
      workInstructions: task.work_instructions || '',
      safetyRequirements: task.safety_requirements || [],
      requiredSkills: task.required_skills || [],
      requiredTools: task.required_tools || [],
      attachments: attachments,
      notes: task.completion_notes || '',
      materialsUsed: materialsUsed,
    };
  }

  // Transform frontend TaskProps to backend Task
  private transformTaskPropsToApi(task: Partial<TaskProps>): any {
    // Transform attachments to API format (just file IDs for association)
    const attachmentIds = task.attachments?.map(attachment => attachment.id) || [];

    // Transform materials used to API format
    const materialsUsed = task.materialsUsed?.map(material => ({
      material_id: material.materialId,
      material_name: material.materialName,
      quantity: material.quantity,
      unit: material.unit,
      warehouse_id: material.warehouseId,
      warehouse_name: material.warehouseName
    })) || [];

    const payload: any = {
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      type: task.type,
      assignee_name: task.assignee,
      equipment_name: task.machine,
      location: task.location,
      scheduled_date: task.scheduledDate?.toISOString().split('T')[0],
      due_date: task.dueDate?.toISOString().split('T')[0],
      estimated_duration: task.estimatedDuration,
      is_urgent: task.isUrgent,
      work_instructions: task.workInstructions || '',
      safety_requirements: task.safetyRequirements || [],
      required_skills: task.requiredSkills || [],
      required_tools: task.requiredTools || [],
      attachment_ids: attachmentIds, // Send file IDs for backend association
      completion_notes: task.notes || '',
      materials_used: materialsUsed,
    };

    // Only include non-empty enhanced fields to avoid backend validation issues
    if (!payload.work_instructions) delete payload.work_instructions;
    if (payload.safety_requirements.length === 0) delete payload.safety_requirements;
    if (payload.required_skills.length === 0) delete payload.required_skills;
    if (payload.required_tools.length === 0) delete payload.required_tools;
    if (!payload.completion_notes) delete payload.completion_notes;
    if (payload.materials_used.length === 0) delete payload.materials_used;

    return payload;
  }

  // Transform backend Employee to frontend EmployeeProps
  private transformApiEmployeeToEmployeeProps(employee: any): EmployeeProps {
    return {
      id: employee.id,
      name: employee.name,
      username: employee.username,
      email: employee.email,
      phone: employee.phone,
      role: employee.role as EmployeeRole,
      position: employee.position || 'Employee',
      department: employee.department || 'General',
      skills: employee.skills || [],
      certifications: employee.certifications || [],
      specializations: employee.specializations || [],
      activeTasks: employee.active_tasks || 0,
      completedTasks: employee.completed_tasks || 0,
      efficiency: employee.efficiency_rating || 85,
      isActive: employee.is_active !== false,
      avatar: `https://i.pravatar.cc/150?u=${employee.username}`,
      hireDate: employee.hire_date ? new Date(employee.hire_date) : undefined
    };
  }

  // Transform frontend EmployeeProps to backend Employee
  private transformEmployeePropsToApi(employee: Partial<EmployeeProps>): any {
    const payload: any = {
      name: employee.name,
      username: employee.username,
      role: employee.role,
      position: employee.position,
    };

    if (employee.email) payload.email = employee.email;
    if (employee.phone) payload.phone = employee.phone;
    if (employee.department) payload.department = employee.department;
    if (employee.skills) payload.skills = employee.skills;
    if (employee.certifications) payload.certifications = employee.certifications;
    if (employee.hireDate) payload.hire_date = employee.hireDate.toISOString().split('T')[0];

    return payload;
  }

  // Transform backend QRCodeResponse to frontend QRCodeData
  private transformQRCodeResponseToData(response: QRCodeResponse): QRCodeData {
    return {
      id: response.id,
      machineId: response.equipment_id,
      qrCodeUrl: response.qr_code_url,
      qrCodeContent: response.qr_code_content,
      createdAt: response.created_at,
      downloadUrl: response.download_url,
    };
  }

  // ========================================
  // WORK ORDER MANAGEMENT ENDPOINTS
  // ========================================

  // Create a new work order
  async createWorkOrder(workOrder: Partial<WorkOrder>): Promise<WorkOrder> {
    try {
      const payload = this.transformWorkOrderToApi(workOrder);
      const data = await this.request<any>('/work-orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return this.transformApiToWorkOrder(data);
    } catch (error) {
      throw new Error(`Failed to create work order: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get all work orders with optional filtering
  async getWorkOrders(filters?: {
    status?: WorkOrderStatus;
    technicianId?: string;
    priority?: Priority;
    startDate?: Date;
    endDate?: Date;
  }): Promise<WorkOrder[]> {
    try {
      const params = new URLSearchParams();
      if (filters?.status) params.append('status', filters.status);
      if (filters?.technicianId) params.append('technician_id', filters.technicianId);
      if (filters?.priority) params.append('priority', filters.priority);
      if (filters?.startDate) params.append('start_date', filters.startDate.toISOString());
      if (filters?.endDate) params.append('end_date', filters.endDate.toISOString());

      const endpoint = `/work-orders${params.toString() ? `?${params.toString()}` : ''}`;
      const data = await this.request<any[]>(endpoint);
      return data.map(this.transformApiToWorkOrder);
    } catch (error) {
      throw new Error(`Failed to get work orders: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get a specific work order by ID
  async getWorkOrderById(id: string): Promise<WorkOrder> {
    try {
      const data = await this.request<any>(`/work-orders/${id}`);
      return this.transformApiToWorkOrder(data);
    } catch (error) {
      throw new Error(`Failed to get work order: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Update work order with status transitions
  async updateWorkOrder(id: string, updates: Partial<WorkOrder>): Promise<WorkOrder> {
    try {
      const payload = this.transformWorkOrderToApi(updates);
      const data = await this.request<any>(`/work-orders/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      return this.transformApiToWorkOrder(data);
    } catch (error) {
      throw new Error(`Failed to update work order: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Delete a work order
  async deleteWorkOrder(id: string): Promise<void> {
    try {
      await this.request<void>(`/work-orders/${id}`, {
        method: 'DELETE',
      });
    } catch (error) {
      throw new Error(`Failed to delete work order: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // ========================================
  // TIME TRACKING ENDPOINTS
  // ========================================

  // Start a new time tracking session
  async startTimeSession(workOrderId: string): Promise<TimeSession> {
    try {
      const data = await this.request<any>(`/work-orders/${workOrderId}/time-sessions`, {
        method: 'POST',
        body: JSON.stringify({ action: 'start' }),
      });
      return this.transformApiToTimeSession(data);
    } catch (error) {
      throw new Error(`Failed to start time session: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Pause an active time tracking session
  async pauseTimeSession(workOrderId: string, sessionId: string, reason?: string): Promise<TimeSession> {
    try {
      const data = await this.request<any>(`/work-orders/${workOrderId}/time-sessions/${sessionId}`, {
        method: 'PUT',
        body: JSON.stringify({ 
          action: 'pause',
          pause_reason: reason 
        }),
      });
      return this.transformApiToTimeSession(data);
    } catch (error) {
      throw new Error(`Failed to pause time session: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Resume a paused time tracking session
  async resumeTimeSession(workOrderId: string, sessionId: string): Promise<TimeSession> {
    try {
      const data = await this.request<any>(`/work-orders/${workOrderId}/time-sessions/${sessionId}`, {
        method: 'PUT',
        body: JSON.stringify({ action: 'resume' }),
      });
      return this.transformApiToTimeSession(data);
    } catch (error) {
      throw new Error(`Failed to resume time session: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // End a time tracking session
  async endTimeSession(workOrderId: string, sessionId: string): Promise<TimeSession> {
    try {
      const data = await this.request<any>(`/work-orders/${workOrderId}/time-sessions/${sessionId}`, {
        method: 'PUT',
        body: JSON.stringify({ action: 'end' }),
      });
      return this.transformApiToTimeSession(data);
    } catch (error) {
      throw new Error(`Failed to end time session: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get time tracking history for a work order
  async getTimeTracking(workOrderId: string): Promise<TimeSession[]> {
    try {
      const data = await this.request<any[]>(`/work-orders/${workOrderId}/time-tracking`);
      return data.map(this.transformApiToTimeSession);
    } catch (error) {
      throw new Error(`Failed to get time tracking: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // ========================================
  // MATERIAL CONSUMPTION ENDPOINTS
  // ========================================

  // Record material consumption with extended info
  async consumeMaterialInWorkOrder(workOrderId: string, consumption: Omit<MaterialConsumption, 'id' | 'consumedAt' | 'consumedBy'>): Promise<MaterialConsumption> {
    try {
      const payload = this.transformMaterialConsumptionToApi(consumption);
      const data = await this.request<any>(`/work-orders/${workOrderId}/material-consumption`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return this.transformApiToMaterialConsumption(data);
    } catch (error) {
      throw new Error(`Failed to consume material: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get material consumption for a work order
  async getMaterialConsumption(workOrderId: string): Promise<MaterialConsumption[]> {
    try {
      const data = await this.request<any[]>(`/work-orders/${workOrderId}/materials`);
      return data.map(this.transformApiToMaterialConsumption);
    } catch (error) {
      throw new Error(`Failed to get material consumption: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Update material consumption record
  async updateMaterialConsumption(workOrderId: string, consumptionId: string, updates: Partial<MaterialConsumption>): Promise<MaterialConsumption> {
    try {
      const payload = this.transformMaterialConsumptionToApi(updates);
      const data = await this.request<any>(`/work-orders/${workOrderId}/material-consumption/${consumptionId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      return this.transformApiToMaterialConsumption(data);
    } catch (error) {
      throw new Error(`Failed to update material consumption: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Return unused materials (negative consumption)
  async returnMaterialToInventory(workOrderId: string, materialId: string, quantity: number, warehouseId: string, notes?: string): Promise<MaterialConsumption> {
    try {
      const payload = {
        material_id: materialId,
        quantity_returned: quantity,
        warehouse_id: warehouseId,
        notes: notes
      };
      const data = await this.request<any>(`/work-orders/${workOrderId}/material-return`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return this.transformApiToMaterialConsumption(data);
    } catch (error) {
      throw new Error(`Failed to return material: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Update inventory levels after material consumption
  async updateInventoryAfterConsumption(consumptions: MaterialConsumption[]): Promise<void> {
    try {
      const payload = {
        consumptions: consumptions.map(this.transformMaterialConsumptionToApi)
      };
      await this.request<void>('/inventory/consume', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    } catch (error) {
      throw new Error(`Failed to update inventory: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // ========================================
  // DIGITAL SIGNATURE ENDPOINTS
  // ========================================

  // Capture a digital signature
  async captureSignature(workOrderId: string, signatureData: SignatureData): Promise<DigitalSignature> {
    try {
      const payload = this.transformSignatureDataToApi(signatureData);
      const data = await this.request<any>(`/work-orders/${workOrderId}/signatures`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return this.transformApiToDigitalSignature(data);
    } catch (error) {
      throw new Error(`Failed to capture signature: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get signatures for a work order
  async getSignatures(workOrderId: string): Promise<DigitalSignature[]> {
    try {
      const data = await this.request<any[]>(`/work-orders/${workOrderId}/signatures`);
      return data.map(this.transformApiToDigitalSignature);
    } catch (error) {
      throw new Error(`Failed to get signatures: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Verify a digital signature
  async verifySignature(signatureId: string): Promise<{ isValid: boolean; verificationDetails: any }> {
    try {
      const data = await this.request<any>(`/signatures/${signatureId}/verify`, {
        method: 'PUT',
      });
      return {
        isValid: data.is_valid || data.isValid,
        verificationDetails: data.verification_details || data.verificationDetails || {}
      };
    } catch (error) {
      throw new Error(`Failed to verify signature: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Delete a signature (if allowed)
  async deleteSignature(workOrderId: string, signatureId: string): Promise<void> {
    try {
      await this.request<void>(`/work-orders/${workOrderId}/signatures/${signatureId}`, {
        method: 'DELETE',
      });
    } catch (error) {
      throw new Error(`Failed to delete signature: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // ========================================
  // WORK ORDER NOTES ENDPOINTS
  // ========================================

  // Add a note to a work order
  async addWorkOrderNote(workOrderId: string, note: Omit<WorkNote, 'id' | 'createdAt' | 'createdBy'>): Promise<WorkNote> {
    try {
      const payload = this.transformWorkNoteToApi(note);
      const data = await this.request<any>(`/work-orders/${workOrderId}/notes`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return this.transformApiToWorkNote(data);
    } catch (error) {
      throw new Error(`Failed to add work order note: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get notes for a work order
  async getWorkOrderNotes(workOrderId: string): Promise<WorkNote[]> {
    try {
      const data = await this.request<any[]>(`/work-orders/${workOrderId}/notes`);
      return data.map(this.transformApiToWorkNote);
    } catch (error) {
      throw new Error(`Failed to get work order notes: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Update a work order note
  async updateWorkOrderNote(workOrderId: string, noteId: string, updates: Partial<WorkNote>): Promise<WorkNote> {
    try {
      const payload = this.transformWorkNoteToApi(updates);
      const data = await this.request<any>(`/work-orders/${workOrderId}/notes/${noteId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      return this.transformApiToWorkNote(data);
    } catch (error) {
      throw new Error(`Failed to update work order note: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Delete a work order note
  async deleteWorkOrderNote(workOrderId: string, noteId: string): Promise<void> {
    try {
      await this.request<void>(`/work-orders/${workOrderId}/notes/${noteId}`, {
        method: 'DELETE',
      });
    } catch (error) {
      throw new Error(`Failed to delete work order note: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // ========================================
  // WORK ORDER TRANSFORMATION METHODS
  // ========================================

  // Transform WorkOrder to API format
  private transformWorkOrderToApi(workOrder: Partial<WorkOrder>): any {
    return {
      id: workOrder.id,
      task_id: workOrder.taskId,
      technician_id: workOrder.technicianId,
      assigned_by: workOrder.assignedBy,
      assigned_at: workOrder.assignedAt?.toISOString(),
      due_date: workOrder.dueDate?.toISOString(),
      priority: workOrder.priority,
      status: workOrder.status,
      title: workOrder.title,
      description: workOrder.description,
      instructions: workOrder.instructions,
      equipment: workOrder.equipment,
      location: workOrder.location,
      estimated_duration: workOrder.estimatedDuration,
      actual_duration: workOrder.actualDuration,
      completed_at: workOrder.completedAt?.toISOString(),
      efficiency: workOrder.efficiency,
      quality_rating: workOrder.qualityRating,
      customer_satisfaction: workOrder.customerSatisfaction,
    };
  }

  // Transform API response to WorkOrder
  private transformApiToWorkOrder(data: any): WorkOrder {
    return {
      id: data.id,
      taskId: data.task_id || data.taskId,
      technicianId: data.technician_id || data.technicianId,
      assignedBy: data.assigned_by || data.assignedBy,
      assignedAt: new Date(data.assigned_at || data.assignedAt),
      dueDate: new Date(data.due_date || data.dueDate),
      priority: data.priority as Priority,
      status: data.status as WorkOrderStatus,
      title: data.title,
      description: data.description,
      instructions: data.instructions,
      equipment: data.equipment,
      location: data.location,
      estimatedDuration: data.estimated_duration || data.estimatedDuration || 0,
      timeTracking: data.time_tracking ? data.time_tracking.map(this.transformApiToTimeSession) : [],
      materialConsumption: data.material_consumption ? data.material_consumption.map(this.transformApiToMaterialConsumption) : [],
      notes: data.notes ? data.notes.map(this.transformApiToWorkNote) : [],
      attachments: data.attachments ? data.attachments.map(this.transformApiToFileAttachment) : [],
      actualDuration: data.actual_duration || data.actualDuration,
      completedAt: data.completed_at ? new Date(data.completed_at) : undefined,
      signatures: data.signatures ? data.signatures.map(this.transformApiToDigitalSignature) : [],
      efficiency: data.efficiency,
      qualityRating: data.quality_rating || data.qualityRating,
      customerSatisfaction: data.customer_satisfaction || data.customerSatisfaction,
    };
  }



  // Transform API response to TimeSession
  private transformApiToTimeSession(data: any): TimeSession {
    return {
      id: data.id,
      workOrderId: data.work_order_id || data.workOrderId,
      technicianId: data.technician_id || data.technicianId,
      startTime: new Date(data.start_time || data.startTime),
      endTime: data.end_time ? new Date(data.end_time) : undefined,
      pausedTime: data.paused_time || data.pausedTime || 0,
      pauseReason: data.pause_reason || data.pauseReason,
      totalDuration: data.total_duration || data.totalDuration || 0,
      isActive: data.is_active !== undefined ? data.is_active : data.isActive || false,
    };
  }

  // Transform MaterialConsumption to API format
  private transformMaterialConsumptionToApi(consumption: Partial<MaterialConsumption>): any {
    return {
      id: consumption.id,
      work_order_id: consumption.workOrderId,
      material_id: consumption.materialId,
      material_name: consumption.materialName,
      quantity_used: consumption.quantityUsed,
      unit: consumption.unit,
      warehouse_id: consumption.warehouseId,
      warehouse_name: consumption.warehouseName,
      consumed_at: consumption.consumedAt?.toISOString(),
      consumed_by: consumption.consumedBy,
      cost: consumption.cost,
      notes: consumption.notes,
    };
  }

  // Transform API response to MaterialConsumption
  private transformApiToMaterialConsumption(data: any): MaterialConsumption {
    return {
      id: data.id,
      workOrderId: data.work_order_id || data.workOrderId,
      materialId: data.material_id || data.materialId,
      materialName: data.material_name || data.materialName,
      quantityUsed: data.quantity_used || data.quantityUsed || 0,
      unit: data.unit || 'units',
      warehouseId: data.warehouse_id || data.warehouseId,
      warehouseName: data.warehouse_name || data.warehouseName,
      consumedAt: new Date(data.consumed_at || data.consumedAt),
      consumedBy: data.consumed_by || data.consumedBy,
      cost: data.cost,
      notes: data.notes,
    };
  }

  // Transform SignatureData to API format
  private transformSignatureDataToApi(signatureData: SignatureData): any {
    return {
      signature_image: signatureData.signatureImage,
      signer_name: signatureData.signerName,
      signature_type: signatureData.signatureType,
    };
  }

  // Transform API response to DigitalSignature
  private transformApiToDigitalSignature(data: any): DigitalSignature {
    return {
      id: data.id,
      workOrderId: data.work_order_id || data.workOrderId,
      signatureType: data.signature_type || data.signatureType as SignatureType,
      signerName: data.signer_name || data.signerName,
      signerId: data.signer_id || data.signerId,
      signatureData: data.signature_data || data.signatureData,
      timestamp: new Date(data.timestamp),
      ipAddress: data.ip_address || data.ipAddress,
      deviceInfo: data.device_info || data.deviceInfo,
    };
  }

  // Transform WorkNote to API format
  private transformWorkNoteToApi(note: Partial<WorkNote>): any {
    return {
      id: note.id,
      work_order_id: note.workOrderId,
      content: note.content,
      created_at: note.createdAt?.toISOString(),
      created_by: note.createdBy,
      type: note.type,
      attachments: note.attachments?.map(this.transformFileAttachmentToApi),
    };
  }

  // Transform API response to WorkNote
  private transformApiToWorkNote(data: any): WorkNote {
    return {
      id: data.id,
      workOrderId: data.work_order_id || data.workOrderId,
      content: data.content,
      createdAt: new Date(data.created_at || data.createdAt),
      createdBy: data.created_by || data.createdBy,
      type: data.type as WorkNoteType,
      attachments: data.attachments ? data.attachments.map(this.transformApiToFileAttachment) : [],
    };
  }

  // Transform FileAttachment to API format
  private transformFileAttachmentToApi(attachment: FileAttachment): any {
    return {
      id: attachment.id,
      name: attachment.name,
      size: attachment.size,
      type: attachment.type,
      url: attachment.url,
      uploaded_at: attachment.uploadedAt?.toISOString(),
      uploaded_by: attachment.uploadedBy,
    };
  }

  // Transform API response to FileAttachment
  private transformApiToFileAttachment(data: any): FileAttachment {
    return {
      id: data.id,
      name: data.name || data.filename || data.original_name,
      size: data.size,
      type: data.type || data.mime_type,
      url: data.url || data.upload_path,
      uploadedAt: data.uploaded_at ? new Date(data.uploaded_at) : undefined,
      uploadedBy: data.uploaded_by || data.uploadedBy,
    };
  }
}

// Create and export API client instance
export const gmaoApi = new GMAOApiClient();

// Export types for use in components
export type { GMAOApiClient };

// Health check function for easy access
export const checkApiHealth = () => gmaoApi.healthCheck();

// File attachment utility functions
export const uploadFile = (file: File, onProgress?: (progress: { loaded: number; total: number; percentage: number }) => void) => 
  gmaoApi.uploadTemporaryFile(file, onProgress);

export const uploadMultipleFiles = (
  files: File[], 
  onProgress?: (fileId: string, progress: { loaded: number; total: number; percentage: number }) => void,
  onFileComplete?: (fileAttachment: FileAttachment) => void
) => gmaoApi.uploadMultipleFiles(files, onProgress, onFileComplete);

export const downloadFile = (fileId: string) => gmaoApi.downloadFile(fileId);

export const deleteFile = (fileId: string) => gmaoApi.deleteFile(fileId);

export const validateFile = (file: File, maxSize?: number, allowedTypes?: string[]) => 
  gmaoApi.validateFile(file, maxSize, allowedTypes);

export const uploadFileWithRetry = (
  file: File,
  maxRetries?: number,
  onProgress?: (progress: { loaded: number; total: number; percentage: number }) => void,
  onRetry?: (attempt: number, error: Error) => void
) => gmaoApi.uploadFileWithRetry(file, maxRetries, onProgress, onRetry);

export const getDefaultAllowedFileTypes = () => gmaoApi.getDefaultAllowedFileTypes();

export const formatFileSize = (bytes: number) => gmaoApi.formatFileSize(bytes);

export const isImageFile = (file: File) => gmaoApi.isImageFile(file);

export const generateFilePreview = (file: File) => gmaoApi.generateFilePreview(file);

// Enhanced task operation utility functions
export const createTaskWithEnhancedData = (task: Partial<TaskProps>) => gmaoApi.createTask(task);

export const updateTaskWithEnhancedData = (id: string, task: Partial<TaskProps>) => gmaoApi.updateTask(id, task);

export const getTaskWithEnhancedData = (id: string) => gmaoApi.getTaskWithEnhancedData(id);

export const validateTaskForOperation = (task: Partial<TaskProps>, operation: 'CREATE' | 'UPDATE') => 
  gmaoApi.validateTaskForOperation(task, operation);

export const createTasksBatch = (tasks: Partial<TaskProps>[]) => gmaoApi.createTasksBatch(tasks);

export const getTaskMaterials = (taskId: string) => gmaoApi.getTaskMaterials(taskId);

export const updateTaskMaterials = (taskId: string, materials: MaterialUsage[]) => 
  gmaoApi.updateTaskMaterials(taskId, materials);

// Work Order Management exports
export const createWorkOrder = (workOrder: Partial<WorkOrder>) => gmaoApi.createWorkOrder(workOrder);
export const getWorkOrders = (filters?: {
  status?: WorkOrderStatus;
  technicianId?: string;
  priority?: Priority;
  startDate?: Date;
  endDate?: Date;
}) => gmaoApi.getWorkOrders(filters);
export const getWorkOrderById = (id: string) => gmaoApi.getWorkOrderById(id);
export const updateWorkOrder = (id: string, updates: Partial<WorkOrder>) => gmaoApi.updateWorkOrder(id, updates);
export const deleteWorkOrder = (id: string) => gmaoApi.deleteWorkOrder(id);

// Time Tracking exports
export const startTimeSession = (workOrderId: string) => gmaoApi.startTimeSession(workOrderId);
export const pauseTimeSession = (workOrderId: string, sessionId: string, reason?: string) => 
  gmaoApi.pauseTimeSession(workOrderId, sessionId, reason);
export const resumeTimeSession = (workOrderId: string, sessionId: string) => 
  gmaoApi.resumeTimeSession(workOrderId, sessionId);
export const endTimeSession = (workOrderId: string, sessionId: string) => 
  gmaoApi.endTimeSession(workOrderId, sessionId);
export const getTimeTracking = (workOrderId: string) => gmaoApi.getTimeTracking(workOrderId);

// Material Consumption exports
export const consumeMaterial = (workOrderId: string, consumption: Omit<MaterialConsumption, 'id' | 'consumedAt' | 'consumedBy'>) => 
  gmaoApi.consumeMaterialInWorkOrder(workOrderId, consumption);
export const getMaterialConsumption = (workOrderId: string) => gmaoApi.getMaterialConsumption(workOrderId);
export const updateMaterialConsumption = (workOrderId: string, consumptionId: string, updates: Partial<MaterialConsumption>) => 
  gmaoApi.updateMaterialConsumption(workOrderId, consumptionId, updates);
export const returnMaterial = (workOrderId: string, materialId: string, quantity: number, warehouseId: string, notes?: string) => 
  gmaoApi.returnMaterialToInventory(workOrderId, materialId, quantity, warehouseId, notes);
export const updateInventoryAfterConsumption = (consumptions: MaterialConsumption[]) => 
  gmaoApi.updateInventoryAfterConsumption(consumptions);

// Digital Signature exports
export const captureSignature = (workOrderId: string, signatureData: SignatureData) => 
  gmaoApi.captureSignature(workOrderId, signatureData);
export const getSignatures = (workOrderId: string) => gmaoApi.getSignatures(workOrderId);
export const verifySignature = (signatureId: string) => gmaoApi.verifySignature(signatureId);
export const deleteSignature = (workOrderId: string, signatureId: string) => 
  gmaoApi.deleteSignature(workOrderId, signatureId);

// Work Order Notes exports
export const addWorkOrderNote = (workOrderId: string, note: Omit<WorkNote, 'id' | 'createdAt' | 'createdBy'>) => 
  gmaoApi.addWorkOrderNote(workOrderId, note);
export const getWorkOrderNotes = (workOrderId: string) => gmaoApi.getWorkOrderNotes(workOrderId);
export const updateWorkOrderNote = (workOrderId: string, noteId: string, updates: Partial<WorkNote>) => 
  gmaoApi.updateWorkOrderNote(workOrderId, noteId, updates);
export const deleteWorkOrderNote = (workOrderId: string, noteId: string) => 
  gmaoApi.deleteWorkOrderNote(workOrderId, noteId);

// Maintenance Scheduling exports
export const scheduleMaintenanceForEquipment = (equipmentId: string, config: any) => 
  gmaoApi.scheduleMaintenanceForEquipment(equipmentId, config);
export const getEquipmentMaintenanceSchedule = (equipmentId: string) => 
  gmaoApi.getEquipmentMaintenanceSchedule(equipmentId);
export const updateMaintenanceSchedule = (equipmentId: string, scheduleId: string, updates: any) => 
  gmaoApi.updateMaintenanceSchedule(equipmentId, scheduleId, updates);
export const deleteMaintenanceSchedule = (equipmentId: string, scheduleId: string) => 
  gmaoApi.deleteMaintenanceSchedule(equipmentId, scheduleId);
export const getMaintenanceHistory = (equipmentId: string) => 
  gmaoApi.getMaintenanceHistory(equipmentId);
export const addMaintenanceRecord = (equipmentId: string, record: any) => 
  gmaoApi.addMaintenanceRecord(equipmentId, record);
export const updateMaintenanceRecord = (equipmentId: string, recordId: string, updates: any) => 
  gmaoApi.updateMaintenanceRecord(equipmentId, recordId, updates);
export const getOverdueMaintenanceEquipment = () => 
  gmaoApi.getOverdueMaintenanceEquipment();
export const generateMaintenanceTask = (equipmentId: string, config: any) => 
  gmaoApi.generateMaintenanceTask(equipmentId, config);
export const completeMaintenanceTask = (taskId: string, completionData: any) => 
  gmaoApi.completeMaintenanceTask(taskId, completionData);
export const getMaintenanceAlerts = () => 
  gmaoApi.getMaintenanceAlerts();
export const acknowledgeMaintenanceAlert = (alertId: string) => 
  gmaoApi.acknowledgeMaintenanceAlert(alertId);
export const getMaintenanceMetrics = (equipmentId?: string, startDate?: string, endDate?: string) => 
  gmaoApi.getMaintenanceMetrics(equipmentId, startDate, endDate);

// Legacy functions for backward compatibility
export const getAllEquipements = () => gmaoApi.getLegacyEquipement();
export const getEquipementByGuid = (guid: string) => gmaoApi.getLegacyEquipementByGuid(guid);
export const submitDI = async (formData: any) => {
  // This would need to be implemented as a new endpoint
  // For now, return a mock response
  return {
    success: true,
    id: `DI-${Date.now()}`,
    message: "Demande d'intervention créée avec succès",
    data: {
      ...formData,
      status: "En attente",
      created_at: new Date().toISOString(),
      priority: formData.anomalie_selectionnee?.includes("urgent") ? "Haute" : "Normale"
    }
  };
};
