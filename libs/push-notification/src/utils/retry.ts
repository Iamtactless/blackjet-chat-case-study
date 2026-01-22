import { Logger } from '@blackjet/logger';

import { RetryExhaustedException } from '../types/errors';

export interface RetryOptions {
  maxAttempts: number;
  initialDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
  logger?: Logger;
}

/**
 * Retry utility with exponential backoff
 */
export class RetryHandler {
  constructor(private options: RetryOptions) {}

  /**
   * Execute function with retry logic
   */
  async execute<T>(fn: () => Promise<T>, context: string = 'operation'): Promise<T> {
    let lastError: Error | undefined;
    let delay = this.options.initialDelay;

    for (let attempt = 1; attempt <= this.options.maxAttempts; attempt++) {
      try {
        this.options.logger?.debug(`Attempt ${attempt}/${this.options.maxAttempts} for ${context}`);
        return await fn();
      } catch (error) {
        lastError = error as Error;

        this.options.logger?.warn(`Attempt ${attempt} failed for ${context}`, {
          error: lastError.message,
        });

        if (attempt < this.options.maxAttempts) {
          await this.sleep(delay);
          delay = Math.min(delay * this.options.backoffMultiplier, this.options.maxDelay);
        }
      }
    }

    throw new RetryExhaustedException(
      `Failed after ${this.options.maxAttempts} attempts: ${context}`,
      {
        originalError: lastError,
      },
    );
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
