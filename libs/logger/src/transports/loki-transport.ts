import TransportStream from 'winston-transport';

/**
 * Transport for sending logs to Grafana Loki
 */
export class LokiTransport extends TransportStream {
  private readonly url: string;
  private readonly labels: Record<string, string>;
  private readonly auth?: { username: string; password: string };
  private readonly batchInterval: number;
  private readonly maxBatchSize: number;
  private logBatch: Array<{
    timestamp: string;
    line: string;
  }> = [];
  private batchTimeout?: NodeJS.Timeout;

  constructor(
    options: TransportStream.TransportStreamOptions & {
      url: string;
      labels?: Record<string, string>;
      auth?: { username: string; password: string };
      batchInterval?: number;
      maxBatchSize?: number;
    },
  ) {
    super(options);

    this.url = options.url;
    this.labels = options.labels || { app: 'blackjet-app' };
    this.auth = options.auth;
    this.batchInterval = options.batchInterval || 5000; // 5 seconds default
    this.maxBatchSize = options.maxBatchSize || 100; // 100 logs default

    // Start the batch sending process
    this.startBatchProcessing();
  }

  /**
   * Log handler called by Winston
   */
  override log(info: Record<string, unknown>, callback: () => void): void {
    // Prepare timestamp in Loki format (nanoseconds)
    const timestamp = `${Date.now()}000000`; // Milliseconds to nanoseconds

    // Stringify the log entry
    const line = JSON.stringify({
      level: info.level,
      message: info.message,
      service: info.service,
      ...this.omitInternalFields(info),
    });

    // Add to batch
    this.logBatch.push({ timestamp, line });

    // If batch reaches max size, send immediately
    if (this.logBatch.length >= this.maxBatchSize) {
      this.sendBatch();
    }

    callback();
  }

  /**
   * Start the batch processing timer
   */
  private startBatchProcessing(): void {
    this.batchTimeout = setInterval(() => {
      if (this.logBatch.length > 0) {
        this.sendBatch();
      }
    }, this.batchInterval);
  }

  /**
   * Send the current batch to Loki
   */
  private async sendBatch(): Promise<void> {
    if (this.logBatch.length === 0) {
      return;
    }

    const currentBatch = [...this.logBatch];
    this.logBatch = [];

    // Prepare the Loki payload
    const payload = {
      streams: [
        {
          stream: this.labels,
          values: currentBatch.map(item => [item.timestamp, item.line]),
        },
      ],
    };

    try {
      // Get authorization header if auth is provided
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (this.auth) {
        const encoded = Buffer.from(`${this.auth.username}:${this.auth.password}`).toString(
          'base64',
        );
        headers['Authorization'] = `Basic ${encoded}`;
      }

      // Send logs to Loki using dynamic import
      const { default: fetch } = await import('node-fetch');
      const response = await fetch(`${this.url}/loki/api/v1/push`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Failed to send logs to Loki: ${response.status} - ${errorText}`);
      }
    } catch (error) {
      console.error('Error sending logs to Loki:', error);
    }
  }

  /**
   * Clean up internal fields that shouldn't be sent to Loki
   */
  private omitInternalFields(info: Record<string, unknown>): Record<string, unknown> {
    const result = { ...info };

    // Remove internal Winston fields
    const fieldsToOmit = [
      'level',
      'message',
      'splat',
      'service',
      'timestamp',
      'ms',
      'print',
      'label',
    ];

    fieldsToOmit.forEach(field => {
      delete result[field];
    });

    return result;
  }

  /**
   * Clean up when the transport is closed
   */
  override close(): void {
    if (this.batchTimeout) {
      clearInterval(this.batchTimeout);
    }

    // Send any remaining logs
    if (this.logBatch.length > 0) {
      this.sendBatch();
    }
  }
}
