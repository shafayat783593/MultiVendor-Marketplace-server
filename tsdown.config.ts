import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: 'src/server.ts',
  format: 'esm',
  platform: 'node',
  target: 'node22',
  outDir: 'dist',
  clean: true,
  dts: false, // সার্ভারের জন্য .d.ts ফাইলের প্রয়োজন নেই, এটি বন্ধ করলে বিল্ড অনেক ফাস্ট হবে
  sourcemap: true,
  minify: false,
  external: ['@prisma/client'],
  onSuccess: 'echo "Build completed successfully!"',
});
