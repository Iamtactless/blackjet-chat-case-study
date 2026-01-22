import eslintConfig from 'eslint-custom-config/typescript';

export default [
  ...eslintConfig,
  {
    ignores: ['dist', 'node_modules', 'coverage', 'tsup.config.ts'],
  },
];
