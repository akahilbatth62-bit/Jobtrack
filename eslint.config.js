// ESLint "flat config" (ESLint v9+). Each object applies rules to a set of files.
const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  // Never lint generated or third-party code.
  { ignores: ['node_modules/', 'coverage/', 'data/'] },

  // Start from ESLint's recommended rules: they catch real bugs
  // (unused variables, unreachable code, typos in names, ...).
  js.configs.recommended,

  // Back-end code runs in Node.js and uses CommonJS (require/module.exports).
  {
    files: ['src/**/*.js', 'scripts/**/*.js', 'tests/**/*.js', 'eslint.config.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
  },

  // Tests also get Jest's globals (describe, test, expect, ...).
  {
    files: ['tests/**/*.js'],
    languageOptions: { globals: { ...globals.node, ...globals.jest } },
  },

  // Front-end code runs in the browser and is loaded as an ES module.
  {
    files: ['public/**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...globals.browser },
    },
  },

  // A few project-wide rules that keep the code tidy.
  {
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      // Always use === ... except `x == null`, a common idiom meaning "null or undefined".
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'prefer-const': 'error',
      'no-var': 'error',
    },
  },
];
