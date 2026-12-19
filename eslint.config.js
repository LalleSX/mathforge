import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'test-results', 'playwright-report'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    // The mathematical engine must stay independent of React, the DOM and the app.
    files: ['src/engine/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['react', 'react-dom', 'react/*', 'zustand', 'dexie', 'mathlive', 'katex'], message: 'The engine is framework-free.' },
            { group: ['@/app/*', '@/features/*', '@/components/*', '@/storage/*', '@/hooks/*', '@/content/*'], message: 'The engine must not depend on app layers or content.' },
          ],
        },
      ],
    },
  },
  {
    // Curriculum content is data: it may use engine builders and shared types, never UI code.
    files: ['src/content/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['react', 'react-dom', '@/app/*', '@/features/*', '@/components/*', '@/storage/*', '@/hooks/*'], message: 'Content is data and must not depend on UI code.' }] },
      ],
    },
  },
);
