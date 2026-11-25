import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

const outerLayers = [
  '@/server/*',
  '@/app/*',
  '@/features/*',
  '@/shared/*',
  'next',
  'next/*',
  'react',
  'react-dom',
  'server-only',
  'iron-session',
  'zod',
]

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: outerLayers,
              message:
                'core is pure domain code: it must not depend on server, app, features, shared or frameworks.',
            },
            {
              regex: '^\\.\\./\\.\\./(server|app|features|shared)',
              message: 'core must not reach outer layers through relative imports.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/**/*.{ts,tsx}', 'src/shared/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/server/*', 'server-only'],
              message: 'Client code must not import server infrastructure.',
            },
          ],
        },
      ],
    },
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'coverage/**', 'next-env.d.ts']),
])
