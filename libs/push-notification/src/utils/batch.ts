/**
 * Utility to split array into batches
 */
export class BatchProcessor {
  /**
   * Split array into chunks of specified size
   */
  static chunk<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }

  /**
   * Process items in batches with concurrency control
   */
  static async processBatches<T, R>(
    items: T[],
    batchSize: number,
    processor: (batch: T[]) => Promise<R>,
  ): Promise<R[]> {
    const batches = this.chunk(items, batchSize);
    const results: R[] = [];

    for (const batch of batches) {
      const result = await processor(batch);
      results.push(result);
    }

    return results;
  }
}
