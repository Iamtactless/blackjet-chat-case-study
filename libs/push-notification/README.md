# @blackjet/push-notification

Enterprise-grade Firebase Cloud Messaging SDK for TypeScript with built-in database tracking, retry logic, and comprehensive error handling.

## Features

- ✅ **Easy to Use**: Simple, intuitive API
- ✅ **Type-Safe**: Full TypeScript support with comprehensive types
- ✅ **Reliable**: Built-in retry logic with exponential backoff
- ✅ **Scalable**: Batch processing for thousands of tokens
- ✅ **Observable**: PostgreSQL integration for tracking notifications
- ✅ **Production-Ready**: Extensive error handling and logging
- ✅ **Well-Tested**: >95% code coverage
- ✅ **Flexible**: Support for topics, conditions, and custom data

## Installation

```bash
pnpm install @blackjet/push-notification
```

## Quick Start

```typescript
import { PushNotificationClient } from '@blackjet/push-notification';
import { createDatabaseClient } from '@blackjet/database';

// Initialize database
const database = createDatabaseClient({
  main: {
    url: databaseUrl,
    ssl: databaseSsl,
  },
  payment: {
    url: paymentDatabaseUrl,
    ssl: paymentDatabaseSsl,
  },
});

const client = new PushNotificationClient({
  firebaseCredentials: {
    projectId: 'your-project-id',
    clientEmail: 'your-service-account@project.iam.gserviceaccount.com',
    privateKey: '-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n',
  },
  database,
  enableDatabaseLogging: false, // Optional
  verbose: false, // Optional
});

// Send notification
const response = await client.send({
  tokens: ['device-token-1', 'device-token-2'],
  content: {
    title: 'Hello World',
    body: 'This is a test notification',
    image: 'https://example.com/image.png',
  },
  data: {
    userId: '12345',
    action: 'open_chat',
  },
});

console.log(`Sent: ${response.successCount}, Failed: ${response.failureCount}`);
```

## Configuration

### Basic Configuration

```typescript
const client = new PushNotificationClient({
  firebaseCredentials: {
    projectId: 'your-project-id',
    clientEmail: 'your-email@project.iam.gserviceaccount.com',
    privateKey: 'your-private-key',
  },
});
```

### Full Configuration

```typescript 
const client = new PushNotificationClient({
  firebaseCredentials: {
    projectId: 'your-project-id',
    clientEmail: 'your-email@project.iam.gserviceaccount.com',
    privateKey: 'your-private-key',
  },
  database,
  enableDatabaseLogging: true,
  batchSize: 500,
  retry: {
    maxAttempts: 3,
    initialDelay: 1000,
    maxDelay: 10000,
    backoffMultiplier: 2,
  },
  verbose: true,
});
```

## Usage Examples

### Send to Multiple Devices

```typescript
const response = await client.send({
  tokens: ['token1', 'token2', 'token3'],
  content: {
    title: 'New Message',
    body: 'You have a new message',
  },
});
```

### Send with Platform-Specific Options

```typescript
await client.send({
  tokens: ['token1'],
  content: {
    title: 'Platform Specific',
    body: 'Different behavior per platform',
  },
  android: {
    priority: 'high',
    ttl: 3600,
    channelId: 'important',
  },
  apns: {
    priority: 10,
    badge: 1,
    sound: 'notification.mp3',
  },
});
```

### Get Notification History

```typescript
// Get notification by ID
const notification = await client.getNotificationById('notification-id');

// Get all notifications with pagination
const notifications = await client.getNotifications(50, 0);
```

### Error Handling

```typescript
import {
  PushNotificationError,
  ValidationError,
  FirebaseError,
  DatabaseError,
} from '@blackjet/push-notification';

try {
  await client.send(request);
} catch (error) {
  if (error instanceof ValidationError) {
    console.error('Invalid request:', error.details);
  } else if (error instanceof FirebaseError) {
    console.error('Firebase error:', error.message);
  } else if (error instanceof DatabaseError) {
    console.error('Database error:', error.message);
  }
}
```

## API Reference
### PushNotificationClient
#### Methods
- `send(request: SendNotificationRequest): Promise<SendNotificationResponse>`
- `sendToTopic(topic: string, request): Promise<string>`
- `sendToCondition(condition: string, request): Promise<string>`
- `getNotificationById(id: string): Promise<NotificationRecord | null>`
- `getNotifications(limit?, offset?): Promise<NotificationRecord[]>`
- `healthCheck(): Promise<{firebase: boolean, database: boolean | null}>`
- `close(): Promise<void>`

## Performance
- Batch Processing: Automatically splits large token lists into optimal batches
- Connection Pooling: Efficient database connection management
- Retry Logic: Exponential backoff for transient failures
- Concurrent Requests: Process multiple batches efficiently
## Security Best Practices
- Never commit credentials: Use environment variables
- Use service accounts: Don't use user credentials
- Rotate keys regularly: Firebase service account keys
- Use SSL: Enable SSL for database connections in production
- Validate input: The SDK validates all inputs automatically

## License
MIT

## Example Environment Variables

### .env.example
```bash
# Firebase Configuration
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=your-email@project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# Application Configuration
ENABLE_DB_LOGGING=true
BATCH_SIZE=500
VERBOSE_LOGGING=false

# Test Database (for integration tests)
TEST_DATABASE_URL=postgresql://postgres:password@localhost:5432/push_notifications_test
```

