/* eslint-disable @typescript-eslint/unbound-method */
/* eslint-disable max-lines-per-function */

// Mock all external dependencies before any imports
jest.mock('@blackjet/database', () => ({
  MainSchema: {
    gstRates: {
      id: 'gstRates.id',
      effectiveDate: 'gstRates.effectiveDate',
      gstRate: 'gstRates.gstRate',
      createdAt: 'gstRates.createdAt',
      modifiedAt: 'gstRates.modifiedAt',
      deletedAt: 'gstRates.deletedAt',
    },
  },
  desc: jest.fn(),
  isNull: jest.fn(),
}));

jest.mock('@blackjet/logger', () => ({
  Logger: jest.fn(),
}));

jest.mock('../../../services/database/database.service', () => ({
  DatabaseService: jest.fn(),
}));

jest.mock('../../../services', () => ({
  DatabaseService: jest.fn(),
}));

jest.mock('../../../utils/date-time');

// Now import after mocks are set up
import { MainSchema } from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Test, TestingModule } from '@nestjs/testing';

import { GstRatesRepository } from '../../../repositories/gst-rates.repository';
import { endOfDayAustralia, startOfDayAustralia } from '../../../utils/date-time';
import { GstRatesService } from '../gst-rates.service';

describe('GstRatesService', () => {
  let service: GstRatesService;
  let gstRatesRepository: jest.Mocked<GstRatesRepository>;
  let mockLogger: jest.Mocked<Logger>;

  beforeEach(async () => {
    // Reset all mocks
    jest.clearAllMocks();

    // Mock Logger
    mockLogger = {
      info: jest.fn(),
      debug: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    } as any;
    (Logger as jest.Mock).mockImplementation(() => mockLogger);

    const mockGstRatesRepository = {
      findMostRecentActive: jest.fn(),
      create: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GstRatesService,
        {
          provide: GstRatesRepository,
          useValue: mockGstRatesRepository,
        },
      ],
    }).compile();

    service = module.get<GstRatesService>(GstRatesService);
    gstRatesRepository = module.get(GstRatesRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
    // Reset cache state
    (service as any).cachedRate = null;
    (service as any).cacheExpiresAt = null;
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getActiveGstRate', () => {
    const mockGstRate: MainSchema.GstRates = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      effectiveDate: new Date('2024-01-01T00:00:00Z'),
      gstRate: '0.1',
      createdAt: new Date('2024-01-01T00:00:00Z'),
      modifiedAt: new Date('2024-01-01T00:00:00Z'),
      deletedAt: null,
    };

    const mockEndOfDay = new Date('2024-01-01T23:59:59Z');
    const mockStartOfDay = new Date('2024-01-01T00:00:00Z');

    beforeEach(() => {
      (endOfDayAustralia as jest.Mock).mockReturnValue(mockEndOfDay);
      (startOfDayAustralia as jest.Mock).mockReturnValue(mockStartOfDay);
    });

    it('should return cached rate when cache is valid', async () => {
      // Arrange
      const now = new Date('2024-01-01T12:00:00Z');
      const futureExpiry = new Date('2024-01-01T23:59:59Z');
      (service as any).cachedRate = mockGstRate;
      (service as any).cacheExpiresAt = futureExpiry;

      // Mock Date constructor to return our test date
      const originalDate = Date;
      jest.spyOn(global, 'Date').mockImplementationOnce(() => now as any);

      // Act
      const result = await service.getActiveGstRate();

      // Assert
      expect(result).toEqual(mockGstRate);
      expect(gstRatesRepository.findMostRecentActive).not.toHaveBeenCalled();
      expect(gstRatesRepository.create).not.toHaveBeenCalled();

      // Restore Date
      global.Date = originalDate;
    });

    it('should fetch and cache existing rate when cache is expired', async () => {
      // Arrange
      const now = new Date('2024-01-01T12:00:00Z');
      const pastExpiry = new Date('2024-01-01T00:00:00Z');
      (service as any).cachedRate = null;
      (service as any).cacheExpiresAt = pastExpiry;
      gstRatesRepository.findMostRecentActive.mockResolvedValue(mockGstRate);

      // Mock Date constructor
      const originalDate = Date;
      jest.spyOn(global, 'Date').mockImplementationOnce(() => now as any);

      // Act
      const result = await service.getActiveGstRate();

      // Assert
      expect(result).toEqual(mockGstRate);
      expect(gstRatesRepository.findMostRecentActive).toHaveBeenCalledTimes(1);
      expect(gstRatesRepository.create).not.toHaveBeenCalled();
      expect(endOfDayAustralia).toHaveBeenCalledWith(now);
      expect((service as any).cachedRate).toEqual(mockGstRate);
      expect((service as any).cacheExpiresAt).toEqual(mockEndOfDay);

      // Restore Date
      global.Date = originalDate;
    });

    it('should fetch and cache existing rate when cache is null', async () => {
      // Arrange
      const now = new Date('2024-01-01T12:00:00Z');
      (service as any).cachedRate = null;
      (service as any).cacheExpiresAt = null;
      gstRatesRepository.findMostRecentActive.mockResolvedValue(mockGstRate);

      // Mock Date constructor
      const originalDate = Date;
      jest.spyOn(global, 'Date').mockImplementationOnce(() => now as any);

      // Act
      const result = await service.getActiveGstRate();

      // Assert
      expect(result).toEqual(mockGstRate);
      expect(gstRatesRepository.findMostRecentActive).toHaveBeenCalledTimes(1);
      expect(gstRatesRepository.create).not.toHaveBeenCalled();
      expect(endOfDayAustralia).toHaveBeenCalledWith(now);
      expect((service as any).cachedRate).toEqual(mockGstRate);
      expect((service as any).cacheExpiresAt).toEqual(mockEndOfDay);

      // Restore Date
      global.Date = originalDate;
    });

    it('should create default rate when no existing rate is found', async () => {
      // Arrange
      const now = new Date('2024-01-01T12:00:00Z');
      const newGstRate: MainSchema.GstRates = {
        id: '123e4567-e89b-12d3-a456-426614174001',
        effectiveDate: mockStartOfDay,
        gstRate: '0.1',
        createdAt: new Date('2024-01-01T00:00:00Z'),
        modifiedAt: new Date('2024-01-01T00:00:00Z'),
        deletedAt: null,
      };
      (service as any).cachedRate = null;
      (service as any).cacheExpiresAt = null;
      gstRatesRepository.findMostRecentActive.mockResolvedValue(null);
      gstRatesRepository.create.mockResolvedValue(newGstRate);

      // Mock Date constructor
      const originalDate = Date;
      jest.spyOn(global, 'Date').mockImplementationOnce(() => now as any);

      // Act
      const result = await service.getActiveGstRate();

      // Assert
      expect(result).toEqual(newGstRate);
      expect(gstRatesRepository.findMostRecentActive).toHaveBeenCalledTimes(1);
      expect(gstRatesRepository.create).toHaveBeenCalledWith({
        effectiveDate: mockStartOfDay,
        gstRate: '0.1',
      });
      expect(startOfDayAustralia).toHaveBeenCalledWith(now);
      expect(endOfDayAustralia).toHaveBeenCalledWith(now);
      expect((service as any).cachedRate).toEqual(newGstRate);
      expect((service as any).cacheExpiresAt).toEqual(mockEndOfDay);

      // Restore Date
      global.Date = originalDate;
    });

    it('should handle cache expiry at current time', async () => {
      // Arrange
      const now = new Date('2024-01-01T12:00:00Z');
      const expiredTime = new Date('2024-01-01T12:00:00Z');
      (service as any).cachedRate = mockGstRate;
      (service as any).cacheExpiresAt = expiredTime;
      gstRatesRepository.findMostRecentActive.mockResolvedValue(mockGstRate);

      // Mock Date constructor to return time equal to expiry
      const originalDate = Date;
      jest.spyOn(global, 'Date').mockImplementationOnce(() => now as any);

      // Act
      const result = await service.getActiveGstRate();

      // Assert
      expect(result).toEqual(mockGstRate);
      expect(gstRatesRepository.findMostRecentActive).toHaveBeenCalledTimes(1);
      expect(endOfDayAustralia).toHaveBeenCalledWith(now);

      // Restore Date
      global.Date = originalDate;
    });

    it('should handle different GST rates', async () => {
      // Arrange
      const now = new Date('2024-01-01T12:00:00Z');
      const differentRate: MainSchema.GstRates = {
        id: '123e4567-e89b-12d3-a456-426614174002',
        effectiveDate: new Date('2024-01-02T00:00:00Z'),
        gstRate: '0.15',
        createdAt: new Date('2024-01-02T00:00:00Z'),
        modifiedAt: new Date('2024-01-02T00:00:00Z'),
        deletedAt: null,
      };
      (service as any).cachedRate = null;
      (service as any).cacheExpiresAt = null;
      gstRatesRepository.findMostRecentActive.mockResolvedValue(differentRate);

      // Mock Date constructor
      const originalDate = Date;
      jest.spyOn(global, 'Date').mockImplementationOnce(() => now as any);

      // Act
      const result = await service.getActiveGstRate();

      // Assert
      expect(result).toEqual(differentRate);
      expect(result.gstRate).toBe('0.15');

      // Restore Date
      global.Date = originalDate;
    });

    it('should propagate repository errors from findMostRecentActive', async () => {
      // Arrange
      const now = new Date('2024-01-01T12:00:00Z');
      const repositoryError = new Error('Database connection failed');
      (service as any).cachedRate = null;
      (service as any).cacheExpiresAt = null;
      gstRatesRepository.findMostRecentActive.mockRejectedValue(repositoryError);

      // Mock Date constructor
      const originalDate = Date;
      jest.spyOn(global, 'Date').mockImplementationOnce(() => now as any);

      // Act & Assert
      await expect(service.getActiveGstRate()).rejects.toThrow('Database connection failed');
      expect(gstRatesRepository.findMostRecentActive).toHaveBeenCalledTimes(1);
      expect(gstRatesRepository.create).not.toHaveBeenCalled();

      // Restore Date
      global.Date = originalDate;
    });

    it('should propagate repository errors from create', async () => {
      // Arrange
      const now = new Date('2024-01-01T12:00:00Z');
      const repositoryError = new Error('Failed to create GST rate');
      (service as any).cachedRate = null;
      (service as any).cacheExpiresAt = null;
      gstRatesRepository.findMostRecentActive.mockResolvedValue(null);
      gstRatesRepository.create.mockRejectedValue(repositoryError);

      // Mock Date constructor
      const originalDate = Date;
      jest.spyOn(global, 'Date').mockImplementationOnce(() => now as any);

      // Act & Assert
      await expect(service.getActiveGstRate()).rejects.toThrow('Failed to create GST rate');
      expect(gstRatesRepository.findMostRecentActive).toHaveBeenCalledTimes(1);
      expect(gstRatesRepository.create).toHaveBeenCalledTimes(1);

      // Restore Date
      global.Date = originalDate;
    });

    it('should handle concurrent requests with cache', async () => {
      // Arrange
      const now = new Date('2024-01-01T12:00:00Z');
      const futureExpiry = new Date('2024-01-01T23:59:59Z');
      (service as any).cachedRate = mockGstRate;
      (service as any).cacheExpiresAt = futureExpiry;

      // Mock Date constructor to return the same time for all calls
      const originalDate = Date;
      jest.spyOn(global, 'Date').mockImplementation(() => now as any);

      // Act - Execute multiple concurrent calls
      const promises = [
        service.getActiveGstRate(),
        service.getActiveGstRate(),
        service.getActiveGstRate(),
      ];

      const results = await Promise.all(promises);

      // Assert
      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result).toEqual(mockGstRate);
      });
      expect(gstRatesRepository.findMostRecentActive).not.toHaveBeenCalled();

      // Restore Date
      global.Date = originalDate;
    });

    it('should handle multiple calls with cache expiry between calls', async () => {
      // Arrange
      const firstCallTime = new Date('2024-01-01T12:00:00Z');
      const secondCallTime = new Date('2024-01-02T01:00:00Z'); // Next day, after cache expiry
      const initialExpiry = new Date('2024-01-01T23:59:59Z');

      // Set initial cache that will expire between calls
      (service as any).cachedRate = mockGstRate;
      (service as any).cacheExpiresAt = initialExpiry;
      gstRatesRepository.findMostRecentActive.mockResolvedValue(mockGstRate);

      // Mock Date constructor to return different times for each call
      let callCount = 0;
      const originalDate = Date;
      jest.spyOn(global, 'Date').mockImplementation(() => {
        const time = callCount === 0 ? firstCallTime : secondCallTime;
        callCount++;
        return time as any;
      });

      // Act
      const result1 = await service.getActiveGstRate();
      const result2 = await service.getActiveGstRate();

      // Assert
      expect(result1).toEqual(mockGstRate);
      expect(result2).toEqual(mockGstRate);
      // First call uses cache (firstCallTime < initialExpiry), second call fetches (secondCallTime > initialExpiry)
      expect(gstRatesRepository.findMostRecentActive).toHaveBeenCalledTimes(1);

      // Restore Date
      global.Date = originalDate;
    });

    it('should use startOfDayAustralia when creating new rate', async () => {
      // Arrange
      const now = new Date('2024-01-01T15:30:00Z');
      const expectedStartOfDay = new Date('2024-01-01T00:00:00Z');
      const newGstRate: MainSchema.GstRates = {
        id: '123e4567-e89b-12d3-a456-426614174003',
        effectiveDate: expectedStartOfDay,
        gstRate: '0.1',
        createdAt: new Date('2024-01-01T00:00:00Z'),
        modifiedAt: new Date('2024-01-01T00:00:00Z'),
        deletedAt: null,
      };
      (service as any).cachedRate = null;
      (service as any).cacheExpiresAt = null;
      (startOfDayAustralia as jest.Mock).mockReturnValue(expectedStartOfDay);
      gstRatesRepository.findMostRecentActive.mockResolvedValue(null);
      gstRatesRepository.create.mockResolvedValue(newGstRate);

      // Mock Date constructor
      const originalDate = Date;
      jest.spyOn(global, 'Date').mockImplementationOnce(() => now as any);

      // Act
      await service.getActiveGstRate();

      // Assert
      expect(startOfDayAustralia).toHaveBeenCalledWith(now);
      expect(gstRatesRepository.create).toHaveBeenCalledWith({
        effectiveDate: expectedStartOfDay,
        gstRate: '0.1',
      });

      // Restore Date
      global.Date = originalDate;
    });
  });
});
