import eslintTypescriptConfig from 'eslint-custom-config/typescript';

export default [
  ...eslintTypescriptConfig,
  {
    ignores: [
      'dist/**/*',
      'node_modules/**/*',
      'scripts/**/*',
      '**/*.spec.ts',
      '**/*.mock.ts',
      '**/*.test.ts',
      '**/*.example.ts',
    ],
  },
];
