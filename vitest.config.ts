import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: [{ find: /^@\//, replacement: fileURLToPath(new URL('./apps/mobile/src/', import.meta.url)) }] },
  test: { exclude: ['**/node_modules/**', '**/dist/**', '**/ios/**', '**/android/**', '**/.cache/**'] },
});
