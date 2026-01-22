/**
 * Push Notification Debug Utilities
 * Helper functions for debugging Firebase Cloud Messaging issues
 */

/**
 * Comprehensive Firebase debugging utility
 */
class PushNotificationDebugger {
  constructor() {
    this.logs = [];
    this.maxLogs = 100;
  }

  /**
   * Log message with timestamp
   */
  log(message, data = null) {
    const entry = {
      timestamp: new Date().toISOString(),
      message,
      data,
    };

    this.logs.push(entry);

    // Keep only the latest logs
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }

    console.log(`[PushDebug] ${message}`, data || '');
  }

  /**
   * Get current browser information
   */
  getBrowserInfo() {
    const info = {
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      language: navigator.language,
      onLine: navigator.onLine,
      secureContext: window.isSecureContext,
      serviceWorkerSupported: 'serviceWorker' in navigator,
      notificationsSupported: 'Notification' in window,
      pushManagerSupported: 'PushManager' in window,
    };

    this.log('Browser Info', info);
    return info;
  }

  /**
   * Check Firebase configuration
   */
  checkFirebaseConfig() {
    // Check for Firebase app using modern SDK structure
    const hasFirebaseApp = !!(window.firebase?.app || (window.firebase?.apps && window.firebase.apps.length > 0));

    const checks = {
      firebaseApp: hasFirebaseApp,
      messagingInitialized: !!window.fcmMessaging,
      vapidKeyConfigured: !!window.firebaseVapidKey,
      configValid: false,
    };

    // Get Firebase config from the appropriate source
    let config = null;
    if (window.firebase?.app) {
      config = window.firebase.app.options;
    } else if (window.firebase?.options) {
      config = window.firebase.options;
    }

    if (config) {
      checks.configValid = !!(
        config.apiKey &&
        config.authDomain &&
        config.projectId &&
        config.messagingSenderId &&
        config.appId
      );

      this.log('Firebase Configuration', {
        projectId: config.projectId,
        messagingSenderId: config.messagingSenderId,
        appId: config.appId,
        valid: checks.configValid,
      });
    }

    this.log('Firebase Setup Status', checks);
    return checks;
  }

  /**
   * Check notification permission status
   */
  checkNotificationPermission() {
    const status = Notification.permission;
    const info = {
      status,
      granted: status === 'granted',
      denied: status === 'denied',
      default: status === 'default',
      canRequest: status === 'default',
    };

    this.log('Notification Permission', info);
    return info;
  }

  /**
   * Check service worker registration
   */
  async checkServiceWorker() {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      const swInfo = {
        registered: registrations.length > 0,
        count: registrations.length,
        scopes: registrations.map(reg => reg.scope),
        active: registrations.some(reg => reg.active),
        installing: registrations.some(reg => reg.installing),
        waiting: registrations.some(reg => reg.waiting),
      };

      this.log('Service Worker Status', swInfo);
      return swInfo;
    } catch (error) {
      this.log('Service Worker Check Failed', { error: error.message });
      return { error: error.message, registered: false };
    }
  }

  /**
   * Check FCM token status
   */
  checkFCMToken() {
    const token = window.currentFCMToken;
    const info = {
      hasToken: !!token,
      tokenLength: token ? token.length : 0,
      tokenPrefix: token ? token.substring(0, 20) + '...' : 'none',
      tokenFormat: this.validateTokenFormat(token),
    };

    this.log('FCM Token Status', info);
    return info;
  }

  /**
   * Validate FCM token format
   */
  validateTokenFormat(token) {
    if (!token) return { valid: false, reason: 'No token' };

    if (token.length < 100) {
      return { valid: false, reason: 'Token too short' };
    }

    if (!token.includes(':')) {
      return { valid: false, reason: 'Invalid format - missing colon separator' };
    }

    const parts = token.split(':');
    if (parts.length !== 2) {
      return { valid: false, reason: 'Invalid format - wrong number of parts' };
    }

    return { valid: true };
  }

  /**
   * Test Firebase connectivity
   */
  async testFirebaseConnectivity() {
    if (!window.fcmMessaging) {
      this.log('Firebase not initialized', { error: 'No messaging instance' });
      return { success: false, error: 'Firebase not initialized' };
    }

    try {
      // Test by getting current token (non-destructive)
      const currentToken = await this.getTokenSafely();

      this.log('Firebase Connectivity Test', {
        success: !!currentToken,
        hasToken: !!currentToken,
        tokenLength: currentToken ? currentToken.length : 0,
      });

      return {
        success: !!currentToken,
        hasToken: !!currentToken,
        tokenLength: currentToken ? currentToken.length : 0,
      };
    } catch (error) {
      this.log('Firebase Connectivity Test Failed', { error: error.message });
      return { success: false, error: error.message };
    }
  }

  /**
   * Safely get token without user interaction
   */
  async getTokenSafely() {
    if (!window.fcmMessaging) return null;

    try {
      // Try to get existing token
      return await window.fcmMessaging.getToken({
        vapidKey: window.firebaseVapidKey
      });
    } catch (error) {
      this.log('Get token failed', { error: error.message });
      return null;
    }
  }

  /**
   * Generate debug report
   */
  async generateDebugReport() {
    const report = {
      timestamp: new Date().toISOString(),
      browserInfo: this.getBrowserInfo(),
      firebaseConfig: this.checkFirebaseConfig(),
      notificationPermission: this.checkNotificationPermission(),
      serviceWorker: await this.checkServiceWorker(),
      fcmToken: this.checkFCMToken(),
      firebaseConnectivity: await this.testFirebaseConnectivity(),
      recentLogs: this.logs.slice(-20),
    };

    return report;
  }

  /**
   * Run comprehensive diagnostic
   */
  async runDiagnostic() {
    this.log('Starting comprehensive diagnostic...');

    const report = await this.generateDebugReport();

    // Calculate overall health score
    const checks = [
      report.browserInfo.serviceWorkerSupported,
      report.browserInfo.notificationsSupported,
      report.firebaseConfig.firebaseApp,
      report.firebaseConfig.messagingInitialized,
      report.firebaseConfig.configValid,
      report.notificationPermission.granted,
      report.serviceWorker.registered,
      report.fcmToken.hasToken,
      report.firebaseConnectivity.success,
    ];

    const healthScore = (checks.filter(Boolean).length / checks.length) * 100;

    report.healthScore = healthScore;
    report.issues = this.identifyIssues(report);

    this.log('Diagnostic Complete', {
      healthScore: Math.round(healthScore),
      issuesCount: report.issues.length,
    });

    return report;
  }

  /**
   * Identify common issues from diagnostic report
   */
  identifyIssues(report) {
    const issues = [];

    if (!report.browserInfo.serviceWorkerSupported) {
      issues.push({
        severity: 'high',
        message: 'Service Worker not supported in this browser',
        solution: 'Use a modern browser like Chrome, Firefox, or Edge',
      });
    }

    if (!report.browserInfo.notificationsSupported) {
      issues.push({
        severity: 'high',
        message: 'Push notifications not supported',
        solution: 'Use a modern browser with notification support',
      });
    }

    if (!report.firebaseConfig.firebaseApp) {
      issues.push({
        severity: 'high',
        message: 'Firebase not initialized',
        solution: 'Check Firebase configuration and service account setup',
      });
    }

    if (!report.notificationPermission.granted) {
      issues.push({
        severity: 'medium',
        message: 'Notification permission not granted',
        solution: 'Click "Request Permission" button and allow notifications',
      });
    }

    if (!report.serviceWorker.registered) {
      issues.push({
        severity: 'high',
        message: 'Service Worker not registered',
        solution: 'Ensure firebase-messaging-sw.js is accessible at domain root',
      });
    }

    if (!report.fcmToken.hasToken) {
      issues.push({
        severity: 'medium',
        message: 'No FCM token available',
        solution: 'Request notification permission and get FCM token',
      });
    }

    if (!report.firebaseConnectivity.success) {
      issues.push({
        severity: 'high',
        message: 'Firebase connectivity test failed',
        solution: 'Check VAPID key configuration and Firebase project settings',
      });
    }

    return issues;
  }

  /**
   * Export logs for debugging
   */
  exportLogs() {
    const logData = {
      timestamp: new Date().toISOString(),
      logs: this.logs,
      browserInfo: this.getBrowserInfo(),
    };

    const blob = new Blob([JSON.stringify(logData, null, 2)], {
      type: 'application/json',
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `push-notification-debug-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    this.log('Debug logs exported');
  }

  /**
   * Clear all logs
   */
  clearLogs() {
    this.logs = [];
    this.log('Debug logs cleared');
  }
}

// Create global instance
window.pushNotificationDebugger = new PushNotificationDebugger();

// Auto-run initial diagnostic when page loads
window.addEventListener('load', async () => {
  setTimeout(async () => {
    const report = await window.pushNotificationDebugger.runDiagnostic();

    // Log results to console for easy debugging
    console.group('🔔 Push Notification Diagnostic Report');
    console.log('Health Score:', Math.round(report.healthScore) + '%');
    console.log('Issues Found:', report.issues.length);

    if (report.issues.length > 0) {
      console.warn('Issues:', report.issues);
    }

    console.log('Full Report:', report);
    console.groupEnd();
  }, 2000);
});