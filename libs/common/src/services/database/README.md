# Database Service and Module

A flexible, reusable database service and module for NestJS applications that wraps the
`@blackjet/database` client with configurable options for main and payment databases.

## Features

- **Configurable Databases** - Choose which databases each app needs (main, payment, or both)
- **Lifecycle Management** - Automatic connection on init, disconnection on destroy
- **Health Checks** - Optional health checks on initialization
- **Type-Safe** - Full TypeScript support with Drizzle ORM
- **Global or Feature-Scoped** - Use globally or create feature-specific instances
- **Flexible Configuration** - Use ConfigService or direct configuration
- **Zero Breaking Changes** - Maintains complete API compatibility with existing code
- **Testable** - Easy to mock and test with dependency injection

## Table of Contents

- [Quick Start](#quick-start)
- [Usage Examples](#usage-examples)
  - [Global Database (Most Common)](#global-database-most-common)
  - [Feature-Specific Database](#feature-specific-database)
  - [Direct Configuration](#direct-configuration)
  - [Standalone Usage](#standalone-usage)
- [Working with Databases](#working-with-databases)
  - [Basic Queries](#basic-queries)
  - [Transactions](#transactions)
  - [Both Databases (SEC API)](#both-databases-sec-api)
- [Testing](#testing)
- [API Reference](#api-reference)
- [Migration Guide](#migration-guide)
- [Application Examples](#application-examples)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)

## Quick Start

```typescript
// app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule, DatabaseModule } from '@blackjet/common';
import { configSchema } from './config/config.schema';

@Module({
  imports: [
    ConfigModule.forRoot({
      configSchema,
      isGlobal: true,
    }),
    DatabaseModule.forRoot({
      databases: { main: true, payment: false }, // Configure what you need
      healthCheckOnInit: true,
      isGlobal: true,
    }),
  ],
})
export class AppModule {}

// your.service.ts
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@blackjet/common';

@Injectable()
export class YourService {
  constructor(private readonly databaseService: DatabaseService) {}

  async getUsers() {
    // Same API as before!
    return this.databaseService.mainDb.select().from(this.databaseService.schema.users);
  }
}
```

## Usage Examples

### Global Database (Most Common)

This is the most common pattern used by chat-api, admin-api, and app-api:

```typescript
// app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule, DatabaseModule } from '@blackjet/common';
import { configSchema } from './config/config.schema';

@Module({
  imports: [
    ConfigModule.forRoot({
      configSchema,
      isGlobal: true,
    }),
    DatabaseModule.forRoot({
      databases: { main: true, payment: false }, // Only main database
      healthCheckOnInit: true,
      serviceName: 'ChatDatabase', // Custom name for logging
      isGlobal: true, // Makes DatabaseService available everywhere
    }),
  ],
})
export class AppModule {}
```

### Feature-Specific Database

Create isolated database connections for specific features:

```typescript
// analytics.module.ts
import { Module, Injectable, Inject } from '@nestjs/common';
import { DatabaseModule, DatabaseService } from '@blackjet/common';

const ANALYTICS_DB = Symbol('ANALYTICS_DB');

@Module({
  imports: [
    DatabaseModule.forFeature({
      token: ANALYTICS_DB,
      databases: { main: true, payment: false },
      serviceName: 'AnalyticsDatabase',
      // Optional: Use different env variables
      configKeys: {
        databaseUrl: 'ANALYTICS_DATABASE_URL',
        databaseSsl: 'ANALYTICS_DATABASE_SSL',
      },
    }),
  ],
  providers: [AnalyticsService],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}

@Injectable()
export class AnalyticsService {
  constructor(@Inject(ANALYTICS_DB) private readonly db: DatabaseService) {}

  async trackEvent(eventData: any) {
    await this.db.mainDb.insert(this.db.schema.events).values(eventData);
  }
}
```

### Direct Configuration

Use direct configuration without ConfigService:

```typescript
// test.module.ts
import { Module } from '@nestjs/common';
import { DatabaseModule } from '@blackjet/common';

@Module({
  imports: [
    DatabaseModule.forRootDirect({
      directConfigs: {
        main: {
          url: databaseUrl || 'postgresql://localhost:5432/mydb',
          ssl: false,
        },
        payment: {
          url: paymentDatabaseUrl || 'postgresql://localhost:5432/payment',
          ssl: false,
        },
      },
      databases: { main: true, payment: true },
      healthCheckOnInit: true,
      isGlobal: true,
    }),
  ],
})
export class TestModule {}
```

### Standalone Usage

Use outside of NestJS (scripts, migrations, CLI tools):

```typescript
// scripts/migrate-data.ts
import { createDatabaseService, createConfigService } from '@blackjet/common';
import { MainSchema } from '@blackjet/database';
import { configSchema } from '../src/config/config.schema';

async function migrateData() {
  // Option 1: With ConfigService
  const configService = createConfigService({
    configSchema,
    envFilePath: '.env',
  });

  const dbService = createDatabaseService(
    {
      databases: { main: true, payment: false },
      healthCheckOnInit: true,
      serviceName: 'MigrationScript',
    },
    configService,
  );

  try {
    // Connect to database
    await dbService.onModuleInit();
    console.log('Connected to database');

    // Perform migration
    const users = await dbService.mainDb.select().from(MainSchema.users).limit(100);

    console.log(`Processing ${users.length} users...`);

    // Batch operations with transactions
    await dbService.db.main.transaction(async tx => {
      for (const user of users) {
        await tx
          .update(MainSchema.users)
          .set({ migrated: true })
          .where(eq(MainSchema.users.id, user.id));
      }
    });

    console.log('Migration completed');
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  } finally {
    // Always disconnect when done
    await dbService.onModuleDestroy();
    console.log('Disconnected from database');
  }
}

// Run the migration
migrateData().catch(console.error);
```

## Working with Databases

### Basic Queries

```typescript
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@blackjet/common';
import { eq, and, gte } from 'drizzle-orm';

@Injectable()
export class UserService {
  constructor(private readonly databaseService: DatabaseService) {}

  // SELECT queries
  async getUsers() {
    const users = await this.databaseService.mainDb
      .select()
      .from(this.databaseService.schema.users)
      .where(eq(this.databaseService.schema.users.active, true))
      .orderBy(this.databaseService.schema.users.createdAt)
      .limit(10);

    return users;
  }

  // INSERT queries
  async createUser(userData: any) {
    const [user] = await this.databaseService.mainDb
      .insert(this.databaseService.schema.users)
      .values({
        name: userData.name,
        email: userData.email,
        active: true,
      })
      .returning();

    return user;
  }

  // UPDATE queries
  async updateUser(userId: string, updates: any) {
    const [updatedUser] = await this.databaseService.mainDb
      .update(this.databaseService.schema.users)
      .set(updates)
      .where(eq(this.databaseService.schema.users.id, userId))
      .returning();

    return updatedUser;
  }

  // DELETE queries
  async deleteUser(userId: string) {
    await this.databaseService.mainDb
      .delete(this.databaseService.schema.users)
      .where(eq(this.databaseService.schema.users.id, userId));
  }

  // Complex queries with joins
  async getUserWithProfile(userId: string) {
    const result = await this.databaseService.mainDb
      .select({
        user: this.databaseService.schema.users,
        profile: this.databaseService.schema.userProfiles,
      })
      .from(this.databaseService.schema.users)
      .leftJoin(
        this.databaseService.schema.userProfiles,
        eq(this.databaseService.schema.users.id, this.databaseService.schema.userProfiles.userId),
      )
      .where(eq(this.databaseService.schema.users.id, userId));

    return result[0];
  }
}
```

### Transactions

```typescript
@Injectable()
export class OrderService {
  constructor(private readonly databaseService: DatabaseService) {}

  async createOrderWithItems(orderData: any) {
    // Use transactions for atomic operations
    return this.databaseService.db.main.transaction(async tx => {
      // Create order
      const [order] = await tx
        .insert(this.databaseService.schema.orders)
        .values({
          userId: orderData.userId,
          totalAmount: orderData.totalAmount,
          status: 'pending',
        })
        .returning();

      // Create order items
      const orderItems = await tx
        .insert(this.databaseService.schema.orderItems)
        .values(
          orderData.items.map((item: any) => ({
            orderId: order.id,
            productId: item.productId,
            quantity: item.quantity,
            price: item.price,
          })),
        )
        .returning();

      // Update user's order count
      await tx
        .update(this.databaseService.schema.users)
        .set({
          orderCount: sql`${this.databaseService.schema.users.orderCount} + 1`,
        })
        .where(eq(this.databaseService.schema.users.id, orderData.userId));

      return {
        order,
        items: orderItems,
      };
    });
  }

  // Nested transactions
  async processPaymentWithOrder(paymentData: any) {
    return this.databaseService.db.main.transaction(async tx => {
      // Process payment in a nested transaction
      const payment = await tx.transaction(async nestedTx => {
        const [payment] = await nestedTx
          .insert(this.databaseService.schema.payments)
          .values(paymentData)
          .returning();

        // Validate payment
        if (payment.amount < 0) {
          throw new Error('Invalid payment amount');
        }

        return payment;
      });

      // Update order status
      await tx
        .update(this.databaseService.schema.orders)
        .set({ status: 'paid', paymentId: payment.id })
        .where(eq(this.databaseService.schema.orders.id, paymentData.orderId));

      return payment;
    });
  }
}
```

### Both Databases (SEC API)

```typescript
// For apps that need both databases (e.g., sec-api)
@Injectable()
export class PaymentService {
  constructor(private readonly databaseService: DatabaseService) {}

  async processPayment(userId: string, cardData: any, amount: number) {
    // Get user from main database
    const [user] = await this.databaseService.mainDb
      .select()
      .from(this.databaseService.schema.users)
      .where(eq(this.databaseService.schema.users.id, userId));

    if (!user) {
      throw new Error('User not found');
    }

    // Store payment info in payment database
    const [paymentRecord] = await this.databaseService.paymentDb
      .insert(this.databaseService.paymentSchema.ccds)
      .values({
        userId: user.id,
        cardNumber: cardData.number,
        expiryDate: cardData.expiry,
        amount,
        status: 'processing',
      })
      .returning();

    // Process with payment gateway...

    // Update payment status
    await this.databaseService.paymentDb
      .update(this.databaseService.paymentSchema.ccds)
      .set({ status: 'completed' })
      .where(eq(this.databaseService.paymentSchema.ccds.id, paymentRecord.id));

    // Update user balance in main database
    await this.databaseService.mainDb
      .update(this.databaseService.schema.users)
      .set({
        balance: sql`${this.databaseService.schema.users.balance} + ${amount}`,
      })
      .where(eq(this.databaseService.schema.users.id, userId));

    return {
      user,
      payment: paymentRecord,
    };
  }

  // Cross-database transaction (if needed)
  async transferFunds(fromUserId: string, toUserId: string, amount: number) {
    // Note: Cannot use single transaction across databases
    // Use compensating transactions pattern

    let mainTxSuccess = false;
    let paymentTxSuccess = false;

    try {
      // Transaction in main database
      await this.databaseService.db.main.transaction(async tx => {
        // Deduct from sender
        await tx
          .update(this.databaseService.schema.users)
          .set({
            balance: sql`${this.databaseService.schema.users.balance} - ${amount}`,
          })
          .where(eq(this.databaseService.schema.users.id, fromUserId));

        // Add to receiver
        await tx
          .update(this.databaseService.schema.users)
          .set({
            balance: sql`${this.databaseService.schema.users.balance} + ${amount}`,
          })
          .where(eq(this.databaseService.schema.users.id, toUserId));
      });

      mainTxSuccess = true;

      // Transaction in payment database
      await this.databaseService.db.payment.transaction(async tx => {
        await tx.insert(this.databaseService.paymentSchema.transfers).values({
          fromUserId,
          toUserId,
          amount,
          timestamp: new Date(),
        });
      });

      paymentTxSuccess = true;
    } catch (error) {
      // Compensating transaction if needed
      if (mainTxSuccess && !paymentTxSuccess) {
        // Rollback main database changes
        await this.rollbackTransfer(fromUserId, toUserId, amount);
      }
      throw error;
    }
  }
}
```

## Testing

### Mocking DatabaseService

```typescript
// user.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { DatabaseService } from '@blackjet/common';
import { UserService } from './user.service';

describe('UserService', () => {
  let service: UserService;
  let databaseService: DatabaseService;

  beforeEach(async () => {
    // Create mock database service
    const mockDatabaseService = {
      mainDb: {
        select: jest.fn().mockReturnThis(),
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([
          { id: '1', name: 'User 1' },
          { id: '2', name: 'User 2' },
        ]),
        insert: jest.fn().mockReturnThis(),
        values: jest.fn().mockReturnThis(),
        returning: jest.fn().mockResolvedValue([{ id: '3', name: 'New User' }]),
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
      },
      schema: {
        users: 'users',
        userProfiles: 'userProfiles',
      },
      db: {
        main: {
          transaction: jest.fn(callback =>
            callback({
              insert: jest.fn().mockReturnThis(),
              values: jest.fn().mockReturnThis(),
              returning: jest.fn().mockResolvedValue([{ id: '4' }]),
              update: jest.fn().mockReturnThis(),
              set: jest.fn().mockReturnThis(),
              where: jest.fn().mockReturnThis(),
            }),
          ),
        },
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: DatabaseService,
          useValue: mockDatabaseService,
        },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
    databaseService = module.get<DatabaseService>(DatabaseService);
  });

  it('should get users', async () => {
    const users = await service.getUsers();

    expect(users).toHaveLength(2);
    expect(databaseService.mainDb.select).toHaveBeenCalled();
    expect(databaseService.mainDb.from).toHaveBeenCalledWith('users');
  });

  it('should create user', async () => {
    const userData = { name: 'New User', email: 'new@example.com' };
    const user = await service.createUser(userData);

    expect(user.id).toBe('3');
    expect(databaseService.mainDb.insert).toHaveBeenCalled();
    expect(databaseService.mainDb.values).toHaveBeenCalledWith(
      expect.objectContaining({
        name: userData.name,
        email: userData.email,
        active: true,
      }),
    );
  });

  it('should handle transactions', async () => {
    const orderData = {
      userId: '1',
      totalAmount: 100,
      items: [{ productId: 'p1', quantity: 2, price: 50 }],
    };

    const result = await service.createOrderWithItems(orderData);

    expect(databaseService.db.main.transaction).toHaveBeenCalled();
    expect(result.order.id).toBe('4');
  });
});
```

### Integration Testing

```typescript
// user.service.integration.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule, DatabaseModule } from '@blackjet/common';
import { UserService } from './user.service';
import { testConfigSchema } from '../test/config.schema';

describe('UserService Integration', () => {
  let service: UserService;
  let module: TestingModule;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          configSchema: testConfigSchema,
          envFilePath: '.env.test',
        }),
        DatabaseModule.forRoot({
          databases: { main: true, payment: false },
          healthCheckOnInit: false, // Skip health check in tests
        }),
      ],
      providers: [UserService],
    }).compile();

    service = module.get<UserService>(UserService);

    // Initialize database connection
    const databaseService = module.get<DatabaseService>(DatabaseService);
    await databaseService.onModuleInit();
  });

  afterAll(async () => {
    // Clean up database connection
    const databaseService = module.get<DatabaseService>(DatabaseService);
    await databaseService.onModuleDestroy();
    await module.close();
  });

  it('should perform real database operations', async () => {
    // This test runs against a real test database
    const user = await service.createUser({
      name: 'Test User',
      email: 'test@example.com',
    });

    expect(user.id).toBeDefined();
    expect(user.name).toBe('Test User');

    // Clean up
    await service.deleteUser(user.id);
  });
});
```

## API Reference

### DatabaseService Properties

| Property        | Type                               | Description                                       |
| --------------- | ---------------------------------- | ------------------------------------------------- |
| `db`            | `DatabaseClientType`               | The raw database client from `@blackjet/database` |
| `mainDb`        | `MainDatabaseType \| undefined`    | Main database connection (if enabled)             |
| `paymentDb`     | `PaymentDatabaseType \| undefined` | Payment database connection (if enabled)          |
| `schema`        | `MainSchema`                       | Main database schema from `@blackjet/database`    |
| `paymentSchema` | `PaymentSchema`                    | Payment database schema from `@blackjet/database` |

### DatabaseService Methods

| Method                 | Returns               | Description                                             |
| ---------------------- | --------------------- | ------------------------------------------------------- |
| `getMainDb()`          | `MainDatabaseType`    | Get main database (throws if not enabled)               |
| `getPaymentDb()`       | `PaymentDatabaseType` | Get payment database (throws if not enabled)            |
| `isMainDbHealthy()`    | `Promise<boolean>`    | Check main database health                              |
| `isPaymentDbHealthy()` | `Promise<boolean>`    | Check payment database health                           |
| `reconnect()`          | `Promise<void>`       | Reconnect to all databases                              |
| `onModuleInit()`       | `Promise<void>`       | Initialize connections (called automatically by NestJS) |
| `onModuleDestroy()`    | `Promise<void>`       | Close connections (called automatically by NestJS)      |

### Configuration Options

```typescript
interface DatabaseModuleOptions {
  // Which databases to connect to
  databases?: {
    main?: boolean; // default: true
    payment?: boolean; // default: false
  };

  // Custom logger name for debugging
  serviceName?: string; // default: 'DatabaseService'

  // Perform health check on initialization
  healthCheckOnInit?: boolean; // default: true

  // Make service available globally
  isGlobal?: boolean; // default: false

  // Configuration source
  configSource?: 'config' | 'direct'; // default: 'config'

  // Direct database configurations (when configSource is 'direct')
  directConfigs?: {
    main?: { url: string; ssl: boolean };
    payment?: { url: string; ssl: boolean };
  };

  // Custom config keys (when using ConfigService)
  configKeys?: {
    databaseUrl?: string; // default: 'DATABASE_URL'
    databaseSsl?: string; // default: 'DATABASE_SSL'
    paymentDatabaseUrl?: string; // default: 'PAYMENT_DATABASE_URL'
    paymentDatabaseSsl?: string; // default: 'PAYMENT_DATABASE_SSL'
  };
}
```

## Migration Guide

### From App-Specific to Generic DatabaseService

If you're currently using an app-specific `DatabaseService`, migration is straightforward:

#### Before (app-specific)

```typescript
// apps/chat-api/src/shared/infrastructure/database/database.service.ts
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { createDatabaseClient, MainSchema } from '@blackjet/database';
import { ConfigService } from '../../config/config.service';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  public db: ReturnType<typeof createDatabaseClient>;
  public mainDb: ReturnType<typeof this.db.main.getDb>;
  public readonly schema = MainSchema;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    const databaseConfigs = {
      main: {
        url: this.configService.get('DATABASE_URL'),
        ssl: this.configService.get('DATABASE_SSL') === 'true',
      },
    };

    this.db = createDatabaseClient(databaseConfigs);
    this.mainDb = this.db.main.getDb();

    await checkDatabaseHealth(this.mainDb);
  }

  async onModuleDestroy() {
    await this.db.closeAll();
  }
}

// In shared.module.ts
@Module({
  providers: [DatabaseService],
  exports: [DatabaseService],
})
export class SharedModule {}

// In your service
import { DatabaseService } from '../../shared/infrastructure/database/database.service';

@Injectable()
export class UserService {
  constructor(private readonly databaseService: DatabaseService) {}

  async getUsers() {
    return this.databaseService.mainDb.select().from(this.databaseService.schema.users);
  }
}
```

#### After (using @blackjet/common)

```typescript
// In shared.module.ts or app.module.ts
import { DatabaseModule } from '@blackjet/common';

@Module({
  imports: [
    DatabaseModule.forRoot({
      databases: { main: true, payment: false },
      isGlobal: true,
    }),
  ],
})
export class SharedModule {}

// In your service - ONLY THE IMPORT CHANGES!
import { DatabaseService } from '@blackjet/common';

@Injectable()
export class UserService {
  constructor(private readonly databaseService: DatabaseService) {}

  async getUsers() {
    // EXACTLY THE SAME CODE!
    return this.databaseService.mainDb.select().from(this.databaseService.schema.users);
  }
}
```

### What Stays the Same

✅ All database queries and operations  
✅ Access to `mainDb`, `paymentDb`, `schema`, `paymentSchema`  
✅ Transaction support  
✅ Auto-connect/disconnect lifecycle  
✅ All your existing service code

### What Changes

- Import source: `'./shared/infrastructure/database/database.service'` → `'@blackjet/common'`
- Module setup: Provider → Import DatabaseModule
- Configuration: Now flexible per application

### Step-by-Step Migration

1. **Update imports in your module:**

   ```typescript
   // Before
   import { DatabaseService } from './shared/infrastructure/database/database.service';

   // After
   import { DatabaseModule } from '@blackjet/common';
   ```

2. **Replace provider with module import:**

   ```typescript
   // Before
   providers: [DatabaseService];

   // After
   imports: [
     DatabaseModule.forRoot({
       /* options */
     }),
   ];
   ```

3. **Update service imports:**

   ```typescript
   // Before
   import { DatabaseService } from '../../shared/infrastructure/database/database.service';

   // After
   import { DatabaseService } from '@blackjet/common';
   ```

4. **Delete old database service file** (optional, after verification)

5. **Run tests to verify everything works**

## Application Examples

### Chat API Configuration

```typescript
// apps/chat-api/src/app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule, DatabaseModule } from '@blackjet/common';
import { chatConfigSchema } from './config/config.schema';

@Module({
  imports: [
    ConfigModule.forRoot({
      configSchema: chatConfigSchema,
      isGlobal: true,
    }),
    DatabaseModule.forRoot({
      databases: { main: true, payment: false }, // Chat only needs main DB
      serviceName: 'ChatDatabase',
      healthCheckOnInit: true,
      isGlobal: true,
    }),
  ],
})
export class ChatAppModule {}
```

### SEC API Configuration

```typescript
// apps/sec-api/src/app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule, DatabaseModule } from '@blackjet/common';
import { secConfigSchema } from './config/config.schema';

@Module({
  imports: [
    ConfigModule.forRoot({
      configSchema: secConfigSchema,
      isGlobal: true,
    }),
    DatabaseModule.forRoot({
      databases: { main: true, payment: true }, // SEC needs both databases
      serviceName: 'SecDatabase',
      healthCheckOnInit: true,
      isGlobal: true,
    }),
  ],
})
export class SecAppModule {}
```

### Admin API Configuration

```typescript
// apps/admin-api/src/app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule, DatabaseModule } from '@blackjet/common';
import { adminConfigSchema } from './config/config.schema';

@Module({
  imports: [
    ConfigModule.forRoot({
      configSchema: adminConfigSchema,
      isGlobal: true,
    }),
    DatabaseModule.forRoot({
      databases: { main: true, payment: false }, // Admin only needs main DB
      serviceName: 'AdminDatabase',
      healthCheckOnInit: true,
      isGlobal: true,
    }),
  ],
})
export class AdminAppModule {}
```

## Troubleshooting

### Common Issues and Solutions

#### "Main database is not enabled or not connected"

**Problem:** Trying to access a database that wasn't configured.

**Solution:** Ensure you've enabled the database in your configuration:

```typescript
DatabaseModule.forRoot({
  databases: { main: true, payment: false }, // Enable main database
});
```

#### "ConfigService is required when configSource is 'config'"

**Problem:** DatabaseModule expects ConfigService but it's not available.

**Solutions:**

1. Ensure ConfigModule is imported before DatabaseModule:

   ```typescript
   imports: [
     ConfigModule.forRoot({
       /* ... */
     }),
     DatabaseModule.forRoot({
       /* ... */
     }),
   ];
   ```

2. Or use direct configuration:
   ```typescript
   DatabaseModule.forRootDirect({
     directConfigs: {
       /* ... */
     },
   });
   ```

#### Health check failures during development

**Problem:** Database is not available or slow to connect.

**Solution:** Disable health checks during development:

```typescript
DatabaseModule.forRoot({
  healthCheckOnInit: false,
});
```

#### Custom environment variables not being read

**Problem:** Your app uses different env variable names than the defaults.

**Solution:** Configure custom keys:

```typescript
DatabaseModule.forRoot({
  configKeys: {
    databaseUrl: 'MY_CUSTOM_DB_URL',
    databaseSsl: 'MY_CUSTOM_DB_SSL',
    paymentDatabaseUrl: 'MY_PAYMENT_DB_URL',
    paymentDatabaseSsl: 'MY_PAYMENT_DB_SSL',
  },
});
```

#### Transaction errors

**Problem:** "Cannot start a transaction within a transaction"

**Solution:** Check if you're already in a transaction context:

```typescript
// Wrong
async myMethod(tx: any) {
  // Don't start a new transaction if already in one
  return this.db.main.transaction(async (nestedTx) => {
    // This will fail if tx is already a transaction
  });
}

// Correct
async myMethod(tx: any) {
  // Use the existing transaction context
  return tx.insert(/* ... */);
}
```

#### Connection pool exhaustion

**Problem:** "Too many connections" or connection timeouts.

**Solution:**

1. Ensure you're not creating multiple DatabaseService instances
2. Use the global instance when possible
3. Always close connections in scripts:
   ```typescript
   try {
     await dbService.onModuleInit();
     // ... do work
   } finally {
     await dbService.onModuleDestroy();
   }
   ```

## Best Practices

### 1. Use Global Configuration for App-Wide Database

```typescript
// Good: Single global instance
DatabaseModule.forRoot({
  isGlobal: true,
})

// Avoid: Multiple instances unless needed
DatabaseModule.forRoot(), // in AppModule
DatabaseModule.forRoot(), // in another module - creates duplicate connection!
```

### 2. Configure Only What You Need

```typescript
// Good: Chat API only needs main database
databases: { main: true, payment: false }

// Avoid: Connecting to unused databases
databases: { main: true, payment: true } // But never use payment
```

### 3. Use Transactions for Related Operations

```typescript
// Good: Atomic operations
await this.db.main.transaction(async tx => {
  await tx.insert(orders).values(orderData);
  await tx.insert(orderItems).values(itemsData);
  await tx.update(inventory).set({ quantity: newQuantity });
});

// Avoid: Separate operations that should be atomic
await this.mainDb.insert(orders).values(orderData);
await this.mainDb.insert(orderItems).values(itemsData); // Could fail!
await this.mainDb.update(inventory).set({ quantity: newQuantity });
```

### 4. Handle Connection Lifecycle in Scripts

```typescript
// Good: Proper lifecycle management
const dbService = createDatabaseService(options);
try {
  await dbService.onModuleInit();
  // Do work
} finally {
  await dbService.onModuleDestroy();
}

// Avoid: Leaving connections open
const dbService = createDatabaseService(options);
await dbService.onModuleInit();
// Do work
// Forgot to close connection!
```

### 5. Use Type-Safe Schema References

```typescript
// Good: Use schema objects
await this.mainDb.select().from(this.schema.users).where(eq(this.schema.users.id, userId));

// Avoid: String references
await this.mainDb
  .select()
  .from('users') // Not type-safe!
  .where('id = ?', userId);
```

### 6. Mock Properly in Tests

```typescript
// Good: Mock at service level
{
  provide: DatabaseService,
  useValue: mockDatabaseService,
}

// Avoid: Mocking internal database client
{
  provide: 'DATABASE_CLIENT',
  useValue: mockClient, // Too low level
}
```

### 7. Use Appropriate Logging

```typescript
// Good: Use serviceName for clear logs
DatabaseModule.forRoot({
  serviceName: 'ChatDatabase', // Clear in logs
});

// Logs: [ChatDatabase] Connected to main database

// Default logs: [DatabaseService] Connected to main database
```

### 8. Error Handling

```typescript
// Good: Proper error handling
try {
  const result = await this.databaseService.mainDb.insert(this.schema.users).values(userData);
  return result;
} catch (error) {
  if (error.code === '23505') {
    // Unique violation
    throw new ConflictException('User already exists');
  }
  throw error;
}

// Avoid: Swallowing errors
try {
  return await this.databaseService.mainDb.insert(/* ... */);
} catch (error) {
  console.log(error); // Lost error context!
  return null;
}
```

## Benefits

1. **Zero Breaking Changes** - Your existing database code works without modification
2. **Flexible Configuration** - Each app configures only what it needs
3. **No Code Duplication** - One DatabaseService implementation for all apps
4. **Better Testing** - Mock once, use everywhere
5. **Type Safety** - Full TypeScript and Drizzle ORM type support maintained
6. **Consistent Patterns** - All apps use the same database connection patterns
7. **Resource Efficiency** - Connect only to needed databases
8. **Easy Migration** - Simple path from app-specific to generic service

## Support

For issues or questions about the DatabaseService:

1. Check this documentation
2. Review the example implementations in `/libs/common/src/services/database/examples/`
3. Check existing app implementations for reference
4. Contact the platform team for assistance
