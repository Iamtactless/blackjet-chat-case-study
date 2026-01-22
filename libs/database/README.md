# Blackjet Database Library

A scalable multi-database solution built with Drizzle ORM for TypeScript applications. This library provides a clean, maintainable, and type-safe way to interact with multiple database connections.

## Features

- **Multiple Database Support**: Easily manage connections to multiple databases (main, payment, etc.)
- **Type-safe Schema Definitions**: Full TypeScript support with generated types
- **Migration Management**: Simplified database migrations for each database
- **Connection Pooling**: Efficient database connection management
- **Unified API**: Consistent interface for accessing different databases
- **Extendable Design**: Easy to add support for additional databases

## Installation

Add the library to your application workspace:

```json
// package.json
{
  "dependencies": {
    "@blackjet/database": "workspace:*"
  }
}
```

## Setup

1. **NEW RECOMMENDED APPROACH**: Pass configuration directly to the database client:

```typescript
import { createDatabaseClient, MainSchema, PaymentSchema } from '@blackjet/database';

async function example() {
  // Create a database client with external configuration
  const databaseConfigs = {
    main: {
      url: 'postgresql://user:password@localhost:5432/main_db',
      ssl: false,
    },
    payment: {
      url: 'postgresql://user:password@localhost:5432/payment_db', 
      ssl: false,
    },
  };

  const db = createDatabaseClient(databaseConfigs);

  // Query the main database
  const admins = await db.main.getDb().query.admins.findMany();

  // Query the payment database
  const billingAddress = await db.payment.getDb().query.billingAddress.findMany();

  // Close all connections when done
  await db.closeAll();
}
```

2. **LEGACY APPROACH** (deprecated): Configure environment variables in your `.env` file:

> ⚠️ **Warning**: This approach is deprecated and will be removed in a future version.
> The database library should not load environment variables internally.

```env
# Main database
DATABASE_URL=postgresql://user:password@localhost:5432/main_db
DATABASE_SSL=false

# Payment database
PAYMENT_DATABASE_URL=postgresql://user:password@localhost:5432/payment_db
PAYMENT_DATABASE_SSL=false
```

Then use the legacy API:

```typescript
import { createDatabaseClient } from '@blackjet/database';

async function example() {
  // Legacy usage (deprecated)
  const db = createDatabaseClient();
  // ... rest of the code
}
```

## Database Schemas

The library provides separate schema definitions for each database:

```typescript
import { MainSchema, PaymentSchema } from '@blackjet/database';

// Main database schemas
const { admins, roles } = MainSchema;

// Payment database schemas
const { billingAddress, ccds } = PaymentSchema;
```

## Advanced Usage

### Transactions

```typescript
import { withTransaction } from '@blackjet/database';

async function createAdminRoles(adminId: string, name: string) {
  // Use external configuration
  const databaseConfigs = {
    main: { url: process.env.DATABASE_URL, ssl: false },
    payment: { url: process.env.PAYMENT_DATABASE_URL, ssl: false },
  };
  
  const db = createDatabaseClient(databaseConfigs);

  await withTransaction(db.payment.getDb(), async tx => {
    // All queries in this callback will be part of the same transaction
    const roles = await tx
      .insert(roles)
      .values({
        id: generateUuid(),
        name: name,
      })
      .returning();

    const adminRoles = await tx
      .insert(admins)
      .values({
        adminId,
        roleId: roles[0].id,
      })
      .returning();

    return adminRoles;
  });
}
```

### Raw SQL Queries

```typescript
import { executeRawQuery } from '@blackjet/database';

async function complexQuery() {
  const db = createDatabaseClient();
  const results = await executeRawQuery(
    db.main.getDb(),
    'SELECT * FROM admins WHERE created_at > $1 AND deleted_at is null',
    [new Date('2023-01-01')],
  );
  return results;
}
```

## Migrations

This library uses Drizzle ORM's migration system. You can generate and run migrations for each database separately.

```bash
# Generate migration files
pnpm db:generate         # Generate for all databases
pnpm db:generate:main    # Generate for main database only
pnpm db:generate:payment # Generate for payment database only

# Run migrations
pnpm db:migrate          # Migrate all databases
pnpm db:migrate:main     # Migrate main database only
pnpm db:migrate:payment  # Migrate payment database only

# Drop migrations
pnpm db:drop:main        # Drop main database migrations
pnpm db:drop:payment     # Drop payment database migrations

# Explore your database with Drizzle Studio
pnpm db:studio:main           # Open Drizzle Studio for main database
pnpm db:studio:payment   # Open Drizzle Studio for payment database
```

## Migration Guide

### Upgrading from Environment-based Configuration

If you're currently using the legacy approach where the database library loads environment variables internally, follow these steps to upgrade:

#### Before (Legacy)
```typescript
import { createDatabaseClient } from '@blackjet/database';

// Library loads .env internally
const db = createDatabaseClient();
```

#### After (Recommended)  
```typescript
import { createDatabaseClient, ExternalDatabaseConfigs } from '@blackjet/database';

// Your application loads and provides configuration
const databaseConfigs: ExternalDatabaseConfigs = {
  main: {
    url: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_SSL === 'true',
  },
  payment: {
    url: process.env.PAYMENT_DATABASE_URL, 
    ssl: process.env.PAYMENT_DATABASE_SSL === 'true',
  },
};

const db = createDatabaseClient(databaseConfigs);
```

#### Integration with NestJS ConfigService

```typescript
import { Injectable } from '@nestjs/common';
import { createDatabaseClient, ExternalDatabaseConfigs } from '@blackjet/database';
import { ConfigService } from './config.service';

@Injectable()
export class DatabaseService {
  private db: ReturnType<typeof createDatabaseClient>;

  constructor(private configService: ConfigService) {
    const databaseConfigs: ExternalDatabaseConfigs = {
      main: {
        url: this.configService.get('DATABASE_URL'),
        ssl: this.configService.get('DATABASE_SSL'),
      },
      payment: {
        url: this.configService.get('PAYMENT_DATABASE_URL'),
        ssl: this.configService.get('PAYMENT_DATABASE_SSL'),
      },
    };

    this.db = createDatabaseClient(databaseConfigs);
  }

  getMainDb() {
    return this.db.main.getDb();
  }

  getPaymentDb() {
    return this.db.payment.getDb();
  }
}
```

### Benefits of External Configuration

- **Better Separation of Concerns**: Configuration management is handled by your application, not the library
- **Improved Testability**: Easy to provide mock configurations for testing
- **Framework Agnostic**: Works with any configuration system (NestJS, Express, etc.)
- **Better Security**: No risk of accidentally loading wrong environment files
- **Explicit Dependencies**: Clear what configuration is required

## Adding a New Database

To add support for a new database (e.g., logs database):

1. Add new environment variables in `src/config/env.ts`:

```typescript
// Logs database
LOGS_DATABASE_URL: z.string().url(),
LOGS_DATABASE_SSL: z.enum(['true', 'false']).optional().transform((val) => val === 'true'),
```

2. Update database config in `src/config/database.ts`:

```typescript
// Inside getDatabaseConfig()
case 'logs':
  return {
    url: env.LOGS_DATABASE_URL,
    ssl: env.LOGS_DATABASE_SSL,
  };
```

3. Create schema definitions in `src/schemas/logs/index.ts`

4. Create a database client in `src/clients/logs.ts`

5. Update the unified client in `src/clients/index.ts`

6. Update migration utilities if needed

## License

Proprietary - Blackjet
