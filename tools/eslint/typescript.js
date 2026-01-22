import eslint from '@eslint/js';
import importPlugin from 'eslint-plugin-import';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import tseslint from 'typescript-eslint';

// Create base configuration that can be extended
export const baseConfig = [
  eslint.configs.recommended,
  tseslint.configs.recommended,
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'jest.config.js'],
  },
  {
    plugins: {
      '@typescript-eslint': tseslint.plugin,
      'simple-import-sort': simpleImportSort,
      import: importPlugin,
    },
    rules: {
      'no-console': 'off',
      'simple-import-sort/exports': 'error',
      'import/first': 'error',
      'import/newline-after-import': 'error',
      'import/no-duplicates': 'error',
      'import/order': [
        'warn',
        {
          'newlines-between': 'always',
        },
      ],
    },
  },
  {
    languageOptions: {
      parserOptions: { ecmaVersion: 2018, sourceType: 'module' },
    },
  },
];

// Default export for direct usage
export default tseslint.config(...baseConfig);
