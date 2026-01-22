import { Request } from 'express';

/**
 * Complete request information for user activity tracking
 */
export interface RequestInfo {
  ipv4?: string;
  ipv6?: string;
  platform?: string;
  deviceName?: string;
  userAgent?: string;
  browser?: string;
  operatingSystem?: string;
  deviceType?: string;
  latitude?: number;
  longitude?: number;
  city?: string;
  country?: string;
  timezone?: string;
}

/**
 * Extract IP addresses from request
 */
export function extractIpAddresses(req: Request): {
  ipv4?: string;
  ipv6?: string;
} {
  // Try multiple sources for IP address in order of preference
  const potentialIps = [
    req.headers['x-forwarded-for'], // Most common proxy header
    req.headers['x-real-ip'], // Nginx proxy
    req.headers['x-client-ip'], // Apache proxy
    req.connection?.remoteAddress, // Direct connection
    req.socket?.remoteAddress, // Socket connection
    req.ip, // Express.js parsed IP
  ].filter(Boolean);

  let ipv4: string | undefined;
  let ipv6: string | undefined;

  for (const ip of potentialIps) {
    if (!ip) continue;

    const cleanIp = Array.isArray(ip) ? ip[0] : String(ip).split(',')[0].trim();

    // Check if it's IPv4
    if (/^(\d{1,3}\.){3}\d{1,3}$/.test(cleanIp)) {
      if (!ipv4) ipv4 = cleanIp;
    }
    // Check if it's IPv6
    else if (/^([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}$/.test(cleanIp)) {
      if (!ipv6) ipv6 = cleanIp;
    }
    // Handle IPv4-mapped IPv6 addresses (::ffff:192.168.1.1)
    else if (cleanIp.startsWith('::ffff:')) {
      const ipv4Part = cleanIp.replace('::ffff:', '');
      if (/^(\d{1,3}\.){3}\d{1,3}$/.test(ipv4Part)) {
        if (!ipv4) ipv4 = ipv4Part;
      }
    }
  }

  return { ipv4, ipv6 };
}

/**
 * Parse user agent to extract platform and device information
 */
export function parseUserAgent(userAgent: string): {
  platform?: string;
  deviceName?: string;
  browser?: string;
  operatingSystem?: string;
  deviceType?: string;
} {
  if (!userAgent) {
    return {};
  }

  const ua = userAgent.toLowerCase();

  // Detect Operating System
  let operatingSystem: string | undefined;
  let platform: string | undefined;

  if (ua.includes('windows')) {
    operatingSystem = 'Windows';
    platform = 'desktop';
    if (ua.includes('windows nt 10.0')) operatingSystem = 'Windows 10/11';
    else if (ua.includes('windows nt 6.3')) operatingSystem = 'Windows 8.1';
    else if (ua.includes('windows nt 6.2')) operatingSystem = 'Windows 8';
    else if (ua.includes('windows nt 6.1')) operatingSystem = 'Windows 7';
  } else if (ua.includes('mac os x')) {
    operatingSystem = 'macOS';
    platform = 'desktop';
    const macMatch = ua.match(/mac os x (\d+[._]\d+)/);
    if (macMatch) {
      operatingSystem = `macOS ${macMatch[1].replace('_', '.')}`;
    }
  } else if (ua.includes('linux')) {
    operatingSystem = 'Linux';
    platform = 'desktop';
    if (ua.includes('ubuntu')) operatingSystem = 'Ubuntu';
    else if (ua.includes('debian')) operatingSystem = 'Debian';
    else if (ua.includes('fedora')) operatingSystem = 'Fedora';
  } else if (ua.includes('android')) {
    operatingSystem = 'Android';
    platform = 'mobile';
    const androidMatch = ua.match(/android (\d+\.?\d*)/);
    if (androidMatch) {
      operatingSystem = `Android ${androidMatch[1]}`;
    }
  } else if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ipod')) {
    platform = 'mobile';
    if (ua.includes('iphone')) {
      operatingSystem = 'iOS (iPhone)';
    } else if (ua.includes('ipad')) {
      operatingSystem = 'iOS (iPad)';
      platform = 'tablet';
    } else if (ua.includes('ipod')) {
      operatingSystem = 'iOS (iPod)';
    }

    const iosMatch = ua.match(/os (\d+[._]\d+)/);
    if (iosMatch) {
      const version = iosMatch[1].replace('_', '.');
      operatingSystem = operatingSystem?.replace('iOS', `iOS ${version}`) ?? `iOS ${version}`;
    }
  }

  // Detect Browser
  let browser: string | undefined;

  if (ua.includes('chrome') && !ua.includes('chromium') && !ua.includes('edg/')) {
    browser = 'Chrome';
    const chromeMatch = ua.match(/chrome\/(\d+)/);
    if (chromeMatch) browser = `Chrome ${chromeMatch[1]}`;
  } else if (ua.includes('firefox')) {
    browser = 'Firefox';
    const firefoxMatch = ua.match(/firefox\/(\d+)/);
    if (firefoxMatch) browser = `Firefox ${firefoxMatch[1]}`;
  } else if (ua.includes('safari') && !ua.includes('chrome')) {
    browser = 'Safari';
    const safariMatch = ua.match(/version\/(\d+)/);
    if (safariMatch) browser = `Safari ${safariMatch[1]}`;
  } else if (ua.includes('edg/')) {
    browser = 'Edge';
    const edgeMatch = ua.match(/edg\/(\d+)/);
    if (edgeMatch) browser = `Edge ${edgeMatch[1]}`;
  } else if (ua.includes('opera') || ua.includes('opr/')) {
    browser = 'Opera';
    const operaMatch = ua.match(/(?:opera|opr)\/(\d+)/);
    if (operaMatch) browser = `Opera ${operaMatch[1]}`;
  }

  // Detect Device Type
  let deviceType: string | undefined;
  let deviceName: string | undefined;

  if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
    deviceType = 'mobile';

    // Try to extract specific device models
    if (ua.includes('iphone')) {
      const iphoneMatch = ua.match(/iphone\s?(\w+)?/);
      deviceName = iphoneMatch ? `iPhone ${iphoneMatch[1] || ''}`.trim() : 'iPhone';
    } else if (ua.includes('ipad')) {
      deviceName = 'iPad';
      deviceType = 'tablet';
    } else if (ua.includes('android')) {
      // Try to extract Android device name
      const androidDeviceMatch = ua.match(/\((.*?)\)/);
      if (androidDeviceMatch) {
        const deviceInfo = androidDeviceMatch[1];
        const deviceParts = deviceInfo.split(';').map(part => part.trim());

        // Look for device model (usually the last meaningful part)
        for (let i = deviceParts.length - 1; i >= 0; i--) {
          const part = deviceParts[i];
          if (
            part &&
            !part.includes('android') &&
            !part.includes('mobile') &&
            !part.includes('webkit') &&
            !part.includes('build') &&
            part.length > 2 &&
            part.length < 50
          ) {
            deviceName = part;
            break;
          }
        }
      }

      if (!deviceName) {
        deviceName = 'Android Device';
      }
    }
  } else if (ua.includes('tablet') || ua.includes('ipad')) {
    deviceType = 'tablet';
    if (ua.includes('ipad')) {
      deviceName = 'iPad';
    } else {
      deviceName = 'Tablet';
    }
  } else {
    deviceType = 'desktop';
    deviceName = `${operatingSystem || 'Desktop'} Computer`;
  }

  return {
    platform,
    deviceName,
    browser,
    operatingSystem,
    deviceType,
  };
}

/**
 * Get geolocation data from client-sent headers
 */
function getGeolocationFromHeaders(req: Request): {
  latitude?: number;
  longitude?: number;
  city?: string;
  country?: string;
  timezone?: string;
} {
  const lat = req.headers['x-latitude'];
  const lng = req.headers['x-longitude'];
  const city = req.headers['x-city'];
  const country = req.headers['x-country'];
  const timezone = req.headers['x-timezone'];

  let latitude: number | undefined;
  let longitude: number | undefined;

  if (lat && lng && typeof lat === 'string' && typeof lng === 'string') {
    const parsedLat = parseFloat(lat);
    const parsedLng = parseFloat(lng);

    // Validate coordinates
    if (
      !isNaN(parsedLat) &&
      !isNaN(parsedLng) &&
      parsedLat >= -90 &&
      parsedLat <= 90 &&
      parsedLng >= -180 &&
      parsedLng <= 180
    ) {
      latitude = parsedLat;
      longitude = parsedLng;
    }
  }

  return {
    latitude,
    longitude,
    city: typeof city === 'string' ? city : undefined,
    country: typeof country === 'string' ? country : undefined,
    timezone: typeof timezone === 'string' ? timezone : undefined,
  };
}

/**
 * Get device ID from request headers or generate a fallback
 * This is typically provided by mobile apps or can be derived from browser fingerprinting
 */
export function extractDeviceId(req: Request): string | undefined {
  // Check common device ID headers
  const deviceId =
    req.headers['x-device-id'] || req.headers['device-id'] || req.headers['x-client-id'];

  if (deviceId && typeof deviceId === 'string') {
    return deviceId;
  }

  // For web browsers, you might want to generate a stable device ID
  // based on user agent + IP (though this is less reliable)
  // For now, we'll return undefined and let the calling code decide
  return undefined;
}

/**
 * Extract Firebase device token from request headers
 */
export function extractFirebaseDeviceToken(req: Request): string | undefined {
  const token =
    req.headers['x-firebase-token'] ||
    req.headers['firebase-token'] ||
    req.headers['x-device-token'];

  return typeof token === 'string' ? token : undefined;
}

/**
 * Extract complete request information including IP, device, and geolocation
 *
 * @param req - Express request object
 * @returns Request information with geolocation data
 */
export function extractRequestInfo(req: Request): RequestInfo {
  const userAgent = req.headers['user-agent'] || '';
  const { ipv4, ipv6 } = extractIpAddresses(req);
  const userAgentInfo = parseUserAgent(userAgent);

  // Get geolocation from client headers
  const geo = getGeolocationFromHeaders(req);

  return {
    ipv4,
    ipv6,
    userAgent,
    platform: userAgentInfo.platform,
    deviceName: userAgentInfo.deviceName,
    browser: userAgentInfo.browser,
    operatingSystem: userAgentInfo.operatingSystem,
    deviceType: userAgentInfo.deviceType,
    latitude: geo.latitude,
    longitude: geo.longitude,
    city: geo.city,
    country: geo.country,
    timezone: geo.timezone,
  };
}
