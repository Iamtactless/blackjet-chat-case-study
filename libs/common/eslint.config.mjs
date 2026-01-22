import eslintTypescriptConfig from 'eslint-custom-config/typescript';

export default [
  ...eslintTypescriptConfig,
  {
    ignores: ['**/*.test.ts', '**/*.spec.ts'],
  },
];
