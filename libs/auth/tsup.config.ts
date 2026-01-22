import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['cjs', 'esm'],
  dts: true,
  sourcemap: true,
  clean: true,
  external: [
    '@nestjs/common',
    '@nestjs/core',
    '@nestjs/jwt',
    '@nestjs/websockets',
    'express',
    'rxjs',
    'reflect-metadata',
    'socket.io',
  ],
  target: 'node22',
  splitting: false,
  minify: false,
});