import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// `server-only` throws outside a React Server environment; tests run server code directly.
const server_only_stub = new URL("./tests/support/server_only_stub.ts", import.meta.url).pathname;

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    alias: { "server-only": server_only_stub },
    restoreMocks: true,
    projects: [
      {
        extends: true,
        test: { name: "unit", include: ["tests/unit/**/*.test.{ts,tsx}"], environment: "node" },
      },
      {
        extends: true,
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          environment: "node",
          testTimeout: 20_000,
          // Integration suites share one MySQL test database.
          fileParallelism: false,
          setupFiles: ["tests/support/integration_setup.ts"],
        },
      },
    ],
  },
});
