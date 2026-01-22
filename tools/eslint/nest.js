import eslintConfigPrettier from 'eslint-config-prettier/flat';
import eslintPluginMaxParameters from 'eslint-plugin-max-params-no-constructor';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Import the base configuration from typescript.js
import { baseConfig } from './typescript.js';

export default tseslint.config(
  // Override ignores to include eslint.config.mjs
  {
    ignores: ['eslint.config.mjs', 'dist/**/*', 'node_modules/**/*', 'jest.config.js'],
  },
  // Include the base configuration
  ...baseConfig,
  // NestJS specific configs
  eslintConfigPrettier,
  ...tseslint.configs.recommendedTypeChecked,
  {
    plugins: {
      // Keep base plugins from typescript.js config and add more
      '@typescript-eslint': tseslint.plugin,
      'max-params-no-constructor': eslintPluginMaxParameters,
    },
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
      sourceType: 'commonjs',
      parserOptions: {
        projectService: true,
        ecmaVersion: 2018,
        sourceType: 'module',
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // NestJS specific rules - all common TypeScript rules are inherited from the base config
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-floating-promises': 'warn',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-return': 'warn',
      '@typescript-eslint/no-redundant-type-constituents': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          ignoreRestSiblings: true,
          args: 'after-used',
        },
      ],
      'max-params-no-constructor/max-params-no-constructor': ['error', 4],
      'max-lines-per-function': [
        'error',
        {
          max: 200,
          skipBlankLines: true,
          skipComments: true,
        },
      ],
    },
  },
);
