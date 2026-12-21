import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    fileParallelism: false,
    testTimeout: 15000,
    hookTimeout: 20000,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'file:./test.db',
      JWT_ACCESS_SECRET: 'test-access-secret-key-min-32-characters-long',
      JWT_REFRESH_SECRET: 'test-refresh-secret-key-min-32-characters-long',
      CLIENT_URL: 'http://localhost:5173',
    },
  },
});
