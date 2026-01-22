import { Logger } from '@blackjet/logger';
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Redis, RedisOptions } from 'ioredis';
import { Observable, Observer } from 'rxjs';
import { filter, map } from 'rxjs/operators';

import { ConfigService } from '~/shared/config/config.service';
import { RedisSocketEventSendDTO } from '~/shared/infrastructure/redis-propagator/dto/socket-event-send.dto';

export interface RedisSubscribeMessage {
  readonly message: string;
  readonly channel: string;
}

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private pubClient: Redis;
  private subClient: Redis;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    // Initialize the subscriber client for Pub/Sub
    await this.initializePubClient();
    await this.initializeSubClient();
  }

  async onModuleDestroy() {
    await this.disconnect();
  }

  async initializePubClient(): Promise<void> {
    try {
      const redisOptions: RedisOptions = {
        host: this.configService.get('REDIS_HOST'),
        port: this.configService.get('REDIS_PORT'),
        password: this.configService.get('REDIS_PASSWORD'),
        db: this.configService.get('REDIS_DB'),
      };

      // Add TLS configuration if enabled
      if (this.configService.get('REDIS_TLS_ENABLED') === 'true') {
        redisOptions.tls = {};

        if (
          this.configService.get('REDIS_TLS_REJECT_UNAUTHORIZED') === 'true'
        ) {
          redisOptions.tls.rejectUnauthorized = true;
        } else {
          redisOptions.tls.rejectUnauthorized = false;
        }

        const serverName = this.configService.get('REDIS_TLS_SERVERNAME');
        if (serverName) {
          redisOptions.tls.servername = serverName;
        }
      }

      // Create publisher client
      this.pubClient = new Redis(redisOptions);

      this.pubClient.on('error', (err) => {
        this.logger.error('Redis publisher client error', { error: err });
      });

      this.pubClient.on('connect', () => {
        this.logger.info('Redis publisher client connected');
      });

      this.pubClient.on('ready', () => {
        this.logger.info('Redis publisher client ready');
      });

      // Wait for the client to be ready
      await new Promise<void>((resolve, reject) => {
        if (this.pubClient.status === 'ready') {
          resolve();
        } else {
          this.pubClient.once('ready', () => resolve());
          this.pubClient.once('error', (err) => reject(err));
        }
      });

      this.logger.info('Redis publisher client initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize Redis publisher client', {
        error,
      });
      throw error; // Re-throw to prevent app from starting with broken Redis
    }
  }

  async initializeSubClient(): Promise<void> {
    try {
      const redisOptions: RedisOptions = {
        host: this.configService.get('REDIS_HOST'),
        port: this.configService.get('REDIS_PORT'),
        password: this.configService.get('REDIS_PASSWORD'),
        db: this.configService.get('REDIS_DB'),
      };

      // Add TLS configuration if enabled
      if (this.configService.get('REDIS_TLS_ENABLED') === 'true') {
        redisOptions.tls = {};

        if (
          this.configService.get('REDIS_TLS_REJECT_UNAUTHORIZED') === 'true'
        ) {
          redisOptions.tls.rejectUnauthorized = true;
        } else {
          redisOptions.tls.rejectUnauthorized = false;
        }

        const serverName = this.configService.get('REDIS_TLS_SERVERNAME');
        if (serverName) {
          redisOptions.tls.servername = serverName;
        }
      }

      // Create subscriber client
      this.subClient = new Redis(redisOptions);

      this.subClient.on('error', (err) => {
        this.logger.error('Redis subscriber client error', { error: err });
      });

      this.subClient.on('connect', () => {
        this.logger.info('Redis subscriber client connected');
      });

      this.subClient.on('ready', () => {
        this.logger.info('Redis subscriber client ready');
      });

      // Wait for the client to be ready
      await new Promise<void>((resolve, reject) => {
        if (this.subClient.status === 'ready') {
          resolve();
        } else {
          this.subClient.once('ready', () => resolve());
          this.subClient.once('error', (err) => reject(err));
        }
      });

      this.logger.info('Redis subscriber client initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize Redis subscriber client', {
        error,
      });
      throw error; // Re-throw to prevent app from starting with broken Redis
    }
  }

  private async disconnect(): Promise<void> {
    if (this.pubClient) {
      await this.pubClient.quit();
      this.logger.info('Redis publisher client disconnected');
    }
    if (this.subClient) {
      await this.subClient.quit();
      this.logger.info('Redis subscriber client disconnected');
    }
  }

  // Pub/Sub operations
  async publish(channel: string, value: unknown): Promise<number> {
    if (!this.pubClient) {
      throw new Error('Publisher client not initialized');
    }

    // eslint-disable-next-line @typescript-eslint/no-misused-promises
    return new Promise<number>((resolve, reject) => {
      return this.pubClient.publish(
        channel,
        JSON.stringify(value),
        (error, reply) => {
          if (error) {
            return reject(error);
          }

          return resolve(reply!);
        },
      );
    });
  }

  fromEvent<T extends RedisSocketEventSendDTO>(
    eventName: string,
  ): Observable<T> {
    // Use the dedicated subscriber client
    if (!this.subClient) {
      this.logger.error('Subscriber client not initialized');
      return new Observable<T>((observer) => {
        observer.error(new Error('Subscriber client not initialized'));
      });
    }

    void this.subClient.subscribe(eventName);

    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return Observable.create((observer: Observer<RedisSubscribeMessage>) =>
      this.subClient.on('message', (channel, message) =>
        observer.next({ channel, message }),
      ),
    ).pipe(
      filter(({ channel }) => channel === eventName),
      // eslint-disable-next-line @typescript-eslint/no-unsafe-return
      map(({ message }) => JSON.parse(message)),
    );
  }
}
