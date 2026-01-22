import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';
import { generateUUID } from '@blackjet/uuid';
import { z } from 'zod';

import { DevicePlatform } from '../../domain/constants/device.constants';

interface DeviceMetadata {
  deviceId: string;
  platform: DevicePlatform;
  deviceName: string;
  userAgent?: string;
  ipAddress?: string;
}

@Injectable()
export class DeviceMetadataProcessorService {
  private readonly logger = new Logger(DeviceMetadataProcessorService.name);

  constructor() {}

  static process(input: {
    userAgent?: string;
    ipAddress?: string;
    deviceId?: string;
    device?: Partial<DeviceMetadata>;
  }): DeviceMetadata {
    // Extract device info from various sources
    const clientProvidedDeviceId = input.deviceId ?? input.device?.deviceId;
    const clientProvidedPlatform = input.device?.platform;
    const clientProvidedDeviceName = input.device?.deviceName;
    const userAgent = input.userAgent ?? input.device?.userAgent;
    const ipAddress = input.ipAddress;

    let deviceId: string;
    if (clientProvidedDeviceId) {
      const uuidValidation = z
        .string()
        .uuid()
        .safeParse(clientProvidedDeviceId);
      if (uuidValidation.success) {
        deviceId = uuidValidation.data;
      } else {
        deviceId = generateUUID();
      }
    } else {
      // Generate new device ID
      deviceId = generateUUID();
    }

    // Use client-provided values or fallback to defaults
    const platform = clientProvidedPlatform ?? 'Unknown';
    const deviceName =
      clientProvidedDeviceName ??
      this.buildDefaultDeviceName(userAgent, platform);

    return {
      deviceId,
      platform,
      deviceName,
      userAgent,
      ipAddress,
    };
  }

  private static buildDefaultDeviceName(
    userAgent: string | undefined,
    platform: string,
  ): string {
    if (!userAgent) {
      return `${platform} Device`;
    }

    // Extract browser name from user agent
    const browserPatterns = [
      /Chrome\/[\d.]+/g,
      /Firefox\/[\d.]+/g,
      /Safari\/[\d.]+/g,
      /Edge\/[\d.]+/g,
      /Opera\/[\d.]+/g,
    ];

    let browserName = 'Unknown Browser';
    for (const pattern of browserPatterns) {
      const match = userAgent.match(pattern);
      if (match) {
        browserName = match[0].split('/')[0];
        break;
      }
    }

    return `${browserName} on ${platform}`;
  }
}
