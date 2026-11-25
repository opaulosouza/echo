import { defineConfig } from 'vitest/config'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    restoreMocks: true,
    passWithNoTests: true,
    alias: { 'server-only': new URL('./test/server-only-stub.ts', import.meta.url).pathname },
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
