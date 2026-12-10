/**
 * SHIELD — shared ESLint config (typed reference).
 *
 * ESLint 9 loads `eslint.config.mjs` at runtime; this `.eslintrc.ts`
 * mirrors the same ruleset in TypeScript per the Phase 0 plan and is
 * the file to edit first — keep the two in sync.
 */
import tsParser from '@typescript-eslint/parser'
import tsPlugin from '@typescript-eslint/eslint-plugin'

const config = {
  files: ['**/*.ts', '**/*.tsx'],
  languageOptions: {
    parser: tsParser,
    parserOptions: { ecmaVersion: 'latest' as const, sourceType: 'module' as const },
  },
  plugins: { '@typescript-eslint': tsPlugin },
  rules: {
    ...tsPlugin.configs.recommended.rules,
    '@typescript-eslint/no-unused-vars': [
      'error',
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
    ] as const,
  },
}

export default config
