import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: { 'server-only': new URL('./test/server-only-stub.ts', import.meta.url).pathname },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: [
        'src/core/**',
        'src/server/**',
        'src/shared/**',
        'src/features/transfer/api-client.ts',
      ],
      exclude: ['**/*.test.ts'],
      reporter: ['text', 'html', 'lcov'],
    },
  },
})
