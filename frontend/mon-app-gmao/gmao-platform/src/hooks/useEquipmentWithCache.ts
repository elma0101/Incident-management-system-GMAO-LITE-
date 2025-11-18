// Enhanced Equipment Hook with Caching and Search
// Provides equipment loading with caching, search, filtering, and error handling

import { useState, useEffect, useCallback, useRef } from 'react';
import { gmaoApi } from '../api/gmaoApi';
import { MachineProps } from '../types';

// Cache configuration
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
const SEARCH_DEBOUNCE_DELAY = 300; // 300ms

// Cache entry interface
interface CacheEntry {
  data: MachineProps[];
  timestamp: number;
  searchTerm?: string;
}

// Hook result interface
interface UseEquipmentWithCacheResult {
  data: MachineProps[];
  loading: boolean;
  error: string | null;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  refetch: () => Promise<void>;
  clearCache: () => void;
  isFromCache: boolean;
  lastUpdated: Date | null;
}

// In-memory cache store
const equipmentCache = new Map<string, CacheEntry>();

// Generate cache key
const getCacheKey = (searchTerm?: string): string => {
  return searchTerm ? `equipment_search_${searchTerm}` : 'equipment_all';
};

// Check if cache entry is valid
const isCacheValid = (entry: CacheEntry): boolean => {
  return Date.now() - entry.timestamp < CACHE_DURATION;
};

// Custom hook for equipment with caching and search
export const useEquipmentWithCache = (
  initialSearchTerm: string = '',
  enableCache: boolean = true
): UseEquipmentWithCacheResult => {
  const [data, setData] = useState<MachineProps[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState(initialSearchTerm);
  const [isFromCache, setIsFromCache] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  
  // Refs for debouncing and cleanup
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Fetch equipment data from API
  const fetchEquipment = useCallback(async (
    search?: string, 
    useCache: boolean = enableCache
  ): Promise<MachineProps[]> => {
    const cacheKey = getCacheKey(search);
    
    // Check cache first if enabled
    if (useCache && equipmentCache.has(cacheKey)) {
      const cachedEntry = equipmentCache.get(cacheKey)!;
      if (isCacheValid(cachedEntry)) {
        setIsFromCache(true);
        setLastUpdated(new Date(cachedEntry.timestamp));
        return cachedEntry.data;
      }
    }

    // Cancel previous request if still pending
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new abort controller for this request
    abortControllerRef.current = new AbortController();

    try {
      setIsFromCache(false);
      const equipmentData = await gmaoApi.getEquipment(search);
      
      // Cache the result if caching is enabled
      if (useCache) {
        equipmentCache.set(cacheKey, {
          data: equipmentData,
          timestamp: Date.now(),
          searchTerm: search
        });
      }
      
      setLastUpdated(new Date());
      return equipmentData;
    } catch (apiError) {
      // If API fails and we have cached data (even expired), use it as fallback
      if (useCache && equipmentCache.has(cacheKey)) {
        const cachedEntry = equipmentCache.get(cacheKey)!;
        console.warn('API failed, using cached data as fallback:', apiError);
        setIsFromCache(true);
        setLastUpdated(new Date(cachedEntry.timestamp));
        return cachedEntry.data;
      }
      throw apiError;
    }
  }, [enableCache]);

  // Debounced search function
  const debouncedFetch = useCallback((searchValue: string) => {
    // Clear existing timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Set new timeout for debounced search
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        setLoading(true);
        setError(null);
        
        const equipmentData = await fetchEquipment(searchValue.trim() || undefined);
        setData(equipmentData);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to load equipment';
        setError(errorMessage);
        console.error('Equipment fetch failed:', err);
        
        // If we have any cached data, show it with error
        const fallbackCacheKey = getCacheKey();
        if (equipmentCache.has(fallbackCacheKey)) {
          const fallbackEntry = equipmentCache.get(fallbackCacheKey)!;
          setData(fallbackEntry.data);
          setIsFromCache(true);
          setLastUpdated(new Date(fallbackEntry.timestamp));
        } else {
          setData([]);
        }
      } finally {
        setLoading(false);
      }
    }, SEARCH_DEBOUNCE_DELAY);
  }, [fetchEquipment]);

  // Effect to handle search term changes
  useEffect(() => {
    debouncedFetch(searchTerm);
    
    // Cleanup timeout on unmount or search term change
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchTerm, debouncedFetch]);

  // Cleanup abort controller on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Manual refetch function
  const refetch = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const equipmentData = await fetchEquipment(searchTerm.trim() || undefined, false); // Force fresh data
      setData(equipmentData);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reload equipment';
      setError(errorMessage);
      console.error('Equipment refetch failed:', err);
    } finally {
      setLoading(false);
    }
  }, [fetchEquipment, searchTerm]);

  // Clear cache function
  const clearCache = useCallback(() => {
    equipmentCache.clear();
    setIsFromCache(false);
    setLastUpdated(null);
  }, []);

  // Update search term function
  const updateSearchTerm = useCallback((term: string) => {
    setSearchTerm(term);
  }, []);

  return {
    data,
    loading,
    error,
    searchTerm,
    setSearchTerm: updateSearchTerm,
    refetch,
    clearCache,
    isFromCache,
    lastUpdated
  };
};

// Hook for getting a single equipment by ID with caching
export const useEquipmentByIdWithCache = (
  equipmentId: string,
  enableCache: boolean = true
): {
  data: MachineProps | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  isFromCache: boolean;
} => {
  const [data, setData] = useState<MachineProps | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFromCache, setIsFromCache] = useState(false);

  const fetchEquipmentById = useCallback(async (useCache: boolean = enableCache) => {
    if (!equipmentId) {
      setData(null);
      setLoading(false);
      return;
    }

    const cacheKey = `equipment_${equipmentId}`;
    
    // Check cache first if enabled
    if (useCache && equipmentCache.has(cacheKey)) {
      const cachedEntry = equipmentCache.get(cacheKey)!;
      if (isCacheValid(cachedEntry) && cachedEntry.data.length > 0) {
        setIsFromCache(true);
        setData(cachedEntry.data[0]); // Single equipment stored as array
        setLoading(false);
        return;
      }
    }

    try {
      setLoading(true);
      setError(null);
      setIsFromCache(false);
      
      const equipment = await gmaoApi.getEquipmentById(equipmentId);
      
      // Cache the result if caching is enabled
      if (useCache) {
        equipmentCache.set(cacheKey, {
          data: [equipment], // Store as array for consistency
          timestamp: Date.now()
        });
      }
      
      setData(equipment);
    } catch (err) {
      // If API fails and we have cached data, use it as fallback
      if (useCache && equipmentCache.has(cacheKey)) {
        const cachedEntry = equipmentCache.get(cacheKey)!;
        console.warn('Equipment by ID API failed, using cached data as fallback:', err);
        setIsFromCache(true);
        setData(cachedEntry.data[0]);
      } else {
        const errorMessage = err instanceof Error ? err.message : 'Failed to load equipment';
        setError(errorMessage);
        setData(null);
      }
    } finally {
      setLoading(false);
    }
  }, [equipmentId, enableCache]);

  useEffect(() => {
    fetchEquipmentById();
  }, [fetchEquipmentById]);

  const refetch = useCallback(async () => {
    await fetchEquipmentById(false); // Force fresh data
  }, [fetchEquipmentById]);

  return {
    data,
    loading,
    error,
    refetch,
    isFromCache
  };
};

// Utility function to preload equipment data
export const preloadEquipmentCache = async (searchTerms: string[] = ['']): Promise<void> => {
  try {
    const promises = searchTerms.map(async (term) => {
      const cacheKey = getCacheKey(term || undefined);
      if (!equipmentCache.has(cacheKey) || !isCacheValid(equipmentCache.get(cacheKey)!)) {
        const data = await gmaoApi.getEquipment(term || undefined);
        equipmentCache.set(cacheKey, {
          data,
          timestamp: Date.now(),
          searchTerm: term
        });
      }
    });
    
    await Promise.all(promises);
  } catch (error) {
    console.warn('Failed to preload equipment cache:', error);
  }
};

// Utility function to get cache statistics
export const getEquipmentCacheStats = () => {
  const entries = Array.from(equipmentCache.entries());
  const validEntries = entries.filter(([_, entry]) => isCacheValid(entry));
  const expiredEntries = entries.filter(([_, entry]) => !isCacheValid(entry));
  
  return {
    totalEntries: entries.length,
    validEntries: validEntries.length,
    expiredEntries: expiredEntries.length,
    cacheKeys: entries.map(([key]) => key),
    lastUpdated: entries.length > 0 
      ? new Date(Math.max(...entries.map(([_, entry]) => entry.timestamp)))
      : null
  };
};