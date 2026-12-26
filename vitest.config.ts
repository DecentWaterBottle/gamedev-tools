import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['{packages,apps}/*/src/**/*.test.{ts,tsx}'],
    // Remove once the first package has tests.
    passWithNoTests: true,
  },
});
