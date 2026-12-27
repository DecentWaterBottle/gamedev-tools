import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // CSS is blank in tests unless it's listed here.
    css: { include: [/tokens\.css/] },
    include: ['{packages,apps}/*/src/**/*.test.{ts,tsx}'],
  },
});
