import eslintTypescriptConfig from 'eslint-custom-config/typescript';

export default [
  ...eslintTypescriptConfig,
  {
    ignores: ['src/schemas/cms'],
  },
];
