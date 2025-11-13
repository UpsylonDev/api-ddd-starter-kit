const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: 'commonjs',
      globals: {
        ...globals.node,
        ...globals.es2020,
      },
    },
    rules: {
      // Airbnb-style rules adapted for this project
      'no-underscore-dangle': ['error', { allowAfterThis: true, allow: ['_id'] }],
      'class-methods-use-this': 'off',
      'strict': 'off',
      'max-len': 'off',
      'new-cap': ['error', { newIsCapExceptionPattern: '^errors..' }],
      'no-useless-constructor': 'off',
      'func-names': 'off',
      'consistent-return': 'off',
      'no-plusplus': 'off',
      'no-console': 'warn',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_|^error|^err' }],
      'no-restricted-globals': ['error', {
        name: 'isNaN',
        message: 'Use Number.isNaN instead',
      }],
    },
  },
  // Configuration for test files (ES modules)
  {
    files: ['tests/**/*.js', '**/*.test.js'],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: 'module',
      globals: {
        ...globals.node,
        ...globals.es2020,
        describe: 'readonly',
        it: 'readonly',
        expect: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        vi: 'readonly',
      },
    },
  },
  {
    ignores: [
      'node_modules/',
      'dist/',
      'coverage/',
      '*.config.js',
      'vitest.config.js',
    ],
  },
];
