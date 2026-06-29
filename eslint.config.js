import eslint from '@eslint/js'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', 'scripts/**', '*.config.ts', '*.config.js'] },

  eslint.configs.recommended,
  tseslint.configs.recommended,

  {
    languageOptions: {
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,

      // console.warn/error are intentional (missing asset warnings etc.)
      'no-console': ['warn', { allow: ['warn', 'error'] }],

      // We have a few deliberate `as any` casts (OrbitControls ref, geometry args)
      '@typescript-eslint/no-explicit-any': 'warn',

      // Prefix unused vars/params with _ to suppress
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],

      // Allow empty interfaces (used in Drei component prop types)
      '@typescript-eslint/no-empty-object-type': 'off',
    },
  },
)
