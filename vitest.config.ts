import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@rei-do-leilao/shared': path.resolve(__dirname, './shared/src/index.ts'),
    },
  },
  test: {
    include: ['shared/src/__tests__/**/*.test.ts', 'server/src/__tests__/**/*.test.ts'],
  },
});
