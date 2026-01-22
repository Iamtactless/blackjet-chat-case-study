import { randomUUID } from 'crypto';

import { Logger } from '@blackjet/logger';
import * as argon2 from 'argon2';
import { config } from 'dotenv';
import { Client } from 'pg';

config();

const logger = new Logger('SeedAdmins');

interface AdminSeed {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string; // plaintext, will be hashed
  roleIds: string[];
}

interface RoleSeed {
  id: string;
  name: string;
  description: string;
}

interface FeatureSeed {
  id: string;
  name: string;
}

interface RoleFeatureAccessSeed {
  roleId: string;
  featureId: string;
  permission: 'read' | 'write' | 'null';
}

// Preset roles
const ROLES: RoleSeed[] = [
  {
    id: 'customer-service',
    name: 'Support Agent',
    description: 'Customer support and chat access',
  },
];

// Preset features
const FEATURES: FeatureSeed[] = [
  {
    id: 'live-chat',
    name: 'Live Chat',
  },
];

// Role-feature access mappings
const ROLE_FEATURE_ACCESS: RoleFeatureAccessSeed[] = [
  {
    roleId: 'customer-service',
    featureId: 'live-chat',
    permission: 'write',
  },
];

// Preset admin accounts
const ADMINS: AdminSeed[] = [
  {
    id: randomUUID(),
    firstName: 'Support',
    lastName: 'Agent',
    email: 'support@blackjet.local',
    password: 'Support123!', // Change in production!
    roleIds: ['customer-service'],
  },
];

function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL environment variable is required');
  }
  return url;
}

async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password);
}

async function seedRoles(client: Client): Promise<void> {
  logger.info('Seeding roles...');

  for (const role of ROLES) {
    const result = await client.query(
      `INSERT INTO roles (id, name, description)
       VALUES ($1, $2, $3)
       ON CONFLICT (id) DO UPDATE SET name = $2, description = $3
       RETURNING id`,
      [role.id, role.name, role.description],
    );
    logger.info(`Role "${role.id}" upserted`, { id: result.rows[0]?.id });
  }
}

async function seedFeatures(client: Client): Promise<void> {
  logger.info('Seeding features...');

  for (const feature of FEATURES) {
    const result = await client.query(
      `INSERT INTO features (id, name)
       VALUES ($1, $2)
       ON CONFLICT (id) DO UPDATE SET name = $2
       RETURNING id`,
      [feature.id, feature.name],
    );
    logger.info(`Feature "${feature.id}" upserted`, { id: result.rows[0]?.id });
  }
}

async function seedRoleFeatureAccess(client: Client): Promise<void> {
  logger.info('Seeding role feature access...');

  for (const access of ROLE_FEATURE_ACCESS) {
    await client.query(
      `INSERT INTO role_feature_access (role_id, feature_id, permission, assigned_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (role_id, feature_id) DO UPDATE SET permission = $3, modified_at = NOW()`,
      [access.roleId, access.featureId, access.permission],
    );
    logger.info(
      `Role "${access.roleId}" granted "${access.permission}" access to feature "${access.featureId}"`,
    );
  }
}

async function seedAdmins(client: Client): Promise<void> {
  logger.info('Seeding admins...');

  for (const admin of ADMINS) {
    const hashedPassword = await hashPassword(admin.password);

    // Check if admin exists by email
    const existing = await client.query('SELECT id FROM admins WHERE email = $1', [admin.email]);

    let adminId: string;

    if (existing.rows.length > 0) {
      // Update existing admin
      adminId = existing.rows[0].id;
      await client.query(
        `UPDATE admins SET
           first_name = $2,
           last_name = $3,
           password = $4,
           updated_at = NOW()
         WHERE id = $1`,
        [adminId, admin.firstName, admin.lastName, hashedPassword],
      );
      logger.info(`Admin "${admin.email}" updated`, { id: adminId });
    } else {
      // Insert new admin
      adminId = admin.id;
      await client.query(
        `INSERT INTO admins (id, first_name, last_name, email, password, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
        [adminId, admin.firstName, admin.lastName, admin.email, hashedPassword],
      );
      logger.info(`Admin "${admin.email}" created`, { id: adminId });
    }

    // Assign roles
    for (const roleId of admin.roleIds) {
      await client.query(
        `INSERT INTO admin_roles (admin_id, role_id, assigned_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (admin_id, role_id) DO NOTHING`,
        [adminId, roleId],
      );
      logger.info(`Role "${roleId}" assigned to admin "${admin.email}"`);
    }
  }
}

async function main(): Promise<void> {
  const databaseUrl = getDatabaseUrl();
  const ssl = process.env.DATABASE_SSL === 'true';

  logger.info('Starting admin seed...');
  logger.info('Database URL:', {
    preview: databaseUrl.replace(/:[^:@]+@/, ':***@').substring(0, 50),
  });

  const client = new Client({
    connectionString: databaseUrl,
    ssl: ssl ? { rejectUnauthorized: false } : undefined,
  });

  let connected = false;

  try {
    await client.connect();
    connected = true;
    logger.info('Connected to database');

    // Run in transaction
    await client.query('BEGIN');

    await seedRoles(client);
    await seedFeatures(client);
    await seedRoleFeatureAccess(client);
    await seedAdmins(client);

    await client.query('COMMIT');
    logger.info('Seed completed successfully!');

    // Print credentials
    console.log('\n========================================');
    console.log('  SEEDED ADMIN CREDENTIALS');
    console.log('========================================');
    for (const admin of ADMINS) {
      console.log(`  Email:    ${admin.email}`);
      console.log(`  Password: ${admin.password}`);
      console.log(`  Roles:    ${admin.roleIds.join(', ')}`);
      console.log('----------------------------------------');
    }
    console.log('  ⚠️  Change these passwords in production!');
    console.log('========================================\n');
  } catch (error) {
    if (connected) {
      await client.query('ROLLBACK').catch(() => {});
    }
    logger.error('Seed failed:', { error: (error as Error).message });
    throw error;
  } finally {
    if (connected) {
      await client.end();
      logger.info('Database connection closed');
    }
  }
}

main().catch(error => {
  console.error('Unhandled error:', error);
  process.exit(1);
});
