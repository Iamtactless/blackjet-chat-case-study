import { existsSync, readdirSync, readFileSync, statSync } from 'fs';
import { dirname, join, parse } from 'path';
import { fileURLToPath } from 'url';

import { Logger } from '@blackjet/logger';
import { Command } from 'commander';
import { config } from 'dotenv';
import { Client } from 'pg';

config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

interface DatabaseConfig {
  url: string;
  ssl: boolean;
}

interface ExternalDatabaseConfigs {
  main: DatabaseConfig;
  payment: DatabaseConfig;
}

interface SqlScriptOptions {
  database?: 'main' | 'payment';
  dryRun?: boolean;
  verbose?: boolean;
}

/**
 * Construct PostgreSQL connection URL from individual components
 */
function constructDatabaseUrl(
  user: string,
  password: string,
  host: string,
  port: string,
  database: string,
  params?: string,
): string {
  const baseUrl = `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(
    password,
  )}@${host}:${port}/${database}`;
  return params ? `${baseUrl}${params}` : baseUrl;
}

/**
 * Get database configuration from environment variables
 * Supports both DATABASE_URL format and individual component format (DB_* and PDB_*)
 */
function getDatabaseConfigFromEnv(prefix: 'DB' | 'PDB'): DatabaseConfig {
  // Check for full URL first (preferred method)
  const urlKey = prefix === 'DB' ? 'DATABASE_URL' : 'PAYMENT_DATABASE_URL';
  const sslKey = prefix === 'DB' ? 'DATABASE_SSL' : 'PAYMENT_DATABASE_SSL';

  if (process.env[urlKey]) {
    return {
      url: process.env[urlKey]!,
      ssl: process.env[sslKey] === 'true',
    };
  }

  // Fall back to constructing URL from components
  const user = process.env[`${prefix}_USER`];
  const password = process.env[`${prefix}_PASS`];
  const host = process.env[`${prefix}_INTERNAL_DNS`];
  const port = process.env[`${prefix}_PORT`];
  const database = process.env[`${prefix}_DB`];
  const connParams = process.env[`${prefix}_CONN_PARAM`];

  if (!user || !password || !host || !port || !database) {
    const missing = [];
    if (!user) missing.push(`${prefix}_USER`);
    if (!password) missing.push(`${prefix}_PASS`);
    if (!host) missing.push(`${prefix}_INTERNAL_DNS`);
    if (!port) missing.push(`${prefix}_PORT`);
    if (!database) missing.push(`${prefix}_DB`);

    throw new Error(
      `Missing required database configuration. Either set ${urlKey} or provide all of: ${missing.join(
        ', ',
      )}`,
    );
  }

  const url = constructDatabaseUrl(user, password, host, port, database, connParams);

  return {
    url,
    ssl: process.env[sslKey] === 'true',
  };
}

class SqlScriptRunner {
  private logger = new Logger('SqlScriptRunner');
  private scriptsDir = join(__dirname, 'sql');
  private databaseConfigs: ExternalDatabaseConfigs;

  constructor(databaseConfigs?: ExternalDatabaseConfigs) {
    this.logger.debug('🔧 Debug - Environment variables check', {
      // Full URL format
      DATABASE_URL: process.env.DATABASE_URL ? 'SET' : 'NOT SET',
      PAYMENT_DATABASE_URL: process.env.PAYMENT_DATABASE_URL ? 'SET' : 'NOT SET',
      // Component format for main database
      DB_USER: process.env.DB_USER ? 'SET' : 'NOT SET',
      DB_INTERNAL_DNS: process.env.DB_INTERNAL_DNS ? 'SET' : 'NOT SET',
      DB_PORT: process.env.DB_PORT ? 'SET' : 'NOT SET',
      DB_DB: process.env.DB_DB ? 'SET' : 'NOT SET',
      // Component format for payment database
      PDB_USER: process.env.PDB_USER ? 'SET' : 'NOT SET',
      PDB_INTERNAL_DNS: process.env.PDB_INTERNAL_DNS ? 'SET' : 'NOT SET',
      PDB_PORT: process.env.PDB_PORT ? 'SET' : 'NOT SET',
      PDB_DB: process.env.PDB_DB ? 'SET' : 'NOT SET',
      // SSL settings
      DATABASE_SSL: process.env.DATABASE_SSL,
      PAYMENT_DATABASE_SSL: process.env.PAYMENT_DATABASE_SSL,
    });

    if (databaseConfigs) {
      this.databaseConfigs = databaseConfigs;
    } else {
      try {
        this.databaseConfigs = {
          main: getDatabaseConfigFromEnv('DB'),
          payment: getDatabaseConfigFromEnv('PDB'),
        };
      } catch (error) {
        this.logger.error('Failed to construct database configurations:', {
          message: (error as Error).message,
        });
        throw error;
      }
    }

    this.logger.debug(
      '🔧 Debug - Database configurations:',
      Object.fromEntries(
        Object.entries(this.databaseConfigs).map(([key, config]) => [
          key,
          {
            hasUrl: !!config.url,
            urlLength: config.url?.length || 0,
            // Show more of the URL for debugging (hide password)
            urlPreview: config.url
              ? config.url.replace(/:[^:@]+@/, ':***@').substring(0, 50) + '...'
              : 'undefined',
            ssl: config.ssl,
          },
        ]),
      ),
    );
  }

  /**
   * Get available SQL scripts
   */
  getAvailableScripts(): string[] {
    try {
      const files = readdirSync(this.scriptsDir);
      return files
        .filter(file => {
          const fullPath = join(this.scriptsDir, file);
          const stats = statSync(fullPath);
          // Include both .sql files and directories
          return file.endsWith('.sql') || stats.isDirectory();
        })
        .map(file => parse(file).name)
        .sort();
    } catch (error) {
      this.logger.error('Failed to read scripts directory:', {
        message: (error as Error).message,
        stack: (error as Error).stack,
      });
      return [];
    }
  }

  /**
   * Read SQL script content
   */
  readScript(scriptName: string): string {
    const scriptPath = join(this.scriptsDir, `${scriptName}.sql`);
    const scriptDirPath = join(this.scriptsDir, scriptName);

    try {
      // Check if it's a single file
      if (existsSync(scriptPath) && statSync(scriptPath).isFile()) {
        return readFileSync(scriptPath, 'utf-8');
      }

      // Check if it's a directory
      if (existsSync(scriptDirPath) && statSync(scriptDirPath).isDirectory()) {
        // Read all .sql files in the directory and concatenate them
        const files = readdirSync(scriptDirPath)
          .filter(file => file.endsWith('.sql'))
          .sort(); // Alphabetical order ensures predictable execution

        if (files.length === 0) {
          throw new Error(`No .sql files found in directory ${scriptName}/`);
        }

        this.logger.info(`Found ${files.length} SQL files in directory ${scriptName}/`);
        files.forEach(file => this.logger.info(`  - ${file}`));

        const contents = files.map(file => {
          const filePath = join(scriptDirPath, file);
          const content = readFileSync(filePath, 'utf-8');
          return `-- File: ${scriptName}/${file}\n${content}`;
        });

        return contents.join('\n\n');
      }

      throw new Error(`Script ${scriptName} not found (checked for both .sql file and directory)`);
    } catch (error) {
      if (error instanceof Error && error.message.includes('not found')) {
        throw error;
      }
      throw new Error(`Failed to read script ${scriptName}: ${(error as Error).message}`);
    }
  }

  /**
   * Validate connection string format
   */
  private validateConnectionString(url: string, database: string): void {
    if (!url) {
      throw new Error(`❌ ${database.toUpperCase()} database URL is not configured`);
    }

    // Parse the connection string to check components
    try {
      const urlObj = new URL(url);

      this.logger.debug(`🔧 Debug - ${database} connection string components`, {
        protocol: urlObj.protocol,
        username: urlObj.username || 'NOT SET',
        password: urlObj.password ? 'SET (length: ' + urlObj.password.length + ')' : 'NOT SET',
        host: urlObj.hostname,
        port: urlObj.port || 'NOT SET',
        database: urlObj.pathname.substring(1) || 'NOT SET',
        params: urlObj.search || 'NONE',
      });

      if (!urlObj.username) {
        throw new Error(`❌ Username is missing in ${database.toUpperCase()} database URL`);
      }

      if (!urlObj.password) {
        throw new Error(`❌ Password is missing in ${database.toUpperCase()} database URL`);
      }

      if (!urlObj.hostname) {
        throw new Error(`❌ Host is missing in ${database.toUpperCase()} database URL`);
      }

      if (!urlObj.pathname || urlObj.pathname === '/') {
        throw new Error(`❌ Database name is missing in ${database.toUpperCase()} database URL`);
      }
    } catch (error) {
      if (error instanceof TypeError) {
        throw new Error(
          `❌ Invalid URL format for ${database.toUpperCase()} database: ${error.message}`,
        );
      }
      throw error;
    }
  }

  /**
   * Execute SQL script
   */
  async executeScript(scriptName: string, options: SqlScriptOptions = {}): Promise<void> {
    const { database = 'main', dryRun = false, verbose = false } = options;

    this.logger.info(`Starting SQL script execution: ${scriptName}`);
    this.logger.info(`Target database: ${database}`);
    this.logger.info(`Dry run: ${dryRun ? 'Yes' : 'No'}`);

    const sqlContent = this.readScript(scriptName);

    if (verbose) {
      this.logger.info('Script content:');
      console.log('--- SQL SCRIPT START ---');
      console.log(sqlContent);
      console.log('--- SQL SCRIPT END ---');
    }

    if (dryRun) {
      this.logger.info('Dry run completed. Script was not executed.');
      return;
    }

    const config = this.databaseConfigs[database];
    if (!config) {
      throw new Error(`Database configuration for '${database}' not found`);
    }

    this.validateConnectionString(config.url, database);

    const client = new Client({
      connectionString: config.url,
      ssl: config.ssl ? { rejectUnauthorized: false } : undefined,
    });

    try {
      await client.connect();
      this.logger.info(`Connected to ${database} database`);

      const startTime = Date.now();
      const result = await client.query(sqlContent);
      const duration = Date.now() - startTime;

      this.logger.info(`Script executed successfully in ${duration}ms`);

      if (verbose && result.rows && result.rows.length > 0) {
        this.logger.info('Query results:');
        console.log(result.rows);
      }

      this.logger.info(`Affected rows: ${result.rowCount || 0}`);
    } catch (error) {
      this.logger.error(`Failed to execute script: ${(error as Error).message}`);
      throw error;
    } finally {
      await client.end();
      this.logger.info('Database connection closed');
    }
  }

  /**
   * List available scripts
   */
  listScripts(): void {
    const scripts = this.getAvailableScripts();

    if (scripts.length === 0) {
      console.log('No SQL scripts found in libs/database/scripts/sql/');
      console.log('Create .sql files in that directory to use this tool.');
      return;
    }

    console.log('Available SQL scripts:');
    scripts.forEach(script => {
      console.log(`  ${script}`);
    });
    console.log(`\nUsage: pnpm db:sql <script-name> [options]`);
  }
}

async function main() {
  const program = new Command();
  const runner = new SqlScriptRunner();

  program
    .name('sql-runner')
    .description('Execute SQL scripts manually against the database')
    .version('1.0.0');

  program
    .argument('[script-name]', 'Name of the SQL script to execute (without .sql extension)')
    .option('-d, --database <database>', 'Target database (main|payment)', 'main')
    .option('--dry-run', 'Show what would be executed without running it', false)
    .option('-v, --verbose', 'Show detailed output including script content', false)
    .option('-l, --list', 'List available SQL scripts', false)
    .action(
      async (scriptName: string | undefined, options: SqlScriptOptions & { list?: boolean }) => {
        try {
          if (options.list || !scriptName) {
            runner.listScripts();
            return;
          }

          // Validate database option
          if (options.database && !['main', 'payment'].includes(options.database)) {
            console.error('Error: Database must be either "main" or "payment"');
            process.exit(1);
          }

          await runner.executeScript(scriptName, options);
          console.log('\n✅ Script execution completed successfully!');
        } catch (error) {
          console.error('\n❌ Script execution failed:');
          console.error((error as Error).message);
          process.exit(1);
        }
      },
    );

  program.parse();
}

// Execute if run directly - ES module check
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(error => {
    console.error('Unhandled error:', error);
    process.exit(1);
  });
}

export { constructDatabaseUrl, getDatabaseConfigFromEnv, SqlScriptRunner };
