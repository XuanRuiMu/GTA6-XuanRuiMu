import tseslint from 'typescript-eslint';
import pluginVue from 'eslint-plugin-vue';
import vueParser from 'vue-eslint-parser';

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', '临时文件/**', 'data/**', 'public/models/decoders/**'] },
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'].map(配置 => ({ ...配置, files: ['**/*.vue'] })),
  {
    files: ['**/*.js', '**/*.mjs'],
    rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_' }], 'no-undef': 'off' }
  },
  {
    files: ['**/*.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off', '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }] }
  },
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: tseslint.parser, extraFileExtensions: ['.vue'], sourceType: 'module', ecmaVersion: 'latest' }
    },
    rules: {
      'vue/multi-word-component-names': 'off',
      'vue/require-default-prop': 'off',
      'vue/max-attributes-per-line': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/html-self-closing': 'off'
    }
  },
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: {
      globals: {
        window: 'readonly', document: 'readonly', globalThis: 'readonly', localStorage: 'readonly',
        navigator: 'readonly', WebSocket: 'readonly', fetch: 'readonly', process: 'readonly',
        Buffer: 'readonly', console: 'readonly', setTimeout: 'readonly', clearTimeout: 'readonly',
        setInterval: 'readonly', clearInterval: 'readonly', AbortSignal: 'readonly', URL: 'readonly',
        performance: 'readonly', AudioContext: 'readonly', AudioDestinationNode: 'readonly', AudioNode: 'readonly',
        CustomEvent: 'readonly', Event: 'readonly', Image: 'readonly', getComputedStyle: 'readonly',
        history: 'readonly', innerHeight: 'readonly', innerWidth: 'readonly', location: 'readonly',
        matchMedia: 'readonly', requestAnimationFrame: 'readonly', sessionStorage: 'readonly',
        OffscreenCanvas: 'readonly', btoa: 'readonly', atob: 'readonly',
        KeyboardEvent: 'readonly', PerformanceObserver: 'readonly', GPUDevice: 'readonly',
        createImageBitmap: 'readonly', devicePixelRatio: 'readonly'
      }
    },
    rules: { 'no-undef': 'error', 'no-use-before-define': ['error', { variables: true, functions: false, classes: true }] }
  }
);
