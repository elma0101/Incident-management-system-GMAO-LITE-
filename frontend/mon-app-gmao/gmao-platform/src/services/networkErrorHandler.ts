export interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
  retryableStatusCodes: number[];
}

export interface NetworkError extends Error {
  status?: number;
  code?: string;
  isRetryable?: boolean;
  retryAfter?: number;
}

export interface RetryResult<T> {
  success: boolean;
  data?: T;
  error?: NetworkError;
  attempts: number;
}

export class NetworkErrorHandler {
  private static defaultConfig: RetryConfig = {
    maxRetries: 3,
    baseDelay: 1000, // 1 second
    maxDelay: 30000, // 30 seconds
    backoffMultiplier: 2,
    retryableStatusCodes: [408, 429, 500, 502, 503, 504]
  };

  /**
   * Executes a function with retry logic
   */
  static async withRetry<T>(
    operation: () => Promise<T>,
    config: Partial<RetryConfig> = {}
  ): Promise<RetryResult<T>> {
    const finalConfig = { ...this.defaultConfig, ...config };
    let lastError: NetworkError | null = null;
    let attempts = 0;

    for (let attempt = 0; attempt <= finalConfig.maxRetries; attempt++) {
      attempts = attempt + 1;
      
      try {
        const result = await operation();
        return {
          success: true,
          data: result,
          attempts
        };
      } catch (error) {
        lastError = this.normalizeError(error);
        
        // Don't retry if it's the last attempt or error is not retryable
        if (attempt === finalConfig.maxRetries || !this.isRetryableError(lastError, finalConfig)) {
          break;
        }

        // Calculate delay for next retry
        const delay = this.calculateDelay(attempt, finalConfig, lastError.retryAfter);
        await this.sleep(delay);
      }
    }

    return {
      success: false,
      error: lastError!,
      attempts
    };
  }

  /**
   * Handles work order API errors with specific retry logic
   */
  static async handleWorkOrderOperation<T>(
    operation: () => Promise<T>,
    operationType: 'create' | 'update' | 'delete' | 'fetch'
  ): Promise<RetryResult<T>> {
    const config: Partial<RetryConfig> = {
      maxRetries: operationType === 'fetch' ? 2 : 3,
      baseDelay: operationType === 'create' ? 2000 : 1000,
      retryableStatusCodes: operationType === 'delete' 
        ? [408, 500, 502, 503, 504] // Don't retry 429 for deletes
        : [408, 429, 500, 502, 503, 504]
    };

    return this.withRetry(operation, config);
  }

  /**
   * Handles time tracking operations with optimistic retry
   */
  static async handleTimeTrackingOperation<T>(
    operation: () => Promise<T>
  ): Promise<RetryResult<T>> {
    const config: Partial<RetryConfig> = {
      maxRetries: 5, // More retries for time tracking due to importance
      baseDelay: 500,
      maxDelay: 10000,
      retryableStatusCodes: [408, 429, 500, 502, 503, 504]
    };

    return this.withRetry(operation, config);
  }

  /**
   * Handles material consumption operations with inventory validation
   */
  static async handleMaterialOperation<T>(
    operation: () => Promise<T>
  ): Promise<RetryResult<T>> {
    const config: Partial<RetryConfig> = {
      maxRetries: 2, // Fewer retries to avoid double consumption
      baseDelay: 1500,
      retryableStatusCodes: [408, 500, 502, 503, 504] // Don't retry 429 to avoid conflicts
    };

    return this.withRetry(operation, config);
  }

  /**
   * Handles signature upload operations
   */
  static async handleSignatureOperation<T>(
    operation: () => Promise<T>
  ): Promise<RetryResult<T>> {
    const config: Partial<RetryConfig> = {
      maxRetries: 3,
      baseDelay: 2000, // Longer delay for large signature data
      maxDelay: 15000,
      retryableStatusCodes: [408, 413, 429, 500, 502, 503, 504] // Include 413 for payload too large
    };

    return this.withRetry(operation, config);
  }

  /**
   * Normalizes different error types into NetworkError
   */
  private static normalizeError(error: any): NetworkError {
    if (error instanceof Error) {
      const networkError = error as NetworkError;
      
      // Handle fetch API errors
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        networkError.code = 'NETWORK_ERROR';
        networkError.isRetryable = true;
        return networkError;
      }

      // Handle timeout errors
      if (error.name === 'AbortError' || error.message.includes('timeout')) {
        networkError.code = 'TIMEOUT_ERROR';
        networkError.status = 408;
        networkError.isRetryable = true;
        return networkError;
      }

      // Handle HTTP errors
      if (networkError.status) {
        networkError.isRetryable = this.isRetryableStatusCode(networkError.status);
        
        // Extract retry-after header if present
        if (networkError.status === 429 && error.headers?.['retry-after']) {
          networkError.retryAfter = parseInt(error.headers['retry-after']) * 1000;
        }
      }

      return networkError;
    }

    // Handle string errors
    if (typeof error === 'string') {
      return {
        name: 'NetworkError',
        message: error,
        code: 'UNKNOWN_ERROR',
        isRetryable: false
      };
    }

    // Handle unknown error types
    return {
      name: 'NetworkError',
      message: 'Unknown error occurred',
      code: 'UNKNOWN_ERROR',
      isRetryable: false
    };
  }

  /**
   * Determines if an error is retryable
   */
  private static isRetryableError(error: NetworkError, config: RetryConfig): boolean {
    // Check if explicitly marked as retryable
    if (error.isRetryable !== undefined) {
      return error.isRetryable;
    }

    // Check status code
    if (error.status) {
      return config.retryableStatusCodes.includes(error.status);
    }

    // Check error codes
    const retryableCodes = ['NETWORK_ERROR', 'TIMEOUT_ERROR', 'CONNECTION_ERROR'];
    return retryableCodes.includes(error.code || '');
  }

  /**
   * Determines if a status code is retryable
   */
  private static isRetryableStatusCode(status: number): boolean {
    return this.defaultConfig.retryableStatusCodes.includes(status);
  }

  /**
   * Calculates delay for next retry using exponential backoff
   */
  private static calculateDelay(attempt: number, config: RetryConfig, retryAfter?: number): number {
    // Use retry-after header if provided (for 429 responses)
    if (retryAfter) {
      return Math.min(retryAfter, config.maxDelay);
    }

    // Exponential backoff with jitter
    const exponentialDelay = config.baseDelay * Math.pow(config.backoffMultiplier, attempt);
    const jitter = Math.random() * 0.1 * exponentialDelay; // 10% jitter
    const delay = exponentialDelay + jitter;

    return Math.min(delay, config.maxDelay);
  }

  /**
   * Sleep utility function
   */
  private static sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Creates a timeout wrapper for operations
   */
  static withTimeout<T>(
    operation: () => Promise<T>,
    timeoutMs: number = 30000
  ): Promise<T> {
    return Promise.race([
      operation(),
      new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error(`Operation timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      })
    ]);
  }

  /**
   * Handles offline scenarios with queue management
   */
  static createOfflineQueue() {
    const queue: Array<{
      id: string;
      operation: () => Promise<any>;
      type: string;
      timestamp: number;
      retries: number;
    }> = [];

    return {
      add: (id: string, operation: () => Promise<any>, type: string) => {
        queue.push({
          id,
          operation,
          type,
          timestamp: Date.now(),
          retries: 0
        });
      },

      process: async () => {
        const results: Array<{ id: string; success: boolean; error?: any }> = [];
        
        for (const item of queue) {
          try {
            await item.operation();
            results.push({ id: item.id, success: true });
          } catch (error) {
            item.retries++;
            results.push({ id: item.id, success: false, error });
            
            // Remove from queue if max retries exceeded
            if (item.retries >= 3) {
              const index = queue.indexOf(item);
              if (index > -1) {
                queue.splice(index, 1);
              }
            }
          }
        }

        // Remove successful items from queue
        results
          .filter(result => result.success)
          .forEach(result => {
            const index = queue.findIndex(item => item.id === result.id);
            if (index > -1) {
              queue.splice(index, 1);
            }
          });

        return results;
      },

      clear: () => {
        queue.length = 0;
      },

      size: () => queue.length,

      getItems: () => [...queue]
    };
  }

  /**
   * Network status monitoring
   */
  static createNetworkMonitor() {
    let isOnline = navigator.onLine;
    const listeners: Array<(online: boolean) => void> = [];

    const updateStatus = (online: boolean) => {
      if (isOnline !== online) {
        isOnline = online;
        listeners.forEach(listener => listener(online));
      }
    };

    window.addEventListener('online', () => updateStatus(true));
    window.addEventListener('offline', () => updateStatus(false));

    return {
      isOnline: () => isOnline,
      onStatusChange: (listener: (online: boolean) => void) => {
        listeners.push(listener);
        return () => {
          const index = listeners.indexOf(listener);
          if (index > -1) {
            listeners.splice(index, 1);
          }
        };
      }
    };
  }
}

/**
 * Decorator for automatic retry on network operations
 */
export function withNetworkRetry(config?: Partial<RetryConfig>) {
  return function (target: any, propertyName: string, descriptor: PropertyDescriptor) {
    const method = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const result = await NetworkErrorHandler.withRetry(
        () => method.apply(this, args),
        config
      );

      if (!result.success) {
        throw result.error;
      }

      return result.data;
    };

    return descriptor;
  };
}