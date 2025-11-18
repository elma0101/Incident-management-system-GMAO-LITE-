// Test for useEquipmentWithCache hook
// Verifies caching, search, and error handling functionality

import { renderHook, act } from '@testing-library/react';
import { useEquipmentWithCache } from '../useEquipmentWithCache';
import { gmaoApi } from '../../api/gmaoApi';
import { MachineProps } from '../../types';

// Mock the gmaoApi
jest.mock('../../api/gmaoApi');
const mockedGmaoApi = gmaoApi as jest.Mocked<typeof gmaoApi>;

// Mock equipment data
const mockEquipment: MachineProps[] = [
  {
    id: '1',
    name: 'Test Machine 1',
    code: 'TM001',
    location: 'Factory A',
    status: 'operational',
    type: 'Conveyor',
    manufacturer: 'Test Manufacturer',
    model: 'Model A',
    lastMaintenance: new Date('2024-01-01'),
    nextMaintenance: new Date('2024-06-01'),
    efficiency: 95,
    alerts: []
  },
  {
    id: '2',
    name: 'Test Machine 2',
    code: 'TM002',
    location: 'Factory B',
    status: 'maintenance',
    type: 'Press',
    manufacturer: 'Test Manufacturer',
    model: 'Model B',
    lastMaintenance: new Date('2024-02-01'),
    nextMaintenance: new Date('2024-07-01'),
    efficiency: 87,
    alerts: ['Low oil pressure']
  }
];

describe('useEquipmentWithCache', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Clear cache before each test
    const { clearCache } = renderHook(() => useEquipmentWithCache()).result.current;
    act(() => {
      clearCache();
    });
  });

  test('should load equipment data successfully', async () => {
    mockedGmaoApi.getEquipment.mockResolvedValue(mockEquipment);

    const { result } = renderHook(() => useEquipmentWithCache());

    // Initially loading
    expect(result.current.loading).toBe(true);
    expect(result.current.data).toEqual([]);

    // Wait for data to load
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 400)); // Wait for debounce
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toEqual(mockEquipment);
    expect(result.current.error).toBeNull();
    expect(mockedGmaoApi.getEquipment).toHaveBeenCalledWith(undefined);
  });

  test('should handle search functionality', async () => {
    const searchResults = [mockEquipment[0]]; // Only first machine
    mockedGmaoApi.getEquipment.mockResolvedValue(searchResults);

    const { result } = renderHook(() => useEquipmentWithCache());

    // Set search term
    act(() => {
      result.current.setSearchTerm('TM001');
    });

    expect(result.current.searchTerm).toBe('TM001');

    // Wait for debounced search
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 400));
    });

    expect(mockedGmaoApi.getEquipment).toHaveBeenCalledWith('TM001');
    expect(result.current.data).toEqual(searchResults);
  });

  test('should cache data and use cache on subsequent requests', async () => {
    mockedGmaoApi.getEquipment.mockResolvedValue(mockEquipment);

    // First render
    const { result: result1 } = renderHook(() => useEquipmentWithCache());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 400));
    });

    expect(mockedGmaoApi.getEquipment).toHaveBeenCalledTimes(1);
    expect(result1.current.isFromCache).toBe(false);

    // Second render with same search term should use cache
    const { result: result2 } = renderHook(() => useEquipmentWithCache());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    // Should not make another API call
    expect(mockedGmaoApi.getEquipment).toHaveBeenCalledTimes(1);
    expect(result2.current.isFromCache).toBe(true);
    expect(result2.current.data).toEqual(mockEquipment);
  });

  test('should handle API errors with fallback to cache', async () => {
    // First successful call to populate cache
    mockedGmaoApi.getEquipment.mockResolvedValueOnce(mockEquipment);

    const { result } = renderHook(() => useEquipmentWithCache());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 400));
    });

    expect(result.current.data).toEqual(mockEquipment);
    expect(result.current.error).toBeNull();

    // Now make API fail
    mockedGmaoApi.getEquipment.mockRejectedValue(new Error('Network error'));

    // Trigger refetch
    await act(async () => {
      await result.current.refetch();
    });

    // Should show error but still have cached data
    expect(result.current.error).toBe('Network error');
    expect(result.current.data).toEqual(mockEquipment); // Fallback to cache
    expect(result.current.isFromCache).toBe(true);
  });

  test('should handle manual refetch', async () => {
    mockedGmaoApi.getEquipment.mockResolvedValue(mockEquipment);

    const { result } = renderHook(() => useEquipmentWithCache());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 400));
    });

    expect(mockedGmaoApi.getEquipment).toHaveBeenCalledTimes(1);

    // Manual refetch should bypass cache
    await act(async () => {
      await result.current.refetch();
    });

    expect(mockedGmaoApi.getEquipment).toHaveBeenCalledTimes(2);
    expect(result.current.isFromCache).toBe(false);
  });

  test('should clear cache when requested', async () => {
    mockedGmaoApi.getEquipment.mockResolvedValue(mockEquipment);

    const { result } = renderHook(() => useEquipmentWithCache());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 400));
    });

    expect(result.current.isFromCache).toBe(false);

    // Clear cache
    act(() => {
      result.current.clearCache();
    });

    expect(result.current.isFromCache).toBe(false);
    expect(result.current.lastUpdated).toBeNull();
  });

  test('should debounce search requests', async () => {
    mockedGmaoApi.getEquipment.mockResolvedValue(mockEquipment);

    const { result } = renderHook(() => useEquipmentWithCache());

    // Rapid search term changes
    act(() => {
      result.current.setSearchTerm('T');
    });
    act(() => {
      result.current.setSearchTerm('TM');
    });
    act(() => {
      result.current.setSearchTerm('TM0');
    });
    act(() => {
      result.current.setSearchTerm('TM001');
    });

    // Wait for debounce
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 400));
    });

    // Should only make one API call with the final search term
    expect(mockedGmaoApi.getEquipment).toHaveBeenCalledTimes(1);
    expect(mockedGmaoApi.getEquipment).toHaveBeenCalledWith('TM001');
  });
});

describe('useEquipmentByIdWithCache', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should load single equipment by ID', async () => {
    const mockSingleEquipment = mockEquipment[0];
    mockedGmaoApi.getEquipmentById.mockResolvedValue(mockSingleEquipment);

    const { useEquipmentByIdWithCache } = require('../useEquipmentWithCache');
    const { result } = renderHook(() => useEquipmentByIdWithCache('1'));

    expect(result.current.loading).toBe(true);

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toEqual(mockSingleEquipment);
    expect(result.current.error).toBeNull();
    expect(mockedGmaoApi.getEquipmentById).toHaveBeenCalledWith('1');
  });

  test('should handle empty equipment ID', async () => {
    const { useEquipmentByIdWithCache } = require('../useEquipmentWithCache');
    const { result } = renderHook(() => useEquipmentByIdWithCache(''));

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toBeNull();
    expect(mockedGmaoApi.getEquipmentById).not.toHaveBeenCalled();
  });
});