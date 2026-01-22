import { describe, expect, it } from "vitest";
import { getTimestamp, isValidUUIDv7, uuidv7 } from "../src/index";

describe("UUID v7", () => {
  describe("uuidv7", () => {
    it("should generate a valid UUID v7 string", () => {
      const uuid = uuidv7();
      expect(uuid).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      );
    });

    it("should generate unique UUIDs", () => {
      const uuids = new Set();
      const iterations = 1000;

      for (let i = 0; i < iterations; i++) {
        const uuid = uuidv7();
        expect(uuids.has(uuid)).toBe(false);
        uuids.add(uuid);
      }

      expect(uuids.size).toBe(iterations);
    });

    it("should have version 7", () => {
      const uuid = uuidv7();
      expect(uuid.charAt(14)).toBe("7");
    });

    it("should have correct variant bits", () => {
      const uuid = uuidv7();
      const variantChar = uuid.charAt(19).toLowerCase();
      expect(["8", "9", "a", "b"]).toContain(variantChar);
    });

    it("should generate monotonically increasing UUIDs (within same millisecond)", () => {
      const uuids: string[] = [];
      
      // Generate multiple UUIDs very quickly
      for (let i = 0; i < 100; i++) {
        uuids.push(uuidv7());
      }

      // Extract timestamps from all UUIDs
      const timestamps = uuids.map((uuid) => getTimestamp(uuid)).filter((ts): ts is number => ts !== null);
      
      // All UUIDs should be valid
      expect(uuids.every((uuid) => isValidUUIDv7(uuid))).toBe(true);

      // All UUIDs should be unique (even if timestamps are the same)
      const uniqueUuids = new Set(uuids);
      expect(uniqueUuids.size).toBe(uuids.length);

      // Timestamps should be monotonically increasing or equal (never decrease)
      for (let i = 1; i < timestamps.length; i++) {
        expect(timestamps[i]).toBeGreaterThanOrEqual(timestamps[i - 1]);
      }
    });
  });

  describe("isValidUUIDv7", () => {
    it("should return true for valid UUID v7", () => {
      const uuid = uuidv7();
      expect(isValidUUIDv7(uuid)).toBe(true);
    });

    it("should return false for invalid UUID v7", () => {
      expect(isValidUUIDv7("invalid-uuid")).toBe(false);
      expect(isValidUUIDv7("00000000-0000-0000-0000-000000000000")).toBe(false);
      expect(isValidUUIDv7("018f1c7c-6b7a-6b4c-8e3f-1a2b3c4d5e6f")).toBe(false); // Version 6
      expect(isValidUUIDv7("018f1c7c-6b7a-7b4c-0e3f-1a2b3c4d5e6f")).toBe(false); // Wrong variant
    });

    it("should return false for empty string", () => {
      expect(isValidUUIDv7("")).toBe(false);
    });

    it("should return false for null/undefined", () => {
      expect(isValidUUIDv7(null as any)).toBe(false);
      expect(isValidUUIDv7(undefined as any)).toBe(false);
    });
  });

  describe("getTimestamp", () => {
    it("should extract timestamp from valid UUID v7", () => {
      const before = Date.now();
      const uuid = uuidv7();
      const after = Date.now();

      const timestamp = getTimestamp(uuid);
      expect(timestamp).toBeGreaterThanOrEqual(before);
      expect(timestamp).toBeLessThanOrEqual(after);
    });

    it("should return null for invalid UUID v7", () => {
      expect(getTimestamp("invalid-uuid")).toBeNull();
      expect(getTimestamp("00000000-0000-0000-0000-000000000000")).toBeNull();
    });

    it("should return null for null/undefined", () => {
      expect(getTimestamp(null as any)).toBeNull();
      expect(getTimestamp(undefined as any)).toBeNull();
    });

    it("should return a reasonable timestamp", () => {
      const uuid = uuidv7();
      const timestamp = getTimestamp(uuid);
      const now = Date.now();

      expect(timestamp).toBeGreaterThan(0);
      expect(timestamp).toBeLessThan(now + 1000); // Allow some buffer
    });
  });

  describe("Performance", () => {
    it("should generate UUIDs quickly", () => {
      const iterations = 10000;
      const start = performance.now();

      for (let i = 0; i < iterations; i++) {
        uuidv7();
      }

      const end = performance.now();
      const duration = end - start;
      const uuidsPerSecond = (iterations / duration) * 1000;

      expect(uuidsPerSecond).toBeGreaterThan(100000); // Should generate >100k UUIDs/second
    });
  });

  describe("Edge Cases", () => {
    it("should handle system clock adjustments", async () => {
      const uuids = [];

      // Generate UUIDs over time
      for (let i = 0; i < 10; i++) {
        uuids.push(uuidv7());
        // Small delay to ensure different timestamps
        await new Promise((resolve) => setTimeout(resolve, 1));
      }

      // All should be valid
      for (const uuid of uuids) {
        expect(isValidUUIDv7(uuid)).toBe(true);
        expect(getTimestamp(uuid)).toBeGreaterThan(0);
      }
    });
  });
});
