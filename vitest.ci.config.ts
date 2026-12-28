import { defineConfig, mergeConfig } from 'vitest/config';
import base from './vitest.config.ts';

export default mergeConfig(base, defineConfig({
  envDir: false,
  test: {
    allowOnly: false,
    passWithNoTests: false,
    maxWorkers: 2,
    env: { VITE_API_BASE_URL: '/api/v1' },
    reporters: ['default', ['json', { outputFile: '.ci-reports/tests.json' }], ['junit', { outputFile: '.ci-reports/junit.xml' }]],
  },
}));
