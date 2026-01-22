import eslintTypescriptConfig from 'eslint-custom-config/typescript';

export default [
  ...eslintTypescriptConfig,
  {
    files: ['**/*.ts'],
  },
];
