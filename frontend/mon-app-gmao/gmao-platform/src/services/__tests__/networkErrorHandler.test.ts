import { NetworkErrorHandler, NetworkError, RetryConfig } from '../networkErrorHandler';

// Mock setTimeout and clearTimeout for testing
jest.useFakeTimers();

describe('NetworkErrorHandler', () => {
  beforeEach(() => {
    jest.clearAllTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
  });

  describe('withRetry', () => {
    it('should succeed on first attempt', async () => {
      const mockOperation = jest.fn().mockResolvedValue('success');
      
      const result = await NetworkErrorHandler.withRetry(mockOperation);
      
      expect(result.success).toBe(true);
      expect(result.data).toBe('success');
      expect(result.attempts).toBe(1);
      expect(mockOperation).toHaveBeenCalledTimes(1);
    });

    it('should not retry non-retryable errors', async () => {
      const mockOperation = jest.fn().mockRejectedValue(new Error('Validation error'));

      // Mock the error normalization to return non-retryable error
      const originalNormalizeError = (NetworkErrorHandler as any).normalizeError;
      (NetworkErrorHandler as any).normalizeError = jest.fn()
        .mockReturnValue({ code: 'VALIDATION_ERROR', isRetryable: false });

      const result = await NetworkErrorHandler.withRetry(mockOperation);
      
      expect(result.success).toBe(false);
      expect(result.attempts).toBe(1);
      expect(mockOperation).toHaveBeenCalledTimes(1);

      // Restore original method
      (NetworkErrorHandler as any).normalizeError = originalNormalizeError;
    });

    it('should handle retryable errors with mocked delays', async () => {
      const mockOperation = jest.fn()
        .mockRejectedValueOnce({ code: 'NETWORK_ERROR', isRetryable: true })
        .mockResolvedValue('success');

      const config = { maxRetries: 1, baseDelay: 0 }; // No delay for testing
      
      const result = await NetworkErrorHandler.withRetry(mockOperation, config);
      
      expect(result.success).toBe(true);
      expect(result.data).toBe('success');
      expect(result.attempts).toBe(2);
      expect(mockOperation).toHaveBeenCalledTimes(2);
    });
  });

  describe('handleWorkOrderOperation', () => {
    it('should use appropriate config for different operations', async () => {
      const mockOperation = jest.fn().mockResolvedValue('success');
      
      // Test create operation
      const createResult = await NetworkErrorHandler.handleWorkOrderOperation(
        mockOperation,
        'create'
      );
      expect(createResult.success).toBe(true);

      // Test fetch operation
      const fetchResult = await NetworkErrorHandler.handleWorkOrderOperation(
        mockOperation,
        'fetch'
      );
      expect(fetchResult.success).toBe(true);

      expect(mockOperation).toHaveBeenCalledTimes(2);
    });
  });

  describe('normalizeError', () => {
    it('should normalize fetch errors', () => {
      const fetchError = new TypeError('Failed to fetch');
      const normalized = (NetworkErrorHandler as any).normalizeError(fetchError);
      
      expect(normalized.code).toBe('NETWORK_ERROR');
      expect(normalized.isRetryable).toBe(true);
    });

    it('should normalize timeout errors by name', () => {
      const timeoutError = new Error('Operation aborted');
      timeoutError.name = 'AbortError';
      const normalized = (NetworkErrorHandler as any).normalizeError(timeoutError);
      
      expect(normalized.code).toBe('TIMEOUT_ERROR');
      expect(normalized.status).toBe(408);
      expect(normalized.isRetryable).toBe(true);
    });

    it('should normalize timeout errors by message', () => {
      const timeoutError = new Error('Request timeout occurred');
      const normalized = (NetworkErrorHandler as any).normalizeError(timeoutError);
      
      expect(normalized.code).toBe('TIMEOUT_ERROR');
      expect(normalized.status).toBe(408);
      expect(normalized.isRetryable).toBe(true);
    });

    it('should preserve HTTP status codes', () => {
      const httpError = new Error('Server Error') as NetworkError;
      httpError.status = 500;
      const normalized = (NetworkErrorHandler as any).normalizeError(httpError);
      
      expect(normalized.status).toBe(500);
      expect(normalized.isRetryable).toBe(true);
    });

    it('should handle string errors', () => {
      const stringError = 'Something went wrong';
      const normalized = (NetworkErrorHandler as any).normalizeError(stringError);
      
      expect(normalized.message).toBe(stringError);
      expect(normalized.code).toBe('UNKNOWN_ERROR');
      expect(normalized.isRetryable).toBe(false);
    });
  });

  describe('withTimeout', () => {
    it('should resolve if operation completes within timeout', async () => {
      const mockOperation = jest.fn().mockResolvedValue('success');
      
      const result = await NetworkErrorHandler.withTimeout(mockOperation, 5000);
      
      expect(result).toBe('success');
      expect(mockOperation).toHaveBeenCalledTimes(1);
    });

    it('should reject if operation exceeds timeout', async () => {
      const mockOperation = jest.fn().mockImplementation(
        () => new Promise(resolve => setTimeout(resolve, 10000))
      );
      
      const timeoutPromise = NetworkErrorHandler.withTimeout(mockOperation, 1000);
      
      // Fast-forward past the timeout
      jest.advanceTimersByTime(1001);
      
      await expect(timeoutPromise).rejects.toThrow('Operation timed out after 1000ms');
    });
  });

  describe('createOfflineQueue', () => {
    it('should add and process queue items', async () => {
      const queue = NetworkErrorHandler.createOfflineQueue();
      const mockOperation1 = jest.fn().mockResolvedValue('result1');
      const mockOperation2 = jest.fn().mockRejectedValue(new Error('failed'));
      
      queue.add('op1', mockOperation1, 'test');
      queue.add('op2', mockOperation2, 'test');
      
      expect(queue.size()).toBe(2);
      
      const results = await queue.process();
      
      expect(results).toHaveLength(2);
      expect(results[0].success).toBe(true);
      expect(results[1].success).toBe(false);
      expect(queue.size()).toBe(1); // Failed item remains in queue
    });

    it('should remove items after max retries', async () => {
      const queue = NetworkErrorHandler.createOfflineQueue();
      const mockOperation = jest.fn().mockRejectedValue(new Error('always fails'));
      
      queue.add('op1', mockOperation, 'test');
      
      // Process multiple times to exceed max retries
      await queue.process();
      await queue.process();
      await queue.process();
      await queue.process(); // This should remove the item
      
      expect(queue.size()).toBe(0);
    });

    it('should clear all items', () => {
      const queue = NetworkErrorHandler.createOfflineQueue();
      const mockOperation = jest.fn();
      
      queue.add('op1', mockOperation, 'test');
      queue.add('op2', mockOperation, 'test');
      
      expect(queue.size()).toBe(2);
      
      queue.clear();
      
      expect(queue.size()).toBe(0);
    });
  });

  describe('createNetworkMonitor', () => {
    it('should track online status', () => {
      // Mock navigator.onLine
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: true
      });

      const monitor = NetworkErrorHandler.createNetworkMonitor();
      
      expect(monitor.isOnline()).toBe(true);
    });

    it('should notify listeners of status changes', () => {
      const monitor = NetworkErrorHandler.createNetworkMonitor();
      const listener = jest.fn();
      
      const unsubscribe = monitor.onStatusChange(listener);
      
      // Simulate going offline
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: false
      });
      
      // Trigger offline event
      window.dispatchEvent(new Event('offline'));
      
      expect(listener).toHaveBeenCalledWith(false);
      
      unsubscribe();
    });
  });

  describe('calculateDelay', () => {
    it('should calculate exponential backoff delay', () => {
      const config: RetryConfig = {
        maxRetries: 3,
        baseDelay: 1000,
        maxDelay: 30000,
        backoffMultiplier: 2,
        retryableStatusCodes: [500]
      };

      const delay1 = (NetworkErrorHandler as any).calculateDelay(0, config);
      const delay2 = (NetworkErrorHandler as any).calculateDelay(1, config);
      const delay3 = (NetworkErrorHandler as any).calculateDelay(2, config);

      expect(delay1).toBeGreaterThanOrEqual(1000);
      expect(delay1).toBeLessThan(1200); // With 10% jitter
      expect(delay2).toBeGreaterThanOrEqual(2000);
      expect(delay2).toBeLessThan(2400);
      expect(delay3).toBeGreaterThanOrEqual(4000);
      expect(delay3).toBeLessThan(4800);
    });

    it('should respect max delay', () => {
      const config: RetryConfig = {
        maxRetries: 10,
        baseDelay: 1000,
        maxDelay: 5000,
        backoffMultiplier: 2,
        retryableStatusCodes: [500]
      };

      const delay = (NetworkErrorHandler as any).calculateDelay(10, config);
      
      expect(delay).toBeLessThanOrEqual(5000);
    });

    it('should use retry-after header when provided', () => {
      const config: RetryConfig = {
        maxRetries: 3,
        baseDelay: 1000,
        maxDelay: 30000,
        backoffMultiplier: 2,
        retryableStatusCodes: [429]
      };

      const delay = (NetworkErrorHandler as any).calculateDelay(0, config, 3000);
      
      expect(delay).toBe(3000);
    });
  });
});