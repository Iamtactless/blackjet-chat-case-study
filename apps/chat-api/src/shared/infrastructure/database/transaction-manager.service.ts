import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';
import { MainDrizzleTransactionScope } from '@blackjet/database';

import { DatabaseService } from './database.service';

/**
 * Service for managing database transactions
 * Handles both explicit transactions and automatic transaction creation
 */
@Injectable()
export class TransactionManagerService {
  private readonly logger = new Logger(TransactionManagerService.name);

  constructor(private readonly db: DatabaseService) {}

  /**
   * Execute a callback within a transaction
   * If a transaction is provided, use it directly (for nested operations)
   * Otherwise, create a new transaction
   *
   * @param tx - Optional existing transaction
   * @param callback - Function to execute within the transaction
   * @returns Result of the callback
   *
   * @example
   * // With existing transaction
   * await transactionManager.execute(tx, async (transaction) => {
   *   await repo.update(data, transaction);
   * });
   *
   * @example
   * // Without transaction (will create one)
   * await transactionManager.execute(undefined, async (transaction) => {
   *   await repo.update(data, transaction);
   * });
   */
  async execute<T>(
    tx: MainDrizzleTransactionScope | undefined,
    callback: (transaction: MainDrizzleTransactionScope) => Promise<T>,
  ): Promise<T> {
    if (tx) {
      // Transaction provided, use it directly
      this.logger.debug('Using provided transaction');
      return await callback(tx);
    } else {
      // No transaction, create one
      this.logger.debug('Creating new transaction');
      return await this.db.mainDb.transaction(callback);
    }
  }

  /**
   * Execute multiple operations in sequence within a transaction
   * Useful for composing multiple repository operations
   *
   * @param tx - Optional existing transaction
   * @param operations - Array of functions to execute sequentially
   * @returns Array of results from each operation
   *
   * @example
   * await transactionManager.executeSequence(tx, [
   *   async (tx) => await repo1.update(data1, tx),
   *   async (tx) => await repo2.update(data2, tx),
   *   async (tx) => await repo3.delete(id, tx),
   * ]);
   */
  async executeSequence<T = unknown>(
    tx: MainDrizzleTransactionScope | undefined,
    operations: Array<(transaction: MainDrizzleTransactionScope) => Promise<T>>,
  ): Promise<T[]> {
    return await this.execute(tx, async (transaction) => {
      const results: T[] = [];
      for (const operation of operations) {
        results.push(await operation(transaction));
      }
      return results;
    });
  }

  /**
   * Execute operations in parallel within a transaction
   * Use with caution - ensure operations don't conflict
   *
   * @param tx - Optional existing transaction
   * @param operations - Array of functions to execute in parallel
   * @returns Array of results from each operation
   */
  async executeParallel<T = unknown>(
    tx: MainDrizzleTransactionScope | undefined,
    operations: Array<(transaction: MainDrizzleTransactionScope) => Promise<T>>,
  ): Promise<T[]> {
    return await this.execute(tx, async (transaction) => {
      return await Promise.all(operations.map((op) => op(transaction)));
    });
  }
}
