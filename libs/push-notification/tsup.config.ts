import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  bundle: true,
  platform: 'node',
  format: ['cjs', 'esm'],
  dts: true,
  sourcemap: true,
  clean: true,
  minify: true,
  splitting: true,
  treeshake: true,
  target: 'es2022',
  esbuildOptions(options, { format }) {
    options.keepNames = true;
    if (format === 'cjs') {
      options.banner = {
        js: '"use strict";',
      };
    }
  },
  onSuccess: async () => {
    console.log('Push notification SDK build completed successfully!');
  },
});
