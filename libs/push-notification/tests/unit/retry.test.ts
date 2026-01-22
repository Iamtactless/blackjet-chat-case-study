import { describe, expect, it, vi } from 'vitest';
import { RetryExhaustedError } from '../../src/types/errors';
import { RetryHandler } from '../../src/utils/retry';

describe('RetryHandler', () => {
  it('should succeed on first attempt', async () => {
    const handler = new RetryHandler({
      maxAttempts: 3,
      initialDelay: 100,
      maxDelay: 1000,
      backoffMultiplier: 2,
    });

    const fn = vi.fn().mockResolvedValue('success');
    const result = await handler.execute(fn);

    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should retry on failure', async () => {
    const handler = new RetryHandler({
      maxAttempts: 3,
      initialDelay: 10,
      maxDelay: 100,
      backoffMultiplier: 2,
    });

    const fn = vi
      .fn()
      .mockRejectedValueOnce(new Error('fail 1'))
      .mockRejectedValueOnce(new Error('fail 2'))
      .mockResolvedValue('success');

    const result = await handler.execute(fn);

    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('should throw RetryExhaustedError after max attempts', async () => {
    const handler = new RetryHandler({
      maxAttempts: 3,
      initialDelay: 10,
      maxDelay: 100,
      backoffMultiplier: 2,
    });

    const fn = vi.fn().mockRejectedValue(new Error('always fail'));

    await expect(handler.execute(fn, 'test operation')).rejects.toThrow(RetryExhaustedError);
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('should apply exponential backoff', async () => {
    const handler = new RetryHandler({
      maxAttempts: 3,
      initialDelay: 100,
      maxDelay: 1000,
      backoffMultiplier: 2,
    });

    const fn = vi.fn().mockRejectedValue(new Error('fail'));
    const start = Date.now();

    try {
      await handler.execute(fn);
    } catch (error) {
      // Expected to fail
    }

    const elapsed = Date.now() - start;
    // Should have delays of ~100ms and ~200ms
    expect(elapsed).toBeGreaterThanOrEqual(200);
  });
});
