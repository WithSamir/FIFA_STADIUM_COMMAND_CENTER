import type { Config } from 'jest';

/**
 * Jest configuration for the Antigravity FIFA 2026 App.
 *
 * Uses ts-jest to transpile TypeScript test files and maps path aliases
 * so that imports like `@services/gemini.service` resolve correctly
 * in the test environment without requiring a separate build step.
 */
const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  moduleNameMapper: {
    '^@config/(.*)$': '<rootDir>/src/config/$1',
    '^@types/(.*)$': '<rootDir>/src/types/$1',
    '^@services/(.*)$': '<rootDir>/src/services/$1',
    '^@controllers/(.*)$': '<rootDir>/src/controllers/$1',
    '^@middleware/(.*)$': '<rootDir>/src/middleware/$1',
    '^@utils/(.*)$': '<rootDir>/src/utils/$1',
  },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/server.ts',
    '!src/types/**/*.ts',
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
  /**
   * Silence console output during test runs to keep CI logs clean.
   * Individual tests can still spy on console methods when needed.
   */
  silent: true,
};

export default config;
