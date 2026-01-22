import { describe, expect, it } from 'vitest';
import { BatchProcessor } from '../../src/utils/batch';

describe('BatchProcessor', () => {
  describe('chunk', () => {
    it('should split array into chunks', () => {
      const array = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const chunks = BatchProcessor.chunk(array, 3);

      expect(chunks).toHaveLength(4);
      expect(chunks[0]).toEqual([1, 2, 3]);
      expect(chunks[1]).toEqual([4, 5, 6]);
      expect(chunks[2]).toEqual([7, 8, 9]);
      expect(chunks[3]).toEqual([10]);
    });

    it('should handle empty array', () => {
      const chunks = BatchProcessor.chunk([], 5);
      expect(chunks).toHaveLength(0);
    });

    it('should handle array smaller than chunk size', () => {
      const array = [1, 2, 3];
      const chunks = BatchProcessor.chunk(array, 10);

      expect(chunks).toHaveLength(1);
      expect(chunks[0]).toEqual([1, 2, 3]);
    });
  });

  describe('processBatches', () => {
    it('should process batches sequentially', async () => {
      const items = [1, 2, 3, 4, 5];
      const processor = async (batch: number[]) => {
        return batch.reduce((sum, num) => sum + num, 0);
      };

      const results = await BatchProcessor.processBatches(items, 2, processor);

      expect(results).toHaveLength(3);
      expect(results[0]).toBe(3); // 1 + 2
      expect(results[1]).toBe(7); // 3 + 4
      expect(results[2]).toBe(5); // 5
    });

    it('should handle async processor', async () => {
      const items = ['a', 'b', 'c'];
      const processor = async (batch: string[]) => {
        await new Promise(resolve => setTimeout(resolve, 10));
        return batch.join('');
      };

      const results = await BatchProcessor.processBatches(items, 2, processor);

      expect(results).toEqual(['ab', 'c']);
    });
  });
});
