import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node', include: ['**/*.test.ts'], exclude: ['node_modules/**', 'dist/**'],
    // Vitest hands CSS imports back empty; layout tests read these as text with `?raw`.
    css: { include: [/gym\.css/, /plaza\.css/, /\/ui\.css/] },
  },
});
