# SQL Scripts

This directory contains SQL scripts that can be executed manually against the database using the SQL script runner tool.

## Usage

```bash
# List available scripts
pnpm db:sql --list

# Execute a script
pnpm db:sql <script-name>

# Execute against specific database
pnpm db:sql <script-name> --database payment

# Dry run (preview without executing)
pnpm db:sql <script-name> --dry-run

# Verbose output
pnpm db:sql <script-name> --verbose
```

## Options

- `--database <db>`: Target database (`main` or `payment`, default: `main`)
- `--dry-run`: Show what would be executed without running it
- `--verbose`: Show detailed output including script content and results
- `--list`: List available SQL scripts

## Script Naming Convention

- Use descriptive names with kebab-case
- Include the purpose in the filename
- Examples:
  - `fix-payment-gateway-uuid-migration.sql`
  - `cleanup-old-login-logs.sql`
  - `add-missing-indexes.sql`

## Best Practices

1. **Always use transactions** for complex operations
2. **Include verification steps** in your scripts
3. **Add comments** explaining what each section does
4. **Test with `--dry-run`** first
5. **Use `--verbose`** to see what's happening
6. **Backup your data** before running destructive operations

## Example Scripts

- `example-payment-gateway-uuid-migration.sql`: Converts integer IDs to UUIDs
- `example-cleanup-old-data.sql`: Demonstrates data cleanup operations