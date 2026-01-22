/**
 * DTO Generator Examples
 * 
 * This directory contains comprehensive examples demonstrating various
 * features of the DTO generator utility.
 * 
 * Examples included:
 * - comprehensive-dto.example.ts: All features in one example
 * - generate-from-zod.example.ts: Converting Zod schemas to DTOs
 * - generate-with-relations.example.ts: Adding relations to DTOs
 * - user-membership-with-relations.example.ts: Real-world membership example
 * 
 * To run any example:
 * ```bash
 * npx tsx libs/swagger/src/dto-generator/examples/<example-file>.ts
 * ```
 */

export const DTOGeneratorExamples = {
  functionBased: './function-based-dto.example.ts',
  migrationFromStatic: './migration-from-static.example.ts',
  comprehensive: './comprehensive-dto.example.ts',
  fromZod: './generate-from-zod.example.ts',
  withRelations: './generate-with-relations.example.ts',
  userMembership: './user-membership-with-relations.example.ts',
};

console.log(`
DTO Generator Examples
=====================

Available examples:
1. function-based-dto.example.ts - Modern function-based approach (RECOMMENDED)
2. migration-from-static.example.ts - How to migrate from CLI generation
3. comprehensive-dto.example.ts - All features demonstration
4. generate-from-zod.example.ts - Zod schema conversion
5. generate-with-relations.example.ts - Adding relations
6. user-membership-with-relations.example.ts - Real-world example

Run an example:
  npx tsx libs/swagger/src/dto-generator/examples/<example-name>.ts

View an example:
  cat libs/swagger/src/dto-generator/examples/<example-name>.ts
`);