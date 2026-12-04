module.exports = {
  testEnvironment: 'jsdom',
  // Fluent's menus and dialogs render slowly in jsdom, especially on shared CI runners.
  testTimeout: 20_000,
  testMatch: ['<rootDir>/tests/**/*.test.ts', '<rootDir>/tests/**/*.test.tsx'],
  // Source files import each other with the .js extension that Node ESM requires.
  moduleNameMapper: { '^(\\.{1,2}/.*)\\.js$': '$1' },
  transform: {
    '^.+\\.[tj]sx?$': ['@swc/jest', {
      jsc: {
        target: 'es2020',
        parser: { syntax: 'typescript', tsx: true },
        transform: { react: { runtime: 'automatic' } },
      },
      module: { type: 'commonjs' },
    }],
  },
  coverageDirectory: './coverage',
};
