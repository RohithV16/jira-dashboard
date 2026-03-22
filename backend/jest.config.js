module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.js'],
  collectCoverageFrom: [
    'service/**/*.js',
    'routes/**/*.js'
  ],
  coverageDirectory: 'coverage',
  modulePathIgnorePatterns: ['<rootDir>/node_modules', '<rootDir>/../node_modules'],
  verbose: true,
  testTimeout: 10000,
  cache: false
};
