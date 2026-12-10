// SHIELD — shared ESLint 9 flat config (used by frontend/ + extension/).
// The plan's `.eslintrc.ts` is kept alongside as the typed reference;
// ESLint 9 loads this flat config at runtime.
import tsParser from '@typescript-eslint/parser'
import tsPlugin from '@typescript-eslint/eslint-plugin'
import reactPlugin from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'

export default [
  {
    ignores: ['**/dist/**', '**/node_modules/**', '**/pkg/**', '**/target/**'],
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
      react: reactPlugin,
      'react-hooks': reactHooks,
    },
    settings: { react: { version: '18.3' } },
    rules: {
      ...tsPlugin.configs.recommended.rules,
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],

      // §9.1 — every external link in SHIELD must open in a new tab with
      // `rel="noopener noreferrer"`. allowReferrer:false also forbids the
      // weaker `rel="noopener"`, so the Referer header never leaks to
      // third-party crisis resources.
      'react/jsx-no-target-blank': ['error', { allowReferrer: false }],

      // Registered so the existing per-line disables in the two deliberate
      // dependency-omission sites resolve instead of erroring as unknown rules.
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
]
