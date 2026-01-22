import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  bundle: true,
  platform: 'node',
  format: ['cjs', 'esm'],
  clean: true,
  dts: true,
  // TODO: If the minify is true, it's not working on the app-api, need to investigate further
  minify: false,
  splitting: false,
  sourcemap: true,
  treeshake: true,
  esbuildOptions(options, { format }) {
    options.keepNames = true;
    if (format === 'cjs') {
      options.banner = {
        js: '"use strict";',
      };
    }
  },
  onSuccess: async () => {
    console.log('Database SDK build completed successfully!');
  },
});
