import eslintTypescriptConfig from 'eslint-custom-config/typescript';

export default [
  ...eslintTypescriptConfig,
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'examples/**/*', '**/*.test.ts'],
  },
];
