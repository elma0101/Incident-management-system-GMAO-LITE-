// React Hooks for GMAO API Integration
// Custom hooks for data fetching, caching, and state management

import { useState, useEffect, useCallback } from 'react';
import { gmaoApi } from '../api/gmaoApi';
import { TaskProps, MachineProps, EmployeeProps, LocationNode } from '../types';

// Generic API hook interface
interface UseApiResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

interface UseApiListResult<T> {
  data: T[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

// Generic API hook
function useApi<T>(
  apiCall: () => Promise<T>,
  dependencies: any[] = []
): UseApiResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await apiCall();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('API call failed:', err);
    } finally {
      setLoading(false);
    }
  }, dependencies);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    data,
    loading,
    error,
    refetch: fetchData,
  };
}

// Generic API list hook
function useApiList<T>(
  apiCall: () => Promise<T[]>,
  dependencies: any[] = []
): UseApiListResult<T> {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await apiCall();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('API call failed:', err);
    } finally {
      setLoading(false);
    }
  }, dependencies);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    data,
    loading,
    error,
    refetch: fetchData,
  };
}

// ========================================
// SPECIFIC HOOKS FOR GMAO ENTITIES
// ========================================

// Health Check Hook
export const useApiHealth = () => {
  return useApi(() => gmaoApi.healthCheck());
};

// Equipment/Machines Hooks
export const useEquipment = () => {
  return useApiList<MachineProps>(() => gmaoApi.getEquipment());
};

export const useEquipmentById = (id: string) => {
  return useApi<MachineProps>(() => gmaoApi.getEquipmentById(id), [id]);
};

// Tasks Hooks
export const useTasks = () => {
  return useApiList<TaskProps>(() => gmaoApi.getTasks());
};

export const useTaskById = (id: string) => {
  return useApi<TaskProps>(() => gmaoApi.getTaskById(id), [id]);
};

// Employees Hooks
export const useEmployees = () => {
  return useApiList<EmployeeProps>(() => gmaoApi.getEmployees());
};

export const useEmployeeById = (id: string) => {
  return useApi<EmployeeProps>(() => gmaoApi.getEmployeeById(id), [id]);
};

// Inventory Hooks
export const useInventory = () => {
  return useApiList<any>(() => gmaoApi.getInventory());
};

// Analytics Hook
export const useAnalytics = (startDate?: string, endDate?: string) => {
  return useApi(() => gmaoApi.getAnalytics(startDate, endDate), [startDate, endDate]);
};

// Legacy Equipment Hook (for backward compatibility)
export const useLegacyEquipement = () => {
  return useApiList<any>(() => gmaoApi.getLegacyEquipement());
};

// Locations
export const useLocationsTree = () => {
  return useApiList<LocationNode>(() => gmaoApi.getLocationsTree());
};

// ========================================
// MUTATION HOOKS (for Create/Update/Delete)
// ========================================

interface UseMutationResult<T, P> {
  mutate: (data: P) => Promise<T>;
  loading: boolean;
  error: string | null;
  success: boolean;
  reset: () => void;
}

function useMutation<T, P>(
  apiCall: (data: P) => Promise<T>,
  onSuccess?: (result: T) => void,
  onError?: (error: Error) => void
): UseMutationResult<T, P> {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const mutate = useCallback(async (data: P): Promise<T> => {
    try {
      setLoading(true);
      setError(null);
      setSuccess(false);
      
      const result = await apiCall(data);
      setSuccess(true);
      onSuccess?.(result);
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      onError?.(err instanceof Error ? err : new Error(errorMessage));
      throw err;
    } finally {
      setLoading(false);
    }
  }, [apiCall, onSuccess, onError]);

  const reset = useCallback(() => {
    setLoading(false);
    setError(null);
    setSuccess(false);
  }, []);

  return {
    mutate,
    loading,
    error,
    success,
    reset,
  };
}

// Equipment Mutations
export const useCreateEquipment = (onSuccess?: (result: MachineProps) => void) => {
  return useMutation<MachineProps, Partial<MachineProps>>(
    (data) => gmaoApi.createEquipment(data),
    onSuccess
  );
};

export const useUpdateEquipment = (onSuccess?: (result: MachineProps) => void) => {
  return useMutation<MachineProps, { id: string; data: Partial<MachineProps> }>(
    ({ id, data }) => gmaoApi.updateEquipment(id, data),
    onSuccess
  );
};

export const useDeleteEquipment = (onSuccess?: () => void) => {
  return useMutation<void, string>(
    (id) => gmaoApi.deleteEquipment(id),
    onSuccess
  );
};

// Task Mutations
export const useCreateTask = (onSuccess?: (result: TaskProps) => void) => {
  return useMutation<TaskProps, Partial<TaskProps>>(
    (data) => gmaoApi.createTask(data),
    onSuccess
  );
};

export const useUpdateTask = (onSuccess?: (result: TaskProps) => void) => {
  return useMutation<TaskProps, { id: string; data: Partial<TaskProps> }>(
    ({ id, data }) => gmaoApi.updateTask(id, data),
    onSuccess
  );
};

export const useDeleteTask = (onSuccess?: () => void) => {
  return useMutation<void, string>(
    (id) => gmaoApi.deleteTask(id),
    onSuccess
  );
};

// Employee Mutations
export const useCreateEmployee = (onSuccess?: (result: EmployeeProps) => void) => {
  return useMutation<EmployeeProps, Partial<EmployeeProps>>(
    (data) => gmaoApi.createEmployee(data),
    onSuccess
  );
};

export const useUpdateEmployee = (onSuccess?: (result: EmployeeProps) => void) => {
  return useMutation<EmployeeProps, { id: string; data: Partial<EmployeeProps> }>(
    ({ id, data }) => gmaoApi.updateEmployee(id, data),
    onSuccess
  );
};

export const useDeleteEmployee = (onSuccess?: () => void) => {
  return useMutation<void, string>(
    (id) => gmaoApi.deleteEmployee(id),
    onSuccess
  );
};

// ========================================
// COMBINED HOOKS FOR COMPLEX OPERATIONS
// ========================================

// Hook that combines multiple API calls
export const useDashboardData = () => {
  const { data: healthData, loading: healthLoading } = useApiHealth();
  const { data: tasks, loading: tasksLoading } = useTasks();
  const { data: equipment, loading: equipmentLoading } = useEquipment();
  const { data: employees, loading: employeesLoading } = useEmployees();
  const { data: analytics, loading: analyticsLoading } = useAnalytics();

  const loading = healthLoading || tasksLoading || equipmentLoading || employeesLoading || analyticsLoading;

  return {
    health: healthData,
    tasks,
    equipment,
    employees,
    analytics,
    loading,
  };
};

// Hook for search and filtering
export const useSearchableData = <T>(
  data: T[],
  searchTerm: string,
  searchFields: (keyof T)[]
) => {
  const [filteredData, setFilteredData] = useState<T[]>(data);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredData(data);
      return;
    }

    const filtered = data.filter(item =>
      searchFields.some(field => {
        const value = item[field];
        return typeof value === 'string' && 
               value.toLowerCase().includes(searchTerm.toLowerCase());
      })
    );

    setFilteredData(filtered);
  }, [data, searchTerm, searchFields]);

  return filteredData;
};
