import eslintNestConfig from 'eslint-custom-config/nest';

export default [
  ...eslintNestConfig,
  {
    ignores: ['**/*.test.ts', '**/*.spec.ts'],
  },
];
