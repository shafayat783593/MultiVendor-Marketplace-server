import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: 'src/server.ts',
  format: 'esm',
  platform: 'node',
  target: 'node22',
  outDir: 'dist',
  clean: true,
  dts: true,
  sourcemap: true,
  minify: false,
  external: ['@prisma/client'],
  onSuccess: 'echo "Build completed successfully!"'
});