import { defineConfig } from "vitest/config";

// Separate from vite.config.ts, because the React Router plugin does not run in tests
export default defineConfig({
  test: { include: ["{app,scripts}/**/*.test.{ts,mjs}"] },
});
