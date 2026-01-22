import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  bundle: true,
  platform: 'node',
  format: ['cjs', 'esm'],
  clean: true,
  dts: true,
  minify: true,
  splitting: false,
  sourcemap: true,
  treeshake: true,
});
